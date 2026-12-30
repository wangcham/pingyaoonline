import {vehicleById} from './fleet.js';
import {createSeatedAvatar} from './seated-avatar.js';
import {costume} from './costume.js';

const meters=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const manual=['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyQ'];

export function followCompanion({peers,controls,player,business,notify}){
  let id,stuck=0,previous,heading,offset=0,besidePoint;
  const trail=[],keys=new Set();
  function stop(){
    id=previous=heading=null;offset=stuck=0;trail.length=0;keys.clear();
  }
  function start(target,beside=false){
    stop();id=target;
    if(!beside)return;
    const peer=peers.get(id);
    if(!peer)return stop();
    // Pick the nearer side once. Re-evaluating during a turn makes two
    // walkers cross paths whenever their projected positions swap.
    const p=player.root.position,q=peer.target;
    const side=(p.x-q.x)*Math.cos(peer.angle)-(p.z-q.z)*Math.sin(peer.angle);
    offset=side<0?-1.15:1.15;
    besidePoint??=q.clone();
  }
  function steer(dt,paused){
    const accelerating=keys.has('KeyW');
    keys.clear();
    if(!id)return;
    const peer=peers.get(id),t=business.trip;
    if(!peer||manual.some(key=>controls.has(key))||t&&(t.status!=='roaming'||t.health===0||t.race)){
      stop();return;
    }
    if(paused)return;
    if(offset&&(t||peer.driving||peer.driver)){stop();return;}
    const p=player.root.position,q=offset?besidePoint.copy(peer.target):peer.target;
    if(offset){
      q.x+=Math.cos(peer.angle)*offset;q.z-=Math.sin(peer.angle)*offset;
    }
    const air=t?.vehicle==='helicopter';
    if(air&&!t.airborne){stop();return;}
    const leader=vehicleById.get(peer.driving),own=vehicleById.get(t?.vehicle);
    const gap=air?12:t?Math.max(5,(own?.front??0)+(leader?.rear??0)+1.2):peer.driving?3:offset?.28:1.85;
    const distance=meters(p,q);
    // A nearby companion beside the car can sit inside its turning circle.
    // Wait for them to move away instead of driving a loop around them.
    const alongside=t&&!air&&distance<7&&
      (p.x-q.x)*Math.sin(t.pose[3])+(p.z-q.z)*Math.cos(t.pose[3])<distance*.5;
    if(distance<=gap||alongside){trail.length=0;stuck=0;previous=heading=null;return;}
    // Follow the sampled path around corners without moving through street geometry.
    if(trail.length&&meters(trail.at(-1),q)>45)trail.length=0;
    if(!trail.length||meters(trail.at(-1),q)>1)trail.push(q.clone());
    // A car needs more than 5 m to turn. Chasing every 1 m sample makes
    // it circle a missed point indefinitely. Look farther ahead at speed
    // and discard points that have already been passed along the trail.
    const speed=Math.max(0,t?.speed??0);
    const look=t?(air?8+speed*.4:5.5+speed*.38):1;
    while(trail.length>1){
      const [a,b]=trail,d=meters(p,a);
      const passed=t&&d<look*2&&(p.x-a.x)*(b.x-a.x)+(p.z-a.z)*(b.z-a.z)>0;
      if(trail.length<=120&&d>=look&&d<=distance+8&&!passed)break;
      trail.shift();
    }
    const aim=trail.length===1?q:trail[0];
    if(!t){
      player.facePoint(aim);keys.add('KeyW');
      if(distance>4)keys.add('ShiftLeft');
    }else{
      const diff=Math.atan2(p.x-aim.x,p.z-aim.z)-t.pose[3];
      const turn=Math.atan2(Math.sin(diff),Math.cos(diff));
      if(Math.abs(turn)>.13)keys.add(turn>0?'KeyA':'KeyD');
      // Allow for delayed position updates and throttle release before
      // coasting at the server's 3 m/s² or the aircraft's damped speed.
      const braking=air?speed*.6:speed*speed/6+speed*.72;
      const reserve=accelerating?0:Math.min(2,speed*.18);
      let bend=false;
      if(!air&&speed>6){
        const dx=-Math.sin(t.pose[3]),dz=-Math.cos(t.pose[3]);
        for(let i=1;i<trail.length;i++){
          const a=trail[i-1],b=trail[i];
          if(meters(p,a)>braking+4)break;
          if((b.x-a.x)*dx+(b.z-a.z)*dz<meters(a,b)*.72){bend=true;break;}
        }
      }
      if(!bend&&distance-gap>braking+reserve&&(!air||Math.abs(turn)<.55)&&
         (Math.abs(turn)<.5||t.speed<4))keys.add('KeyW');
    }
    // A hovering pilot can rotate in place before moving forward.
    if(!previous||meters(previous,p)>.45||air&&Math.cos(t.pose[3]-heading)<.96){
      previous=p.clone();heading=t?.pose[3];stuck=0;
    }
    else if((stuck+=dt)>3){
      stop();notify('前方受阻，已停止跟随，请手动绕行');
    }
  }
  return {get id(){return id;},start,steer,stop,
    input:{has:key=>controls.has(key)||keys.has(key)}};
}

// Attach only the seated skeleton to the driver's existing model. There is
// exactly one vehicle on the street, even on the passenger's own client.
export function rideView({el,peers,id,business,player,camera,bikeRider,reset,onCorrection,notify}){
  const models=new Map(),hud=el('hud');
  let seat;
  function set(next,dismount){
    const wasHelicopter=seat?.vehicle==='helicopter';
    seat=next;reset();
    if(el('social').open)el('social').close();
    hud.classList.toggle('passenger',!!seat);
    player.root.visible=!seat;
    el('dismount').hidden=!seat;
    if(seat){
      if(el('intro').classList.contains('editing'))el('cancel').click();
      el('orders').close();el('dealer').close();el('tip').hidden=true;
      player.root.visible=false;
      el('dismount').textContent=seat.vehicle==='helicopter'?'离机':'下车';
      player.root.position.fromArray(seat.pose);
      const driver=peers.get(seat.driver);
      if(driver)driver.target.copy(player.root.position);
      notify(seat.vehicle==='helicopter'?'已登机，降落后可离机':'已上车，点击右上角可下车');
    }else if(dismount){onCorrection(dismount);notify(wasHelicopter?'已离机':'已下车');}
  }
  function remove(key){
    const avatar=models.get(key);
    if(!avatar)return;
    avatar.root.removeFromParent();avatar.dispose();models.delete(key);
  }
  function update(){
    const used=new Set();
    function attach(key,driver,index,peer){
      const host=peers.get(driver);
      const car=driver===id()?business.root:host?.rig?.root;
      const vehicle=driver===id()?business.vehicle:host?.driving;
      if(!car||!vehicle)return;
      used.add(key);
      let rider=models.get(key);
      if(!rider||rider.root.parent!==car||rider.index!==index||rider.peer!==peer){
        remove(key);
        rider=peer?createSeatedAvatar(peer.asset,peer.kind?'naiwa':'traveller'):bikeRider();
        if(peer)costume(peer.asset,rider.root,peer.outfit,peer.face,peer.bottom,peer.kind,peer.gender);
        rider.passenger(vehicle,index);car.add(rider.root);
        rider.index=index;rider.peer=peer;models.set(key,rider);
      }
      if(peer){
        peer.carrier=car;peer.carrierType=vehicle;
      }else{
        const p=car.position,a=car.rotation.y,x=Math.sin(a),z=Math.cos(a);
        const air=vehicle==='helicopter',behind=air?13:vehicle==='ebike'?5:7;
        player.root.position.copy(p);
        const side=air?3:1.9;
        camera.position.set(p.x+behind*x+side*z,p.y+(air?6:2.9),p.z+behind*z-side*x);
        camera.lookAt(p.x-.75*x,p.y+.98,p.z-.75*z);
      }
    }
    if(seat)attach(id(),seat.driver,seat.index);
    for(const peer of peers.values()){
      peer.carrier=null;
      if(peer.driver)attach(peer.id,peer.driver,peer.seat,peer);
    }
    for(const key of models.keys())if(!used.has(key))remove(key);
  }
  return {set,update,get seat(){return seat;},clear(){
    if(seat)set(null);
    for(const key of models.keys())remove(key);
  }};
}
