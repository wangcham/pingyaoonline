import {mapData} from './map-data.js';
import {citySurfaceRoads} from './city-extension.js';
import {regionalClearanceRoads,regionalOpenGround} from './regional-survey.js';
import {westLinkAlleys,westLinkOpenGround} from './west-link-survey.js';
import {westNeighbourIntersects} from './west-neighbourhood-data.js';
import {isWestInteriorStudy} from './west-block-layout.js';
import {isStreetDetailParcel} from './street-detail.js';
import {schoolSiteIntersects} from './school-sites-data.js';
import {westSiteIntersectsRing} from './west-sites-data.js';
import {clearanceRect,clearancePolygonsOverlap,createRoadClearance} from './road-clearance.js';
import {makeGrid,segments,sample} from './geography.js';
import {createUrbanBatch} from './urban-batch.js';
import {westGroundHeight} from './west-terrain.js';

// The northern roads are unnamed in the local map. Iron north is a district label.
const northRoad=[[-2183.5,-790.9],[-2115.8,-434.4],[-2089.6,-294.1],[-2068.3,-201.1],[-2042.4,-146.2]];
const northConnection=[[-2042.4,-146.2],[-2051.3,-144.4],[-2072.8,-145.7],[-2240.4,-205.2],[-2252.1,-205],[-2258.3,-194.3],[-2277.4,-14.5],[-2278.2,3.7],[-2281.1,76.3],[-2284.4,107.5],[-2294.2,126.5],[-2344.3,172],[-2413,231.8],[-2420,235.4],[-2438.2,244.5],[-2500.9,258.1],[-2449.5,284.2],[-2418.7,315.7],[-2410.7,325.2],[-2371.8,293],[-2359,285.5],[-2318.9,249.5],[-2211.3,160.7],[-2202.1,172.3],[-2130.1,174.3],[-2114.3,175.7],[-2108.8,182.2],[-2101.4,186.3],[-2093.1,187.7],[-2085.1,186.3]];
const yongan=[[-2085.1,186.3],[-2006.1,686.6],[-1967.6,930.7]];
const upperWest=[[-1967.6,930.7],[-2055.5,945.4],[-2144.3,960.3],[-2156.6,962.4],[-2246.9,977.5],[-2310.7,988.2],[-2757.5,1063.1]];
const gardenConnection=[[-2757.5,1063.1],[-2536.4,1427.9]];
const liugen=[[-2536.4,1427.9],[-2554.4,1430.1],[-3058.5,1530.3],[-3077.9,1534.7]];
const gardenApproach=[[-3077.9,1534.7],[-3159.7,1403.6],[-3191.1,1367.1]];
export const westShoppingRoute=[northRoad,northConnection,yongan,upperWest,gardenConnection,liugen,gardenApproach].flatMap((p,i)=>i?p.slice(1):p);

const lowerWest=citySurfaceRoads.find(([, ,name,p])=>name==='下西关街'&&p[0][0]<-2000)[3];
export const westShoppingFrontageStreets=[
 ['铁北片区',7,northRoad],
 ['铁北片区',5.5,[[-2115.8,-434.4],[-1893.5,-468.2],[-1876.9,-471.2],[-1780.4,-500],[-1679.7,-526.5],[-1608.5,-583.3]]],
 ['铁北片区',5.5,northConnection.slice(0,15)],
 ['下西关街',7,lowerWest],['永安北路',7,yongan],['上西关街',7,upperWest],
 ['柳根花园连接路',7,gardenConnection],['柳根街',9,liugen],
];

export const westShoppingStops=[
 {name:'铁北 · 沿街店面',short:'铁北',eye:[-2130,3.2,-509],target:[-2114,2.6,-442]},
 {name:'下西关街 · 铁北至柳根花园',short:'下西关街',eye:[-2057,3.2,160],target:[-2007,2.6,153]},
 {name:'永安北路 · 沿街底商',short:'永安北路',eye:[-2042,3.2,454],target:[-2023,2.6,523]},
 {name:'上西关街 · 西段店面',short:'上西关街',eye:[-2354,3.2,994],target:[-2412,2.6,1006]},
 {name:'柳根花园 · 社区底商',short:'柳根花园',eye:[-3126,4,1400],target:[-3090,2.6,1367]},
].map(p=>({...p,keywords:'铁北 下西关街 柳根花园 西城沿街店铺',address:`${p.short} · 沿街店面和用途包含示意`}));

const streetClearance=createRoadClearance([
 ...regionalClearanceRoads.map(r=>['motorway','motorway_link','trunk','trunk_link','footway','path','pedestrian','cycleway','steps'].includes(r[0])?['service',r[1],r[2],r[3]]:r),
 ...westLinkAlleys.map(p=>['service',p.width,'街坊巷道',p.points]),
]);

export function planWestShoppingFrontages(occupied){
 const grid=makeGrid(60),blocks=[],shops=[];
 function add(ring){
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
  grid.add(ring,Math.min(...xs)-18,Math.min(...zs)-18,Math.max(...xs)+18,Math.max(...zs)+18);
 }
 for(const ring of [...mapData.areas.map(([,r])=>r),...regionalOpenGround.map(g=>g.ring),...westLinkOpenGround.map(g=>g.ring),...occupied])add(ring);
 for(const [road,width,path] of westShoppingFrontageStreets)for(const line of segments(path)){
  const dx=(line.end[0]-line.start[0])/line.length,dz=(line.end[1]-line.start[1])/line.length;
  for(let t=19;t<line.length-15;t+=32)for(const side of [-1,1]){
   const [cx,cz]=sample(line,t/line.length),nx=-dz*side,nz=dx*side;
   const w=14+Math.abs(Math.round(cx+cz))%4,d=7.6;
   const offset=width/2+4.5+d/2;
   const x=cx+nx*offset,z=cz+nz*offset,angle=Math.atan2(-nx,-nz);
   const ring=clearanceRect(x,z,w,d,angle),envelope=clearanceRect(x-nx*.65,z-nz*.65,w+.8,d+2.9,angle);
   if(!streetClearance.clear(envelope)||grid.at(x,z).some(r=>clearancePolygonsOverlap(r,envelope))
     ||westNeighbourIntersects(envelope)||schoolSiteIntersects(envelope)||westSiteIntersectsRing(envelope)
     ||envelope.some(p=>isWestInteriorStudy(...p)||isStreetDetailParcel(...p,2)))continue;
   const height=Math.abs(Math.round(cx*3+cz*2))%3===0?6.9:3.95;
   const base=Math.max(...ring.map(([a,b])=>westGroundHeight(a,b)))+.06,id=`west-route-shop-${blocks.length+1}`;
   add(envelope);blocks.push({id,road,x,z,w,d,height,angle,ring,envelope,base,estimated:true});
   for(let i=0;i<3;i++){
    const bay=w/3,along=(i-1)*bay,frontX=x-nx*d/2+Math.cos(angle)*along,frontZ=z-nz*d/2-Math.sin(angle)*along;
    shops.push({x:frontX,z:frontZ,w:bay-.2,angle,base,road,buildingId:id,variant:(blocks.length*5+i*7)%12,estimated:true});
   }
  }
 }
 return {blocks,shops};
}

export function addWestShoppingBuildings(scene,layout){
 const batch=createUrbanBatch(scene,{chunkSize:180});
 for(const p of layout.blocks){
  const {x,z,w,d,height,angle,base}=p;
  const box=(color,u,y,v,width,h,depth)=>(color==='#60747a'?batch.window:batch.box)(color,x+u*Math.cos(angle)+v*Math.sin(angle),base+y,z-u*Math.sin(angle)+v*Math.cos(angle),width,h,depth,angle);
  box('#b8ac98',0,height/2,0,w,height,d);
  box('#807b70',0,height+.08,0,w+.2,.16,d+.2);
  box('#c5b9a6',0,height+.22,d/2-.08,w,.44,.17);
  box('#aaa392',0,.065,d/2+.78,w,.13,1.56);
  if(height>5)for(let i=-2;i<=2;i++){
   box('#dfd6c5',i*w/5,5.16,d/2+.05,1.72,1.86,.13);
   box('#60747a',i*w/5,5.16,d/2+.13,1.48,1.65,.05);
   box('#b5ab98',i*w/5,4.26,d/2+.2,1.79,.09,.32);
  }
 }
 const root=batch.finish();root.name='铁北至柳根花园 · 沿街补建铺房';
 root.userData.heightRecords=layout.blocks;
 return root;
}
