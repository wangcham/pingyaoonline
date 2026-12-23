import {nearDealer,dealership} from '../dist/fleet.js';
import {buildingCheck} from './blocks.mjs';
import {createRaces} from './races.mjs';
import {advance,cruise,dispatch,offer,driveInput,tripState} from './taxi.mjs';
import {catalog} from './store.mjs';
import {createActivities} from './activities.mjs';
import {WebSocketServer,WebSocket} from 'ws';
import {validProfile,spawnPoint} from '../dist/profiles.js';
import {createStreetPlans,compilePlan,covers,streetZone} from '../dist/street-plan.js';
import {citySurfaceRoads,cityExperienceBounds} from '../dist/city-extension.js';
const [west,north,east,south]=cityExperienceBounds;
export function validPose(data){
  if(!Array.isArray(data)||data.length!==4||!data.every(Number.isFinite))return false;
  const [x,y,z,angle]=data;
  return x>=west&&x<=east&&z>=north&&z<=south&&y>=-30&&y<=200&&Math.abs(angle)<=Math.PI+.001;
}
export function createRoom(server,allowed,invite,{site,clientIP,auth,store}){
  const blocked=buildingCheck();
  const epoch=performance.now();
  const clock=()=>Math.round(performance.now()-epoch);
  const wss=new WebSocketServer({noServer:true,maxPayload:160,perMessageDeflate:false});
  const members=new Map(),events=[],failures=new Map(),changed=new Set();
  let connections=0,updates=0,rejected=0,peak=0,plansSent=0;
  const planAt=createStreetPlans(citySurfaceRoads),samplers=new WeakMap();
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
      for(const person of samplers.get(plan)(x,z,time)){
        const entry=seen.get(person.id);
        if(entry)entry.players+=count;
        else seen.set(person.id,{x:person.x,z:person.z,players:count});
      }
    }
    const residents=[...seen.values()];
    return {cells:cells.size,plansSent,residents,shared:residents.filter(r=>r.players>1).length};
  }
  function state(p){return [p.id,p.outfit,p.face,...p.pose,p.bottom,p.kind,p.gender,p.trip?.vehicle??false,p.nickname];}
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
  const races=createRaces({members,clock,blocked,
    reply(p,data){send(sockets.get(p),JSON.stringify(data));},
    moved(p){changed.add(p);updatePlan(sockets.get(p),p);}
  });
  server.on('upgrade',(req,socket,head)=>{
    if(req.url!=='/live'||!allowed(req)||req.headers.origin!==site(req)||wss.clients.size>=80){
      return socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
    }
    if(!invite&&!auth.identify(req)){
      return socket.end('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
    }
    socket.on('error',()=>socket.destroy());
    wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req));
  });
  function disconnect(id){
    for(const [ws,p] of members)if(p.account===id)ws.close(4001);
  }
  wss.on('connection',(ws,req)=>{
    const ip=clientIP(req);
    ws.on('error',()=>ws.terminate());
    const deadline=setTimeout(()=>ws.close(4003),6000);
    let p,since=Date.now(),count=0;
    ws.on('pong',()=>{if(p)p.alive=true;});
    const reply=data=>send(ws,JSON.stringify(data));
    ws.on('message',(bytes,binary)=>{
      try{handle(bytes,binary);}catch(error){console.error('Session error',error.code);ws.close(1011);}
    });
    function handle(bytes,binary){
      if(ws.readyState!==WebSocket.OPEN)return;
      const now=Date.now();
      if(now-since>=1000){count=0;since=now;}
      if(binary||++count>30)return ws.close(1008);
      let data;
      try{data=JSON.parse(bytes.toString());}catch{return ws.close(1008);}
      if(!p){
        const failed=failures.get(ip);
        if(failed?.count>=10&&failed.until>now)return ws.close(4029);
        if(!Array.isArray(data)||![3,6].includes(data.length)||data[0]!==invite||!validProfile(...data.slice(1))){
          rejected++;
          failures.set(ip,failed?.until>now?{...failed,count:failed.count+1}:{count:1,until:now+60000});
          return ws.close(4003);
        }
        const user=auth.identify(req);
        if(!user)return ws.close(4001);
        const nickname=store.nickname(user.id)?.approved;
        if(!invite&&!nickname)return ws.close(4004);
        if(members.size>=64)return ws.close(4013);
        disconnect(user.id);
        const wallet=store.wallet(user.id);
        clearTimeout(deadline);
        const id=++connections,slot=assignSlot(),[x,z]=spawnPoint(slot);
        p={id,slot,nickname:nickname??'',vehicle:wallet.active,account:user.id,expires:user.expires,plan:planAt(x,z),outfit:data[1],face:data[2],bottom:data[3]??0,kind:data[4]??0,gender:data[5]??0,pose:[x,2.2,z,.1],joined:now,last:now,alive:true,travel:5};
        sockets.set(p,ws);
        members.set(ws,p);log(id,true);peak=Math.max(peak,members.size);plansSent++;
        send(ws,JSON.stringify({id,slot,wallet,catalog,plan:p.plan,clock:clock(),games:activities.snapshot(),players:Array.from(members.values(),state)}));
        broadcast({joined:state(p)},ws);return;
      }
      if(now>=p.expires*1000)return ws.close(4001);
      if(!(Array.isArray(data)&&data.length===0)&&races.handle(p,data))return;
      // A fixed, empty pulse requests street time. No client-provided NPC state.
      if(Array.isArray(data)&&data.length===0){send(ws,JSON.stringify({clock:clock()}));return;}
      if(data&&Array.isArray(data.look)&&Object.keys(data).length===1){
        if(data.look.length!==5||!validProfile(...data.look))return ws.close(1008);
        [p.outfit,p.face,p.bottom,p.kind,p.gender]=data.look;
        broadcast({look:[p.id,...data.look]},ws);
        return;
      }
      if(!Array.isArray(data)){
        if(!data||Object.keys(data).length!==1)return ws.close(1008);
        if(typeof data.buy==='string'){
          if(now<(p.buyAfter??0)){reply({error:'请稍后再购买'});return;}
          p.buyAfter=now+350;
          reply(store.purchase(p.account,data.buy));
        }else if(data.ride===true||data.visit===true||typeof data.purchaseVehicle==='string'||typeof data.equip==='string'){
          if(p.trip?.status==='driving'){reply({error:'请先完成或取消订单'});return;}
          if(now<(p.carAfter??0)){reply({error:'请稍后再试'});return;}
          p.carAfter=now+250;
          const {x,z,angle}=dealership;
          let result={},next;
          const atShop=vehicle=>cruise({vehicle},[x,0,z,angle],clock(),blocked);
          if(data.visit){
            if(!p.trip&&nearDealer(p.pose)){
              reply({shop:true,wallet:store.wallet(p.account)});return;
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
            if(!nearDealer(p.pose)){reply({error:'请到平遥中学东南门购车'});return;}
            const key=data.purchaseVehicle??data.equip;
            next=atShop(key);
            if(!next){reply({error:'停机位被占用'});return;}
            result=store.vehicle(p.account,key,'purchaseVehicle' in data);
            if(result.error){reply(result);return;}
            p.vehicle=result.wallet.active;
            result.shop=true;
          }
          if(!next){reply({error:'周围空间不足，请移到空地或前往平遥中学东南门'});return;}
          p.trip=next;
          const trip=tripState(p.trip);
          p.pose=trip.pose;p.last=now;changed.add(p);updatePlan(ws,p);
          reply({...result,trip});
        }else if(data.orders===true){
          if(p.trip?.status==='driving')return;
          if(now<(p.listAfter??0)){reply({error:'稍等一下再换单'});return;}
          p.listAfter=now+500;
          reply({offer:offer(p),wallet:store.wallet(p.account)});
        }else if(typeof data.order==='string'||data.taxi===false){

          if(data.order!==undefined){
            if(p.trip?.status==='driving'){reply({error:'请先完成当前订单'});return;}
            const trip=dispatch(p,data.order,clock(),blocked);
            if(!trip){reply({error:'配送单不存在'});return;}
            p.trip=trip;
            p.pose=tripState(p.trip).pose;
          }else{
            if(!p.trip)return;
            const free=p.trip.status==='roaming';
            if(free&&p.trip.airborne){reply({error:'请先在空地降落，再离机'});return;}
            p.trip=null;
            const [x,z]=spawnPoint(p.slot);
            if(!free)p.pose=[x,2.2,z,.1];
            p.travel=8;p.last=now;changed.add(p);updatePlan(ws,p);
            reply({trip:null,dismount:free?p.pose:null});return;
          }
          p.last=now;changed.add(p);updatePlan(ws,p);
          reply({trip:tripState(p.trip)});
        }else if('drive' in data){
          if(!driveInput(p.trip,data.drive,clock()))return ws.close(1008);
          p.last=now;
        }else if(!activities.action(p,data,reply))return ws.close(1008);
        return;
      }
      if(!validPose(data))return ws.close(1008);
      if(p.trip)return;
      const [x,y,z]=data,[ox,oy,oz]=p.pose;
      const distance=Math.hypot(x-ox,y-oy,z-oz);
      const [hx,hz]=spawnPoint(p.slot);
      p.travel=Math.min(12,p.travel+(now-p.last)*.009);
      if(distance>p.travel){
        if(Math.hypot(x-hx,z-hz)>4||Math.abs(y-2)>4)return ws.close(1008);
        p.travel=4;
      }else p.travel-=distance;
      p.last=now;updates++;
      if(distance>.0001||data[3]!==p.pose[3]){p.pose=data;changed.add(p);updatePlan(ws,p);}
    }
    ws.on('close',()=>{
      clearTimeout(deadline);
      if(!p)return;
      races.leave(p);
      activities.leave(p.id);slots.delete(p.slot);distant.delete(p);changed.delete(p);members.delete(ws);log(p.id,false);broadcast({left:p.id});
    });
  });
  function updatePlan(ws,p){
    const [x,,z]=p.pose;
    if(covers(p.plan,x,z))return;
    p.plan=planAt(x,z);plansSent++;
    send(ws,JSON.stringify({plan:p.plan}));
  }
  // Everyone stays on the same map. For larger groups, send nearby
  // motion at full rate and catch up all distant markers every 500 ms.
  let ticks=0;
  const position=p=>[p.id,...p.pose,p.trip?.vehicle??false];

  const timer=setInterval(()=>{
    const now=clock();
    races.tick(now);
    for(const [ws,p] of members){
      if(!p.trip||!['driving','roaming'].includes(p.trip.status)||ws.readyState!==WebSocket.OPEN)continue;
      if(Date.now()>=p.expires*1000){ws.close(4001);continue;}
      try{
        if(p.trip.status==='roaming'&&!p.trip.speed&&!p.trip.pedal&&!p.trip.lift&&!p.trip.airborne){
          p.trip.lastTick=now;continue;
        }
        const arrived=advance(p.trip,now,blocked);
        const trip=tripState(p.trip);
        p.pose=trip.pose;changed.add(p);updatePlan(ws,p);
        const receipt=arrived?store.settleTrip(p.account,p.trip.job.id):null;
        send(ws,JSON.stringify({trip,...receipt}));
      }catch(error){console.error('Trip error',error.code);ws.close(1011);}
    }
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
  const check=setInterval(()=>{
    for(const [ip,f] of failures)if(f.until<Date.now())failures.delete(ip);
    for(const [ws,p] of members){
      if(Date.now()>=p.expires*1000){ws.close(4001);continue;}
      if(!p.alive||Date.now()-p.last>15000){ws.terminate();continue;}
      p.alive=false;ws.ping();
    }
  },5000);
  return {
    disconnect,
    stats:()=>({now:Date.now(),peak,crowd:crowdReport(),games:activities.snapshot(),uptime:Math.floor(process.uptime()),connections,updates,events,rejected,
      players:[...members.values()].map(({id,outfit,face,bottom,kind,gender,pose,joined,last,trip})=>({driving:!!trip,id,outfit,face,bottom,kind,gender,pose,joined,last}))}),
    stop(){clearInterval(timer);clearInterval(check);for(const ws of wss.clients)ws.terminate();wss.close();}
  };
}
