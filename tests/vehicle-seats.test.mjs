import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3,Vector3,Raycaster} from 'three';
import {GLTFLoader} from '../dist/vendor/loaders/GLTFLoader.js';
import {createSeatedAvatar} from '../dist/seated-avatar.js';
import {roadModel} from '../dist/road-models.js';
import {vehicles} from '../dist/fleet.js';

// Check the posed skin itself. Bone coordinates omit hair and the wider
// character's head, which used to appear above the sports car roof.
test('both passenger skins fit under the roof and inside the rear window in every seat',async()=>{
  const passengers=[];
  for(const file of ['figure','naiwa','naiwa-mobile']){
    const data=readFileSync(new URL('../dist/avatar/'+file+'.glb',import.meta.url));
    const asset=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
    passengers.push([file,createSeatedAvatar(asset,file==='figure'?'traveller':'naiwa')]);
  }
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0)),v=new Vector3();
  const problems=[];
  for(const car of vehicles.filter(v=>v.category==='汽车')){
    const {root}=roadModel(car.id),shell=[];
    root.updateMatrixWorld(true);
    root.traverseVisible(m=>{if(m.isMesh&&m.userData.carPanel)shell.push(m);});
    for(let seat=1;seat<=car.seats;seat++)for(const [file,rider] of passengers){
      rider.passenger(car.id,seat);
      rider.root.updateMatrixWorld(true);
      const bounds=new Box3(),peaks=new Map();
      rider.root.traverseVisible(m=>{
        if(!m.isSkinnedMesh)return;
        for(let i=0;i<m.geometry.attributes.position.count;i++){
          m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld);
          bounds.expandByPoint(v);
          if(v.y<.98)continue;
          const cell=Math.round(v.z*10)+','+Math.floor(Math.abs(v.x)*4);
          if(!peaks.has(cell)||peaks.get(cell).y<v.y)peaks.set(cell,v.clone());
        }
      });
      const name=[car.id,seat,file].join(' ');
      assert.ok(!bounds.isEmpty()&&peaks.size>0,name);
      const floor=car.id==='suv'||car.id==='pickup'?.28:.165;
      if(bounds.min.y<floor)problems.push(name+' foot '+bounds.min.y.toFixed(3));
      for(const p of peaks.values()){
        ray.ray.origin.set(p.x,3,p.z);
        const roof=ray.intersectObjects(shell,false)[0]?.point.y;
        if(!(roof>p.y+.008)){
          problems.push(name+' head '+p.y.toFixed(3)+' roof '+roof?.toFixed(3));
          break;
        }
      }
    }
  }
  for(const [file,rider] of passengers){
    rider.passenger('helicopter',1);
    rider.root.updateMatrixWorld(true);
    const bounds=new Box3();
    rider.root.traverseVisible(m=>{
      if(!m.isSkinnedMesh)return;
      for(let i=0;i<m.geometry.attributes.position.count;i++){
        bounds.expandByPoint(m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld));
      }
    });
    assert.ok(bounds.min.y>=.866&&bounds.max.y<1.9&&bounds.min.x>0&&bounds.max.x<.75,file);
    rider.dispose();
  }
  assert.deepEqual(problems,[]);
});
