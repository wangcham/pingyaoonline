import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from '../dist/vendor/loaders/GLTFLoader.js';
import {createPavementSampler,createStreetPlayer,createPedestrianRig} from '../dist/street-character.js';
import {lifeController,lifeOverlay} from '../dist/life-motion.js';
import {findSupport,validAction} from '../dist/life-actions.js';
import {sampleScene,lifeStreet} from '../dist/life-street.js';

const flat=()=>0,noWall=()=>false;
{
  const life=lifeController({},flat,noWall,assert.fail,()=>.9);
  const rest=n=>{for(let i=0;i<n;i++)life.input(.1,false,false);};
  rest(220);life.activity();rest(220);
  assert.equal(life.name,'');
  rest(215);
  assert.equal(life.name,'watch');
  life.activity();
  assert.equal(life.name,'');
  life.play('umbrella');rest(480);
  assert.deepEqual(life.value(),['look',true,0,0],'a spontaneous wrist check must not fold a held umbrella');
  life.input(.1,true,false);
  assert.deepEqual(life.value(),['',true,0,0]);
  life.play('phone');rest(520);
  assert.equal(life.name,'phone','manual actions must outlast the idle timer');
  life.play('');
  const airborne=[];
  for(let n=0;n<12;n++){
    life.input(.1,false,true);
    airborne.push(life.name);
  }
  assert.equal(airborne.filter((action,i)=>action==='jump'&&airborne[i-1]!==action).length,1);
  rest(2);life.input(.1,false,true);
  assert.equal(life.name,'jump');
}
const min=new T.Vector3(-20,-20,-20),max=new T.Vector3(20,20,20),camera=new T.PerspectiveCamera();
const scene=new T.Scene(),root=new T.Group();
function block(x,y,z,w,h,d,stair=false){
  const box=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial());
  box.position.set(x,y,z);
  box.userData.walkableStairs=stair;
  scene.add(box);
  return box;
}
const ground=createPavementSampler(scene,flat);
assert.equal(findSupport(root,ground,noWall,'sit'),undefined);
assert.equal(findSupport(root,ground,noWall,'lean'),undefined);
const narrow=block(0,.22,-.53,.13,.44,.54);
ground.invalidate();
assert.equal(findSupport(root,ground,noWall,'sit'),undefined);
narrow.removeFromParent();
const bench=block(0,.41,-.55,2.2,.08,.5);
ground.invalidate();
bench.updateMatrixWorld();
const before=bench.matrixWorld.clone();
const seat=findSupport(root,ground,noWall,'sit');
assert.equal(seat.height,45);
assert.ok(seat.back>=40&&seat.back<=50&&Math.abs(seat.yaw)<.01);
assert.equal(ground.blocked(0,0),false);
assert.deepEqual(bench.matrixWorld.elements,before.elements);
assert.equal(findSupport(root,ground,(x,y,z)=>x>.34,'lean').height,0);
const stair=block(4,.2,-.55,2.5,.4,.5,true);
ground.invalidate();
root.position.x=4;
assert.equal(findSupport(root,ground,noWall,'sit').height,40);
assert.ok(stair.userData.walkableStairs);
const rail=block(6,.97,-.39,2,.09,.13);
root.position.x=6;
ground.invalidate();
assert.ok(findSupport(root,ground,noWall,'lean'));
assert.ok(!findSupport(root,ground,noWall,'sit'));
assert.equal(rail.position.z,-.39);
// A batched or rotated wall can be much taller than a seating probe and
// far wider than the bounding boxes used for small camera obstacles.
const wall=block(12,2,0,18,4,.11);
wall.rotation.y=.61;
ground.invalidate();
for(const side of [-1,1]){
  const yaw=wall.rotation.y+(side===1?0:Math.PI);
  root.position.set(12+Math.sin(yaw)*.485,0,Math.cos(yaw)*.485);
  const support=findSupport(root,ground,noWall,'lean');
  assert.ok(support&&Math.cos(support.yaw-yaw)>.999);
  assert.ok(Math.abs(support.back-18)<=1);
  assert.equal(findSupport(root,ground,noWall,'sit'),undefined);
}
wall.removeFromParent();
const post=block(12,1,-.45,.11,2,.11);
root.position.set(12,0,0);
ground.invalidate();
assert.equal(findSupport(root,ground,noWall,'lean'),undefined);
post.removeFromParent();
ground.invalidate();
const assets={};
for(const [id,file] of [['traveller','figure'],['naiwa','naiwa-mobile'],['naiwa','naiwa']]){
  const bytes=readFileSync(new URL('../dist/avatar/'+file+'.glb',import.meta.url));
  const asset=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  assets[id]??=asset;
  const player=createStreetPlayer(new T.Scene(),flat,{[id]:asset},noWall,ground);
  player.life=lifeController(player,ground,noWall,message=>assert.fail(message));
  player.root.visible=true;
  assert.ok(player.teleport([0,0,0],[0,0,1],true));
  const tick=(count,keys=new Set())=>{
    for(let n=0;n<count;n++)player.update(1/30,keys,camera,min,max);
  };
  const bone=name=>player.root.getObjectByName(name);
  const pos=name=>bone(name).getWorldPosition(new T.Vector3());
  tick(10);
  const standing=pos('HipR').y;
  let elapsed=0;
  player.life.fall(()=>elapsed);
  elapsed=.76;tick(2);
  assert.ok(pos('Head').y<.65);
  player.jump();tick(3);
  assert.equal(player.airborne,false);
  assert.ok(player.life.falling);
  elapsed=2.2;tick(8);
  assert.equal(player.life.falling,false);
  assert.ok(Math.abs(pos('HipR').y-standing)<.04);
  player.life.play('sit');tick(26);
  assert.equal(player.life.name,'sit');
  assert.ok(validAction(player.life.value()));
  const seated=pos('HipR');
  console.log(file,'hip',standing,seated.toArray(),'foot',pos('FootR').toArray());
  const underside=seated.y-(player.isNaiwa?.177:.078);
  assert.ok(Math.abs(underside-.45)<.02&&seated.z<-.28);
  assert.ok(pos('FootR').y<(player.isNaiwa?.39:.15)&&pos('FootR').y>0);
  assert.deepEqual(player.root.position.toArray(),[0,0,0]);
  tick(20,new Set(['KeyW']));
  assert.equal(player.life.name,'');
  tick(20);
  assert.ok(Math.abs(pos('HipR').y-standing)<.04);
  player.life.play('crouch');tick(24);
  assert.ok(pos('HipR').y<standing-.17);
  player.jump();tick(5);assert.equal(player.life.name,'jump');
  tick(36);assert.equal(player.life.name,'');
  for(const action of ['wave','watch','look','stretch','call','phone','photo','point','dance','umbrella']){
    player.life.play(action);tick(15);
    assert.ok(validAction(player.life.value()));
    for(const joint of ['Head','HipL','FootR','ElbowL','ShoulderR'])assert.ok(pos(joint).toArray().every(Number.isFinite));
  }
  player.life.reset();tick(18);
  player.life.play('photo');tick(10);assert.equal(player.life.takePhoto(),false);
  tick(24);assert.equal(player.life.takePhoto(),true);assert.equal(player.life.takePhoto(),false);
  player.life.reset();tick(12);
  assert.deepEqual(player.life.value(),['',false,0,0]);
  assert.ok(Math.abs(pos('HipR').y-standing)<.04);
  const remote=createPedestrianRig(asset,1,undefined,true),overlay=lifeOverlay(remote.root);
  for(const state of [['phone',true,0,0],['sit',false,45,35],['',false,0,0]]){
    for(let i=0;i<24;i++){
      overlay.restore();remote.update(.04,0);overlay.apply(.04,state,i*.04);
    }
  }
  assert.ok(Math.abs(remote.root.getObjectByName('Hips').position.z)<.04);
  if(id==='traveller'){
    const ui=()=>({addEventListener(){},removeEventListener(){},replaceChildren(){},setAttribute(){},close(){this.open=false;}});
    const previous=globalThis.document;
    globalThis.document={createElement:ui};
    try{
      let now=0;
      function viewer(){
        const scene=new T.Scene(),sent=[],tips=[],controls={};
        const el=id=>controls[id]??=ui();
        const client=lifeStreet({player,scene,asset,el,ground:flat,notify:m=>tips.push(m),send:m=>sent.push(m.life),time:()=>now,
          peers:new Map(),disabled:()=>false});
        client.start([]);
        return {client,scene,sent,tips,el};
      }
      const a=viewer();
      const visitor={rig:createPedestrianRig(asset,1,undefined,true),life:{start:now-1200,value:['sit',false,45,35,20]}};
      const peerHip=()=>visitor.rig.root.getObjectByName('HipR').getWorldPosition(new T.Vector3());
      a.client.animate(visitor,1/60,0);
      const firstSeat=peerHip();
      assert.ok(Math.abs(firstSeat.y-.728)<.02&&firstSeat.z<-.3,'snapshot restores a seated neighbour on the first frame');
      for(let i=0;i<20;i++)a.client.animate(visitor,1/60,0);
      const held=peerHip();
      visitor.life=null;
      a.client.animate(visitor,1/60,0);
      assert.ok(peerHip().y>=held.y-.01,'standing up on a raised pavement must not drop the hips through the seat');
      for(let i=0;i<20;i++)a.client.animate(visitor,1/60,0);
      assert.ok(Math.abs(peerHip().y-standing)<.04);
      const show=(client,id,kind)=>client.setScene({id,kind,x:0,z:0,start:now,end:now+24000,dx:1,dz:0,length:4});
      function advance(...clients){
        for(let n=0;n<10;n++){now+=60;for(const client of clients)client.tick(.06,now);}
      }
      player.life.play('photo');advance(a.client);
      player.life.play('photo');advance(a.client);
      assert.deepEqual(a.sent.map(state=>state[0]),['photo','photo']);
      player.life.cancel();advance(a.client);
      assert.equal(a.sent.length,3);
      show(a.client,1,'school');advance(a.client);
      assert.ok(a.scene.children[0].getObjectByName('学生书包').visible);
      show(a.client,2,'chess');advance(a.client);
      assert.equal(a.scene.children.length,3);
      assert.ok(!a.scene.children[0].getObjectByName('学生书包').visible);
      const late=viewer();
      late.client.setScene({id:2,kind:'chess',x:0,z:0,start:now-600,end:now+23400,dx:1,dz:0,length:4});
      now+=60;
      a.client.tick(.06,now);
      // A fresh observer may have a short update interval while creating
      // rigs. They should see the same occupied seat on the very first frame.
      late.client.tick(.06,now);
      const hipY=viewer=>viewer.scene.children[0].getObjectByName('HipR').getWorldPosition(new T.Vector3()).y;
      assert.ok(Math.abs(hipY(late)-hipY(a))<.005);
      advance(a.client,late.client);
      let recycled=0;
      const elder=a.scene.children[0].getObjectByProperty('isSkinnedMesh',true).geometry;
      assert.equal(elder,late.scene.children[0].getObjectByProperty('isSkinnedMesh',true).geometry);
      elder.addEventListener('dispose',()=>recycled++);
      const colors=o=>o.getObjectByProperty('isSkinnedMesh',true).geometry.attributes.color.array;
      for(let i=0;i<3;i++){
        const o=a.scene.children[i];
        assert.equal(o.userData.role,'散步老人');
        assert.deepEqual(colors(o),colors(late.scene.children[i]));
        if(i<2){
          const hip=o.getObjectByName('HipR').getWorldPosition(new T.Vector3());
          assert.ok(Math.abs(hip.y-.078-.942)<.02&&Math.abs(Math.abs(hip.x)-1.277)<.02);
        }
      }
      for(const client of [a.client,late.client])show(client,3,'chat');
      advance(a.client,late.client);
      assert.ok(!a.scene.children[2].visible);
      assert.deepEqual(colors(a.scene.children[0]),colors(late.scene.children[0]));
      const walker=viewer(),sheet=walker.el('emoji-picker'),join=walker.el('life-event');
      sheet.open=true;
      const {x,z}=player.root.position;
      walker.client.setScene({id:4,kind:'tour',x:x+17,z,start:now+1200,end:now+22800,dx:1,dz:0,length:18});
      advance(walker.client);
      assert.ok(join.hidden&&walker.scene.children.every(o=>!o.visible));
      advance(walker.client);
      assert.ok(!join.hidden);
      assert.equal(walker.tips.length,1);
      join.onclick();
      assert.equal(player.life.name,'photo');
      player.life.cancel();
      sheet.open=true;
      now+=16000;advance(walker.client);
      assert.ok(join.hidden);
      assert.equal(walker.tips.length,1);
      const originalPosition=player.root.position.clone();
      walker.client.setScene({id:5,kind:'chat',x:x+5,z,start:now,end:now+24000,dx:1,dz:0,length:4});
      assert.ok(!join.hidden);
      join.onclick();tick(16);
      assert.equal(player.life.name,'wave');
      assert.ok(Math.sin(player.root.rotation.y)>.999);
      assert.deepEqual(player.root.position,originalPosition);
      tick(1,new Set(['KeyW']));
      const releasedYaw=player.root.rotation.y;
      tick(4);
      assert.equal(player.root.rotation.y,releasedYaw);
      player.life.cancel();
      walker.client.dispose();
      a.client.dispose();late.client.dispose();
      assert.equal(recycled,0,'leaving a scene must not dispose a shared resident outfit');
      assert.equal(a.scene.children.length,0);
    }finally{globalThis.document=previous;}
  }
}
// Wardrobe changes keep both skeletons alive. Hidden props must be reused
// rather than accumulating a new phone and canopy after every change.
{
  const player=createStreetPlayer(new T.Scene(),flat,assets,noWall,flat);
  player.life=lifeController(player,flat,noWall,assert.fail);
  player.root.visible=true;
  player.teleport([0,0,0],[0,0,1],true);
  const counts=new Map();
  for(let n=0;n<12;n++){
    const id=n%2?'naiwa':'traveller';
    player.setAvatar(id);
    player.life.play('umbrella');
    player.life.play('phone');
    for(let step=0;step<12;step++)player.update(.05,new Set(),camera,min,max);
    let count=0,visible=0;
    player.root.traverse(m=>{if(m.userData.vehiclePart)count++;});
    player.root.traverseVisible(m=>{if(m.userData.vehiclePart)visible++;});
    assert.ok(visible>=5);
    if(counts.has(id))assert.equal(count,counts.get(id),'repeated wardrobe swaps must reuse props');
    counts.set(id,count);
  }
  const distance=(...modifiers)=>{
    player.teleport([0,0,0],[0,0,1],true);
    const keys=new Set(['KeyW',...modifiers]);
    for(let i=0;i<45;i++)player.update(1/30,keys,camera,min,max);
    return player.root.position.z;
  };
  const walk=distance(),slow=distance('KeyZ'),run=distance('ShiftLeft');
  assert.ok(slow>0&&slow<walk*.7&&walk<run);
  player.life.play('slow');
  assert.equal(distance(),slow);
  assert.equal(distance('ShiftLeft'),run);
}
for(const kind of ['tour','dance','school','directions','rain','shade','photo','chat']){
  const e={start:1000,end:21000,x:2,z:3,dx:1,dz:0,kind,length:['tour','school','rain','shade'].includes(kind)?14:4};
  for(let i=0;i<2;i++){
    const s=sampleScene(e,11000,i);
    assert.deepEqual(s,sampleScene({...e},11000,i));
    assert.ok(validAction(s.state));
    assert.ok(Number.isFinite(s.yaw)&&s.z===3&&Math.abs(s.x-e.x)<e.length/2);
  }
}
console.log('life motion and support tests passed');
