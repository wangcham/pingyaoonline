import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {mapData} from '../dist/map-data.js';
import {addTheater} from '../dist/theater.js';
import {theaterHallStops,theaterGround as at,isTheaterAnnex,theaterHallBarriers} from '../dist/theater-lobby.js';
import {createPavementSampler,createAvatarClearance} from '../dist/street-character.js';
import {addCommunityCourts} from '../dist/community-courts.js';

test('又见平遥票务厅三处门洞与窗口、两侧展墙可通达，主剧场和后场仍有碰撞',()=>{
 const prev=globalThis.document;
 const ctx=new Proxy({measureText:()=>({width:100})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
  const scene=new T.Scene(),theater=addTheater(scene,null,()=>{});
  addCommunityCourts(scene);scene.updateMatrixWorld(true);
  assert.equal(mapData.buildings.filter(isTheaterAnnex).length,1);
  assert.equal(theaterHallStops.length,20);
  assert.equal(theater.root.userData.ticketHall.windows,4);
  assert.equal(theater.root.userData.ticketHall.machines,3);
  const original=mapData.buildings.filter(b=>!isTheaterAnnex(b)).map(([,h,p])=>[p,h]);
  const wall=createAvatarClearance([...original,...theaterHallBarriers],()=>0);
  const floor=createPavementSampler(scene,()=>0);
  floor.prepare(...at(3.2,108),44);
  const blocked=(x,z)=>wall(x,1.28,z)||floor.blocked(x,z,.18);
  for(const {name,eye:[x,y,z]} of theaterHallStops)if(y<3)assert.ok(!blocked(x,z),name);
  function walk(u,v,x,z){
   let h=.17;
   const n=Math.ceil(Math.hypot(x-u,z-v)/.088);
   for(let j=0;j<=n;j++){
    const a=u+(x-u)*j/n,b=v+(z-v)*j/n,q=at(a,b);
    assert.ok(!blocked(...q),'blocked '+[a,b]);
    const y=floor(...q,h);
    assert.ok(y>.099&&Math.abs(y-h)<.149,'step '+[a,b,y,h]);h=y;
   }
  }
  for(const d of [-.57,0,.57]){
   for(const x of theater.root.userData.ticketHall.openings)walk(x+d,91,x+d,107.42);
   walk(-17.67,106.61+d,24.44,106.61+d);
   walk(-17.67,119.34+d,24.44,119.34+d);
   for(let j=0;j<4;j++)walk(3.2+(j-1.5)*4.357+d,106.61,3.2+(j-1.5)*4.357+d,120.39);
   for(const x of [-17.83,3.2,24.7])walk(x+d,106.61,x+d,119.34);
  }
  for(const [u,v] of [[3,130],[2,54],[-9,104.59],[7,104.47],[26.84,113],[-20.47,111]]){
   const [x,z]=at(u,v);assert.ok(wall(x,1.4,z),[u,v].join(','));
  }
  theater.setNight(true);theater.dispose();theater.dispose();
  assert.equal(theater.root.parent,null);
 }finally{if(prev===undefined)delete globalThis.document;else globalThis.document=prev;}
});
