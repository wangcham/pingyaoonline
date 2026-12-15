// node --no-warnings --experimental-loader ./scripts/three-loader.mjs --experimental-loader ./tests/boot-loader.mjs scripts/build-street-review.mjs
// Build a separate offline inspection map with the same footprint sources as city.js.
import {readFileSync,writeFileSync} from 'node:fs';
import {collectBuildingRecords} from '../dist/building-heights.js';
import {mapData} from '../dist/map-data.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {clearanceRect} from '../dist/road-clearance.js';
import {createShunchengLayout} from '../dist/shuncheng-layout.js';
import {oldTownFrontages} from '../dist/old-town-streets-data.js';
import {createOldTownLayout} from '../dist/old-town-layout.js';
import {guanfengBuilding} from '../dist/guanfeng-tower.js';
import {southwestPassageBuilding} from '../dist/southwest-passage.js';
import {marketTowerBuilding} from '../dist/landmarks/PingyaoBellTower.js';
import {regionalOpenGround} from '../dist/regional-survey.js';
import {southCityOpenGround} from '../dist/south-city-survey.js';
import {westLinkOpenGround} from '../dist/west-link-survey.js';
import {moatReaches} from '../dist/moat-data.js';
import {yingxunParkBoundary} from '../dist/yingxun-park-data.js';

await import('../tests/boot.mjs');
const scene=globalThis.testRenderer.scene,old=[],added=[],roads=[];
const area=([x,z])=>Math.abs(x)<2800&&z> -2600&&z<4100;
const compact=ring=>ring.map(([x,z])=>[Math.round(x*10)/10,Math.round(z*10)/10]);
function add(ring,fresh=false){
  if(!ring?.some(area)||ring.length<3)return;
  (fresh?added:old).push(compact(ring));
}
const layout=createShunchengLayout();
for(const b of mapData.buildings)if(![guanfengBuilding,southwestPassageBuilding,marketTowerBuilding].includes(b)&&!layout.intersects(b[2]))add(b[2]);
for(const {id,x,z,w,d,angle,ring,footprint} of collectBuildingRecords(scene)){
  add(ring??footprint??(w>0&&d>0?clearanceRect(x,z,w,d,angle):null),/^(street-roof-|shuncheng-esri-front-)/.test(id));
}
for(const {x,z,w,d,angle} of oldTownFrontages)add(clearanceRect(x,z,w,d,angle));
for(const {world,w,d,angle} of createOldTownLayout())add(clearanceRect(...world,w,d,angle));
for(const [,width,name,path] of citySurfaceRoads)if(path.some(area))roads.push([width,name,compact(path)]);
const land=[...regionalOpenGround,...southCityOpenGround,...westLinkOpenGround,
  {kind:'park',ring:yingxunParkBoundary},...mapData.areas.map(([kind,ring])=>({kind,ring}))]
  .filter(({ring})=>ring.some(area)).map(({kind,ring})=>[kind,compact(ring)]);
const moat=moatReaches.map(({width,points})=>[width,compact(points)]);
const data={old,added,roads,wall:compact(mapData.wall),land,moat};
console.log('街道核对图',old.length,added.length,roads.length);
const page=readFileSync(new URL('./street-review.template.html',import.meta.url),'utf8');
writeFileSync(new URL('../data/street-review/街道建筑核对图.html',import.meta.url),
  page.replace('/*SCENE*/',()=>JSON.stringify(data).replaceAll('<','\\u003c')));
