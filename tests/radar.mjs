import assert from 'node:assert/strict';
import {indexRadarRoads} from '../dist/street-life-rules.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
const draw=indexRadarRoads(citySurfaceRoads);
for(const scale of [.40,.72])for(const [x,z] of [[-823.7,-5.3],[-1888,136],[0,0],[320,-160],[1600,3080]]){
 const actual=new Set(),range=120/scale;
 const label=draw({x,z},scale,p=>actual.add(p));
 if(x===-823.7)assert.equal(label,'西大街');
 if(x===-1888)assert.equal(label,'下西关街');
 for(const [,,,p] of citySurfaceRoads){
  const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);
  assert.equal(actual.has(p),Math.max(...xs)>=x-range&&Math.min(...xs)<=x+range&&Math.max(...zs)>=z-range&&Math.min(...zs)<=z+range);
 }
}
console.log('Road labels and indexed map coverage passed');
