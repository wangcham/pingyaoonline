import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from '../dist/vendor/loaders/GLTFLoader.js';
import {createPedestrianRig} from '../dist/street-character.js';
import {prepareResident} from '../dist/pedestrians.js';
import {createSchoolCrowd,dismissalStops} from '../dist/school-crowd.js';
import {clothingTemperature,setPedestrianClimate} from '../dist/seasonal-clothing.js';
import {streetEnvironment} from '../dist/street-environment.js';
import {createDaySky} from '../dist/sky.js';
import {cityActivity} from '../dist/city-activity.js';

const bytes=readFileSync(new URL('../dist/avatar/figure.glb',import.meta.url));
const asset=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const skinOf=root=>root.getObjectByProperty('isSkinnedMesh',true);
const source=skinOf(asset.scene).geometry;

test('manual seasons, observations, Beijing dates and daily temperature curve',()=>{
  const temp=(season,minutes,extra)=>clothingTemperature({season,minutes,...extra});
  assert.ok(temp('summer',900)>temp('spring',900));
  assert.ok(temp('winter',900)<temp('autumn',900));
  assert.ok(temp('spring',320)<temp('spring',900));
  assert.equal(temp('winter',300,{temperature:26}),26);
  assert.ok(temp('summer',900,{temperature:26,mode:'rain',wind:40})<23);
  assert.ok(temp('summer',900,{mode:'snow'})<6);
  const midnight=Date.parse('2028-03-01T00:00:00+08:00');
  assert.ok(Math.abs(temp('winter',1439,{time:midnight-1})-temp('spring',0,{time:midnight}))<.5);
});

test('four layers preserve hands, face, shoes, animation, avatar selection and shared buffers',()=>{
  const scene=new T.Scene(),rig=createPedestrianRig(asset,0),peer=createPedestrianRig(asset,0),custom=createPedestrianRig(asset,2,null,true);
  scene.add(rig.root,peer.root,custom.root);
  const skin=skinOf(rig.root),base=skin.geometry;
  const same=(a,b,i)=>assert.deepEqual(new T.Vector3().fromBufferAttribute(a,i),new T.Vector3().fromBufferAttribute(b,i));
  const original=source.attributes.position.array.slice();
  for(const [temperature,layer] of [[31,'short'],[19,'long'],[10,'jacket'],[-3,'coat'],[30,'short']]){
    setPedestrianClimate(scene,{temperature});
    rig.update(.05,1,'wave',.5);peer.sampleAt(.5,1,1);custom.update(.05,1);
    assert.equal(rig.root.userData.clothing,layer);
    assert.equal(skin.geometry,skinOf(peer.root).geometry);
    assert.equal(skinOf(custom.root).geometry,source);
    if(layer==='short'){assert.equal(skin.geometry,base);continue;}
    const attrs=skin.geometry.attributes;
    const {skinIndex,position,color}=base.attributes;
    let covered=0;
    for(let i=0;i<position.count;i++){
      const joint=skin.skeleton.bones[skinIndex.getX(i)].name;
      if(/^(Head|Elbow|Foot)/.test(joint)){
        same(position,attrs.position,i);same(color,attrs.color,i);
      }
      if(joint.startsWith('Shoulder')&&skinIndex.getX(i)!==skinIndex.getY(i)){
        assert.ok(attrs.color.getX(i)<color.getX(i));covered++;
      }
    }
    assert.ok(covered>40);
    assert.equal(attrs.position.count>position.count,layer!=='long');
    for(let i=0;i<attrs.position.count;i++)assert.ok(Number.isFinite(skin.getVertexPosition(i,new T.Vector3()).length()));
  }
  assert.deepEqual(source.attributes.position.array,original);
});

test('recycled residents and gate uniforms keep their own base outfits',()=>{
  const scene=new T.Scene(),rig=createPedestrianRig(asset,0);
  scene.add(rig.root);
  setPedestrianClimate(scene,{temperature:0});
  const dress=(style,role)=>{
    prepareResident(rig,source,style,role);
    rig.sampleAt(2,1,1);
    return skinOf(rig.root).geometry;
  };
  const elder=dress(0,'老人');
  assert.notEqual(dress(8,'学生'),elder);
  assert.equal(rig.pack.visible,true);
  assert.equal(dress(0,'老人'),elder);
  assert.equal(rig.pack.visible,false);
  const gate=createSchoolCrowd(scene,asset,()=>0,{covers:()=>false},{driving:false});
  const at=temperature=>{
    setPedestrianClimate(scene,{temperature});
    gate(.05,new T.Vector3(...dismissalStops[0].eye),440,true);
    const student=scene.getObjectByName('校门上下学').children[0];
    assert.ok(student.getObjectByName('学生书包').visible);
    return skinOf(student).geometry;
  };
  const winter=at(-4),summer=at(30);
  assert.notEqual(winter,summer);
  assert.equal(at(-4),winter);
  assert.equal(at(30),summer);
});

test('room climate updates dress and evening activity within the same minute',t=>{
  const previous=globalThis.document;
  globalThis.document={createElement:()=>({}),getElementById:()=>null};
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document;});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),actor=createPedestrianRig(asset,1);
  scene.background=new T.Color();scene.fog=new T.Fog(0xcccccc,100,720);scene.add(actor.root);
  const climate=streetEnvironment(scene,{domElement:{height:432},shadowMap:{}},camera,{});
  climate.activate({tiles:new T.Group(),ambient:new T.HemisphereLight(),sun:new T.DirectionalLight(),sky:createDaySky()});
  const time=Date.parse('2026-07-08T20:00:00+08:00');
  for(const [temperature,layer,kind] of [[26,'short','cool'],[11,'jacket','ordinary'],[-3,'coat','ordinary']]){
    climate.receive({time,at:0,season:'summer',temperature,mode:'clear',festival:''});
    climate.update(0,720,0);actor.sampleAt(0,0,0);
    assert.equal(actor.root.userData.clothing,layer);
    assert.equal(climate.activity.kind,kind);
  }
  assert.equal(cityActivity(time,'snow').kind,'ordinary');
});

import {costume} from '../dist/costume.js';
import {createSeatedAvatar} from '../dist/seated-avatar.js';
import {createStreetPlayer} from '../dist/street-character.js';

test('female preview, remote view and passenger retain each expression and original skin colours',()=>{
  const local=createStreetPlayer(new T.Scene(),()=>0,{traveller:asset,woman:asset},()=>false);
  const peer=createPedestrianRig(asset,0,undefined,true);
  const variants=new Set();
  for(let face=0;face<4;face++){
    const look=[4,face,7,0,2];
    costume(asset,local.root,...look);
    costume(asset,peer.root,...look);
    const skin=skinOf(local.root),g=skin.geometry;
    assert.equal(g,skinOf(peer.root).geometry);
    assert.ok(skin.getObjectByName('百褶裙').visible);
    variants.add(g);
    const {color,position,panel,skinWeight}=g.attributes;
    assert.ok(position.array.every(Number.isFinite));
    for(let i=0;i<source.attributes.position.count;i++){
      for(const key of ['getX','getY','getZ'])assert.equal(color[key](i),source.attributes.color[key](i));
    }
    const start=source.attributes.position.count;
    assert.ok(position.count>start);
    assert.ok(color.getX(start)<.2,'hair starts with a brown strand rather than a flesh-coloured vertex');
    for(let i=start;i<position.count;i++){
      assert.equal(panel.getX(i),0);
      assert.equal(skinWeight.getX(i),1);
    }
    const passenger=createSeatedAvatar(asset,'traveller');
    costume(asset,passenger.root,...look);
    passenger.passenger('sedan',1);
    assert.equal(skinOf(passenger.root).geometry,g);
    passenger.dispose();
    costume(asset,local.root,4,face,1,0,1);
    assert.equal(skinOf(local.root).geometry.attributes.position.count,start);
    assert.equal(skin.getObjectByName('百褶裙').visible,false);
    costume(asset,local.root,...look);
    assert.equal(skinOf(local.root).geometry,g);
  }
  assert.equal(variants.size,4);
  assert.ok(local.setAvatar('woman'));
  assert.ok(skinOf(local.root).geometry.attributes.position.count>source.attributes.position.count);
});

test('female mascot keeps the original face, panels and normalized joint weights',async()=>{
  const file=readFileSync(new URL('../dist/avatar/naiwa-mobile.glb',import.meta.url));
  const model=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
  const rig=createPedestrianRig(model,0,undefined,true);
  costume(model,rig.root,2,1,2,1,2);
  const {position,skinWeight,panel}=skinOf(rig.root).geometry.attributes;
  assert.ok(position.count>skinOf(model.scene).geometry.attributes.position.count);
  assert.equal(skinWeight.getX(position.count-1),1);
  assert.equal(panel.getX(position.count-1),0);
  rig.update(.1,1);
});
