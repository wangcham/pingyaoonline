import * as T from 'three';
import {addDessertCourt} from './shuguang-dessert-court.js';
import {addShuguangWestCourt} from './shuguang-west-court.js';
import {marketYard} from './market-yard.js';
import {fillLiugenMarket} from './liugen-market.js';
import {fillYonganSouth} from './yongan-south.js';
import {addMercuryWindow} from './mercury-window.js';
import {fillSouthCourts} from './yongan-courts.js';
import {xinhuaResidence} from './xinhua-residence.js';
import {clearanceRect} from './road-clearance.js';
import {woodSeat,litterStation,binLabels} from './tiansen-apron.js';
import {addParkedScooters} from './street-scooters.js';

const {origin,angle}=xinhuaResidence,c=Math.cos(angle),s=Math.sin(angle);
const view=([u,y,v])=>[origin[0]+u*c+v*s,y,origin[1]-u*s+v*c];
export const xiguanRowStops=[
 ["上西关街东行",[149.82,2.002,11.9],[178.021,1.838,13.399]],
 ["牛牛麻辣拌",[251.714,1.883,1.846],[253.637,1.858,-6.617]],
 ["东段俯瞰",[197,108,53],[197,0,47]],
 ["街角近景",[154.4,2.3,16.61],[165.755,1.432,20.241]],
 ["楼前场院",[158,2.218,52],[194.14,2.053,45.21]],
 ["夜间门头",[250.275,1.828,1.611],[253.381,2.041,-6.51]],
 ["双排楼间",[228.941,1.878,80.959],[177.067,1.852,80.505]],
 ["西巷俯瞰",[16,132,103],[16,0,78]],
 ["西巷院里",[-60.816,1.963,65.152],[-30.671,2.147,65.555]],
 ["永安路西院",[94.416,2.015,93.046],[68.353,1.848,92.512]],
 ["南支巷",[17.253,2.721,52.465],[16.826,2.14,81.691]],
 ["居住巷口",[252.564,1.99,58.272],[249.816,1.997,32.638]],
 ["永安街北向",[107.45,2.145,24.578],[106.991,2.414,-23.015]]
].map(([label,eye,target])=>({name:'上西关街 · '+label,eye:view(eye),target:view(target),
 keywords:'永安北路 上西关街 '+label,address:'上西关街与永安北路周边 · 楼排按底图，街具和门面为推测'}));

// Project onto the existing mapped bay without displacing the neighbouring
// shop. The colours and curtain are an interpretation of nearby food shops.
function addMixShop(site,p,mark){
 const [x,z]=site.local([p.x,p.z]),a=p.angle-angle,ca=Math.cos(a),sa=Math.sin(a);
 const at=(u,v)=>[x+u*ca+v*sa,z-u*sa+v*ca];
 const box=(col,u,y,v,w,h,d,turn=0)=>{
  const [px,pz]=at(u,v);site.box(col,px,y,pz,w,h,d,a+turn);
 };
 const [fx,fz]=at(0,1.31);mark('store',fx,fz,p.w,2.428,a);
 box('#cdc1ac',0,1.887,.325,p.w,3.289,.293);
 box('#332d28',0,1.623,.494,4.612,2.717,.113);
 box('#978d7d',0,.257,1.158,p.w,.139,1.937);
 box('#c7bca8',0,.279,2.286,p.w-.24,.095,.413);
 box('#8d3021',0,3.456,.762,p.w,.914,1.287);
 const [mx,mz]=at(0,1.419);
 const sign=site.sign(p.name,mx,3.464,mz,p.w-.098,.907,a,'#a23125','#ffe8ac');
 sign.name='牛牛麻辣拌 · 上西关街';
 for(const k of [-1,1]){
  box('#d5cbb9',k*2.454,1.577,.632,.398,2.889,.836);
  box('#a72c20',k*2.451,1.712,1.069,.261,1.942,.03);
  const [sx,sz]=at(k*2.451,1.096);
  const card=site.sign('',sx,1.713,sz,.258,1.928,a);
  const canvas=card.material.map.image;canvas.width=120;canvas.height=880;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#a72c20';ctx.fillRect(0,0,120,880);
  ctx.fillStyle='#ffe0a1';ctx.font='bold 94px "Microsoft YaHei",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  [...(k===1?'一碗热汤迎远客':'满街香气暖归人')].forEach((ch,i)=>ctx.fillText(ch,60,79+i*119,109));
  box('#404444',k*1.06,1.501,.983,.087,2.47,.065);
  box('#6c7672',k*1.648,1.564,.978,1.06,2.388,.051);
  box('#403f3a',k*1.633,1.68,1.025,1.066,.065,.037);
  for(const h of [.448,2.618])box('#383b37',k*1.472,h,1.495,.068,.093,1.326,k*.681);
  box('#363937',k*1.888,1.543,2.016,.073,2.215,.081);
  box('#c8ae7d',k*1.759,1.493,1.904,.062,.517,.065);
 }
 const curtain=new T.MeshStandardMaterial({color:'#b7c6bd',transparent:true,opacity:.58,depthWrite:false,side:T.DoubleSide});
 const panel=new T.PlaneGeometry(.224,2.153);
 for(let i=-4;i<=4;i++){
  const [px,pz]=at(i*.218,.946+Math.abs(i)*.011);
  const m=new T.Mesh(panel,curtain);m.position.set(px,1.477,pz);m.rotation.y=a+(i%2?-.122:.096);site.root.add(m);
  box('#acad9e',i*.218+.102,1.466,.981,.023,2.14,.019);
 }
 for(let j=-2;j<=2;j++)box('#927359',0,2.823+j*.063,1.095,4.548,.055,.088);
 for(const k of [-1,0,1]){
  const [lx,lz]=at(k*1.651,1.101);
  site.part('lantern','#ffe4b7',lx,2.981,lz,.352,.047,.233,a);
 }
 // Low stool and stack of reusable takeaway crates.
 box('#523f32',-2.35,1.036,1.68,.505,.082,.491);
 for(const i of [-1,1])for(const j of [-1,1])box('#453a30',-2.35+i*.195,.648,1.68+j*.18,.054,.732,.051);
 for(let j=0;j<2;j++){
  box('#946d40',2.376,.486+j*.307,1.62,.536,.292,.727);
  for(let k=0;k<3;k++)box('#5f492e',2.376,.406+j*.307+k*.086,1.991,.471,.028,.022);
 }
}

// All dimensions here are in the same entrance frame as 西5号. The route
// between rows is left open. Furniture fits inside the planted side strips.
export function addXiguanRows(site,surface,cars,shopBays){
 const {box,part,trees}=site,pads=[],fixtures=[],bins=[],bikes=[],lanes=[];
 const mark=(kind,...args)=>fixtures.push({kind,ring:clearanceRect(...args)});
 const pad=(ring,color='#adaea4',y=.164,kind='asphalt')=>{
  pads.push(ring);surface.polygon(ring,color,y,kind);
 };
 const court=(l,r,n,b)=>pad([[l,n],[r,n],[r,b],[l,b]]);
 // Subgrade only. Preserve the existing .1075 m carriageway, markings and
 // road data, but keep grass from showing through the thin shoulder seam.
 for(const [a,b,width] of [
  [[75.9,14.041],[107.74,14.06],7.99],[[107.74,14.06],[137.3,10.71],7.99],
  [[137.3,10.71],[148.58,11.18],7.99],[[148.58,11.18],[261,16.207],7.99],
  [[108.43,-56.9],[106.81,109.59],8.18],[[18.62,14.01],[16.14,112.16],12.455],
  [[148.58,11.18],[147.74,114.67],10.019],[[250.73,15.75],[248.5,117.89],13.713]
 ])surface.strip(a,b,width,'#888780',.094,'asphalt');
 const road=x=>11.18+(x-148.58)*.04475;
 const band=(l,r,j,k,col,y)=>pad([[l,road(l)+j],[r,road(r)+j],[r,road(r)+k],[l,road(l)+k]],col,y,'paving');
 band(145.732,261.24,-9.163,-3.56,'#bfbcb1',.219);
 band(151.455,247.531,3.568,9.108,'#c3bfb2',.218);
 band(253.699,261.24,3.568,9.108,'#c3bfb2',.218);
 for(const [l,r,side] of [[145.74,261.24,-1],[151.455,247.53,1]]){
  band(l,r,side*4.042-.078,side*4.042+.078,'#948269',.231);
  for(let u=l+.768;u<r-.754;u+=1.541)box('#a6a396',u,.161,road(u)+side*3.662,1.522,.178,.167,-.04473);
  for(let u=l+4.3;u<r-1;u+=13.27){
   const z=road(u)+side*3.868;
   box('#6f6a62',u,.231,z,.711,.036,.204,-.04473);
   for(let j=-5;j<=5;j++)box('#3c4445',u+j*.059,.256,z+j*.0027,.03,.021,.172,-.04473);
  }
 }
 band(154.472,261.24,-14.79,-9.151,'#b1afa8',.193);
 court(154.47,261.24,-6.951,2.031);
 band(151.461,245.47,9.053,14.35,'#aaa69a',.163);
 // East corner of 上西关街. The southern side lane is skew to the shop row.
 pad([[151.32,24.265],[245.62,24.265],[243.026,112.867],[150.597,111.769]]);
 // Western and central courts. Keep the original side lanes and road approaches.
 pad([[-69.486,46.711],[13.385,46.743],[13.267,109.227],[-70.811,108.21]]);
 pad([[23.423,48.034],[102.022,48.122],[102.016,110.807],[22.291,109.23]]);
 function garden(x,z,w,d,n,a=0){
  mark('garden',x,z,w,d,a);
  box('#a6a191',x,.278,z,w,.246,d,a);
  box('#5c6642',x,.404,z,w-.236,.034,d-.218,a);
  const point=t=>[x+t*Math.cos(a),z-t*Math.sin(a)];
  for(let i=0;i<n;i++){
   const [u,v]=point((i+.5)*w/n-w/2);
   trees.tree({x:u,z:v,height:4.872+Math.cos(x+i)*.937,crown:2.984+.48*Math.sin(i+z),base:.414},Math.abs(Math.round(u*607+v)));
  }
  for(let j=0;j<Math.floor(w/.842);j++){
   const [u,v]=point(-w/2+.524+j*.842);
   part('foliage',j%2?'#5b733e':'#637e50',u,.724,v,1.126,.851,Math.min(1.447,d-.171),a);
   if(j%4)part('globe',j%2?'#dca653':'#d17c79',u-.07,.981,v+.287,.198,.184,.187);
  }
 }
 function bin(u,v){
  mark('bin',u,v,.607,1.047);litterStation(site,u,v);bins.push({kind:'bin',u,v});
 }
 function seat(u,v){
  mark('bench',u,v,.747,2.156);woodSeat(site,u,v);
 }
 function pole(u,v,h){
  mark('lamp',u,v,.427,.427);
  part('stem','#525e5e',u,h/2,v,.154,h,.154);part('stem','#495753',u,.543,v,.34,.822,.34);
  box('#455251',u,h,v,.63,.087,.611);
  part('lantern','#f8e5b2',u,h+.209,v,.377,.412,.389);box('#48514f',u,h+.437,v,.689,.103,.646);
 }
 function cycleRack(u,v,n,a=0,covers=[]){
  const ca=Math.cos(a),sa=Math.sin(a);
  mark('scooters',u,v,1.077*n,2.16,a);
  for(let j=0;j<=n;j++){
   const t=(j-n/2)*1.053;
   box('#d6d3bd',u+t*ca,.231,v-t*sa,.057,.029,2.106,a);
   if(j===n||j===2)continue;
   bikes.push({u:u+(t+.522)*ca,v:v-(t+.522)*sa,angle:a+.071*Math.cos(t),cover:covers[j],side:covers.length?'曙光小区 · 非机动车位':'上西关街 · 非机动车位'});
  }
 }

 // Tree grates and compact lamp bases between the shop thresholds and
 // walking line. Open the pavement in front of the covered doorways.
 for(const side of [-1,1]){
  const xs=side<0?[155.26,177.887,185.384,198.681,206.336,222.51,238.663,258.21]:[154.697,159.521,173.401,182.04,197.56,207.003,221.61,239.38];
  for(const [i,x] of xs.entries()){
   const z=road(x)+side*6.145;
   mark('tree',x,z,1.334,1.222);
   box('#918b7f',x,.248,z,1.332,.122,1.216);
   for(let k=-5;k<=5;k++)box('#4b574b',x+k*.112,.328,z,.074,.033,1.072);
   for(const k of [-1,1])box('#836952',x+k*.341,.968,z,.051,1.48,.067,0,0,k*.36);
   trees.tree({x,z,height:5.64+.657*Math.sin(i),crown:3.65,base:.313},i+400+side*10);
  }
  for(const x of [164.318,193.713,217.896,242.383])pole(x,road(x)+side*6.162,4.809);
 }
 for(const [x,z] of [[157.614,5.552],[178.414,18.622],[203.075,7.174],[226.364,20.404],[246.185,7.667]])bin(x,z);
 const shop=shopBays.find(b=>b.name==='牛牛麻辣拌');
 if(shop)addMixShop(site,shop,mark);
 // Keep the shop forecourt free along the north entrance, with seating
 // to either side of the passage rather than across the main sightline.
 garden(235.681,-2.675,11.945,2.728,2);garden(245.89,2.945,6.446,2.465,1);
 seat(241.014,2.994);bin(241.116,1.056);
 cycleRack(230.513,3.033,7);cycleRack(258.11,-2.48,4);
 // Parallel low-rise rows follow the roof orientation (a little under one
 // degree off the street axis). Front and rear entrances alternate every
 // four bays. The clear centre is also the route for visitors on foot.
 const skew=.01624;
 for(const [u,v,w,index] of [[-28.248,65.224,73,0],[-28.211,87.976,73,1],[65.31,68.667,69,2],
  [65.40,92.701,69,3],[188.243,80.691,67,4]]){
  const z=t=>v+t*skew;
  lanes.push([[u-w/2,z(-w/2)],[u+w/2,z(w/2)]]);
  surface.strip(...lanes.at(-1),3.581,'#999994',.193,'asphalt');
  for(const k of [-1,1])surface.strip([u-w/2,z(-w/2)+1.851*k],[u+w/2,z(w/2)+1.851*k],.094,'#706c63',.197);
  for(let j=-2;j<=2;j++){
   const t=j*14.002,side=(index+j)%2?1:-1;
   const a=z(t)+side*2.952,b=z(t)-side*3.029;
   garden(u+t,a,6.258,1.593,2,-skew);
   if(!j||j===-2)bin(u+t-3.882,a);
   if(j===1||j===-1)pole(u+t+3.977,a,3.266);
   if((index+j)%3===0)cycleRack(u+t,b,4,side>0?Math.PI:0);
   else{
    // Low storage box, pots and water meter grilles under the window.
    mark('pots',u+t,b,2.372,.707);
    box('#838d86',u+t,.602,b,.794,.81,.521);
    box('#626b66',u+t,.995,b,.862,.049,.634);
    for(let q=0;q<5;q++)box('#4c5550',u+t,.374+q*.059,b+.271,.627,.026,.019);
    for(const k of [-1,1]){
     const x=u+t+k*.828;
     part('stem','#a66a45',x,.423,b,.398,.447,.408);
     part('foliage','#5a7b43',x,.858,b,.564,.79,.578);
     for(const n of [-1,0,1])part('globe',n?'#dba35c':'#b45148',x+.142*n,1.152,b,.105,.18,.127);
    }
   }
  }
 }
 // A shared forecourt with a marked badminton court and two table-tennis
 // tables. Equipment and surface colours are illustrative, not surveyed.
 function badminton(x,z){
  mark('badminton',x,z,16.833,8.906);
  pad(clearanceRect(x,z,16.833,8.904),'#769b88',.219);
  pad(clearanceRect(x,z,13.4,6.1),'#477f70',.235);
  for(const side of [-1,1]){
   for(const v of [2.59,3.05])box('#efeada',x,.246,z+side*v,13.44,.013,.043);
   for(const u of [1.98,5.94,6.7])box('#efeada',x+side*u,.246,z,.043,.013,6.118);
   box('#efeada',x+side*4.34,.246,z,4.724,.013,.044);
   part('stem','#37615c',x,.997,z+side*3.123,.086,1.533,.086);
   box('#354743',x,.31,z+side*3.123,.654,.134,.292);
  }
  for(let i=-38;i<=38;i++)box('#474d49',x,1.391,z+i*.081,.012,.697,.009);
  for(let i=0;i<=9;i++)box('#4a514f',x,1.048+i*.075,z,.011,.012,6.236);
  box('#ede9d7',x,1.749,z,.027,.046,6.241);
 }
 badminton(186.733,44.619);
 function table(x,z){
  mark('pingpong',x,z,4.93,2.987);
  box('#376585',x,.927,z,2.74,.086,1.525);
  box('#ede7cf',x,.978,z,2.74,.014,.017);
  for(const k of [-1,1]){
   box('#eee9dc',x,.978,z+k*.746,2.74,.013,.031);
   box('#eee9dc',x+k*1.354,.978,z,.024,.013,1.526);
   box('#505e65',x+k*.931,.552,z,.118,.694,1.147);
   box('#acb0a5',x+k*.931,.269,z,.353,.113,1.29);
  }
  box('#859696',x,1.052,z,.024,.152,1.795);
  box('#d0d3cb',x,1.131,z,.039,.017,1.799);
 }
 table(204.484,41.447);table(204.484,47.542);
 for(const p of [[164.817,33.642,15.582,2.371,3],[189.224,34.793,15.389,2.438,3],[213.961,35.401,15.462,2.483,3],
  [162.451,55.793,14.663,2.43,3],[186.494,55.954,16.388,2.429,3],[210.221,56.975,16.188,2.707,3],
  [231.321,65.052,19.328,3.276,4,Math.PI/2],[231.744,93.537,16.668,3.133,3,Math.PI/2],
  [168.081,109.632,22.231,2.217,4],[202.96,110.492,23.544,2.49,4],[239.699,44.701,30.526,3.114,6,Math.PI/2]])garden(...p);
 for(const [x,z] of [[176.719,41.673],[176.719,46.18],[198.434,44.452],[210.653,44.164],[228.181,64.556],[228.311,91.712]])seat(x,z);
 for(const [x,z] of [[176.694,43.709],[198.44,46.668],[227.924,67.193],[227.928,94.261]])bin(x,z);
 for(const [x,z] of [[174.759,35.48],[198.403,35.841],[198.411,54.633],[225.141,36.761],[235.13,79.972],[223.181,108.925]])pole(x,z,4.228);
 function bays(x,z,n){
  mark('cars',x,z,2.736*n+.108,5.153);
  for(let i=0;i<=n;i++)box('#e6dfd1',x+(i-n/2)*2.736,.194,z,.053,.019,5.143);
  for(let i=0;i<n;i++){
   const u=x+(i-(n-1)/2)*2.736;
   for(const k of [-1,1])box('#534f45',u+.637*k,.269,z-1.864,.508,.156,.172);
   if(i%4!==2)cars.car(u,z,.185,i%2?Math.PI:0,['#d8d5ca','#5e6871','#6e5149','#adad9e','#e8e6de'][i%5],4.412,1.536);
  }
 }
 bays(163.477,44.524,7);bays(222.414,44.684,7);bays(168.002,104.13,7);bays(201.999,105.017,8);
 cycleRack(233.91,46.926,8,Math.PI/2);cycleRack(96.604,45.151,4);
 const firstPad=pads.length,firstFixture=fixtures.length,firstBike=bikes.length;
 const paths=fillSouthCourts(site,surface,{garden,seat,pole,bin,cycleRack,bays,mark,pad});
 site.root.userData.courts={pads:pads.splice(firstPad),fixtures:fixtures.splice(firstFixture),lanes:paths,bikes:bikes.slice(firstBike),estimated:true};
 const start=bikes.length;
 const windowInfo=addMercuryWindow(site,{surface,garden,seat,pole,bin,cycleRack,bays,mark,pad});
 site.root.userData.mercury={...windowInfo,pads:pads.splice(firstPad),fixtures:fixtures.splice(firstFixture),bikes:bikes.slice(start)};
 const from=bikes.length;
 const lanesSouth=fillYonganSouth(site,{surface,garden,seat,pole,bin,cycleRack,bays,mark,pad});
 site.root.userData.south={pads:pads.splice(firstPad),fixtures:fixtures.splice(firstFixture),lanes:lanesSouth,bikes:bikes.slice(from),estimated:true};
 const marketStart=bikes.length;
 const market=fillLiugenMarket(site,{surface,garden,seat,pole,bin,cycleRack,bays,mark,pad});
 site.root.userData.market={pads:pads.splice(firstPad),fixtures:fixtures.splice(firstFixture),lanes:market.lanes,bikes:bikes.slice(marketStart),estimated:true};
 const yardStart=bikes.length;
 const yardLanes=marketYard(site,{surface,garden,seat,pole,bin,cycleRack,bays,mark,pad});
 site.root.userData.yard={pads:pads.splice(firstPad),fixtures:fixtures.splice(firstFixture),lanes:yardLanes,bikes:bikes.slice(yardStart),estimated:true};
 const westStart=bikes.length;
 const westLanes=addShuguangWestCourt(site,{surface,garden,seat,pole,bin,cycleRack,bays,mark,pad});
 site.root.userData.shuguangWest={pads:pads.splice(firstPad),fixtures:fixtures.splice(firstFixture),lanes:westLanes,bikes:bikes.slice(westStart),estimated:true};
 const dessertStart=bikes.length;
 const dessertLanes=addDessertCourt(site,{surface,garden,seat,pole,bin,cycleRack,bays,mark,pad});
 site.root.userData.dessert={pads:pads.splice(firstPad),fixtures:fixtures.splice(firstFixture),lanes:dessertLanes,bikes:bikes.slice(dessertStart),estimated:true};
 const labels=binLabels(site.root,bins);labels.name='上西关街 · 院巷分类桶';
 const scooters=addParkedScooters(site.root,bikes,()=>.214,176);
 site.root.userData.rows={pads,fixtures,lanes,bikes:bikes.slice(0,firstBike),estimated:true};
 return {update:market.update,dispose(){labels.material.map.dispose();scooters.dispose();}};
}
