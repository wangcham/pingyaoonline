// node --experimental-loader ./scripts/three-loader.mjs --experimental-loader ./tests/boot-loader.mjs scripts/check-street-frontages.mjs
// Counts model gaps, including legitimate open ground. Inspect imagery before adding roofs.
import {readFileSync} from 'node:fs';
import {collectBuildingRecords} from '../dist/building-heights.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {roadEvidenceFor} from '../dist/road-evidence.js';
import {clearanceRect,clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {makeGrid,segments,sample} from '../dist/geography.js';

async function sceneRings(){
  await import('../tests/boot.mjs');
  const scene=globalThis.testRenderer.scene;
  const extras=scene.getObjectByName('县城街道 · 补绘沿街建筑').userData.heightRecords;
  console.log('补绘分布',Object.entries(Object.groupBy(extras,b=>b.street)).map(([street,rows])=>[street,rows.length]));
  return collectBuildingRecords(scene).map(b=>b.ring??b.footprint??
    (b.w>0&&b.d>0?clearanceRect(b.x,b.z,b.w,b.d,b.angle??0):null));
}
const rings=process.env.ROOF_SNAPSHOT?JSON.parse(readFileSync(process.env.ROOF_SNAPSHOT)).map(row=>row[2]):await sceneRings();
const depth=Number(process.env.FRONTAGE_DEPTH??44);
if(!Number.isFinite(depth)||depth<1||depth>150)throw new Error('Expected a frontage depth in metres between 1 and 150');
const radius=depth/2+6;
const grid=makeGrid(80);
for(const ring of rings){
  if(!ring?.length)continue;
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
  grid.add(ring,Math.min(...xs)-radius,Math.min(...zs)-radius,Math.max(...xs)+radius,Math.max(...zs)+radius);
}
const streets='顺城南路 顺城北路 双林大道 曙光街 柳根街 康宁路 学府东街 学府西街 永安北路 上西关街 下西关街 南关大路 城南路 上东关街 下东关街'.split(' ');
for(const street of streets){
  const sides={};
  for(const road of citySurfaceRoads.filter(r=>r[2]===street)){
    const [,width,,points]=road,oneway=roadEvidenceFor(road)?.oneway;
    for(const side of oneway==='yes'?[1]:oneway==='-1'?[-1]:[1,-1]){
      for(const line of segments(points)){
        const angle=-Math.atan2(line.end[1]-line.start[1],line.end[0]-line.start[0]);
        const nx=side*Math.sin(angle),nz=side*Math.cos(angle);
        const direction=Math.abs(nx)>Math.abs(nz)?(nx>0?'东':'西'):(nz>0?'南':'北');
        const list=sides[direction]??=[];
        const count=Math.ceil(line.length/10),w=line.length/count;
        for(let i=0;i<count;i++){
          const [x,z]=sample(line,(i+.5)/count);
          if(Math.abs(x)>2500||z>3900||z< -2500)continue;
          const u=x+nx*(width/2+depth/2),v=z+nz*(width/2+depth/2);
          const probe=clearanceRect(u,v,w,depth,angle);
          list.push({x,z,w,covered:grid.at(u,v).some(r=>clearancePolygonsOverlap(r,probe))});
        }
      }
    }
  }
  for(const [direction,list] of Object.entries(sides)){
    const axis='东西'.includes(direction)?'z':'x';
    list.sort((a,b)=>a[axis]-b[axis]);
    let prev,total=0,covered=0;
    const gaps=[];
    for(const p of list){
      total+=p.w;
      if(p.covered)covered+=p.w;
      else{
        if(!prev||prev.covered||Math.hypot(p.x-prev.x,p.z-prev.z)>12)gaps.push({start:p[axis],length:0});
        gaps.at(-1).length+=p.w;
        gaps.at(-1).end=p[axis];
      }
      prev=p;
    }
    const long=gaps.filter(g=>g.length>=80).map(g=>Math.round(g.start)+'~'+Math.round(g.end));
    console.log(street,direction,Math.round(100*covered/total)+'%',Math.round(total)+'m',axis,long.join(','));
  }
}
