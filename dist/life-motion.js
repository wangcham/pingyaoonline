import * as T from 'three';
import {pedestrianGestures} from './street-character.js';
import {durations,findSupport} from './life-actions.js';

const phoneShape=new T.BoxGeometry(.09,.168,.018);
const screenShape=new T.BoxGeometry(.078,.143,.019);
const fabric=new T.ConeGeometry(.76,.26,12,1,true);
const shaft=new T.CylinderGeometry(.011,.011,1.14,6);
const dark=new T.MeshStandardMaterial({color:0x29363e});
const glass=new T.MeshStandardMaterial({color:0x81bfc8,emissive:0x20363d});
const cloth=new T.MeshStandardMaterial({color:0x277d82,side:T.DoubleSide,roughness:.84});
function accessory(shape,material,parent){
  const mesh=new T.Mesh(shape,material);
  mesh.userData.vehiclePart=true;
  parent.add(mesh);
  return mesh;
}

// Local and remote skeletons use the same overlay. Restore before the mixer
// because Three can skip unchanged animation tracks on the next frame.
export function lifeOverlay(root){
  const gestures=pedestrianGestures(root);
  const bone=name=>root.getObjectByName(name);
  const hips=bone('Hips'),spine=bone('Spine'),head=bone('Head');
  const small=!!bone('WristR');
  const limbs=['L','R'].map(s=>['Hip','Knee','Foot','Shoulder','Elbow'].map(n=>bone(n+s)));
  const joints=[hips,spine,head,...limbs.flat()];
  const quats=joints.map(o=>o.quaternion.clone()),origin=new T.Vector3();
  const down=new T.Vector3(0,-1,0),dir=new T.Vector3(),q=new T.Quaternion(),angles=new T.Euler();
  const hand=new T.Vector3();
  let phone,umbrella,canopy,posed=false,weight=0,open=0,pose='',lastAge=0,seat=0,shift=0,floorOffset=0;
  function restore(){
    if(!posed)return;
    gestures.restore();
    joints.forEach((o,i)=>o.quaternion.copy(quats[i]));
    hips.position.copy(origin);
    posed=false;
  }
  function rotate(joint,x,y=0,z=0,w=weight){
    joint.quaternion.slerp(q.setFromEuler(angles.set(x,y,z)),w);
  }
  function arm(side,x,y,z,a,b,c,w=weight){
    const [,,,shoulder,elbow]=limbs[side];
    q.setFromUnitVectors(down,dir.set(x,y,z).normalize());
    shoulder.quaternion.slerp(q,w);
    dir.set(a,b,c).normalize().applyQuaternion(q.invert());
    elbow.quaternion.slerp(q.setFromUnitVectors(down,dir),w);
  }
  function grip(side,prop){
    const elbow=limbs[side][4];
    elbow.localToWorld(hand.set(0,small?-.29:-.24,0));
    prop.position.copy(root.worldToLocal(hand));
  }
  function apply(dt,[name,shade,height,back,floor=0],age,board=0){
    if(phone)phone.visible=false;
    if(name!==pose){
      weight=Math.max(0,weight-dt*5);
      if(!weight)pose=name;
    }
    if(name===pose){
      // Keep the previous seat's pavement offset until its pose fades out.
      lastAge=age;seat=height/100;shift=back/100;floorOffset=floor/100;
      weight=pose?Math.min(1,weight+dt*4):0;
    }
    const free=!pose||['wave','point','call','phone','talk','look'].includes(pose);
    open=T.MathUtils.clamp(open+(shade&&free?1:-1)*dt*3,0,1);
    if(umbrella)umbrella.visible=open>0;
    if(!weight&&!open&&!board)return;
    posed=true;
    joints.forEach((o,i)=>quats[i].copy(o.quaternion));
    origin.copy(hips.position);
    const cycle=lastAge*2*Math.PI;
    if(['wave','stretch','look','watch','talk'].includes(pose)){
      gestures.apply(pose,Math.min(.999,lastAge/durations[pose]),weight);
    }else if(pose==='sit'||pose==='crouch'){
      const sitting=pose==='sit';
      const [hip,knee,foot]=limbs[0],a=knee.position.length(),b=foot.position.length();
      // The pear-shaped skin extends 17.7 cm below the hip joints. On high
      // seats the short lower legs hang freely instead of pulling the torso down.
      const drop=sitting?hip.position.y-seat-(small?.177:.078):a*.94;
      const dz=sitting?Math.min(shift,a+.04):small?.14:.19;
      const dy=sitting?Math.min(a+b-drop,b+.05):a+b-drop;
      const reach=Math.hypot(dy,dz);
      const bend=Math.acos(T.MathUtils.clamp((reach*reach-a*a-b*b)/(2*a*b),-1,1));
      const thigh=Math.atan2(dz,dy)+Math.atan2(b*Math.sin(bend),a+b*Math.cos(bend));
      hips.position.y+=(floorOffset-drop)*weight;
      hips.position.z-=(sitting?shift:dz)*weight;
      for(const [h,k,f] of limbs){
        rotate(h,-thigh);rotate(k,bend);rotate(f,thigh-bend);
      }
      rotate(spine,sitting?.09:.46);
      rotate(head,sitting?.04:-.34);
      for(const side of [0,1])arm(side,side?.09:-.09,-.21,.14,side?-.07:.07,-.08,.24);
    }else if(pose==='lean'){
      hips.position.z-=shift*weight;
      for(const [h,k,f] of limbs){
        const tilt=Math.atan2(shift,k.position.length()+f.position.length());
        rotate(h,-tilt-.1);rotate(k,.2);rotate(f,tilt-.1);
      }
      rotate(spine,-.12);rotate(head,.16,-.22);
    }else if(pose==='point'){
      arm(1,.06,.02,.24,.02,.01,.24);rotate(head,-.035,.09);rotate(spine,0,-.1);
    }else if(['phone','call','photo'].includes(pose)){
      const photo=pose==='photo',call=pose==='call';
      if(call){
        arm(1,.1,-.135,.17,-.1,.25,-.13);
        rotate(head,.04,0,-.15);
      }else{
        arm(1,.01,photo?.055:-.16,.22,-.155,photo?.19:.14,.16);
        if(photo)arm(0,-.01,.055,.22,.155,.19,.16);
        rotate(head,photo?.01:.42,photo?0:.09);
      }
      if(!phone){
        phone=accessory(phoneShape,dark,root);
        accessory(screenShape,glass,phone);
      }
      grip(1,phone);phone.visible=weight>.38;
      phone.rotation.set(call?0:photo?0:-.32,call?1.5:0,photo?Math.PI/2:0);
    }else if(pose==='dance'){
      const sway=Math.sin(cycle*.7);
      rotate(spine,0,.2*sway,.14*sway);
      arm(0,-.24,.09*sway,.05,-.18,.18,.08);
      arm(1,.24,-.09*sway,.05,.18,.18,.08);
    }
    if(board){
      const reach=Math.max(0,Math.sin(age*.95+(board-1)*Math.PI))**4;
      rotate(head,.42+.035*Math.sin(age*2),.14*Math.sin(age),0,1);
      rotate(spine,board===3?.14:.18+reach*.19,0,0,1);
      if(board!==3)arm(1,.03,-.17+.18*reach,.21,-.08,.06+.07*reach,.23,1);
    }
    if(open>0){
      if(!umbrella){
        umbrella=new T.Group();root.add(umbrella);
        const rod=accessory(shaft,dark,umbrella);rod.position.y=.47;
        canopy=accessory(fabric,cloth,umbrella);canopy.position.y=.94;
      }
      arm(0,-.075,-.18,.14,.018,.2,.15,open);
      grip(0,umbrella);
      umbrella.visible=true;
      canopy.scale.set(.08+.92*open,1,.08+.92*open);
      umbrella.rotation.z=(1-open)*.96-open*(small?.28:.19);
    }
  }
  return {restore,apply,get seated(){return pose==='sit';},get lowering(){return posed?origin.y-hips.position.y:0;}};
}

export function lifeController(player,pavement,blocked,notify,random=Math.random){
  const overlays=new WeakMap();
  let name='',shade=false,age=0,idle=0,wait=25+random()*20,support,slow=false,auto=false,inFlight=false;
  let target,model,overlay,shot=false,revision=0;
  const value=()=>[name,shade,support?.height??0,support?.back??0];
  function network(){
    const state=value();
    if(name==='sit'){
      const {x,y,z}=player.root.position;
      const floor=T.MathUtils.clamp(Math.round((pavement(x,z,y)-y)*100),-65,65);
      if(floor)state.push(floor);
    }
    return state;
  }
  function cancel(){
    name='';support=undefined;target=undefined;age=idle=0;auto=false;shot=false;
  }
  function reset(){
    cancel();shade=false;inFlight=false;overlay?.restore();
    overlay?.apply(1,value(),0);
  }
  function play(action,facing){
    if(action==='slow'){slow=!slow;return;}
    if(action==='umbrella'){shade=!shade;if(shade)cancel();return;}
    if(action===''){cancel();shade=false;return;}
    if(action===name&&!durations[name]){cancel();return;}
    if(player.airborne||!Object.hasOwn(durations,action))return;
    let next;
    if(action==='sit'||action==='lean'){
      next=findSupport(player.root,pavement,blocked,action,player.isNaiwa);
      if(!next)return notify(action==='sit'?'请站在长椅或台阶前，留出落脚空间':'请靠近墙面、护栏或停放的车辆');
    }
    cancel();
    revision++;
    name=action;support=next;target=next?.yaw??facing;
  }
  function input(dt,moving,jumping){
    if(moving||jumping){
      idle=0;target=undefined;
      if(name&&name!=='jump'&&!['phone','call','wave','point'].includes(name))cancel();
      // A long descent may outlast the jump clip. Only announce takeoff once.
      if(jumping&&!inFlight){cancel();name='jump';revision++;}
    }
    inFlight=jumping;
    age+=dt;
    if(durations[name]&&age>=durations[name])cancel();
    if(!moving&&!jumping&&!name&&(idle+=dt)>wait){
      // The watch and umbrella both use the left arm.
      play(shade||random()<.5?'look':'watch');auto=true;wait=25+random()*25;
    }
    if(target!==undefined){
      const r=player.root.rotation,d=target-r.y;
      r.y+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-dt*15));
    }
  }
  function apply(root,dt){
    if(model!==root){
      model=root;
      overlay=overlays.get(root);
      if(!overlay){
        overlay=lifeOverlay(root);
        overlays.set(root,overlay);
      }
    }
    overlay.apply(dt,value(),age);
  }
  return {input,play,reset,cancel,apply,value,network,restore:()=>overlay?.restore(),get seated(){return overlay?.seated;},
    takePhoto(){
      if(name!=='photo'||shot||age<.92)return false;
      shot=true;return true;
    },
    activity(){idle=0;if(auto)cancel();},
    get revision(){return revision;},
    get lowering(){return overlay?.lowering??0;},get name(){return name;},get slow(){return slow;},get shade(){return shade;}};
}
