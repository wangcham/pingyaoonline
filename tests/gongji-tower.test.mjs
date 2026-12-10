import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createArchitecture,createHeritageMaterials} from '../dist/landmarks/architecture.js';
import {addGongjiTower} from '../dist/landmarks/GongjiTower.js';

test('Gongji tower has a courtyard-facing door, open circular windows and three receding eaves',()=>{
  const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})}),old=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  let m;
  try{m=createHeritageMaterials();}finally{if(old)globalThis.document=old;else delete globalThis.document;}
  const materials={...m,brick:m.wallBrick,stone:m.wallCap,wood:m.gatePolychrome,red:m.gatePolychrome,paint:m.gatePaint,tile:m.gateTile};
  const site={x:-547.55,z:-649.65,angle:.3079265502746362,deckY:10.70};
  const a=createArchitecture(materials);addGongjiTower(a,site);
  const root=a.finish();root.updateMatrixWorld(true);
  const c=Math.cos(site.angle),s=Math.sin(site.angle);
  const local=([u,y,v])=>new T.Vector3(site.x+u*c+v*s,site.deckY+y,site.z-u*s+v*c);
  const shoot=(start,end)=>{
    const p=local(start),q=local(end);
    return new T.Raycaster(p,q.clone().sub(p).normalize(),0,p.distanceTo(q)).intersectObject(root,true);
  };
  const column=shoot([6.86,1.80,-5.6],[6.86,1.80,-4.7])[0];
  assert.equal(column.object.material,m.gatePolychrome);
  const tint=column.object.geometry.attributes.color,i=column.face.a;
  assert.ok(new T.Vector3(tint.getX(i),tint.getY(i),tint.getZ(i)).distanceTo(new T.Vector3(...m.gateWood.color.toArray()))<1e-6,'north gate columns retain their original wood colour');
  for(const y of [.62,1.75,2.84])for(const x of [-.79,0,.79]){
    assert.equal(shoot([x,y,-5.8],[x,y,2.8]).length,0,'clear entrance and room');
    const interior=shoot([x,y,-4.0],[x,y,4.0])[0];
    assert.equal(interior?.object.material,m.dark,'shaded rear interior beyond the entrance');
    assert.ok(interior.distance>7,'the shaded surface preserves room depth');
    assert.notEqual(shoot([x,y,4.0],[x,y,2.8])[0]?.object.material,m.dark,'city-facing exterior');
  }
  for(const x of [-2.6,2.6]){
    assert.equal(shoot([x,2.2,-4.7],[x,2.2,-2.8])[0]?.object.material,m.plaster);
    assert.equal(shoot([x,.8,-4.7],[x,.8,-2.8])[0]?.object.material,m.wallBrick);
  }
  for(const x of [-3.08,3.08]){
    for(const [dx,dy] of [[0,0],[.45,.25],[-.38,-.43]]){
      assert.equal(shoot([x+dx,9.31+dy,-3.55],[x+dx,9.31+dy,-1.70]).length,0);
    }
    for(const [dx,dy] of [[.59,.58],[-.60,-.58],[0,.86]]){
      assert.equal(shoot([x+dx,9.31+dy,-3.55],[x+dx,9.31+dy,-1.70])[0]?.object.material,m.plaster);
    }
    assert.ok(shoot([x,9.31,2.0],[x,9.31,3.10]).length,'rear is not a duplicated moon window');
  }
  // The underside, outer verge and tiles are separate faces. Rays from
  // above at each projection must meet its own roof, without crossing an
  // invented complete hip roof on the way into the room.
  for(const [edge,expected] of [[-6.03,5.05],[-4.91,10.91],[-4.18,12.97]]){
    const hit=shoot([0,17,edge],[0,0,edge])[0];
    assert.ok(hit&&Math.abs(hit.point.y-site.deckY-expected)<.36,'projecting roof '+edge);
  }
  const base=shoot([0,2.4,-4.7],[0,-.3,-4.7])[0];
  assert.ok(Math.abs(base.point.y-site.deckY-.20)<.01);
  const bounds=new T.Box3().setFromObject(root);
  assert.ok(Math.abs(bounds.min.y-site.deckY)<.01&&Math.abs(bounds.max.y-site.deckY-16.14)<.18);
  assert.deepEqual(root.userData.heritage.plaques,[]);
});
