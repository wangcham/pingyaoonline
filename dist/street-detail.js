import {yingxunFountainStops} from './yingxun-greenery.js';
import {addXinhuaResidence,xinhuaResidenceStops,xinhuaWalkStops} from './xinhua-residence.js';
import {addShangxiguanCourt,shangxiguanCourtStops} from './shangxiguan-court.js';
import {addShunchengGallery,shunchengGalleryStops} from './shuncheng-gallery.js';
import {addEastShuncheng,eastShunchengStops} from './tiansen-opposite.js';
import {addTiansenApron,tiansenApronStops} from './tiansen-apron.js';
import {addShunchengIsland,shunchengIslandStops} from './shuncheng-island.js';
import {addShunchengBuildings} from './shuncheng-buildings.js';
import {xiguanStops} from './xiguan-corridor-data.js';
import {isJinglinContext} from './jinglin-context-data.js';
import {moatStops} from './moat-data.js';
import {waterfrontStops} from './yingxun-waterfront.js';
import {ringCommerceStops} from './ring-commerce.js';
import {stationDetailStops} from './gucheng-station-data.js';
import {addJinglinContext} from './jinglin-context.js';
import {isWestNeighbourhood} from './west-neighbourhood-data.js';
import {oldTownDetailStops} from './old-town-streets-data.js';
import {heritageStops} from './landmarks/data.js';
import {southCityStops} from './south-city-survey.js';
import * as T from 'three';
import {westSiteStops,isWestSiteParcel} from './west-sites-data.js';
import {westLinkStops} from './west-link-survey.js';
import {smallSouthGateStop} from './yingxun-park-data.js';
import {schoolStops} from './pingyao-school-data.js';
import {addWestStreetExperience} from './west-experience.js';
import {addWestGreenery} from './west-greenery.js';
import {addWestBlocks} from './west-blocks.js';
import {addSecondSchool,secondSchoolGateStop} from './second-school.js';
import {westInteriorStops} from './west-block-data.js';
import {mapData} from './map-data.js';
import {westGroundHeight} from './west-terrain.js';
import {addWestFrontages, isWestFrontage, westStops} from './west-corridor.js';
import {addTheater, theaterStops} from './theater.js';
import {addWestDistrict, isWestDistrictParcel, westDistrictStops} from './west-district.js';
import {addShuncheng, isShunchengParcel, shunchengStops} from './shuncheng.js';
import {makeGrid, createRingQuery,pointInRing, projectOnSegment, segments} from './geography.js';

export const streetStops = [
  ...xiguanStops,
  ...heritageStops,
  ...stationDetailStops,
  ...ringCommerceStops,
  ...waterfrontStops,
  ...moatStops,
  ...oldTownDetailStops,
  ...schoolStops,
  ...westSiteStops,
  ...westLinkStops,
  ...southCityStops,
  smallSouthGateStop,
  ...westInteriorStops,
  {name:'下西关街 · 绿化步道',keywords:'绿化 行道树 花坛 景林江米油糕 城门外',address:'下西门外至油糕店一带 · 树木与花坛位置近似',eye:[-1760,2.1,116],target:[-1840,3.2,130]},
  {name:'古城灰石板街景',keywords:'古城 地砖 石板 院落 街坊 西大街',address:'灰石板铺装参考提供照片 · 街区院落为密度示意',eye:[-608,2.1,-46],target:[-540,3,-60]},
  {name:'平遥二中 · 主教学楼',keywords:'平遥二中 主楼 六层 红楼 北立面',address:'六层主楼正面朝北门 · 校方照片与卫星轮廓复核',eye:[-1842,2.1,219],target:[-1842,10.5,264]},
  {name:'平遥二中 · 校园布局',keywords:'平遥二中 校园 全景 楼群 操场',address:'北侧视角 · 主楼、西楼、中部教学楼与东侧运动场',eye:[-1990,150,30],target:[-1808,0,233]},
  secondSchoolGateStop,
  {name:'顺城路 × 上西关街', keywords:'顺城路交叉路口 转盘 田森汇', address:'顺城路与上西关街交叉口 · 转盘来自地图', eye:[-1465,13,909], target:[-1430,2,861]},
  {name:'上西门外 · 永定门', keywords:'上西门外面街道 上西关街 永定门', address:'上西关街东段至上西门', eye:[-1138,5.4,830], target:[-1049,8,809]},
  {name:'今度烘焙', keywords:'今度烘焙平遥上西关店 永安路', address:'上西关街永安路口东南角 · 店址近似', eye:[-1942,3.2,928], target:[-1942,2.8,949]},
  ...westDistrictStops,
  ...shunchengStops,
  ...shunchengIslandStops,
  ...tiansenApronStops,
  ...eastShunchengStops,
  ...shunchengGalleryStops,
  ...shangxiguanCourtStops,
  ...xinhuaResidenceStops,
  ...xinhuaWalkStops,
  ...yingxunFountainStops,
  ...westStops,
  ...theaterStops,
];

export function streetAtPosition() {
  const grid = makeGrid(80);
  for (const [, , name, path] of mapData.roads) {
    if (!name) continue;
    for (const line of segments(path)) {
      const [ax,az]=line.start, [bx,bz]=line.end;
      grid.add({name,line},Math.min(ax,bx)-26,Math.min(az,bz)-26,Math.max(ax,bx)+26,Math.max(az,bz)+26);
    }
  }
  return (x,z) => {
    let name = '';
    let best = 26;
    for (const road of grid.at(x,z)) {
      const {distance} = projectOnSegment([x,z],road.line);
      if (distance < best) {
        name=road.name;
        best=distance;
      }
    }
    return name;
  };
}

const campusQuery=createRingQuery(mapData.campus);
const streetDetailCircles=[[-1888,150,11],[-1942,952,14],[-1440,870,27],[-1248,450,77],[-1259,538,62],[-1138,830,18]];

export function isStreetDetailParcel(x,z,radius) {
  if (isJinglinContext(x,z,radius)||isWestNeighbourhood(x,z,radius)||isWestSiteParcel(x,z,radius)||isShunchengParcel(x,z,radius)||isWestDistrictParcel(x,z,radius)||isWestFrontage(x,z,radius)||campusQuery.contains(x,z,radius+2)) return true;
  return streetDetailCircles.some(([px,pz,size])=>Math.hypot(x-px,z-pz)<size+radius);
}

export function addStreetDetails(scene,shunchengLayout) {
  const bulk = new T.BoxGeometry(1,1,1);
  const materialsByColor = new Map();
  function box(group,color,x,y,z,w,h,d,rotation=0) {
    if (!materialsByColor.has(color)) materialsByColor.set(color,new T.MeshStandardMaterial({color,roughness:.84}));
    const mesh = new T.Mesh(bulk,materialsByColor.get(color));
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    mesh.rotation.y=rotation;
    mesh.receiveShadow=true;
    mesh.castShadow=h>1;
    group.add(mesh);
    return mesh;
  }
  function segment(group,color,[ax,az],[bx,bz],width,height,y) {
    const x=(ax+bx)/2,z=(az+bz)/2;
    box(group,color,x,y+westGroundHeight(x,z),z,Math.hypot(bx-ax,bz-az),height,width,-Math.atan2(bz-az,bx-ax));
  }
  function namedBoard(group,text,x,y,z,w,h,face,background='#214c55',ink='#fff4d3') {
    const canvas=document.createElement('canvas');
    canvas.width=768;
    canvas.height=192;
    const context=canvas.getContext('2d');
    context.fillStyle=background;
    context.fillRect(0,0,768,192);
    context.strokeStyle=ink;
    context.lineWidth=5;
    context.strokeRect(11,10,746,171);
    context.fillStyle=ink;
    context.font='bold 88px "PingFang SC", "Microsoft YaHei", sans-serif';
    context.textAlign='center';
    context.textBaseline='middle';
    context.fillText(text,384,98,704);
    const texture=new T.CanvasTexture(canvas);
    texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=4;
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
    mesh.position.set(x,y,z);
    mesh.rotation.y=face;
    group.add(mesh);
    const position=mesh.getWorldPosition(new T.Vector3());
    if(position.x>=-2110&&position.x<=-1190&&position.z>=-150&&position.z<=350){
      mesh.material.dispose();mesh.material=new T.MeshStandardMaterial({map:texture,emissive:'#ffffff',emissiveMap:texture,emissiveIntensity:0,roughness:.65});mesh.userData.nightSign=true;
    }
  }

  const westFrontages=addWestFrontages(scene,namedBoard);
  const jinglinContextDetail=addJinglinContext(scene,namedBoard);
  const theater=addTheater(scene,box,namedBoard);
  addWestDistrict(scene,box,namedBoard,shunchengLayout?.intersects);
  addWestGreenery(scene);
  addWestBlocks(scene,undefined,namedBoard,shunchengLayout);
  addShuncheng(scene,box,namedBoard,shunchengLayout?.intersects);
  const gallery=shunchengLayout&&addShunchengGallery(scene,shunchengLayout.buildings);
  if(shunchengLayout)addShunchengBuildings(scene,shunchengLayout.buildings,{namedBoard,addressesByBuilding:shunchengLayout.addressesByBuilding,replaceFront:gallery?.replace});

  function frontage({x,z,w,name,body,sign,canopy,food}) {
    const store=new T.Group();
    store.position.set(x,westGroundHeight(x,z),z);
    scene.add(store);
    box(store,body,0,2.25,0,w,4.5,6);
    box(store,'#a7a093',0,.12,-3.4,w+.75,.24,1.45);
    box(store,'#393632',0,1.35,-3.035,w*.82,2.5,.09);
    box(store,'#596e6a',-w*.18,1.47,-3.095,w*.38,2.14,.08);
    box(store,'#d7cfb1',-w*.18,1.25,-3.15,w*.4,.18,.17);
    box(store,'#85827a',w*.19,1.47,-3.105,w*.21,2.4,.11);
    box(store,'#a0b3b3',w*.19,1.56,-3.17,w*.17,2.1,.04);
    for (const offset of [-.44,-.04,.34,.44]) box(store,'#353a34',w*offset,1.4,-3.18,.12,2.55,.14);
    namedBoard(store,name,0,3.62,-3.07,w*.96,1.15,Math.PI,sign);
    if (canopy) {
      for(let i=0;i<12;i++) {
        box(store,i%2?canopy:'#f1e2c6',(i-5.5)*w/12,2.67,-3.72,w/12+.025,.14,1.46).rotation.x=-.16;
      }
    }
    if(food) {
      box(store,'#a79f8d',-1.5,.78,-3.5,2.55,1.45,.75);
      box(store,'#d6cdb6',-1.5,1.54,-3.5,2.67,.1,.82);
      const pastry=new T.SphereGeometry(.19,10,5);
      const gold=new T.MeshStandardMaterial({color:'#c98832',roughness:.72});
      for(let i=0;i<10;i++) {
        const cake=new T.Mesh(pastry,gold);
        cake.scale.y=.48;
        cake.position.set(-2.52+i%5*.33,1.65,-3.35-Math.floor(i/5)*.30);
        store.add(cake);
      }
    }
  }
  // The oil-cake shop now belongs to the connected lower-west frontage row.
  frontage({x:-1942,z:952,w:12,name:'今度烘焙',body:'#bea98e',sign:'#3b3330',canopy:'#6b4833'});

  const secondSchool=addSecondSchool(scene);

  const island=addShunchengIsland(scene);
  const apron=addTiansenApron(scene);
  const eastCourt=addEastShuncheng(scene);
  const northeast=addShangxiguanCourt(scene);
  const bookCourt=addXinhuaResidence(scene);

  function streetSign(name,x,z,face,w=6) {
    box(scene,'#64736e',x,2.13,z,.13,4.26,.13);
    // Offset both faces so the post cannot obscure the middle character.
    for(const a of [face,face+Math.PI])namedBoard(scene,name,x+.098*Math.sin(a),4.1,z+.098*Math.cos(a),w,.85,a);
  }

  streetSign('顺城路',-1455,842,Math.PI/2,5.2);
  streetSign('上西关街',-1414,852,0,5.2);
  streetSign('永安北路',-1985,916,Math.PI/2,5.5);
  streetSign('郑孝燮路',-1137,814,Math.PI/2,5.3);
  streetSign('永定门 / 上西门',-1108,798,-Math.PI/2,9);
  namedBoard(scene,'永定门',-1054.17,7.5,808.6,7.1,.95,-Math.PI/2,'#42352a');


  // Street markings and kerbs along the modelled approaches.
  const paint='#eae0c6';
  for(const x of [-1489,-1397]) {
    for (let i=0;i<10;i++) {
      const z=x<-1440?868:864;
      box(scene,paint,x+i*.68,.179,z,.28,.02,6.5,-.11);
    }
  }
  for (const x of [-1200,-1170]) {
    box(scene,'#7c7568',x,1.26,825,.18,2.52,.18);
    box(scene,'#ad614b',x,2.33,825,.37,.48,.37);
  }
  const experience=addWestStreetExperience(scene);
  return {root:experience.root,setNight(value){gallery?.setNight(value);bookCourt.setNight(value);northeast.setNight(value);eastCourt.setNight(value);island.setNight(value);experience.setNight(value);secondSchool.setNight(value);theater.setNight(value);westFrontages.setNight(value);jinglinContextDetail.setNight(value);},update(camera,now){bookCourt.update(camera);experience.update(camera,now);secondSchool.update(camera);westFrontages.update(camera);},dispose(){gallery?.dispose();bookCourt.dispose();northeast.dispose();eastCourt.dispose();apron.dispose();island.dispose();experience.dispose();secondSchool.dispose();theater.dispose();westFrontages.dispose();jinglinContextDetail.dispose();}};
}
