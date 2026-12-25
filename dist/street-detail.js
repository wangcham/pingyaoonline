import {yingxunFountainStops} from './yingxun-greenery.js';
import {shuguangDessertStops,shuguangPastryStops,shuguangAgencyStops,shuguangTeaStops,shuguangNoodleStops,shuguangSoupStops,shuguangSouthStops,shuguangBarberStops,shuguangPengStops} from './shuguang-dessert-court.js';
import {shuguangWestStops} from './shuguang-west-court.js';
import {marketYardStops} from './market-yard.js';
import {liugenMarketStops} from './liugen-market.js';
import {yonganSouthStops} from './yongan-south.js';
import {mercuryStops} from './mercury-window.js';
import {southCourtStops} from './yongan-courts.js';
import {xiguanRowStops} from './xiguan-rows.js';
import {addYonganNorth,yonganNorthStops} from './yongan-north.js';
import {addXinhuaResidence,xinhuaResidenceStops,xinhuaWalkStops} from './xinhua-residence.js';
import {addShangxiguanCourt,shangxiguanCourtStops} from './shangxiguan-court.js';
import {addLightHotel,lightHotelStops} from './light-hotel.js';
import {addWenhua,wenhuaStops} from './wenhua-hotel.js';
import {addCourtyardHotel,courtyardHotelStops} from './pingyao-hotel.js';
import {addShunchengGallery,shunchengGalleryStops} from './shuncheng-gallery.js';
import {addEastShuncheng,eastShunchengStops} from './tiansen-opposite.js';
import {addTiansenApron,tiansenApronStops} from './tiansen-apron.js';
import {addShunchengIsland,shunchengIslandStops} from './shuncheng-island.js';
import {addShunchengBuildings} from './shuncheng-buildings.js';
import {ziyuechenNorthStops} from './ziyuechen-north.js';
import {ziyuechenMiddleStops} from './ziyuechen-middle.js';
import {ziyuechenSouthStops} from './ziyuechen-south.js';
import {ziyuechenStops} from './ziyuechen-east.js';
import {liugenEdgeStops} from './liugen-edge.js';
import {liugenRimStops} from './liugen-rim.js';
import {liugenNorthStops} from './liugen-north.js';
import {liugenEastStops} from './liugen-east.js';
import {liugenWestStops} from './liugen-west.js';
import {gardenWalkStops} from './liugen-garden.js';
import {greenLaneStops} from './green-lanes.js';
import {greenRimStops} from './green-rim.js';
import {greenNorthStops} from './green-north.js';
import {greenMiddleStops} from './green-middle.js';
import {greenEastStops} from './green-east.js';
import {greenWestStops} from './green-yards.js';
import {greenSouthStops} from './green-south-row.js';
import {greenGateStops} from './green-estate.js';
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
  ...xiguanStops,...greenGateStops,...greenSouthStops,...greenWestStops,...greenEastStops,...greenMiddleStops,...greenNorthStops,...greenRimStops,...greenLaneStops,...gardenWalkStops,...liugenWestStops,...liugenEastStops,...liugenNorthStops,...liugenRimStops,...liugenEdgeStops,...ziyuechenStops,...ziyuechenSouthStops,...ziyuechenMiddleStops,...ziyuechenNorthStops,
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
  ...yonganNorthStops,
  ...xiguanRowStops,
  ...southCourtStops,
  ...shuguangDessertStops,
  ...shuguangPastryStops,
  ...shuguangAgencyStops,
  ...shuguangTeaStops,
  ...shuguangNoodleStops,
  ...shuguangSoupStops,
  ...shuguangSouthStops,
  ...shuguangBarberStops,
  ...shuguangPengStops,
  ...shuguangWestStops,
  ...marketYardStops,
  ...liugenMarketStops,
  ...yonganSouthStops,
  ...mercuryStops,
  ...westDistrictStops,
  ...shunchengStops,
  ...shunchengIslandStops,
  ...tiansenApronStops,
  ...eastShunchengStops,
  ...shunchengGalleryStops,
  ...courtyardHotelStops,
  ...wenhuaStops,
  ...lightHotelStops,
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

export function addStreetDetails(scene,shunchengLayout,shopBays=[],blockOptions) {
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
  addWestBlocks(scene,undefined,namedBoard,shunchengLayout,blockOptions);
  const shunchengLights=addShuncheng(scene,box,namedBoard,shunchengLayout?.intersects);
  const gallery=shunchengLayout&&addShunchengGallery(scene,shunchengLayout.buildings);
  const hotel=shunchengLayout&&addCourtyardHotel(scene,shunchengLayout.buildings);
  const lightHotel=addLightHotel(scene);
  const wenhua=shunchengLayout&&addWenhua(scene,shunchengLayout.buildings);
  if(shunchengLayout)addShunchengBuildings(scene,wenhua?.buildings??shunchengLayout.buildings,{namedBoard,addressesByBuilding:shunchengLayout.addressesByBuilding,replaceFront:(id,p,q)=>gallery?.replace(id,p,q)||hotel?.replace(id,p,q)||wenhua?.replace(id,p,q)});

  const northCorner=addYonganNorth(scene,shopBays);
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
  experience.registerStreetLights(shunchengLights);
  return {root:experience.root,registerStreetLights:experience.registerStreetLights,setNight(value){northCorner.setNight(value);gallery?.setNight(value);hotel?.setNight(value);wenhua?.setNight(value);lightHotel.setNight(value);bookCourt.setNight(value);northeast.setNight(value);eastCourt.setNight(value);island.setNight(value);experience.setNight(value);secondSchool.setNight(value);theater.setNight(value);westFrontages.setNight(value);jinglinContextDetail.setNight(value);},update(camera,now){const changed=northCorner.update(camera);bookCourt.update(camera);experience.update(camera,now);secondSchool.update(camera);westFrontages.update(camera);return changed;},dispose(){northCorner.dispose();gallery?.dispose();hotel?.dispose();wenhua?.dispose();lightHotel.dispose();bookCourt.dispose();northeast.dispose();eastCourt.dispose();apron.dispose();island.dispose();experience.dispose();secondSchool.dispose();theater.dispose();westFrontages.dispose();jinglinContextDetail.dispose();}};
}
