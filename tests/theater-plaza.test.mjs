import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {mapData} from '../dist/map-data.js';
import {addTheater} from '../dist/theater.js';
import {theaterGround as at,isTheaterAnnex,theaterHallBarriers} from '../dist/theater-lobby.js';
import {theaterPlazaStops} from '../dist/theater-plaza.js';
import {createPavementSampler,createAvatarClearance} from '../dist/street-character.js';
import {addCommunityCourts} from '../dist/community-courts.js';

test('南广场四条检票队列、三扇票厅门、两侧步道及晨练角可以连通',()=>{
 const prev=globalThis.document;
 const ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),theater=addTheater(scene,null,()=>{});
  addCommunityCourts(scene);scene.updateMatrixWorld(true);
  const mesh=name=>theater.root.getObjectByName(name);
  const lamps=mesh('南广场格栅灯柱');
  assert.equal(lamps.count,16);
  assert.equal(mesh('南广场横向排水篦').count,64);
  assert.equal(mesh('南广场垃圾分类铭牌').count,8);
  assert.ok(mesh('南广场树池花带').count>=200);
  theater.setNight(true);assert.ok(lamps.material.emissiveIntensity>1);
  theater.setNight(false);assert.equal(lamps.material.emissiveIntensity,0);
  const original=mapData.buildings.filter(b=>!isTheaterAnnex(b)).map(([,h,p])=>[p,h]);
  const wall=createAvatarClearance([...original,...theaterHallBarriers],()=>0);
  const floor=createPavementSampler(scene,()=>0);
  floor.prepare(...at(0,90),56);
  const blocked=(x,z)=>wall(x,1.28,z)||floor.blocked(x,z,.18);
  assert.equal(theaterPlazaStops.length,20);
  for(const {name,eye:[x,y,z]} of theaterPlazaStops)if(y<3)assert.ok(!blocked(x,z),name);
  function walk(u,v,x,z){
   let h=.17;
   const n=Math.ceil(Math.hypot(x-u,z-v)/.09);
   for(let j=0;j<=n;j++){
    const a=u+(x-u)*j/n,b=v+(z-v)*j/n,q=at(a,b);
    assert.ok(!blocked(...q),'blocked '+[a,b]);
    const y=floor(...q,h);
    assert.ok(y>.099&&Math.abs(y-h)<.149,'step '+[a,b,y,h]);h=y;
   }
  }
  for(const d of [-.52,0,.52]){
   for(const {u} of theater.root.userData.detailReview.entrances)walk(u+d,85.7,u+d,71.87);
   for(const u of theater.root.userData.ticketHall.openings)walk(u+d,85.7,u+d,106.3);
   for(const x of [-40.85,40.85])walk(x+d,71.85,x+d,108);
   walk(-44.7,85.7+d,44.7,85.7+d);
   walk(-42,97.72+d,42,97.72+d);
   walk(27.44+d,97.72,27.44+d,93.3);
  }
  theater.dispose();assert.equal(theater.root.parent,null);
 }finally{if(prev===undefined)delete globalThis.document;else globalThis.document=prev;}
});
