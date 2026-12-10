import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {addGuanfengTower,guanfengBuilding,guanfengWorld,guanfengMasonryBlocks} from '../dist/guanfeng-tower.js';
import {createPavementSampler} from '../dist/street-character.js';
import {mapData} from '../dist/map-data.js';
import {pointInRing,projectOnSegment,segments} from '../dist/geography.js';

test('衙门街过街楼沿真实建筑轮廓留出券下通路，砖墩和券顶仍阻挡通行',()=>{
  const ctx=new Proxy({},{get:(obj,key)=>obj[key]??(()=>{})});
  const original=globalThis.document;
  globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
  const scene=new T.Scene();let tower;
  try{tower=addGuanfengTower(scene);}finally{if(original)globalThis.document=original;else delete globalThis.document;}
  scene.updateMatrixWorld(true);
  const pavement=createPavementSampler(scene,()=>0);
  const vertex=(u,y,v)=>{const [x,z]=guanfengWorld(u,v);return new T.Vector3(x,y,z);};
  const ray=new T.Raycaster();
  for(const u of [-.88,0,.88])for(const y of [.8,1.7,2.40]){
    const a=vertex(u,y,-5),b=vertex(u,y,5);
    ray.set(a,b.clone().sub(a).normalize());ray.far=a.distanceTo(b);
    assert.equal(ray.intersectObject(tower,true).length,0);
    for(let v=-4;v<=4;v+=.25){
      const [x,z]=guanfengWorld(u,v);
      assert.equal(guanfengMasonryBlocks(x,y,z),false);
      assert.equal(pavement.blocked(x,z,0),false);
      assert.equal(pavement.occluded(x,y,z),false);
    }
  }
  for(const u of [-2.56,2.56]){
    const a=vertex(u,1.7,-5),b=vertex(u,1.7,5);
    ray.set(a,b.clone().sub(a).normalize());ray.far=a.distanceTo(b);
    assert.ok(ray.intersectObject(tower,true).length>=2);
    const [x,z]=guanfengWorld(u,0);
    assert.ok(pointInRing(x,z,guanfengBuilding[2]));
    assert.ok(guanfengMasonryBlocks(x,1.7,z));
  }
  const c=vertex(0,.4,0);ray.set(c,new T.Vector3(0,1,0));ray.far=14;
  const height=ray.intersectObject(tower,true)[0].point.y;
  assert.ok(Math.abs(height-3.25)<.01);
  assert.equal(guanfengMasonryBlocks(c.x,height-.02,c.z),false);
  assert.ok(guanfengMasonryBlocks(c.x,height+.02,c.z));
  const axis=segments(mapData.roads.find(r=>r[2]==='衙门街')[3]);
  for(const v of [-3.2,0,3.2]){
    assert.ok(Math.min(...axis.map(s=>projectOnSegment(guanfengWorld(0,v),s).distance))<.40);
  }
});
