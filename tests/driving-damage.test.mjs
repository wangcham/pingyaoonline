import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';

// Run against the same bundled Three.js as the browser without a WebGL context.
register('../scripts/three-loader.mjs',import.meta.url);
const {Scene,PerspectiveCamera,Vector3,Mesh,BoxGeometry}=await import('three');
const {createDriving,vehicleCatalog}=await import('../dist/driving.js');
const {createPavementSampler}=await import('../dist/street-character.js');

function fixture(spec=vehicleCatalog[0],{dt=.05,slope,thinWall=false}={}){
  let wall=-Infinity;
  const edges=[],scene=new Scene(),ground=()=>0;
  const pavement=thinWall?createPavementSampler(scene,ground):
    Object.assign(ground,{blocked:()=>false,carEdges:()=>edges});
  const cars=createDriving({
    scene,camera:new PerspectiveCamera(),roads:[],ground,pavement,
    blocked:(x,y,z)=>!thinWall&&slope===undefined&&z<=wall,
    min:new Vector3(-500,0,-500),max:new Vector3(500,100,500),
  });
  function spawn(){
    assert.ok(cars.spawn(spec,new Vector3(),0,false));
    assert.equal(cars.health,100);
    assert.equal(cars.destroyed,false);
    cars.enter();
    assert.equal(cars.driving,true);
  }
  function hold(key,frames){
    const keys=new Set([key]);
    for(let i=0;i<frames;i++)cars.update(dt,keys,false);
  }
  function crash(distance){
    // Set distances relative to the SU7 bumper. Other models vary slightly.
    wall=cars.position.z-2.5-distance;
    if(thinWall){
      // Too long to be in the pavement sampler's small-fixture cache.
      const panel=new Mesh(new BoxGeometry(30,2,.015));
      panel.position.set(0,1,wall);
      scene.add(panel);
      pavement.invalidate();
    }else if(slope!==undefined){
      // Keep the right front corner's run-up the same at both incidence angles.
      const z=x=>wall+(x-.98)*slope;
      edges.push({ax:-20,az:z(-20),bx:20,bz:z(20)});
    }
    let peak=0;
    for(let i=0;i<300;i++){
      hold('KeyW',1);
      peak=Math.max(peak,cars.speed);
      if(peak>0&&cars.speed===0)break;
    }
    assert.equal(cars.speed,0,'impact must stop the car');
    assert.ok(cars.position.z-wall>=2&&cars.position.z-wall<3.6,'the car stops at the wall');
    return peak*3.6;
  }
  spawn();
  return {cars,spawn,hold,crash,scene};
}

test('a parking bump and sustained pressure against a wall leave the car intact',()=>{
  const {cars,hold,crash}=fixture();
  const speed=crash(.12);
  assert.ok(speed>0&&speed<8);
  hold('KeyW',60);
  assert.equal(cars.health,100);
  assert.equal(cars.destroyed,false);
});

test('a moderate crash damages once, and the driver can reverse, park and re-enter',()=>{
  const {cars,hold,crash}=fixture();
  const speed=crash(11),health=cars.health;
  assert.ok(speed>30&&speed<60);
  assert.ok(health>0&&health<100);
  hold('KeyW',60);
  assert.equal(cars.health,health,'holding the throttle does not repeat impact damage');
  const start=cars.position.z;
  hold('KeyS',20);
  assert.ok(cars.speed<0&&cars.position.z>start);
  cars.park();
  assert.equal(cars.speed,0);
  assert.equal(cars.driving,false);
  cars.enter();
  assert.equal(cars.driving,true);
  assert.equal(cars.health,health,'parking does not repair damage');
});

test('a glancing impact causes less damage than a head-on hit even at 150 ms per frame',()=>{
  const headOn=fixture(vehicleCatalog[0],{dt:.15,slope:0});
  const glancing=fixture(vehicleCatalog[0],{dt:.15,slope:1.7});
  assert.ok(Math.abs(headOn.crash(22)-glancing.crash(22))<5,'approach speeds differ by less than 5 km/h');
  assert.ok(headOn.cars.health<glancing.cars.health);
});

test('a long 15 mm wall detected from scene geometry stops the car between slow frames',()=>{
  const {cars,crash}=fixture(vehicleCatalog[0],{dt:.15,thinWall:true});
  assert.ok(crash(35)>60);
  assert.ok(cars.health>0&&cars.health<100);
});

test('successive impacts accumulate, then smoke disperses after exiting the wreck',()=>{
  const {cars,hold,crash,scene}=fixture();
  crash(34);
  assert.ok(cars.health>0&&cars.health<=40);
  const effects=scene.getObjectByName('车辆撞击效果');
  hold('Space',25);
  assert.ok(effects.children.some(o=>o.isSprite&&o.visible),'low health emits smoke');
  hold('KeyS',20);
  assert.ok(cars.speed<0);
  hold('Space',10);
  crash(34);
  assert.ok(cars.destroyed);
  assert.equal(scene.children.filter(o=>o.name==='车辆撞击效果').length,1);
  cars.park();
  hold('KeyW',220);
  assert.ok(effects.children.every(o=>!o.visible),'fire, smoke and sparks finish on foot');
  assert.equal(cars.destroyed,true);
});

for(const spec of vehicleCatalog)test(spec.name+' — a high-speed crash disables the wreck until replacement',()=>{
  const {cars,spawn,hold,crash}=fixture(spec);
  cars.toggleView();
  assert.equal(cars.cockpit,true);
  assert.ok(crash(130)>110);
  assert.equal(cars.health,0);
  assert.equal(cars.destroyed,true);
  assert.equal(cars.driving,true,'the driver can still exit the wreck');
  assert.equal(cars.cockpit,false);
  const stopped=cars.position.clone();
  hold('KeyS',20);
  hold('KeyW',20);
  assert.equal(cars.speed,0);
  assert.ok(cars.position.equals(stopped));
  cars.park();
  assert.equal(cars.driving,false);
  cars.enter();
  assert.equal(cars.driving,false,'a wreck cannot be re-entered');
  spawn();
  hold('KeyW',10);
  assert.ok(cars.speed>0,'the replacement car can move');
});
