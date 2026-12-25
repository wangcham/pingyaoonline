import * as T from 'three';
import {buildLandTile,createOpenLand,landPatch} from '../dist/open-land.js';
import {occupiedLand} from '../dist/open-land-data.js';
import {streetRange,flightRange} from '../dist/tile-grid.js';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';

// Repeat the same eastbound street-level route, including tile disposal.
// Drain each queue before moving on. This excludes network, GPU and frame scheduling.
function drive(){
  const root=new T.Scene(),update=createOpenLand(root),samples=[];
  for(let step=0;step<72;step++){
    const pos={x:-2700+step*80,y:1.6,z:2100+(step%2?80:120)};
    for(let i=0;i<26;i++){
      const start=performance.now();
      if(!update(pos,true))break;
      samples.push(performance.now()-start);
    }
  }
  samples.sort((a,b)=>a-b);
  return [samples.length,samples.reduce((a,b)=>a+b,0),...[.5,.95,.99].map(p=>samples[Math.ceil(p*samples.length)-1])];
}
function digest(){
  const hash=createHash('sha256');
  let instances=0;
  for(let i=-15;i<=15;i++)for(let j=9;j<=13;j++){
    const root=buildLandTile(i,j);
    root.traverse(mesh=>{
      if(!mesh.isInstancedMesh)return;
      instances+=mesh.count;
      hash.update(mesh.instanceMatrix.array);
      hash.update(mesh.instanceColor.array);
      for(const attr of Object.values(mesh.geometry.attributes))hash.update(attr.array);
      if(mesh.geometry.index)hash.update(mesh.geometry.index.array);
      hash.update(JSON.stringify([mesh.boundingSphere,mesh.material.userData]));
    });
  }
  return {instances,digest:hash.digest('hex')};
}
// Estimate the added render cost of showing the original dwellings outside
// the resident 5x5 blocks. Count full geometry before frustum culling.
function coverage(){
  const blocks=new Map(),{x0,z0,cols,rows,step}=occupiedLand;
  const dwelling=p=>p.kind==='yard'||p.kind==='residential';
  for(let i=Math.floor(x0/24);i<=(x0+cols*step)/24;i++){
    for(let j=Math.floor(z0/24);j<=(z0+rows*step)/24;j++){
      const p=landPatch(i,j);
      if(!p||!dwelling(p))continue;
      const u=Math.floor(i/8),v=Math.floor(j/8),key=u+','+v;
      if(!blocks.has(key))blocks.set(key,{u,v,plots:0,instances:0,meshes:0,triangles:0,bytes:0});
      blocks.get(key).plots++;
    }
  }
  for(const block of blocks.values()){
    const tile=buildLandTile(block.u,block.v,dwelling),resources=new Set();
    tile.traverse(o=>{
      if(!o.isInstancedMesh)return;
      block.meshes++;
      block.instances+=o.count;
      block.triangles+=o.count*(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
      block.bytes+=o.instanceMatrix.array.byteLength+o.instanceColor.array.byteLength;
      resources.add(o.geometry);resources.add(o.material);o.dispose();
    });
    for(const resource of resources)resource.dispose();
  }
  function summary(selected){
    const totals={blocks:selected.length};
    for(const field of ['plots','instances','meshes','triangles','bytes'])
      totals[field]=selected.reduce((n,b)=>n+b[field],0);
    return totals;
  }
  const all=[...blocks.values()],rowsOut=[{range:'all',...summary(all)}];
  for(const [x,z] of [[-1875,128],[1800,0],[1020,-1260],[-470,980],[150,3000]]){
    for(const range of [streetRange,flightRange,1350]){
      const selected=all.filter(({u,v})=>{
        if(Math.max(Math.abs(Math.floor(x/192)-u),Math.abs(Math.floor(z/192)-v))<=2)return false;
        const edge=(c,i)=>Math.max(0,Math.abs(c-i*192-96)-96);
        return Math.hypot(edge(x,u),edge(z,v))<range;
      });
      rowsOut.push({x,z,range,...summary(selected)});
    }
  }
  console.table(rowsOut);
}
if(process.argv.includes('--coverage'))coverage();
else{
  console.log(digest());
  drive();
  const runs=Array.from({length:7},drive);
  const [updates,totalMs,p50Ms,p95Ms,p99Ms]=runs[0].map((_,i)=>+runs.map(row=>row[i]).sort((a,b)=>a-b)[3].toFixed(2));
  console.log({updates,totalMs,p50Ms,p95Ms,p99Ms});
}
