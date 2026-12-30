import {showroom,makeVehicle} from './showroom.js';
import {condition} from './vehicle-condition.js';
import {roadFeedback} from './road-feedback.js';
import {vehicleById,nearDealer} from './fleet.js';
import * as T from 'three';
import {deliveryRoute,drawDeliveryLine} from './delivery-navigation.js';
import {localMapPoint} from './street-life-rules.js';
import {pickup,stopById,radius,dailyReward,dailyGoal,flavourSources} from './street-games.js';

// Keep templates for remote bikes separate from the local bike and its live skeleton.
const models=new Map(),remoteModels=new Map();
function vehicleModel(id,paint,modelsForView=models){
  const key=id+':'+(paint??0);
  if(!modelsForView.has(key)){
    const model=makeVehicle(id,paint);
    model.setRiderMounted?.(true);
    modelsForView.set(key,model);
  }
  return modelsForView.get(key);
}

export const isBike=id=>['电驴','自行车'].includes(vehicleById.get(id)?.category);
// Drive each clone from its own interpolated motion. Project onto the
// heading halfway through the turn so reverse motion unwinds the wheels.
function wheelMotion(root,wheels,steering,radius,wheelbase,crank){
  return (before,previousYaw)=>{
    const yaw=root.rotation.y-previousYaw,a=previousYaw+yaw/2;
    const distance=(before.x-root.position.x)*Math.sin(a)+(before.z-root.position.z)*Math.cos(a);
    const steer=Math.abs(distance)<.001?0:T.MathUtils.clamp(Math.atan(wheelbase*yaw/distance),-.28,.28);
    for(const wheel of wheels)wheel.rotation.x-=distance/radius;
    for(const pivot of steering)pivot.rotation.y=steer;
    if(crank)crank.rotation.x-=distance/1.05;
  };
}
export function peerVehicle(id,rider,paint){
  const template=vehicleModel(id,paint,remoteModels),root=template.root.clone();
  if(id==='helicopter')return {root};
  if(!rider){
    const wheels=[],steering=[];
    let rear;
    root.traverse(part=>{
      if(!part.userData.axle)return;
      wheels.push(part);
      if(part.userData.axle==='front')steering.push(part.parent);
      else rear=part.parent;
    });
    const front=steering[0].position;
    return {root,screenPoint:template.screenPoint,roll:wheelMotion(root,wheels,steering,front.y,rear.position.z-front.z)};
  }
  const fork=root.getObjectByName('ebike-fork');
  const helmet=root.getObjectByName('ebike-helmet');
  if(rider.helmetMount&&vehicleById.get(id).category!=='自行车'){
    rider.helmetMount.add(helmet);helmet.position.set(0,0,0);
  }
  root.getObjectByName('ebike-rider').removeFromParent();
  root.add(rider.root);
  const crank=root.getObjectByName('自行车曲柄');
  rider.update(fork,crank);
  const front=root.getObjectByName('ebike-front-wheel'),rear=root.getObjectByName('ebike-rear-wheel');
  const wheels=[front,rear,root.getObjectByName('trike-right-wheel')].filter(Boolean);
  const roll=wheelMotion(root,wheels,[fork],fork.position.y,rear.position.z-fork.position.z,crank);
  let steering=fork.rotation.y,pedal=crank?.rotation.x;
  return {root,roll,dispose:rider.dispose,update(){
    if(steering===fork.rotation.y&&pedal===crank?.rotation.x)return;
    steering=fork.rotation.y;pedal=crank?.rotation.x;
    rider.update(fork,crank);
  }};
}

export function garage({el,scene,camera,player,bikeRider,ground,controls,reset,spawn,notify,send,touch,drawStreets}){
  const market=el('market'),result=el('result'),taxi=el('taxi'),meter=el('meter');
  const orders=el('orders'),format=n=>n.toLocaleString('zh-CN');
  let wallet,items,trip,car,offer,tab='房产',confirming,pending,lastInput='',sent=0;
  let home;
  const target=new T.Vector3(),flight=el('flight'),view=el('flight-view');
  let cockpit=false;
  function setView(first){
    cockpit=first;
    if(trip?.vehicle==='helicopter')car.setCockpit(first);
    view.textContent=first?'外景':'座舱';
  }
  view.onclick=()=>setView(!cockpit);
  const text=(type,value)=>{
    const node=document.createElement(type);node.textContent=value;return node;
  };
  const signed=n=>(n>0?'+':'')+format(n);
  const dealer=el('dealer'),vehicleResult=el('vehicle-result');
  const shop=showroom({el,send});
  function renderVehicles(){
    const current=vehicleById.get(wallet.active);
    el('garage-balance').textContent='可用金币  '+format(wallet.coins);
    el('go-ride').textContent='驾驶'+current.name+'出发';
    if(dealer.open)shop.refresh(wallet);
  }
  el('visit').onclick=()=>{reset();vehicleResult.textContent='';send({visit:true});};
  el('ride').onclick=()=>{reset();send(wallet.active==='ebike'?{ride:true}:{mount:'ebike'});};
  el('dealer-close').onclick=()=>dealer.close();
  el('go-ride').onclick=()=>{
    dealer.close();
    if(!trip)send({ride:true});
  };
  dealer.onclose=()=>{shop.clear();reset();};
  function render(){
    renderVehicles();
    const coins=format(wallet.coins);
    el('wallet').replaceChildren('资产',text('span',coins+'金币'));
    el('coins').textContent=coins;
    el('income').textContent='持有 '+wallet.assets.length+' 项 · 每单 +'+format(wallet.bonus);
    el('asset-note').textContent=tab==='房产'?'步行时点「回家」可回到小区门口并切换常用住宅。房产不增加运费。':
      '学校、店铺和地标增加配送收入。购买房产后可快速回到小区门口。';
    el('tabs').replaceChildren(...['房产','学校','店铺','地标','我的','账本'].map(name=>{
      const b=text('button',name);b.setAttribute('aria-pressed',name===tab);
      b.onclick=()=>{tab=name;confirming=null;result.textContent='';render();};return b;
    }));
    const list=el('stock');list.replaceChildren();
    if(tab==='账本'){
      for(const entry of wallet.ledger){
        const row=document.createElement('div');
        row.append(text('b',entry.reason),text('span',signed(entry.delta)+' · 余额 '+format(entry.balance)));
        list.append(row);
      }
      if(!list.children.length)list.textContent='还没有收支。完成第一趟车程后再来看看。';
      return;
    }
    for(const item of items){
      const owned=wallet.assets.includes(item.id);
      if(tab==='我的'?!owned:item.kind!==tab)continue;
      const row=document.createElement('div'),title=text('b',item.name);
      const house=item.kind==='房产';
      const benefit=house?(home===item.id?'常用住宅':'快速回家'):'每单 +'+format(item.bonus);
      title.append(text('small',item.price/10000+' 万金币 · '+benefit));
      if(house&&owned){
        const back=text('button','回家');
        back.onclick=()=>{confirming=null;send({home:item.id});};
        row.append(title,back);list.append(row);continue;
      }
      const short=item.price-wallet.coins;
      const button=text('button',owned?'已拥有':short>0?'差 '+format(short):confirming===item.id?'确认购买':'购买');
      button.disabled=owned||short>0||pending;
      button.onclick=()=>{
        if(confirming!==item.id){
          confirming=item.id;result.textContent='花 '+format(item.price)+' 金币购买'+item.name+'？';render();
        }else{
          pending=true;confirming=null;result.textContent='正在结算…';render();send({buy:item.id});
        }
      };
      row.append(title,button);list.append(row);
    }
    if(!list.children.length)list.textContent='还没有资产。送达四个不同地点可以额外赚取配送奖。';
  }
  el('wallet').onclick=()=>{reset();result.textContent='';confirming=null;render();market.showModal();market.scrollTop=0;};
  el('market-close').onclick=()=>market.close();
  const nav=el('navigation'),ctx=nav.getContext('2d');
  const cue=el('delivery-cue');
  let lastMap=-Infinity;
  function drawMap(now){
    if(nav.hidden||now-lastMap<90)return;
    lastMap=now;
    const p=car.root.position,goal=stopById.get(trip.order.to);
    const angle=car.root.rotation.y,aircraft=trip.vehicle==='helicopter';
    const route=deliveryRoute(p,goal,angle,aircraft);
    const scale=Math.max(.85,Math.min(2.5,115/Math.max(1,route.remaining)));
    const line=route.points.map(({x,z})=>localMapPoint(x,z,p,angle,scale,0));
    drawStreets(ctx,p,angle,scale,line);
    drawDeliveryLine(ctx,line,route.offRoad);
    const meters=Math.round(route.remaining);
    cue.textContent=route.cue;
    el('route-left').textContent='剩余 '+meters+' 米';
    const total=aircraft?Math.hypot(goal.x-pickup.x,goal.z-pickup.z):goal.length;
    el('route-progress').value=Math.max(0,1-meters/total);
    ctx.save();ctx.translate(150,150);
    ctx.fillStyle='#173d35';ctx.font='bold 23px system-ui';ctx.fillText('北',129*Math.sin(angle)-12,-129*Math.cos(angle)+8);
    ctx.lineWidth=4;ctx.strokeStyle='#173d35';
    const [dx,dz]=line.at(-1);
    if(Math.hypot(dx,dz)<140){
      ctx.fillStyle='#ffcc55';ctx.beginPath();ctx.arc(dx,dz,12,0,2*Math.PI);ctx.fill();ctx.stroke();
    }
    ctx.fillStyle='white';ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(14,15);ctx.lineTo(0,9);ctx.lineTo(-14,15);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  }
  el('flavours').replaceChildren(...flavourSources.map(([label,names])=>{
    const line=document.createElement('div');
    line.append(text('b',label),text('span',names.join('、')));
    return line;
  }));
  function showOrders(){
    const count=Math.min(dailyGoal,wallet.routes.length);
    el('daily-count').textContent=count+' / '+dailyGoal;
    el('daily-hint').textContent=count===dailyGoal?'已领取 '+format(dailyReward)+' 金币 · 明日再来':
      '送达四个不同地点，额外 +'+format(dailyReward)+' 金币';
    const job=stopById.get(offer.to);
    el('delivery-range').textContent=job.nearby?'切换到长途单':'切换到附近短单';
    const row=document.createElement('button');
    const name=text('b',offer.cargo+'油糕');
    const price=text('strong','+'+format(job.pay+wallet.bonus)+' 金币');
    const route=text('span',pickup.name+' → '+job.name);
    const limit=text('small',vehicleById.get(wallet.active).name+' · '+job.length+' 米 · '+job.seconds+' 秒');
    row.append(name,price,route,limit,text('em','接单出发 ›'));
    row.onclick=()=>{orders.close();reset();send({order:offer.id});};
    el('jobs').replaceChildren(row);
  }
  el('orders-close').onclick=()=>orders.close();
  function requestOrder(nearby){
    const range=el('delivery-range'),reroll=el('reroll');
    range.disabled=reroll.disabled=true;
    send({orders:nearby?'nearby':true});
    setTimeout(()=>range.disabled=reroll.disabled=false,650);
  }
  el('reroll').onclick=()=>requestOrder(stopById.get(offer?.to)?.nearby);
  el('delivery-range').onclick=()=>requestOrder(!stopById.get(offer.to).nearby);
  taxi.onclick=()=>{
    reset();
    if(trip?.status==='driving'){send({taxi:false});return;}
    if(offer){showOrders();orders.showModal();}
    else el('reroll').onclick();
  };
  // The drop-off covers both lanes. No manual parking or extra tap is needed.
  const drop=new T.Group();
  const gold=new T.MeshBasicMaterial({color:0xffc14c,transparent:true,opacity:.85});
  const ring=new T.Mesh(new T.RingGeometry(radius-.35,radius,64),gold);
  ring.rotation.x=-Math.PI/2;
  const pin=new T.Mesh(new T.ConeGeometry(.48,.85,5),gold);
  pin.rotation.x=Math.PI;pin.position.y=3.4;drop.add(ring,pin);

  let rider,feedback;
  let roadHint='';
  function roadInfo(frame){
    if(trip?.status!=='roaming'||trip.health!==100)return;
    const [x,,z,a]=trip.pose;
    const dx=-Math.sin(a),dz=-Math.cos(a);
    let best=24**2,hint='';
    // Context belongs in the existing driving HUD. Never add 3D street labels.
    for(const row of frame.rows){
      const activity=row[7];
      if(!activity)continue;
      const u=row[2]/100-x,v=row[3]/100-z,d=u*u+v*v;
      if(d>best||u*dx+v*dz<0||Math.abs(u*dz-v*dx)>7)continue;
      best=d;
      hint=activity==='接送'?'前方家长接送孩子':activity==='公交'?'公交车停靠':
        activity==='配送'?'配送三轮临停':'出租车靠边停靠';
    }
    if(frame.events.some(e=>(x-e.x)**2+(z-e.z)**2<32**2))hint='附近有碰撞，请减速';
    if(nearDealer(trip.pose))hint='平遥中学 · 东南门';
    if(roadHint!==hint)el('trip-info').textContent=hint||'自由驾驶';
    roadHint=hint;
  }
  function detachCar(){
    roadHint='';
    feedback?.dispose();feedback=null;
    if(rider){car.setRiderMounted(false);rider.dispose();rider=null;}
    car?.root.removeFromParent();car=null;
  }
  function park(){
    setView(false);flight.hidden=true;offer=null;trip=null;nav.hidden=true;drop.removeFromParent();detachCar();player.root.visible=true;
    el('visit').hidden=el('ride').hidden=el('closet').hidden=el('jump').hidden=false;meter.hidden=true;
    el('dismount').hidden=true;taxi.textContent='限时送货';
  }
  function receive(data){
    if(data.id||'home' in data)home=data.home;
    if(data.relocate){
      home=data.relocate.home;
      reset();park();market.close();orders.close();dealer.close();pending=false;confirming=null;
      return;
    }
    if(data.catalog)items=data.catalog;
    if(data.wallet){
      wallet=data.wallet;

      if(!data.receipt||data.receipt.delta<0)pending=false;
      render();
    }
    if(data.shop){
      if(!dealer.open){shop.show(wallet);dealer.showModal();dealer.scrollTop=0;}
      else vehicleResult.textContent='已换乘'+vehicleById.get(wallet.active).name;
    }
    if(data.offer){
      offer=data.offer;showOrders();
      if(!orders.open){orders.showModal();orders.scrollTop=0;}
    }
    if(data.error||data.receipt){
      const msg=data.error??(data.receipt.reason+' '+signed(data.receipt.delta)+' 金币');
      if(data.error){pending=false;render();}
      if(dealer.open)vehicleResult.textContent=msg;else if(market.open)result.textContent=msg;else notify(msg);
    }
    if(!('trip' in data))return;
    if(!data.trip){
      reset();park();
      if(data.dismount){
        const [x,,z,a]=data.dismount;
        if(player.teleport([x,0,z],[x-Math.sin(a),0,z-Math.cos(a)],true)){if(!data.raceReturn)notify('已下车');return;}
      }
      spawn();notify('已下车，回到平遥二中');return;
    }
    const incoming=data.trip,roaming=incoming.status==='roaming';
    const first=!trip||trip.vehicle!==incoming.vehicle||trip.streetPaint!==incoming.streetPaint||data.shop||trip.order?.id!==incoming.order?.id||trip.race!==incoming.race;
    const destination=roaming?null:stopById.get(incoming.order.to);
    if(first&&cockpit)setView(false);
    const newHit=Number.isFinite(incoming.impact?.at)&&trip&&incoming.impact.at!==trip.impact?.at;
    trip=incoming;
    const aircraft=trip.vehicle==='helicopter';
    // On slow WebGL devices a frame can take longer than the server's
    // input timeout. Sample held controls on motion replies as well. Never
    // repeat automatic steering without a new render-side follow decision.
    if(!first&&!aircraft&&trip.health>0&&!document.hidden&&!controls.following&&
      (roaming||trip.status==='driving')&&performance.now()-sent>220)sendControls(false);
    const [x,y,z,angle]=trip.pose;
    target.set(x,aircraft?y:ground(x,z),z);
    if(first){
      offer=null;lastMap=-Infinity;nav.hidden=roaming;
      if(destination){
        drop.position.set(destination.x,ground(destination.x,destination.z)+.12,destination.z);scene.add(drop);
      }else drop.removeFromParent();
      reset();lastInput='';detachCar();car=vehicleModel(trip.vehicle,trip.race?0:trip.streetPaint??wallet.paints?.[trip.vehicle]);
      if(isBike(trip.vehicle)){
        rider=bikeRider();
        car.setRiderMounted(true,rider);
      }
      scene.add(car.root);
      if(!aircraft)feedback=roadFeedback(car,trip.vehicle);
      player.root.visible=false;car.root.position.copy(target);car.root.rotation.y=angle;
      el('ride').hidden=el('closet').hidden=el('jump').hidden=el('tip').hidden=true;
      flight.hidden=!aircraft;
      meter.hidden=false;
      if(aircraft&&!data.shop)notify(touch?'按住＋上升，摇杆控制方向，－下降':'空格上升 · Q 下降 · WASD 飞行 · C 切换视角');
      else if(!data.shop&&!trip.race&&trip.health!==0)notify(touch?'上推加速，下拉倒车，左右转向':'W 加速 · S 刹车 / 倒车 · A / D 转向');
    }
    el('dismount').textContent=aircraft?'离机':'下车';
    if(newHit)notify('碰撞 · 耐久 −'+trip.impact.loss+'% · '+condition(trip.health));
    if(trip.race){
      el('dismount').hidden=el('visit').hidden=meter.hidden=true;
      return;
    }
    el('dismount').hidden=el('visit').hidden=trip.status==='driving';
    cue.hidden=trip.status!=='driving';
    el('route-left').hidden=trip.status!=='driving';
    el('route-progress').hidden=roaming;
    const durability=aircraft?'':' · 耐久 '+(trip.health??100)+'%';
    if(trip.health===0){
      el('destination').textContent='载具报废';
      el('remaining').textContent='耐久 0%';
      el('trip-info').textContent='下车→互动→我的载具，免费重召';
      meter.classList.add('urgent');taxi.textContent='限时送货';
      return;
    }
    const height=aircraft?(trip.airborne?'高度 '+Math.round(trip.altitude)+' 米':touch?'按住＋起飞':'空格起飞 · Q 下降'):'';
    if(roaming){
      taxi.textContent='限时送货';meter.classList.remove('urgent');
      el('destination').textContent=(trip.streetPaint!==undefined?'临时 · ':'')+vehicleById.get(trip.vehicle).name+durability;
      el('remaining').textContent=Math.round(Math.abs(trip.speed)*3.6)+' km/h';
      el('trip-info').textContent=aircraft?height+(touch?'':' · C 切换视角'):nearDealer(trip.pose)?'平遥中学 · 东南门':roadHint||'自由驾驶';
      if(trip.health<100)el('trip-info').textContent=condition(trip.health);
      return;
    }
    const active=trip.status==='driving',late=trip.status==='expired';
    if(!active){drop.removeFromParent();nav.hidden=true;}
    taxi.textContent=active?'取消订单':'继续接单';
    el('destination').textContent=active?'送往'+destination.name:late?'配送超时，未结算':'已送达'+destination.name;
    el('remaining').textContent=active?trip.seconds+' 秒':late?'超时':'签收';
    meter.classList.toggle('urgent',late||(active&&trip.seconds<=5));
    el('trip-info').textContent=active?trip.order.cargo+' · '+Math.round(trip.speed*3.6)+' km/h':
      late?'点「继续接单」再试一次':trip.order.cargo+' · 收入 +'+format(data.receipt.delta)+' 金币';
    if(aircraft&&active)el('trip-info').textContent+=' · '+height;
    if(active&&!aircraft)el('trip-info').textContent+=durability;
    if(!active)el('route-progress').value=late?0:1;
  }
  function sendControls(aircraft){
    const now=performance.now();
    const held=(key,arrow)=>Number(controls.has(key)||controls.has(arrow));
    const pedal=held('KeyS','ArrowDown')?-1:held('KeyW','ArrowUp');
    const steer=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft');
    const drive=[pedal,steer];
    if(aircraft)drive.push(Number(controls.has('Space'))-Number(controls.has('KeyQ')));
    const input=drive.join(',');
    if(now-sent>220||(input!==lastInput&&now-sent>55)){
      send({drive});lastInput=input;sent=now;
    }
    return pedal;
  }
  function step(dt,now,climate={},seconds=now/1000){
    if(!trip)return;
    const aircraft=trip.vehicle==='helicopter';
    const pedal=trip.health===0?0:sendControls(aircraft);
    const {root}=car;
    root.position.lerp(target,1-Math.exp(-dt*16));
    const delta=trip.pose[3]-root.rotation.y;
    root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*16));
    if(aircraft){
      root.rotation.order='YXZ';
      root.rotation.x=T.MathUtils.damp(root.rotation.x,trip.pitch,12,dt);
      root.rotation.z=T.MathUtils.damp(root.rotation.z,trip.roll,12,dt);
    }
    drawMap(now);
    player.root.position.copy(root.position);
    car.update(trip.speed,-trip.steer*.28,trip.braking??pedal<0,dt,climate.lights);
    feedback?.update(dt,trip,climate,seconds);
    const a=root.rotation.y,x=Math.sin(a),z=Math.cos(a),p=root.position;
    if(aircraft){
      if(cockpit){
        camera.position.copy(car.eye).applyQuaternion(root.quaternion).add(p);
        camera.rotation.set(root.rotation.x-.08,a,0,'YXZ');
      }else{
        const rise=Math.min(9,trip.altitude*.35);
        camera.position.set(p.x+12*x,p.y+6+rise,p.z+12*z);
        camera.lookAt(p.x-3*x,p.y+.75-rise*.5,p.z-3*z);
      }
      return;
    }
    const follow=isBike(trip.vehicle)&&trip.vehicle!=='trike'?5:7;
    camera.position.set(p.x+follow*x,p.y+(follow===5?2.7:3.5),p.z+follow*z);
    camera.lookAt(p.x-4*x,p.y+.75,p.z-4*z);
  }
  function dispose(){
    view.onclick=el('delivery-range').onclick=null;
    dealer.onclose=null;shop.dispose();
    ring.geometry.dispose();pin.geometry.dispose();gold.dispose();
    for(const id of ['wallet','taxi','market-close','orders-close','reroll','visit','ride','dealer-close','go-ride'])el(id).onclick=null;
    el('jobs').replaceChildren();
  }
  return {receive,step,dispose,roadInfo,get vehicle(){return trip?.vehicle;},get cockpit(){return cockpit;},
    get garage(){return wallet?.vehicles??[];},get trip(){return trip;},get root(){return car?.root;},
    get goal(){return trip?.status==='driving'?{...stopById.get(trip.order.to),aircraft:trip.vehicle==='helicopter'}:null;},get driving(){return !!trip;},clear(){reset();park();market.close();orders.close();dealer.close();pending=false;}};
}
