import {createHelicopter} from './helicopter.js';
import {vehicles,vehicleById,dealership} from './fleet.js';
import {createElectricBicycle} from './electric-bicycle.js';
import * as T from 'three';
import {createCarModel} from './car-models.js';
import {citySurfaceRoads} from './city-extension.js';
import {pickup,stopById,radius,dailyReward,dailyGoal,flavourSources} from './street-games.js';

const models=new Map();
export function vehicleModel(id){
  if(!models.has(id)){
    const model=id==='helicopter'?createHelicopter():id==='sedan'?createCarModel('sedan'):
      createElectricBicycle({cargo:id==='trike',paint:id==='trike'?0x23658a:0x81c0ac});
    model.setRiderMounted?.(true);
    models.set(id,model);
  }
  return models.get(id);
}

function dealerSign(){
  const root=new T.Group(),box=new T.BoxGeometry(),plane=new T.PlaneGeometry();
  root.position.set(dealership.x,0,dealership.z);root.rotation.y=dealership.angle;
  const paints=new Map(),labels=[];
  function block(x,y,z,w,h,d,color){
    if(!paints.has(color))paints.set(color,new T.MeshLambertMaterial({color}));
    const part=new T.Mesh(box,paints.get(color));
    part.position.set(x,y,z);part.scale.set(w,h,d);root.add(part);
  }
  function board(x,y,z,w,h,title,bg,ink){
    const canvas=document.createElement('canvas');
    canvas.width=Math.round(w*120);canvas.height=Math.round(h*120);
    const ctx=canvas.getContext('2d');
    ctx.fillStyle=bg;ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.font='bold '+Math.floor(.72*canvas.height)+'px serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=ink;
    ctx.fillText(title,canvas.width/2,canvas.height*.53,canvas.width*.93);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    const material=new T.MeshBasicMaterial({map});labels.push(material);
    const sign=new T.Mesh(plane,material);
    sign.position.set(x,y,z);sign.scale.set(w,h,1);root.add(sign);
  }
  const cream=0xfff3da,jade=0x184b43,wood=0x933e29;
  block(0,.03,-11,7.8,.08,40,0x686765);
  for(let i=0;i<7;i++)block(0,.075,7-i*6,.1,.005,2.8,0xffd171);
  for(const side of [-1,1]){
    block(side*3.7,.075,-11,.13,.005,40,cream);
    block(side*6.5,.03,-12,5.2,.08,6,0xd9c5a3);
  }
  for(const side of [-1,1]){
    const x=side*6.5;
    block(side*18,1.12,-19,20,2.24,.65,cream);
    block(side*18,2.26,-19,20,.15,.85,0x474c49);
    block(x,1.8,-17,5,3.6,4,cream);
    block(x,.41,-14.98,5,.82,.12,wood);
    block(x,1.88,-14.96,4.45,1.75,.12,0x447179);
    for(const dx of [-2.22,-.74,.74,2.22])block(x+dx,1.88,-14.85,.12,1.94,.13,jade);
    block(x,1,-14.83,4.7,.17,.42,cream);
    block(x,3.68,-17,5.5,.28,5.1,jade);
    board(x,3.11,-14.84,4.7,.8,side<0?'平 中 车 行':'购 车 · 换 乘','#17483b','#ffdf99');
    block(4.45*side,2.8,-18.9,.9,5.6,1.05,wood);
    block(4.45*side,5.7,-18.9,1.25,.24,1.5,jade);
  }
  block(0,4.76,-19,9,1.26,1,cream);
  block(0,5.48,-19,10.6,.2,1.7,jade);
  board(0,4.76,-18.48,7.8,1.21,'山 西 省 平 遥 中 学','#fff4df','#9a261c');
  return {root,dispose(){
    root.removeFromParent();box.dispose();plane.dispose();
    for(const m of paints.values())m.dispose();
    for(const m of labels){m.map.dispose();m.dispose();}
  }};
}
export function garage({el,scene,camera,player,ground,controls,reset,spawn,notify,send,touch}){
  const market=el('market'),result=el('result'),taxi=el('taxi'),meter=el('meter');
  const orders=el('orders'),format=n=>n.toLocaleString('zh-CN');
  let wallet,items,trip,car,offer,tab='学校',confirming,pending,lastInput='',sent=0;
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
  const dealer=el('dealer'),sign=dealerSign(),vehicleResult=el('vehicle-result');
  let purchasing=null;
  scene.add(sign.root);
  function renderVehicles(){
    const current=vehicleById.get(wallet.active);
    el('ride').textContent=wallet.active==='helicopter'?'开直升机':wallet.active==='ebike'?'骑电驴':wallet.active==='trike'?'骑三轮':'开轿车';
    el('garage-balance').textContent='可用金币  '+format(wallet.coins);
    el('go-ride').textContent='驾驶'+current.name+'出发';
    el('vehicles').replaceChildren(...vehicles.map(v=>{
      const owned=wallet.vehicles.includes(v.id),active=v.id===current.id;
      const row=document.createElement('div'),title=text('b',v.name);
      title.append(text('small',Math.round(v.speed*3.6)+' km/h · '+(!v.price?'初始赠送':owned?'已购入':v.price/10000+' 万金币')));
      const short=v.price-wallet.coins;
      const action=text('button',active?'使用中':owned?'换乘':short>0?'差 '+format(short):purchasing===v.id?'确认购买':'购买');
      action.disabled=active||(!owned&&short>0);
      action.onclick=()=>{
        if(!owned&&purchasing!==v.id){
          purchasing=v.id;vehicleResult.textContent='花 '+format(v.price)+' 金币购买'+v.name+'并换乘？';
          renderVehicles();return;
        }
        action.disabled=true;purchasing=null;
        send(owned?{equip:v.id}:{purchaseVehicle:v.id});
      };
      row.append(title,action);return row;
    }));
  }
  el('visit').onclick=()=>{reset();purchasing=null;vehicleResult.textContent='';send({visit:true});};
  el('ride').onclick=()=>{reset();send({ride:true});};
  el('go-ride').onclick=el('dealer-close').onclick=()=>dealer.close();
  dealer.onclose=reset;
  function render(){
    renderVehicles();
    el('wallet').textContent='资产 · '+format(wallet.coins)+' 金';
    el('coins').textContent=format(wallet.coins);
    el('income').textContent='持有 '+wallet.assets.length+' 项 · 每单 +'+format(wallet.bonus);
    el('tabs').replaceChildren(...['学校','店铺','地标','我的','账本'].map(name=>{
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
      title.append(text('small',item.price/10000+' 万金币 · 每单 +'+format(item.bonus)));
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
  let lastMap=-Infinity;
  function drawMap(now){
    if(nav.hidden||now-lastMap<90)return;
    lastMap=now;
    const p=car.root.position,goal=stopById.get(trip.order.to);
    const scale=Math.max(.18,Math.min(2.5,114/Math.max(1,trip.left)));
    const X=x=>150+(x-p.x)*scale,Y=z=>150+(z-p.z)*scale;
    ctx.fillStyle='#183c35';ctx.fillRect(0,0,300,300);
    ctx.strokeStyle='#64857b';ctx.lineWidth=Math.max(6,scale*7);ctx.lineCap='round';ctx.beginPath();
    for(const [,,,line] of citySurfaceRoads)for(let i=1;i<line.length;i++){
      const a=X(line[i-1][0]),b=Y(line[i-1][1]),c=X(line[i][0]),d=Y(line[i][1]);
      if(Math.max(a,c)<0||Math.min(a,c)>300||Math.max(b,d)<0||Math.min(b,d)>300)continue;
      ctx.moveTo(a,b);ctx.lineTo(c,d);
    }
    ctx.stroke();
    ctx.fillStyle='#fff';ctx.font='bold 23px system-ui';ctx.fillText('北',137,30);
    const dx=X(goal.x)-150,dz=Y(goal.z)-150,k=Math.min(1,124/Math.hypot(dx,dz));
    ctx.fillStyle='#ffcc55';ctx.beginPath();ctx.arc(150+dx*k,150+dz*k,12,0,2*Math.PI);ctx.fill();
    ctx.save();ctx.translate(150,150);ctx.rotate(-car.root.rotation.y);
    ctx.fillStyle='white';ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(14,15);ctx.lineTo(0,9);ctx.lineTo(-14,15);ctx.closePath();ctx.fill();ctx.restore();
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
  el('reroll').onclick=()=>{
    el('reroll').disabled=true;
    send({orders:true});
    setTimeout(()=>el('reroll').disabled=false,650);
  };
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

  function park(){
    setView(false);flight.hidden=true;offer=null;trip=null;nav.hidden=true;drop.removeFromParent();car?.root.removeFromParent();player.root.visible=true;
    el('visit').hidden=el('ride').hidden=el('closet').hidden=el('jump').hidden=false;meter.hidden=true;
    el('home').textContent='回二中';taxi.textContent='限时送货';
  }
  function receive(data){
    if(data.catalog)items=data.catalog;
    if(data.wallet){
      wallet=data.wallet;

      if(!data.receipt||data.receipt.delta<0)pending=false;
      render();
    }
    if(data.shop){
      renderVehicles();
      if(!dealer.open)dealer.showModal();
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
        if(player.teleport([x,0,z],[x-Math.sin(a),0,z-Math.cos(a)],true)){notify('已下车');return;}
      }
      spawn();notify('已下车，回到平遥二中');return;
    }
    const incoming=data.trip,roaming=incoming.status==='roaming';
    const first=!trip||trip.vehicle!==incoming.vehicle||data.shop||trip.order?.id!==incoming.order?.id;
    const destination=roaming?null:stopById.get(incoming.order.to);
    if(first&&cockpit)setView(false);
    trip=incoming;
    const aircraft=trip.vehicle==='helicopter';
    const [x,y,z,angle]=trip.pose;
    target.set(x,aircraft?y:ground(x,z),z);
    if(first){
      offer=null;lastMap=-Infinity;nav.hidden=roaming;
      if(destination){
        drop.position.set(destination.x,ground(destination.x,destination.z)+.12,destination.z);scene.add(drop);
      }else drop.removeFromParent();
      reset();lastInput='';car?.root.removeFromParent();car=vehicleModel(trip.vehicle);scene.add(car.root);
      player.root.visible=false;car.root.position.copy(target);car.root.rotation.y=angle;
      el('ride').hidden=el('closet').hidden=el('jump').hidden=el('tip').hidden=true;
      flight.hidden=!aircraft;
      el('home').textContent=aircraft?(roaming?'离机':'回二中'):'下车';meter.hidden=false;
      if(aircraft&&!data.shop)notify(touch?'按住＋上升，摇杆控制方向，－下降':'空格上升 · Q 下降 · WASD 飞行 · C 切换视角');
      else if(!data.shop)notify(touch?'上推加速，下拉倒车，左右转向':'W 加速 · S 刹车 / 倒车 · A / D 转向');
    }
    el('visit').hidden=trip.status==='driving';
    el('route-progress').hidden=roaming;
    const height=aircraft?(trip.airborne?'高度 '+Math.round(trip.altitude)+' 米':touch?'按住＋起飞':'空格起飞 · Q 下降'):'';
    if(roaming){
      taxi.textContent='限时送货';meter.classList.remove('urgent');
      el('destination').textContent=vehicleById.get(trip.vehicle).name;
      el('remaining').textContent=Math.round(Math.abs(trip.speed)*3.6)+' km/h';
      el('trip-info').textContent=aircraft?height+(touch?'':' · C 切换视角'):Math.hypot(x-dealership.x,z-dealership.z)<18?'平遥中学东南门 · 平中车行':'自由驾驶';
      return;
    }
    const active=trip.status==='driving',late=trip.status==='expired';
    if(!active){drop.removeFromParent();nav.hidden=true;}
    taxi.textContent=active?'取消订单':'继续接单';
    el('destination').textContent=active?'送往'+destination.name:late?'配送超时，未结算':'已送达'+destination.name;
    el('remaining').textContent=active?trip.seconds+' 秒':late?'超时':'签收';
    meter.classList.toggle('urgent',late||(active&&trip.seconds<=5));
    el('trip-info').textContent=active?trip.order.cargo+' · '+trip.left+' 米 · '+Math.round(trip.speed*3.6)+' km/h':
      late?'点「继续接单」再试一次':trip.order.cargo+' · 收入 +'+format(data.receipt.delta)+' 金币';
    if(aircraft&&active)el('trip-info').textContent+=' · '+height;
    el('route-progress').value=Math.max(0,1-trip.left/destination.length);
  }
  function step(dt,now){
    if(!trip)return;
    const held=(key,arrow)=>Number(controls.has(key)||controls.has(arrow));
    const pedal=held('KeyS','ArrowDown')?-1:held('KeyW','ArrowUp');
    const steer=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft');
    const aircraft=trip.vehicle==='helicopter';
    const drive=[pedal,steer];
    if(aircraft)drive.push(Number(controls.has('Space'))-Number(controls.has('KeyQ')));
    const input=drive.join(',');
    if(now-sent>220||(input!==lastInput&&now-sent>55)){
      send({drive});lastInput=input;sent=now;
    }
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
    car.update(trip.speed,-trip.steer*.28,pedal<0||!['roaming','driving'].includes(trip.status),dt,false);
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
    const follow=trip.vehicle==='ebike'?5:7;
    camera.position.set(p.x+follow*x,p.y+(follow===5?2.7:3.5),p.z+follow*z);
    camera.lookAt(p.x-4*x,p.y+.75,p.z-4*z);
  }
  function dispose(){
    sign.dispose();view.onclick=null;
    dealer.onclose=null;el('vehicles').replaceChildren();
    ring.geometry.dispose();pin.geometry.dispose();gold.dispose();
    for(const id of ['wallet','taxi','market-close','orders-close','reroll','visit','ride','dealer-close','go-ride'])el(id).onclick=null;
    el('jobs').replaceChildren();
  }
  return {receive,step,dispose,get goal(){return trip?.order?stopById.get(trip.order.to):null;},get driving(){return !!trip;},clear(){reset();park();market.close();orders.close();dealer.close();pending=false;}};
}
