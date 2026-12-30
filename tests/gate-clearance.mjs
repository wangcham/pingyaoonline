// Run with the same loaders as tests/boot.mjs to check the rendered gates.
import './boot.mjs';
import assert from 'node:assert/strict';
import {dismissalStops,schoolWalkPoint} from '../dist/school-crowd.js';
import {createPavementSampler} from '../dist/street-character.js';
import {landscapeWalkingHeight} from '../dist/moat-terrain.js';
const sample=createPavementSampler(globalThis.testRenderer.scene,landscapeWalkingHeight);
const failures=[];
for(const [index,{name,target:[x,,z]}] of dismissalStops.entries()){
  sample.prepare(x,z,24);
  for(const side of [-1,1]){
    for(let i=0;i<=280;i++){
      const [u,v]=schoolWalkPoint(index,side,i/10);
      const floor=landscapeWalkingHeight(u,v);
      const hit=sample.carEdges(u,v,floor).some(({ax,az,bx,bz})=>{
        const dx=bx-ax,dz=bz-az;
        const t=Math.max(0,Math.min(1,((u-ax)*dx+(v-az)*dz)/(dx*dx+dz*dz)));
        return Math.hypot(u-ax-t*dx,v-az-t*dz)<.38;
      });
      const [px,pz]=schoolWalkPoint(index,side,Math.max(0,i-1)/10);
      if(hit||sample.blocked(u,v,floor,.35)||sample.blocksStep({x:px,z:pz},u,v,floor)){
        failures.push([name,side,i/10,u,v,hit]);break;
      }
    }
  }
}
assert.deepEqual(failures,[]);
console.log('Both directions at all four gates clear of signs, fences and low fixtures.');
