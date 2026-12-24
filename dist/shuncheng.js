import * as T from 'three';
import {campusCommerceShops} from './campus-commerce-data.js';
import {mapData} from './map-data.js';
import {sample, segments,createRingQuery} from './geography.js';
import {geographicToLocal} from './landmarks/coordinates.js';
import {westGroundHeight} from './west-terrain.js';
import {atYufengAccess} from './west-road-layout.js';
import {resolveBuildingHeight} from './building-heights.js';
import {clearanceRect,clearancePolygonsOverlap} from './road-clearance.js';
import {createStreetSurfaceMaterial} from './street-surfaces.js';
import {createUrbanBatch} from './urban-batch.js';
import {createWindowMaterial} from './building-lighting.js';

// Roofs traced from the WGS84 station-area imagery export; dimensions are local meters.
const stationImagePoint=(u,v)=>[
  (112.158+u/1320*.0088-112.1815)*111320*Math.cos(37.204*Math.PI/180),
  (37.204-(37.2076-v/810*.0054))*111320,
];
const stationStreetPlots=[
  [875,392,48,29,-Math.PI/2,1,'#8b907f','#a9ada7','家家利超市','顺城路25号'],
  [726,462,20,15,2.23,1,'#605d4b','#c4bbaa','万福隆超市总店','顺城路9号'],
  [584,357,26,11,2.23,1,'#96a79d','#bcb5a3'],
  [649,418,22,10,2.23,2,'#726f63','#afa795'],
  [679,437,12,8,2.23,1,'#646454','#c1b39d'],
  [751,496,20,10,2.23,1,'#69695d','#b5a48f'],
  [776,532,26,12,2.23,2,'#777971','#bbb2a4'],
  [807,573,22,11,2.23,1,'#646b63','#b5ab9e'],
  [834,611,18,9,2.23,1,'#696e63','#c4baa7'],
  [728,317,19,10,-.91,1,'#4d544e','#9e9d8d'],
  [758,346,24,11,-.91,2,'#7d8175','#c2b7a3'],
  [853,458,20,10,-.91,1,'#777b6a','#ada591'],
  [943,549,23,12,-.91,2,'#69796c','#a5aa9b'],
  [963,598,17,10,-.91,1,'#646658','#b7ac99'],
].map(([u,v,w,d,yaw,floors,roof,wall,name,address])=>{
  const [x,z]=stationImagePoint(u,v);return {x,z,w,d,yaw,floors,roof,wall,name,address};
});
export const stationStreetRings=stationStreetPlots.map(({x,z,w,d,yaw})=>{
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]]
    .map(([u,v])=>[x+u*c+v*s,z-u*s+v*c]);
});
// OSM way 1444979901 v1, 2025-10-26. Node order and source precision retained.
// Only the parking outline is mapped. The apron against the station steps
// follows the model frontage up to that outline, informed by the Amap photo.
export const railStationParkingRing=[
  [112.1621702,37.2064072],[112.1624668,37.2061476],
  [112.1618957,37.2058039],[112.1616432,37.2060363],
].map(point=>geographicToLocal(point));
const railStationApronCorner=u=>[-1754+u*Math.cos(.56)+11.5*Math.sin(.56),-284-u*Math.sin(.56)+11.5*Math.cos(.56)];
const railStationApron=[railStationApronCorner(-35.5),railStationApronCorner(25.5),railStationParkingRing[0],railStationParkingRing[3]];
const railStationOpenAreas=[railStationParkingRing,railStationApron];
const railStationOpenQueries=railStationOpenAreas.map(createRingQuery);
const stationReservedRings=[...stationStreetRings,...railStationOpenAreas];
export function stationStreetIntersects(ring){return stationReservedRings.some(p=>clearancePolygonsOverlap(p,ring));}

// Junction names checked against AMap road-relative addresses (2026-12-09).
// Place IDs can be opened at https://www.amap.com/place/<id>.
// 益民 B0MR0RIKVF/B0HKO9JH3G; 柳根 B016200MHT/B0LA9UVM3O; 桃李 B0M2ANXT1F;
// 金融 B0G3OA8X2F/B0G0X707M7; 艺苑东/西 B0FFI20JDH/B0LKZ1GYEU.
const junctions = [
  {name:'中都街 × 顺城北路',x:-1721,z:-195,bearing:-.66,type:'station',width:19,
    note:'站前斜接路口 · 平遥站和站前广场',look:[-1757,3,-250]},
  {name:'下西关街 × 顺城北路',x:-1523,z:96,bearing:-.126,type:'mall',width:12,
    note:'陶源丰新天地、宇峰购物广场和万人商厦',eye:[-1540,8,105],look:[-1470,8,99]},
  {name:'益民街 × 顺城北路',x:-1469,z:662,bearing:-.026,type:'branch',width:6,
    note:'益民街从西侧接入 · 田森商场北侧'},
  {name:'上西关街 × 顺城路转盘',x:-1440,z:870,bearing:-.11,type:'roundabout',width:7,
    note:'环形入口和中央绿岛 · 通往上西门与永安路',eye:[-1467,12,911],look:[-1431,3,861]},
  {name:'柳根街 × 顺城北路／顺城南路',x:-1396,z:1220,bearing:-.183,type:'garden',width:20,
    note:'路西为柳根西街，路东为柳根中街'},
  {name:'顺城南路 · 柳根街南侧支路',x:-1386,z:1303,bearing:-.25,type:'local',width:6,
    note:'东西侧社区支路 · 路名待核实'},
  {name:'桃李街 × 顺城南路',x:-1370,z:1440,bearing:-.16,type:'branch',width:5.5,
    note:'桃李街由东侧接入顺城南路'},
  {name:'曙光街 × 顺城南路',x:-1331,z:1764,bearing:-.16,type:'hotel',width:16,
    note:'多车道交叉口 · 西北侧为全季酒店（曙光西街1号）'},
  {name:'金融西街 × 顺城南路',x:-1312,z:1898,bearing:-.18,type:'branch',width:5.5,
    note:'金融西街由东侧接入顺城南路'},
  {name:'顺城南路 · 双林大道北侧支路',x:-1276,z:2152,bearing:.42,type:'local',width:5,
    note:'东侧斜接，随后进入双林大道大路口 · 路名待核实'},
  {name:'双林大道 × 顺城南路',x:-1267,z:2215,bearing:-.19,type:'boulevard',width:32,
    note:'全线最宽的东西向干道之一 · 双幅车道和较长的过街距离'},
  {name:'艺苑街 × 顺城南路',x:-1173,z:2711,bearing:-.191,type:'outer',width:21,
    note:'路西为艺苑西街，路东为艺苑东街'},
  {name:'顺城南路 · 南段支路',x:-995,z:3596,bearing:-.19,type:'local',width:5.5,
    note:'城南低密度路段 · 东侧接入支路，路名待核实'},
  {name:'顺城南路南端',x:-938,z:3877,bearing:0,type:'end',width:0,
    note:'本次公开路网的南端 · 道路两侧以低密度建筑为主'},
];

const scRoads = mapData.shunchengWays.map(path=>path[0][1]<path.at(-1)[1]?path:[...path].reverse());
const scSegments = scRoads.map(segments);

export const shunchengStops = junctions.map(junction=>{
  const {name,x,z,note,look,eye,type}=junction;
  const scale=type==='boulevard'?1.6:1;
  const eyeZ=type==='end'?z-42:z+34*scale;
  const routes=eyeZ<855?scSegments.slice(0,2):scSegments.slice(2);
  const laneXs=routes.map(lines=>roadAt(lines,eyeZ)).filter(v=>v!==null);
  const laneX=laneXs.length?Math.min(...laneXs):x-15;
  return {name,keywords:'顺城路全线 顺城路路口',address:note+' · 街景细节示意',
    eye:eye??[laneX,6.8*scale,eyeZ],target:look??[x+2,1.4,z+(type==='end'?0:-8)]};
});
shunchengStops.push(
  {name:'平遥站 · 进站口',keywords:'平遥火车站 火车站 中都街 台阶',address:'中都路14号 · 站房南侧',
    eye:[-1721,3.8,-222],target:[-1736,4.4,-268]},
  ...stationStreetPlots.filter(p=>p.name).map(({x,z,d,yaw,name,address})=>({
    name,keywords:'顺城北路 家家利 万福隆 超市',address,
    eye:name==='家家利超市'?[-1594,2.7,-119]:[x+Math.sin(yaw)*(d/2+9),2.3,z+Math.cos(yaw)*(d/2+9)],
    target:name==='家家利超市'?[-1581.2,4.7,-110]:[x,2.8,z],
  })),
);
const footprints = [
  {x:-1754,z:-284,w:81,d:23,h:10.5,angle:.56,base:'#b9b9b1',accent:'#72766f',name:'平遥站',kind:'station'},
  // AMap B0FFHCXAE7 is on the mapped hotel roof. B0FFH623HZ places the
  // police station on 柳根西街, outside this corridor.
];
const landscapeParcels=[
  {x:-1350,z:1169,w:60,d:51}, {x:-1458,z:1258,w:58,d:45},
  {x:-1206,z:2272,w:57,d:46}, {x:-1329,z:2247,w:62,d:42},
  {x:-1126,z:2748,w:68,d:48},
];

const stationHostNames=new Map(campusCommerceShops.map(p=>[p.hostId,p.name]));
const stationPlotOwner=p=>p.name??stationHostNames.get(`station-street-${p.x.toFixed(1)}`);
export const shunchengLandmarkRings = [
  ...footprints.map(p=>({name:p.name, ring:clearanceRect(p.x,p.z,p.w,p.d,p.kind==='station'?.56:0)})),
  ...stationStreetPlots.flatMap((p,i)=>stationPlotOwner(p)?[{name:stationPlotOwner(p),ring:stationStreetRings[i]}]:[]),
];
const shunchengParcelBoxes=[...footprints,...landscapeParcels];
const stationParcelQueries=stationStreetPlots.map(p=>({...p,c:Math.cos(p.yaw),s:Math.sin(p.yaw)}));
export function isShunchengParcel(x,z,radius) {
  return railStationOpenQueries.some(q=>q.contains(x,z,radius))||shunchengParcelBoxes.some(p=>
    Math.abs(p.x-x)<p.w/2+radius+3&&Math.abs(p.z-z)<p.d/2+radius+3)||
    stationParcelQueries.some(p=>{
      const dx=x-p.x,dz=z-p.z,c=p.c,s=p.s;
      return Math.abs(dx*c-dz*s)<p.w/2+radius&&Math.abs(dx*s+dz*c)<p.d/2+radius;
    });
}

function addJiajialiRoofSign(root,w,front,h){
  // The Amap storefront photo shows red cut-out lettering, sky between the
  // glyphs and slim supports above the glazing. The dated opening banner is
  // temporary; it gives no evidence for the facade hidden behind it.
  const batch=createUrbanBatch(root);
  const bandHeight=1.34,paneCount=Math.round(w/1.08),paneWidth=w/paneCount;
  const bandY=h-.52,z=front+.145;
  for(let i=0;i<paneCount;i++){
    const u=(i+.5-paneCount/2)*paneWidth;
    batch.box(['#7d9190','#819594','#798c8a','#819190'][i%4],u,bandY,z,paneWidth-.04,bandHeight,.06);
    batch.box('#657977',u,bandY-bandHeight*.39,z+.039,paneWidth-.04,bandHeight*.22,.016);
    batch.box('#4b5857',u-paneWidth/2,bandY,z+.055,.045,bandHeight+.07,.06);
  }
  for(const y of [bandY-bandHeight/2,bandY+bandHeight/2])
    batch.box('#394648',0,y,z+.038,w,.082,.12);

  const signWidth=15.5,signHeight=1.38,baseY=h+.55;
  for(const y of [h+.31,baseY+.24])
    batch.box('#49504d',0,y,front+.035,signWidth,.052,.06);
  for(let i=0;i<9;i++){
    const u=(i/8-.5)*(signWidth-.25),top=baseY+(i<6?.93:.60);
    batch.box('#565b57',u,(h+.21+top)/2,front+.035,.047,top-h-.21,.055);
    batch.box('#626660',u,h+.24,front-.18,.065,.06,.50);
  }
  batch.finish().name='家家利 · 连续带窗与屋顶字架';
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=240;
  const ctx=canvas.getContext('2d');
  ctx.textBaseline='alphabetic';ctx.textAlign='center';
  ctx.fillStyle='#ffffff';ctx.save();ctx.transform(1,0,-.12,1,27,0);
  ctx.font='900 213px "Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  // Scale horizontally as well as vertically to approximate the wide lettering.
  function word(text,x,width,y){
    ctx.save();ctx.translate(x,y);ctx.scale(width/Math.max(1,ctx.measureText(text).width),1);
    ctx.fillText(text,0,0);ctx.restore();
  }
  word('家家利超市',698,1340,211);ctx.restore();
  ctx.font='bold 141px "Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  word('平遥店',1705,604,211);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const material=new T.MeshStandardMaterial({map,alphaTest:.45,roughness:.59,metalness:.12,
    emissive:'#561125',emissiveMap:map,emissiveIntensity:0,side:T.DoubleSide});
  const letters=new T.InstancedMesh(new T.PlaneGeometry(signWidth,signHeight),material,3);
  const matrix=new T.Matrix4(),tint=new T.Color();
  for(let i=0;i<3;i++){
    letters.setMatrixAt(i,matrix.makeTranslation(0,baseY+signHeight/2,front+.095+i*.045));
    letters.setColorAt(i,tint.set(i===2?'#ac2336':'#792336'));
  }
  letters.name='家家利超市 平遥店 · 屋顶独立字';letters.userData.nightSign=true;
  letters.receiveShadow=true;letters.castShadow=true;root.add(letters);
}

function addStationStreetFronts(scene,box,namedBoard,roofIntersects){
  for(const [i,p] of stationStreetPlots.entries()){
    if(!stationPlotOwner(p)&&roofIntersects(stationStreetRings[i]))continue;
    const {x,z,w,d,yaw,roof,wall,name,floors}=p;
    const isJiajiali=name==='家家利超市', isWanfulong=name==='万福隆超市总店';
    const record=resolveBuildingHeight({x,z,w,d,angle:yaw,buildingType:'commercial',
      fallbackFloors:floors,levels:name?1:undefined,storeyHeight:isJiajiali?5.4:isWanfulong?4.8:3.28,
      source:name?'storefront-photo-visible-level':'',preferRasterHeight:!name});
    const h=record.height, front=d/2;
    const root=new T.Group();root.name=name??'顺城北路沿街铺面';
    root.position.set(x,westGroundHeight(x,z),z);root.rotation.y=yaw;scene.add(root);
    root.userData.buildingRecord={...record,id:`station-street-${x.toFixed(1)}`,name,x,z,w,d,angle:yaw,
      footprintSource:'Esri imagery trace',footprintEstimated:true};
    box(root,wall,0,h/2,0,w,h,d);
    box(root,roof,0,h+.12,0,w+.34,.24,d+.34);
    box(root,'#9e978a',0,.11,front+.95,w,.22,1.8);
    const count=Math.max(2,Math.round(w/(name?5.0:4.1))),bay=w/count;
    for(let i=0;i<count;i++){
      const u=(i+.5-count/2)*bay;
      const entry=i===Math.floor(count/2),doorWidth=bay*(entry?.85:.76);
      const shopGlass=isWanfulong?'#333c3e':'#516870';
      box(root,'#666760',u,1.42,front+.07,doorWidth+.18,2.72,.16);
      box(root,shopGlass,u,1.45,front+.17,doorWidth,2.46,.10);
      box(root,isWanfulong?'#574f46':'#b0aea0',u,1.45,front+.24,.055,2.46,.055);
      if(!entry)box(root,'#8b867b',u,.29,front+.24,doorWidth,.38,.13);
      if(!name){
        box(root,['#564d46','#6f7d73','#67605b'][i%3],u,2.98,front+.18,bay*.91,.45,.21);
        if(i%3===0)box(root,'#827d70',u,2.70,front+.45,bay*.92,.13,.7);
      }
    }
    for(let floor=1;floor<record.floors;floor++){
      const y=(floor+.54)*(h/record.floors);
      for(let i=0;i<count;i++){
        const u=(i+.5-count/2)*bay;
        for(const side of [-1,1]){
          box(root,'#bcb9ab',u,y,side*(front+.06),bay*.58,1.44,.15);
          box(root,'#4b626b',u,y,side*(front+.16),bay*.52,1.32,.10);
        }
      }
    }
    if(name){
      const ledge=isWanfulong?h-1.48:3.19;
      box(root,'#414747',0,ledge,front+.50,w+.22,.25,1.36);
      if(isJiajiali)addJiajialiRoofSign(root,w,front,h);
      else namedBoard(root,name,0,ledge+.84,front+.34,w*.88,1.28,0,'#a22321','#f0c73a');
    }
  }
}

function roadAt(lines,z) {
  const line=lines.find(s=>z>=s.start[1]&&z<=s.end[1]);
  if(!line) return null;
  const t=(z-line.start[1])/(line.end[1]-line.start[1]);
  return sample(line,t)[0];
}

export function createShunchengParking(group,ground=westGroundHeight){
  function profile(pairs){
    const shape=new T.Shape(pairs.map(([forward,height])=>new T.Vector2(forward,height)));
    const geometry=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false});
    geometry.translate(0,0,-.5);geometry.rotateY(-Math.PI/2);return geometry;
  }
  const baseShape=profile([[-.48,.25],[-.5,.50],[-.44,.91],[-.28,1],[.29,1],[.45,.81],[.5,.57],[.48,.25]]);
  const glassShape=profile([[-.49,0],[-.32,.87],[-.22,1],[.20,.98],[.47,.03]]);
  const tyre=new T.CylinderGeometry(.5,.5,1,14);tyre.rotateZ(Math.PI/2);
  const row=createUrbanBatch(group,{ground,shapes:{body:baseShape,glass:glassShape,tyre}});
  function car(x,z,lift,angle,paint,carLength,roofHeight){
    const tx=Math.cos(angle),tz=-Math.sin(angle);
    const piece=(kind,color,u,y,v,w,h,d)=>row.part(kind,color,x+tx*u-tz*v,lift+y,z+tz*u+tx*v,w,h,d,angle);
    piece('body',paint,0,0,0,1.82,.96,carLength);
    piece('glass','#414c53',0,.92,-.17,1.57,roofHeight-.92,carLength*.65);
    piece('box',paint,0,roofHeight-.025,-.22,1.55,.055,carLength*.265);
    for(const side of [-1,1]){
      for(const v of [-1.34,1.34]){
        piece('tyre','#303336',side*.86,.34,v,.24,.67,.67);
        piece('tyre','#8d9394',side*.986,.34,v,.022,.39,.39);
      }
      piece('box','#343d40',side*.786,(roofHeight+.92)/2,-.22,.028,roofHeight-.95,.083);
      piece('box',paint,side*.94,1.045,carLength*.19,.24,.125,.17);
      piece('box','#787e7e',side*.913,.78,-.63,.025,.04,.16);
      piece('box','#787e7e',side*.913,.78,.55,.025,.04,.16);
      piece('box','#e3e4d8',side*.64,.67,carLength*.485,.43,.09,.095);
      piece('box','#923e36',side*.65,.68,-carLength*.467,.40,.11,.09);
    }
    piece('box','#42484a',0,.43,carLength*.493,.79,.16,.055);
    piece('box','#476b8b',0,.43,carLength*.502,.39,.10,.027);
    piece('box','#426a87',0,.515,-carLength*.499,.417,.125,.031);
    piece('box','#aeb5b1',0,.758,-carLength*.466,1.109,.029,.042);
    piece('box','#2b3234',0,.338,-carLength*.492,1.294,.065,.064);
  }
  return {car,finish:row.finish};
}

function addRailStationForecourt(scene){
  const group=new T.Group();group.name='平遥站 · 站前停车硬地';scene.add(group);
  const lift=.091;
  function pavement(name,ring,tint){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(ring.flatMap(([x,z])=>[x,westGroundHeight(x,z)+lift,z]),3));
    g.setAttribute('uv',new T.Float32BufferAttribute(ring.flat(),2));
    g.setIndex([0,2,1,0,3,2]);g.computeVertexNormals();
    const material=createStreetSurfaceMaterial('road-concrete');
    material.color.set(tint);material.name='站前硬地 · 表面质感估算';
    const mesh=new T.Mesh(g,material);mesh.name=name;mesh.receiveShadow=true;group.add(mesh);
  }
  pavement('停车场 · OSM 1444979901',railStationParkingRing,'#e5dfd1');
  pavement('站房台阶外铺地',railStationApron,'#ebe6da');

  // Static generic passenger cars represent the row visible in the photograph.
  // Their placement is sampled along the mapped near edge, not surveyed bays.
  const row=createShunchengParking(group);
  const [east,,,west]=railStationParkingRing;
  const length=Math.hypot(east[0]-west[0],east[1]-west[1]);
  const tx=(east[0]-west[0])/length,tz=(east[1]-west[1])/length,angle=Math.atan2(-tz,tx);
  const colors=['#d6d5ca','#e6e4d9','#d8d9d3','#314352','#a5acac'];
  for(const [i,paint] of colors.entries()){
    const along=length*.52+(i-2)*2.85;
    const x=west[0]+tx*along-tz*4.5,z=west[1]+tz*along+tx*4.5;
    const carLength=i===0||i===3?4.72:4.48,roofHeight=i===0||i===3?1.65:1.47;
    row.car(x,z,lift,angle,paint,carLength,roofHeight);
  }
  row.finish().name='实拍参考 · 站前静态车辆';
}

export const railStation=footprints.find(p=>p.kind==='station');
export function createRailStationRoof(){
  const {w,h,d}=railStation,front=d/2;
  const root=new T.Group();root.name='平遥站 · 原站名字牌及支脚';
  const canvas=document.createElement('canvas');canvas.width=2462;canvas.height=256;
  const ctx=canvas.getContext('2d');ctx.font='bold 222px "Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle='#fff';
  const letters=['平','遥','站'],baseline=135,signWidth=w*.38,signHeight=3.20;
  const inkBottom=letters.map((char,i)=>{
    ctx.fillText(char,canvas.width*(.10+i*.40),baseline);
    const descent=ctx.measureText(char).actualBoundingBoxDescent;
    return baseline+(Number.isFinite(descent)?descent:99);
  });
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const material=createWindowMaterial({map,alphaTest:.45,side:T.DoubleSide,color:'#b62e35',roughness:.73,
    emissive:'#ff2322',emissiveMap:map},1.65);
  const mesh=new T.Mesh(new T.PlaneGeometry(signWidth,signHeight),material);
  // The transparent canvas margin is not part of the letters. Put the
  // lowest ink just above the top of the existing .48 m parapet cap.
  const roofTop=h+.22+.48/2,metresPerPixel=signHeight/canvas.height;
  const centreY=roofTop+.055+(Math.max(...inkBottom)-canvas.height/2)*metresPerPixel;
  mesh.name='平遥站 · 屋顶独立红字';mesh.position.set(0,centreY,front+.04);
  mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
  const supports=createUrbanBatch(root);
  // Narrow clips back the bottom strokes and sit on visible roof feet.
  // Their exact steel sections cannot be measured in the public photograph.
  const offsets=[[0],[-.49,.50],[-.60,.56]];
  for(const [i,localOffsets] of offsets.entries()){
    const x=signWidth*(i-1)*.40;
    const bottom=centreY+(canvas.height/2-inkBottom[i])*metresPerPixel;
    for(const dx of localOffsets){
      const top=bottom+.30,base=roofTop-.025;
      supports.box('#555a54',x+dx,(base+top)/2,front-.015,.105,top-base,.12);
      supports.box('#636762',x+dx,roofTop+.027,front-.075,.29,.06,.39);
    }
  }
  supports.finish().name='平遥站 · 屋顶字支脚';
  return root;
}

export function nearShunchengJunction(z,margin=15){
  return junctions.some(k=>Math.abs(k.z-z)<margin+(k.type==='boulevard'?13:k.type==='station'?9:0));
}

export function addShuncheng(scene,box,namedBoard,roofIntersects=()=>false) {
  const buffers=new Map();
  const streetLights=[];
  const lens=createWindowMaterial({color:'#e3dbbf',roughness:.84,emissive:'#ffe2ac'},2);
  lens.userData.streetLamp=true;
  lens.userData.fixtureLens=true;
  const dashed='#e0d6bb';
  const crossPaint='#dfddd0';
  const asphalt='#666b70';
  const track='road-cycle', gutter='#454846',edgePaint='#c4beaa';
  const turf='#7b8d59',lawn='#8a995f';
  const shoulder='#b3aca0';
  const kerb='#c7c0af';
  function quad(color,verts,metreUVs) {
    if(!buffers.has(color)) buffers.set(color,{pos:[],index:[],uv:[]});
    const {pos,index,uv}=buffers.get(color);
    const start=pos.length/3;
    pos.push(...verts.flatMap(([x,y,z])=>[x,y+westGroundHeight(x,z),z]));
    if(metreUVs)uv.push(...metreUVs.flat());
    // The pavement sampler only accepts upward triangles. The west-side
    // strips run in reverse across the carriageway, but retain their UVs.
    const [a,b,c]=verts;
    if((b[0]-a[0])*(c[2]-a[2])>(b[2]-a[2])*(c[0]-a[0]))
      index.push(start,start+2,start+1,start,start+3,start+2);
    else index.push(start,start+1,start+2,start,start+2,start+3);
  }
  function floorStrip(color,x,z,w,d,y,angle=0) {
    const c=Math.cos(angle),s=Math.sin(angle);
    quad(color,[[-w,-d],[w,-d],[w,d],[-w,d]].map(([a,b])=>[x+(a*c+b*s)/2,y,z+(-a*s+b*c)/2]));
  }
  const nearJunction=nearShunchengJunction;

  for(const [index,path] of scRoads.entries()) {
    const outer=index===0||index===3?-1:1;
    let station=0;
    for(const line of segments(path)) {
      const dx=(line.end[0]-line.start[0])/line.length,dz=(line.end[1]-line.start[1])/line.length;
      const angle=-Math.atan2(dz,dx);
      const strip=(color,a,b,start,end,y,farHeight=y)=>{
        const A=sample(line,start/line.length),B=sample(line,end/line.length);
        const offset=([x,z],d,h)=>[x+dz*d,h,z-dx*d];
        let metreUVs;
        if(color===shoulder||color===kerb){
          // Follow distance along the whole OSM way. UVs stay continuous
          // across terrain subdivisions and continue from cap to bevel to face.
          const v1=color===shoulder?a:Math.abs(a)-4.18+y-.26;
          const v2=color===shoulder?b:Math.abs(b)-4.18+farHeight-.26;
          metreUVs=[[station+start,v1],[station+end,v1],[station+end,v2],[station+start,v2]];
        }
        quad(color,[offset(A,a,y),offset(B,a,y),offset(B,b,farHeight),offset(A,b,farHeight)],metreUVs);
      };
      const step=line.length/Math.ceil(line.length/1.5);
      for(let d=0;d<line.length-1e-6;d+=step) {
        const to=Math.min(line.length,d+step);
        const [x,z]=sample(line,(d+to)/2/line.length);
        if(!nearJunction(z,11)&&!atYufengAccess(x+dz*outer*5,z-dx*outer*5)) {
          // Keep the rider line (3.45–3.52 m) centred between paint and drain.
          // Adjacent bands meet edge to edge to avoid coplanar overlays.
          // The two northbound and southbound slabs previously overlapped
          // near the mall. Keep their inner edge behind the central planting.
          strip(asphalt,-outer*(z>120&&z<670?4.26:4.8),outer*2.36,d,to,.121);
          strip(edgePaint,outer*2.36,outer*2.45,d,to,.121);
          strip(track,outer*2.45,outer*4.56,d,to,.121);
          strip(gutter,outer*4.56,outer*4.78,d,to,.121,.108);
          strip(shoulder,outer*5.03,outer*7.8,d,to,.245);
          strip(kerb,outer*4.78,outer*4.78,d,to,.108,.244);
          strip(kerb,outer*4.78,outer*4.796,d,to,.244,.26);
          strip(kerb,outer*4.796,outer*5.03,d,to,.26);
          strip(kerb,outer*5.03,outer*5.03,d,to,.26,.245);
        }else strip(asphalt,-4.8,4.8,d,to,.121);
      }
      for(let d=(12-station%12)%12;d<line.length;d+=12) {
        const [x,z]=sample(line,(d+2.1)/line.length);
        if(d+4.2>line.length||nearJunction(z,12))continue;
        const offset=-outer*1.54;
        if(Math.abs(z-96)>65)strip(dashed,offset-.05,offset+.05,d,d+4.2,.134);
        if(((station+d)%48)<3) {
          const ox=x+dz*outer*6.85,oz=z-dx*outer*6.85;
          const base=westGroundHeight(ox,oz);
          box(scene,'#4f5556',ox,base+3.25,oz,.13,6.5,.13);
          box(scene,'#4f5556',ox-dz*outer*.65,base+6.42,oz+dx*outer*.65,1.42,.13,.11,angle+Math.PI/2);
          const head=box(scene,'#e3dbbf',ox-dz*outer*1.3,base+6.35,oz+dx*outer*1.3,.36,.14,.26);
          if(head){
            head.material=lens;
            const source=head.position.clone();source.y-=.23;
            streetLights.push(source);
          }
        }
      }
      station+=line.length;
    }
  }

  // Follow both mapped carriageways instead of using a fixed-width median.
  // Measure perpendicular clearance even where the station approach curves.
  const median=createUrbanBatch(scene,{ground:westGroundHeight,chunkSize:320});
  let planted=0;
  function medianSection(lines,z){
    const x=roadAt(lines,z);
    if(x===null)return null;
    const line=lines.find(l=>z>=l.start[1]&&z<=l.end[1]);
    const inset=z>120&&z<670?4.26:4.8;
    return {x,offset:inset*line.length/(line.end[1]-line.start[1])};
  }
  function section(z){
    const pair=z<855?scSegments.slice(0,2):scSegments.slice(2);
    const lanes=pair.map(lines=>medianSection(lines,z));
    if(lanes.some(l=>!l))return null;
    const [a,b]=lanes.sort((a,b)=>a.x-b.x);
    return [a.x+a.offset,b.x-b.offset];
  }
  for(let z=-182;z<3860;z+=2){
    if(nearJunction(z+1,20)||Math.abs(z+1-96)<25)continue;
    const a=section(z),b=section(z+2);
    if(!a||!b)continue;
    const width=Math.min(a[1]-a[0],b[1]-b[0]);
    if(width<.29)continue;
    quad(turf,[[a[0],.185,z],[b[0],.185,z+2],[b[1],.185,z+2],[a[1],.185,z]]);
    const x0=(a[0]+a[1])/2,x1=(b[0]+b[1])/2,angle=Math.atan2(x1-x0,2);
    const span=Math.hypot(x1-x0,2),w=width*Math.cos(angle);
    for(const i of [0,1]){
      const offset=(i?-.055:.055);
      const u=a[i]+offset,v=b[i]+offset;
      median.box('#a5a294',(u+v)/2,.161,z+1,.11,.135,Math.hypot(v-u,2)-.012,Math.atan2(v-u,2));
    }
    const rows=w>1.62?2:1;
    for(let j=0;j<2;j++)for(let r=0;r<rows;r++){
      const t=.25+j*.5,noise=Math.sin(z*4.7+j*23+r*13),height=.42+.09*noise;
      const x=x0+(x1-x0)*t+(r-(rows-1)/2)*w*.43;
      median.part('foliage',Math.sin(z*.081+r)>.63?'#8a9452':noise>0?'#607643':'#51693d',
        x,.18+height*.39,z+2*t,Math.min(1.22,(w-.12)/rows),height,span*.63,angle);
      if(w>.75&&j===0)median.part('stem','#62513f',x,.322,z+2*t,.059,.31,.059);
    }
    planted+=span;
  }
  const divider=median.finish();divider.name='顺城路 · 中央分隔带';
  divider.userData.plantedMetres=Math.round(planted);

  function zebra(x,z,bearing,count) {
    for(let i=0;i<count;i++) {
      const t=(i-(count-1)/2)*.67;
      floorStrip(crossPaint,x+Math.cos(bearing)*t,z+Math.sin(bearing)*t,.3,3.5,.184,-bearing);
    }
  }

  function trafficPole(x,z,face,arm) {
    const y=westGroundHeight(x,z);
    box(scene,'#575c58',x,y+3.1,z,.18,6.2,.18);
    const dx=Math.cos(face),dz=Math.sin(face);
    box(scene,'#686d66',x+dx*arm/2,y+6.02,z+dz*arm/2,arm,.12,.12,-face);
    const hx=x+dx*(arm-.35),hz=z+dz*(arm-.35);
    box(scene,'#242a29',hx,y+5.71,hz,.32,.82,.23,-face);
    for(const [dy,color] of [[.23,'#b75b42'],[0,'#ad843f'],[-.23,'#597b58']]) {
      box(scene,color,hx,y+5.72+dy,hz-.130,.12,.13,.025);
      box(scene,color,hx,y+5.72+dy,hz+.130,.12,.13,.025);
    }
  }

  for(const item of junctions) {
    const {x,z,type,bearing,width,name}=item;
    if(type==='roundabout') continue;
    if(['local','branch','end'].includes(type)) {
      if(type!=='end') floorStrip('#888d85',x+9,z,5.7,5.8,.145,-bearing);
      continue;
    }
    const controls=type==='boulevard'?19:type==='station'?12:10;
    // Keep the curb and median out of the shared, map-connected intersection.
    floorStrip(asphalt,x,z,20.8,Math.max(8,width-3),.155,-bearing);
    zebra(x,z-width/2-2.7,bearing,24);
    zebra(x,z+width/2+2.7,bearing,24);
    // The animated junction owns both side crossings and its signal heads.
    if(name==='下西关街 × 顺城北路')continue;
    if(type!=='station') {
      zebra(x-12,z,Math.PI/2+bearing,Math.floor(Math.min(width,30)/.67));
      zebra(x+12,z,Math.PI/2+bearing,Math.floor(Math.min(width,30)/.67));
    }
    trafficPole(x-13,z-controls,0,type==='boulevard'?10:6.5);
    trafficPole(x+13,z+controls,Math.PI,type==='boulevard'?10:6.5);
    const y=westGroundHeight(x-14,z+controls);
    box(scene,'#596457',x-14,y+2,z+controls,.11,4,.11);
    const short=name.split(' × ')[0];
    namedBoard(scene,short,x-14,y+3.8,z+controls,6.8,.84,0,'#2b585b');
    namedBoard(scene,short,x-14,y+3.8,z+controls,6.8,.84,Math.PI,'#2b585b');
  }

  for(const {x,z,w,d} of landscapeParcels) {
    if(roofIntersects(clearanceRect(x,z,w,d)))continue;
    floorStrip(lawn,x,z,w,d,.02);
    floorStrip('#b6ad91',x,z,w-8,3,.052,-.17);
    for(let j=0;j<4;j++) {
      const tx=x+(j-1.5)*w*.18,tz=z+Math.cos(j*2.4)*d*.23;
      box(scene,'#69583b',tx,2.15,tz,.4,4.3,.4);
      const ball=new T.Mesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({color:j%2?'#63804d':'#789052',roughness:1}));
      ball.position.set(tx,4.55,tz);
      ball.scale.set(2.25,2.4,2.22);
      ball.userData.seasonFoliage=true;
      const source=new T.Group();source.userData.seasonTrees=[{x:tx,y:0,z:tz,height:6,crown:4.5}];scene.add(source);
      scene.add(ball);
    }
  }

  addRailStationForecourt(scene);
  addStationStreetFronts(scene,box,namedBoard,roofIntersects);

  for(const {x,z,w,d,h,base,accent,name,kind} of footprints) {
    const root=new T.Group();
    root.position.set(x,westGroundHeight(x,z),z);
    root.rotation.y=kind==='station'?railStation.angle:0;
    root.name=name;
    scene.add(root);
    box(root,base,0,h/2,0,w,h,d);
    box(root,accent,0,h+.22,0,w+.7,.48,d+.6);
    if(kind==='station'){
      const front=d/2;
      root.userData.buildingRecord={id:'pingyao-railway-station',name,x,z,w,d,height:h,levels:2,
        buildingType:'public',heightSource:'station-facade-photo-estimate',estimated:true,footprintEstimated:true};
      box(root,'#807f74',0,10.03,front+.34,w+.6,.36,.7);
      // The 2019 night photo shows a gold outline and cool entry lights.
      // Keep the daytime finish and avoid changing any shared street paint.
      const nightSurfaces=new Map();
      function stationLight(mesh,emissive,level){
        if(!mesh)return;
        const key=mesh.material.uuid+':'+emissive+':'+level;
        if(!nightSurfaces.has(key)){
          const mat=mesh.material.clone();
          mat.emissive.set(emissive);mat.emissiveIntensity=0;mat.userData.windowBrightness=level;
          nightSurfaces.set(key,mat);
        }
        mesh.material=nightSurfaces.get(key);
      }
      stationLight(box(root,'#d7c292',0,9.99,front+.72,w+.5,.075,.10),'#ffbf51',2.3);
      box(root,'#dad8cb',0,8.82,front+.20,w+.1,.16,.43);
      for(let i=-7;i<=7;i++){
        const u=i*5.2;
        box(root,'#c9c8bf',u,5.14,front+.32,.62,9.30,.68);
        if(i===7)continue;
        const bay=u+2.6;
        box(root,'#404e57',bay,6.74,front+.04,3.66,3.08,.14);
        box(root,'#728c96',bay,6.76,front+.13,3.30,2.81,.05);
        box(root,'#414d52',bay,6.76,front+.18,.065,2.81,.065);
        box(root,'#4f5c5e',bay,6.38,front+.18,3.30,.065,.065);
        const entrance=box(root,'#5f7076',bay,2.20,front+.11,3.74,3.16,.20);
        if(Math.abs(bay)<8)stationLight(entrance,'#e7f5ff',Math.abs(bay)<3?.91:.38);
        box(root,'#aaa99d',bay,2.2,front+.22,.085,3.14,.08);
      }
      box(root,'#575f62',0,4.28,front+1.5,w*.74,.30,3.25);
      stationLight(box(root,'#a7c5d0',0,4.30,front+3.16,w*.74,.08,.11),'#ffe1a3',1.12);
      for(const u of [-.35,-.23,-.11,.11,.23,.35])box(root,'#a3a69f',w*u,2.12,front+2.82,.27,4.24,.31);
      for(let i=0;i<4;i++){
        const rise=(4-i)*.14;
        box(root,'#8a8781',0,rise/2,front+.68+i*.39,w*.69,rise,1.36+i*.09);
        box(root,'#6c6b68',0,rise-.012,front+1.35+i*.44,w*.69,.024,.031);
      }
      for(const side of [-1,1]){
        for(let i=0;i<3;i++)box(root,'#646a69',side*w*.25,.72,front+.8+i*.59,.047,1.26,.047);
        box(root,'#747b7a',side*w*.25,1.31,front+1.4,.07,.065,1.74,.25);
      }
      root.add(createRailStationRoof());
      namedBoard(root,'进站口',0,3.72,front+.24,5.7,.56,0,'#4b5456');
      continue;
    }
    box(root,accent,0,3.8,d/2+.7,w*.72,.32,2.05);
    for(let i=0;i<Math.floor(w/5);i++) {
      const dx=(i-(Math.floor(w/5)-1)/2)*4.5;
      for(let y=2.3;y<h-1;y+=3.4) {
        box(root,'#556a73',dx,y,d/2+.07,2.85,2.05,.14);
        box(root,'#cfc9b9',dx,y,d/2+.15,.12,2.07,.025);
      }
    }
    namedBoard(root,name,0,kind==='station'?6.7:h-1.55,d/2+.18,Math.min(16,w*.57),1.5,0,accent);
  }
  for(const [color,{pos,index,uv}] of buffers) {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    if(uv.length)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(index);
    geo.computeVertexNormals();
    const finish=color===track?track:color===asphalt?'road-asphalt':color===shoulder?'road-pavers':color===kerb?'road-kerb':null;
    const material=finish?createStreetSurfaceMaterial(finish,{roadAligned:color===kerb||color===shoulder})
      :new T.MeshStandardMaterial({color,roughness:.93,side:T.DoubleSide});
    if(color===kerb){
      // Baked contact darkening on the riser, fading into the sunlit bevel.
      const tones=[];
      for(let i=0;i<pos.length/3;i++){
        const t=i%16<2?.32:i%16<4?.66:1;
        tones.push(t,t,t);
      }
      geo.setAttribute('color',new T.Float32BufferAttribute(tones,3));
      material.vertexColors=true;
    }
    const mesh=new T.Mesh(geo,material);
    if(color===turf||color===lawn)mesh.userData.parkTurf=true;
    if(color===track)mesh.name='顺城路 · 非机动车道';
    mesh.receiveShadow=true;
    scene.add(mesh);
  }
  return streetLights;
}
