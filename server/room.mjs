import {westGroundHeight} from '../dist/west-terrain.js';
import {nearby,places,validCampus} from '../dist/exploration.js';
import {nearDealer,dealership} from '../dist/fleet.js';
import {buildingCheck} from './blocks.mjs';
import {roadRoom} from './road-traffic.mjs';
import {createRaces} from './races.mjs';
import {streetRounds} from './street-rounds.mjs';
import {streetCash} from './street-cash.mjs';
import {arrival,homes,residence} from './homes.mjs';
import {sharedRides} from './shared-rides.mjs';
import {togetherRoom} from './together.mjs';
import {advance,cruise,dispatch,offer,driveInput,tripState} from './taxi.mjs';
import {accountQueue,snapshot,restore,validPose,walkable} from './progress.mjs';
import {worldFeed} from './world.mjs';
import {lifeRoom} from './life-room.mjs';
export {validPose} from './progress.mjs';
import {catalog} from './store.mjs';
import {createActivities} from './activities.mjs';
import {pedestrianRoom} from './pedestrian-scene.mjs';
import {WebSocketServer,WebSocket} from 'ws';
import {validProfile,spawnPoint} from '../dist/profiles.js';
import {createStreetPlans,compilePlan,covers,streetZone} from '../dist/street-plan.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
export function createRoom(server,allowed,invite,{site,clientIP,auth,store,environment}){
  const queue=accountQueue();
  let stopped=false;
  const blocked=buildingCheck();
  const epoch=performance.now();
  const clock=()=>Math.round(performance.now()-epoch);
  const wss=new WebSocketServer({noServer:true,maxPayload:160,perMessageDeflate:false});
  const members=new Map(),events=[],failures=new Map(),changed=new Set();
  let connections=0,updates=0,rejected=0,peak=0,plansSent=0;
  const planAt=createStreetPlans(citySurfaceRoads,blocked),samplers=new WeakMap();
  const slots=new Set(),distant=new Set();
  function assignSlot(){
    let slot=1;
    while(slots.has(slot))slot++;
    slots.add(slot);return slot;
  }
  function crowdReport(){
    const time=clock()/1000,seen=new Map(),cells=new Map();
    for(const {plan,pose:[x,,z]} of members.values()){
      const key=streetZone(x,z).join(',');
      if(!cells.has(key))cells.set(key,{plan,x,z,count:0});
      cells.get(key).count++;
    }
    for(const {plan,x,z,count} of cells.values()){
      if(!samplers.has(plan))samplers.set(plan,compilePlan(plan));
      for(const person of samplers.get(plan)(x,z,time,world.at(time*1000),pedestrianScene.events,pedestrianScene.conditions)){
        const entry=seen.get(person.id);
        if(entry)entry.players+=count;
        else seen.set(person.id,{x:person.x,z:person.z,players:count});
      }
    }
    const residents=[...seen.values()];
    return {cells:cells.size,plansSent,residents,shared:residents.filter(r=>r.players>1).length};
  }
  const seatInfo=p=>p.driver?[p.driver.id,p.seat]:p.trip?.status==='racing'
    ?[null,null,0,true]:p.trip&&(p.trip.streetPaint??p.paint)?[null,null,p.trip.streetPaint??p.paint]:[];
  const occupied={error:'车辆周围空间不足，请移到空地或等前车离开后再试'};
  // Only opted-in school IDs leave the owner's session. Keep the positional
  // player array unchanged for existing clients and multi-seat vehicles.
  const badge=p=>p.campus?.visible?p.campus.id:null;
  function state(p){return [p.id,p.outfit,p.face,...p.pose,p.bottom,p.kind,p.gender,p.trip?.vehicle??false,p.nickname,...seatInfo(p)];}
  function log(id,online){
    events.unshift({id,online,at:Date.now()});events.length=Math.min(24,events.length);
  }
  function send(socket,packet){
    if(socket.readyState!==WebSocket.OPEN)return;
    if(socket.bufferedAmount>131072){socket.terminate();return;}
    socket.send(packet);
  }
  function broadcast(data,except){
    const packet=JSON.stringify(data);
    for(const ws of members.keys())if(ws!==except)send(ws,packet);
  }
  const activities=createActivities(clock,broadcast);
  const sockets=new WeakMap();
  const races=createRaces({members,clock,blocked,weather:()=>world.weather,
    reply(p,data){send(sockets.get(p),JSON.stringify(data));},
    moved(p){changed.add(p);updatePlan(sockets.get(p),p);}
  });
  const busy=p=>p.changing||races.has(p)||p.settling;
  const rounds=streetRounds({clock,broadcast,busy,blocked});
  const rides=sharedRides({members,clock,busy,blocked,
    // Flush both ends of a seat change atomically, even for clients on
    // opposite sides of the near/distant movement budget in large rooms.
    seatChanged(rider,driver){
      together.tick(clock());
      broadcast({moves:[position(driver),position(rider)]});
    },
    moved(p){changed.add(p);updatePlan(sockets.get(p),p);}
  });
  const world=worldFeed(environment,clock,members);
  const pedestrianScene=pedestrianRoom({members,world,blocked,
    traffic:(x,z)=>roadTraffic.near(x,z)});
  const roadTraffic=roadRoom({roads:citySurfaceRoads,members,world,blocked,pedestrians:pedestrianScene,racing:races.has,knockDown});
  const life=lifeRoom({members,clock,broadcast,world,blocked});
  const together=togetherRoom({members,clock,broadcast,busy,blocked});
  const cash=streetCash({members,clock,broadcast,blocked,
    credit:(p,amount,ticket)=>queue.enqueue(p.account,()=>{
      const ws=sockets.get(p);
      if(members.get(ws)!==p||ws.readyState!==WebSocket.OPEN||Date.now()>=p.expires*1000)return;
      return store.collectCash(p.account,amount,ticket);
    })
  });
  async function save(p){
    const state=snapshot(p,clock());
    p.dirty=false;
    try{await store.save(p.account,state);}
    catch(error){p.dirty=true;throw error;}
  }
  function relocate(p,home){
    const pose=arrival(home,blocked);
    if(!pose)return false;
    together.leave(p);rides.leave(p);
    life.action(p,['',false,0,0],sockets.get(p));
    p.trip=null;p.offer=null;
    p.pose=pose;p.last=Date.now();p.travel=5;p.walked=false;
    p.movedAt=clock();p.dirty=true;
    changed.add(p);updatePlan(sockets.get(p),p);
    p.home=home;
    p.reply({relocate:{pose,name:home.name,home:home.id}});
    return true;
  }
  function knockDown(p,now){
    if(now-p.fallAt<4000)return;
    together.leave(p);
    p.fallAt=now;p.pendingLife=null;
    p.life=[p.id,now,['fall',false,0,0]];
    broadcast({life:p.life});
  }
  async function leave(ws){
    const p=members.get(ws);
    if(!p)return;
    races.leave(p);
    rounds.leave(p);rides.leave(p);
    together.leave(p);
    slots.delete(p.slot);distant.delete(p);changed.delete(p);members.delete(ws);
    log(p.id,false);broadcast({left:p.id});
    // A failed settlement leaves the last recoverable driving state intact.
    if(!p.settlementFailed)await save(p);
  }
  async function replace(id){
    for(const [ws,p] of members)if(p.account===id){
      ws.close(4001);await leave(ws);
    }
  }
  const disconnect=id=>queue.enqueue(id,()=>replace(id));
  server.on('upgrade',async(req,socket,head)=>{
    socket.on('error',()=>socket.destroy());
    try{
      if(req.url!=='/live'||!allowed(req)||req.headers.origin!==site(req)||wss.clients.size>=80){
        return socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      }
      if(!invite&&!await auth.identify(req)){
        return socket.end('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
      }
      if(stopped||socket.destroyed||wss.clients.size>=80)return socket.destroy();
      wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req));
    }catch{socket.destroy();}
  });
  wss.on('connection',(ws,req)=>{
    const ip=clientIP(req);
    ws.on('error',()=>ws.terminate());
    const deadline=setTimeout(()=>ws.close(4003),6000);
    let p,since=Date.now(),count=0;
    ws.on('pong',()=>{if(p)p.alive=true;});
    const reply=data=>send(ws,JSON.stringify(data));
    function failed(error){console.error('Session error',error.code);ws.close(1011);}
    function deny(event){
      rejected++;
      if(p&&!p.denied){
        p.denied=true;
        queue.enqueue(p.account,()=>store.audit(p.account,event)).catch(failed);
      }
      ws.close(1008);
    }
    let inbox=Promise.resolve(),queued=0;
    ws.on('message',(bytes,binary)=>{
      const now=Date.now();
      if(now-since>=1000){count=0;since=now;}
      if(binary||++count>30||queued>=40)return deny('消息格式或频率异常');
      queued++;
      inbox=inbox.then(async()=>{
        if(stopped||ws.readyState!==WebSocket.OPEN)return;
        const user=p?null:await auth.identify(req);
        if(stopped)return;
        await queue.enqueue(p?.account??user?.id??0,()=>handle(bytes,user));
      }).catch(failed).finally(()=>queued--);
    });
    async function handle(bytes,user){
      if(stopped||ws.readyState!==WebSocket.OPEN)return;
      const now=Date.now();
      let data;
      try{data=JSON.parse(bytes.toString());}catch{return deny('无效操作');}
      if(!p){
        const failed=failures.get(ip);
        if(failed?.count>=10&&failed.until>now)return ws.close(4029);
        if(!Array.isArray(data)||![3,6,7].includes(data.length)||data[0]!==invite||
           !validProfile(...data.slice(1,6))||(data.length===7&&!validCampus(data[6]))){
          rejected++;
          failures.set(ip,failed?.until>now?{...failed,count:failed.count+1}:{count:1,until:now+60000});
          return ws.close(4003);
        }
        if(!user||(await auth.identify(req))?.id!==user.id)return ws.close(4001);
        const nickname=(await store.nickname(user.id))?.approved;
        if(!invite&&!nickname)return ws.close(4004);
        await replace(user.id);
        const [wallet,saved,passport]=await Promise.all([store.wallet(user.id),store.load(user.id),store.passport(user.id)]);
        if(stopped||ws.readyState!==WebSocket.OPEN)return;
        if(members.size>=64)return ws.close(4013);
        clearTimeout(deadline);
        const id=++connections,slot=assignSlot(),[x,z]=spawnPoint(slot);
        p={id,slot,nickname:nickname??'',vehicle:wallet.active,account:user.id,expires:user.expires,plan:planAt(x,z),outfit:data[1],face:data[2],bottom:data[3]??0,kind:data[4]??0,gender:data[5]??0,pose:[x,2.2,z,.1],joined:now,last:now,alive:true,travel:5};
        p.reply=reply;
        p.campus=data.length===7?data[6]:validCampus(saved?.campus)?saved.campus:null;
        p.discovered=new Set(passport);p.guided=passport!==null;
        p.paint=wallet.paints[p.vehicle]??0;
        const resumed=restore(p,saved,clock(),blocked);
        p.assets=wallet.assets??[];
        p.home=residence(saved?.home,p.assets)??homes.find(h=>p.assets.includes(h.id));
        p.plan=planAt(p.pose[0],p.pose[2]);
        const resume=resumed?{pose:p.pose,trip:tripState(p.trip)}:null;
        sockets.set(p,ws);
        members.set(ws,p);log(id,true);peak=Math.max(peak,members.size);plansSent++;
        await save(p);
        const badges=Array.from(members.values()).filter(badge).map(q=>[q.id,badge(q)]);
        send(ws,JSON.stringify({id,slot,wallet,catalog,passport,campus:p.campus,badges,worldSync:true,resume,plan:p.plan,clock:clock(),players:Array.from(members.values(),state),lobbies:rounds.listings(),
          gatherings:together.list(),cash:cash.list(),home:p.home?.id}));
        reply({lifeSnapshot:life.snapshot()});
        broadcast({joined:state(p),campusTag:badge(p)},ws);return;
      }
      if(now>=p.expires*1000)return ws.close(4001);
      if(data&&Object.hasOwn(data,'campus')&&Object.keys(data).length===1){
        if(!validCampus(data.campus))return reply({campusError:'请选择列表中的学校'});
        const before=badge(p);
        if(p.campus?.id!==data.campus?.id||p.campus?.visible!==data.campus?.visible){
          p.campus=data.campus;
          await save(p);
          if(before!==badge(p))broadcast({campusChanged:[p.id,badge(p)]},ws);
        }
        reply({campus:p.campus});
        return;
      }
      if(data?.explore===true&&Object.keys(data).length===1){
        if(!p.guided)await store.beginExploration(p.account);
        p.guided=true;p.exploring=true;
        return;
      }
      if(clock()-p.fallAt<2100&&(data?.life||Array.isArray(data)&&data.length))return;
      if(data&&Object.hasOwn(data,'life')&&Object.keys(data).length===1){
        if(!life.action(p,data.life,ws))return deny('无效动作');
        return;
      }
      if(!(Array.isArray(data)&&data.length===0)&&races.handle(p,data))return;
      // A fixed, empty pulse requests street time. No client-provided NPC state.
      if(Array.isArray(data)&&data.length===0){p.lastPulse=now;send(ws,JSON.stringify({clock:clock()}));return;}
      if(typeof data?.home==='string'&&Object.keys(data).length===1){
        const home=residence(data.home,p.assets);
        if(!home)return reply({error:'尚未购买这处房产'});
        if(p.trip||p.driver||p.round||busy(p))return reply({error:'请先下车并结束当前活动'});
        if(clock()<p.movedAt+3000)return reply({error:'请稍后再回家'});
        if(!relocate(p,home))return reply({error:'入口暂不可用'});
        await save(p);return;
      }
      if(data&&Object.keys(data).length===1){
        if(data.round){rounds.action(p,data.round);return;}
        if(data.seat){rides.action(p,data.seat);return;}
        if(data.together){together.action(p,data.together);return;}
      }
      if(p.driver){
        if(Array.isArray(data)||data?.drive)return;
        if(data?.taxi===false)return rides.drop(p);
        if(!data?.world&&!Number.isInteger(data?.signal)&&!data?.buy)return reply({socialError:'请先下车'});
      }
      if((p.round||p.riders?.size)&&(data?.visit||data?.order||data?.orders||data?.purchaseVehicle||data?.equip||data?.vehicleChoice)){
        return reply({socialError:p.round?'活动期间可原地换车，不能传送或接单':'请先让乘客下车'});
      }
      if(rounds.frozen(p,clock())){
        if(Array.isArray(data)){reply({correction:p.pose});return;}
        if(data?.drive){p.last=now;return;}
      }
      if(data&&Array.isArray(data.look)&&Object.keys(data).length===1){
        if(data.look.length!==5||!validProfile(...data.look))return deny('无效操作');
        [p.outfit,p.face,p.bottom,p.kind,p.gender]=data.look;
        await save(p);
        broadcast({look:[p.id,...data.look]},ws);
        return;
      }
      if(!Array.isArray(data)){
        if(!data||Object.keys(data).length!==1)return deny('无效操作');
        if(data.world===true){world.subscribe(p);return;}
        if(data.horn===true){
          const at=clock()/1000;
          if(p.trip&&p.trip.vehicle!=='helicopter'&&at>=(p.nextHorn??0)){
            p.hornUntil=at+.24;p.nextHorn=at+2.5;
            const [x,,z]=p.pose;
            for(const q of members.values())if((q.pose[0]-x)**2+(q.pose[2]-z)**2<45**2)q.reply({horn:{x,z}});
          }
          return;
        }
        if(typeof data.board==='string'){
          if(p.trip||p.driver||p.round||busy(p)||clock()-p.fallAt<2100)return;
          const result=roadTraffic.board(p,data.board,clock());
          if(!result)return reply({error:'请靠近停稳的汽车再按 F'});
          if(result.ask)return rides.action(p,{ask:result.ask});
          p.trip=result.trip;p.pose=tripState(p.trip).pose;
          p.last=now;changed.add(p);updatePlan(ws,p);
          await save(p);reply({trip:tripState(p.trip),boarded:data.board});
        }else if(typeof data.buy==='string'){
          if(now<(p.buyAfter??0)){reply({error:'请稍后再购买'});return;}
          p.buyAfter=now+350;
          const purchase=await store.purchase(p.account,data.buy);
          p.assets=purchase.wallet.assets;
          const bought=residence(data.buy,p.assets);
          if(!p.home&&bought){
            p.home=bought;
            await save(p);
          }
          reply({...purchase,home:p.home?.id});
        }else if(data.ride===true||data.visit===true||typeof data.purchaseVehicle==='string'||typeof data.equip==='string'||typeof data.mount==='string'||Array.isArray(data.vehicleChoice)){
          if(p.trip?.status==='driving'){reply({error:'请先完成或取消订单'});return;}
          if(p.riders?.size||p.trip?.airborne)return reply({socialError:'请先降落并让乘客下车'});
          if(now<(p.carAfter??0)){reply({error:'请稍后再试'});return;}
          p.carAfter=now+250;
          const {x,z,angle}=dealership;
          let result={},next;
          const atShop=vehicle=>cruise({vehicle},[x,0,z,angle],clock(),blocked);
          if(data.visit){
            if(!p.trip&&nearDealer(p.pose)){
              reply({shop:true,wallet:await store.wallet(p.account)});return;
            }
            next=atShop(p.vehicle);
            result.shop=true;
          }else if(data.ride){
            if(p.trip?.status==='roaming')return;
            const [sx,sz]=spawnPoint(p.slot);
            const [px,py,pz,facing]=p.pose;
            const yaw=Math.hypot(px-sx,pz-sz)<2?Math.atan2(-1,.109):facing+Math.PI;
            next=cruise(p,p.trip?p.pose:[px,py,pz,Math.atan2(Math.sin(yaw),Math.cos(yaw))],clock(),blocked);
          }else{
            const local=typeof data.mount==='string';
            if(!local&&!nearDealer(p.pose)){reply({error:'请到平遥中学东南门购车'});return;}
            const choice=data.vehicleChoice;
            if(choice&&(choice.length!==3||typeof choice[0]!=='string'||!Number.isInteger(choice[1])||typeof choice[2]!=='boolean'))return deny('无效车型或颜色');
            const key=choice?.[0]??data.mount??data.purchaseVehicle??data.equip;
            if(local&&Math.abs(p.trip?.speed??0)>.5)return reply({socialError:'停车后再换乘'});
            const pose=p.pose.slice();
            if(!p.trip)pose[3]=Math.atan2(-Math.sin(pose[3]),-Math.cos(pose[3]));
            next=local?cruise({vehicle:key},pose,clock(),blocked):atShop(key);
            if(!next){reply({error:'停机位被占用'});return;}
            if(!roadTraffic.canPlace(p,next))return reply(occupied);
            p.changing=true;p.reservedTrip=next;
            try{result=await store.vehicle(p.account,key,choice?choice[2]:'purchaseVehicle' in data,choice?.[1]);}
            finally{p.changing=false;p.reservedTrip=null;}
            if(result.error){reply(result);return;}
            p.vehicle=result.wallet.active;
            p.paint=result.wallet.paints[p.vehicle]??0;
            result.shop=!local;
          }
          if(!next){reply({error:'周围空间不足，请移到空地或前往平遥中学东南门'});return;}
          if((data.visit||data.ride)&&!roadTraffic.canPlace(p,next))return reply(occupied);
          p.parked=null;p.trip=next;
          const trip=tripState(p.trip);
          p.pose=trip.pose;p.last=now;changed.add(p);updatePlan(ws,p);
          await save(p);reply({...result,trip});
        }else if(data.orders===true||data.orders==='nearby'){
          if(p.trip?.status==='driving')return;
          if(now<(p.listAfter??0)){reply({error:'稍等一下再换单'});return;}
          p.listAfter=now+500;
          reply({offer:offer(p,data.orders==='nearby'),wallet:await store.wallet(p.account)});
        }else if(typeof data.order==='string'||data.taxi===false){

          if(data.order!==undefined){
            if(p.trip?.status==='driving'){reply({error:'请先完成当前订单'});return;}
            const trip=dispatch(p,data.order,clock(),blocked);
            if(!trip){reply({error:'配送单不存在'});return;}
            if(!roadTraffic.canPlace(p,trip)){p.offer=trip.order;return reply(occupied);}
            p.parked=null;p.trip=trip;
            p.pose=tripState(p.trip).pose;
          }else{
            if(!p.trip)return;
            const free=p.trip.status==='roaming';
            if(free&&p.trip.airborne){reply({error:'请先在空地降落，再离机'});return;}
            for(const rider of p.riders??[])rides.drop(rider);
            if(free)roadTraffic.park(p);
            p.trip=null;
            const [x,z]=spawnPoint(p.slot);
            if(!free)p.pose=[x,2.2,z,.1];
            p.travel=8;p.last=now;changed.add(p);updatePlan(ws,p);
            await save(p);reply({trip:null,dismount:free?p.pose:null});return;
          }
          p.last=now;changed.add(p);updatePlan(ws,p);
          await save(p);reply({trip:tripState(p.trip)});
        }else if('drive' in data){
          if(!driveInput(p.trip,data.drive,clock()))return deny('无效操作');
          p.last=now;
        }else{
          const before=p.nextSignal;
          if(!activities.action(p,data,reply))return deny('无效操作');
          if(data.signal===0&&before!==p.nextSignal&&!p.trip)p.waveUntil=clock()/1000+.24;
        }
        return;
      }
      if(!validPose(data))return deny('位置越界');
      if(p.trip)return;
      const [x,y,z]=data,[ox,oy,oz]=p.pose;
      const distance=Math.hypot(x-ox,y-oy,z-oz);
      // Ignore walking frames already in transit when a relocation was sent.
      if(distance>12&&clock()-p.movedAt<5000){reply({correction:p.pose});return;}
      const [hx,hz]=spawnPoint(p.slot);
      p.travel=Math.min(12,p.travel+Math.max(0,now-p.last)*.009);
      p.last=now;
      const home=!p.round&&Math.hypot(x-hx,z-hz)<.01&&Math.abs(y-westGroundHeight(hx,hz))<.6;
      if(distance>p.travel&&!home)return deny('步行速度越界');
      if(!home&&distance>.0001&&roadTraffic.blocksWalk(p,data)){
        reply({correction:p.pose});return;
      }
      if(!home&&!walkable(p.pose,data,blocked)){
        if(!p.corrected||now-p.corrected>10000){
          p.corrected=now;rejected++;await store.audit(p.account,'已校正步行位置');
        }
        reply({correction:p.pose});return;
      }
      p.travel=home?Math.min(4,p.travel):p.travel-distance;
      p.walked=true;
      updates++;
      if(distance>.0001||data[3]!==p.pose[3]){p.pose=data;p.dirty=true;changed.add(p);updatePlan(ws,p);}
    }
    ws.on('close',()=>{
      clearTimeout(deadline);
      if(p)queue.enqueue(p.account,()=>leave(ws)).catch(failed);
    });
  });
  // Clients only opt in. Check the authoritative walking or vehicle pose.
  function explore(ws,p){
    if(!p.exploring||p.stamping||p.discovered.size===places.length||p.driver||
       p.trip?.airborne||p.trip?.status==='racing'||p.changing||p.settling)return;
    const [x,y,z]=p.pose;
    const place=nearby(p.discovered,x,z);
    if(!place||(!p.trip&&Math.abs(y-westGroundHeight(x,z))>4))return;
    p.stamping=true;
    queue.enqueue(p.account,async()=>{
      if(members.get(ws)!==p||ws.readyState!==WebSocket.OPEN||Date.now()>=p.expires*1000)return;
      const result=await store.discover(p.account,place.id);
      p.discovered.add(place.id);
      if(result)p.reply(result);
    }).catch(error=>{
      console.error('Exploration error',error.code);ws.close(1011);
    }).finally(()=>{p.stamping=false;});
  }
  function updatePlan(ws,p){
    const [x,,z]=p.pose;
    if(covers(p.plan,x,z))return;
    p.plan=planAt(x,z);plansSent++;
    send(ws,JSON.stringify({plan:p.plan}));
  }
  // Everyone stays on the same map. For larger groups, send nearby
  // motion at full rate and catch up all distant markers every 500 ms.
  let ticks=0;
  const position=p=>[p.id,...p.pose,p.trip?.vehicle??false,...seatInfo(p)];

  const timer=setInterval(()=>{
    const now=clock();
    races.tick(now);
    rounds.tick(now);
    for(const [ws,p] of members){
      if(p.settling||!p.trip||!['driving','roaming'].includes(p.trip.status)||ws.readyState!==WebSocket.OPEN)continue;
      if(Date.now()>=p.expires*1000){ws.close(4001);continue;}
      try{
        if(rounds.frozen(p,now)||p.changing){
          p.trip.lastTick=now;p.trip.pedal=p.trip.steer=p.trip.lift=0;continue;
        }
        if(p.trip.status==='roaming'&&!p.trip.speed&&!p.trip.braking&&!p.trip.pedal&&!p.trip.lift&&!p.trip.airborne){
          p.trip.lastTick=now;continue;
        }
        const arrived=advance(p.trip,now,blocked,world.weather,roadTraffic.probe(p,now));
        if(p.trip.impact?.at===now&&p.trip.impact.object==='wall')roadTraffic.incident({x:p.trip.x,z:p.trip.z},now);
        const trip=tripState(p.trip);
        p.pose=trip.pose;changed.add(p);updatePlan(ws,p);
        p.dirty=true;
        if(arrived){
          p.settling=true;
          const {job,order}=p.trip,state=snapshot(p,now);
          queue.enqueue(p.account,async()=>{
            try{
              const receipt=await store.settleTrip(p.account,job.id,order.id,state);
              p.reply({trip,...receipt});
            }catch(error){
              p.settlementFailed=true;
              ws.close(1011);
              console.error('Settlement error',error.code);
            }
          }).finally(()=>{p.settling=false;});
        }else p.reply({trip});
      }catch(error){console.error('Trip error',error.code);ws.close(1011);}
    }
    rides.tick();
    cash.tick(now);
    if(ticks%5===0)for(const [ws,p] of members)explore(ws,p);
    life.flush(now);
    pedestrianScene.tick(now);
    roadTraffic.tick(now);
    together.tick(now);
    if(++ticks%10===0||members.size<=12){
      for(const p of changed)distant.add(p);
      if(distant.size)broadcast({moves:Array.from(distant,position)});
      distant.clear();
    }else if(changed.size){
      const groups=new Map();
      for(const p of changed)distant.add(p);
      for(const [ws,p] of members){
        if(!groups.has(p.plan)){
          const {x,z}=p.plan;
          const near=[];
          for(const q of changed){
            if((x-q.pose[0])**2+(z-q.pose[2])**2<=130**2)near.push(position(q));
          }
          groups.set(p.plan,near.length?JSON.stringify({moves:near}):null);
        }
        const packet=groups.get(p.plan);
        if(packet)send(ws,packet);
      }
    }
    changed.clear();
  },50);
  const autosave=setInterval(()=>{
    for(const [ws,p] of members){
      if(!p.dirty||p.saving||p.settling||p.settlementFailed)continue;
      p.saving=true;
      queue.enqueue(p.account,async()=>{
        if(members.has(ws)&&p.dirty&&!p.settling)await save(p);
      }).catch(error=>{console.error('Save error',error.code);ws.close(1011);})
        .finally(()=>{p.saving=false;});
    }
  },3000);
  const check=setInterval(()=>{
    world.tick();
    life.tick();
    for(const [ip,f] of failures)if(f.until<Date.now())failures.delete(ip);
    for(const [ws,p] of members){
      if(Date.now()>=p.expires*1000){ws.close(4001);continue;}
      // A connected browser may still be compiling its first city frame.
      // Keep ping/pong mandatory and only extend the initial input deadline.
      const lastActivity=Math.max(p.last,p.lastPulse??0);
      const deadline=Math.max(lastActivity+15000,p.world?p.joined+45000:0);
      if(!p.alive||Date.now()>deadline){ws.terminate();continue;}
      p.alive=false;ws.ping();
    }
  },5000);
  return {
    disconnect,
    roster:()=>[...members.values()].map(({id,account,nickname,joined,trip})=>({id,account,nickname,joined,status:trip?.status??'walking'})),
    stats:()=>({now:Date.now(),peak,crowd:crowdReport(),uptime:Math.floor(process.uptime()),connections,updates,events,rejected,
      players:[...members.values()].map(({id,outfit,face,bottom,kind,gender,pose,joined,last,trip})=>({driving:!!trip,id,outfit,face,bottom,kind,gender,pose,joined,last}))}),
    async stop(){
      stopped=true;clearInterval(timer);clearInterval(check);clearInterval(autosave);
      for(const ws of wss.clients)ws.terminate();
      wss.close();
      for(const [ws,p] of members)queue.enqueue(p.account,()=>leave(ws)).catch(err=>console.error('Final save error',err.code));
      await queue.drain();
    }
  };
}
