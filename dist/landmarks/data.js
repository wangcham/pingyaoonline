import {landmarkSurvey} from './survey.js';
import {additionalHeritageSurvey} from './extended-survey.js';
import {geographicToLocal, localToGeographic} from './coordinates.js';
import {pointInRing, segments, projectOnSegment} from '../geography.js';

export function surveyFrame(key) {
  const ring=landmarkSurvey[key].ring.map(p=>geographicToLocal(p));
  const center=ring.reduce((a,p)=>[a[0]+p[0]/ring.length,a[1]+p[1]/ring.length],[0,0]);
  return {ring,center};
}
const towerFrame=surveyFrame('tower'), rscFrame=surveyFrame('rishengchang'), templeFrame=surveyFrame('temple');
// The temple's chamfered south-east corner makes a vertex average biased south.
// Use the oriented bounds center to keep the reconstructed axis inside the mapped site.
const templeAxes=templeFrame.ring.map(([x,z])=>[x*Math.cos(.188)-z*Math.sin(.188),x*Math.sin(.188)+z*Math.cos(.188)]);
const templeMid=[0,1].map(i=>(Math.min(...templeAxes.map(p=>p[i]))+Math.max(...templeAxes.map(p=>p[i])))/2);
templeFrame.center=[templeMid[0]*Math.cos(.188)+templeMid[1]*Math.sin(.188),-templeMid[0]*Math.sin(.188)+templeMid[1]*Math.cos(.188)];
// County envelope is an explicitly inferred 112 × 205 m parcel; hall and POI remain fixed.
const yamenAnchor=geographicToLocal(landmarkSurvey.yamenPOI.coordinate);
const yamenCenter=[yamenAnchor[0]-7,yamenAnchor[1]-29];
export function orientedParcel(center,width,depth,rotation) {
  return [[-width/2,-depth/2],[width/2,-depth/2],[width/2,depth/2],[-width/2,depth/2]].map(([x,z])=>[
    center[0]+x*Math.cos(rotation)+z*Math.sin(rotation),center[1]-x*Math.sin(rotation)+z*Math.cos(rotation)]);
}
const heritageReference='https://chiculture.org.hk/sc/china-five-thousand-years/3460';
export const landmarkRecords=[
  {id:'wall',name:'平遥古城墙',coordinate:localToGeographic([-71.5,622.7]),rotation:0,height:30,
    description:'沿现有 OSM 不规则城墙走向建模，保留南墙曲折、六座城门及瓮城关系。城台、城楼、垛口和角楼为近似复原。',
    accuracy:'城墙走向：OSM；墙体截面、门洞、角楼：近似',sources:['https://www.openstreetmap.org/way/87994740','https://www.openstreetmap.org/way/1213225809','https://www.openstreetmap.org/way/1213225807'],view:[-260,660,1530]},
  {id:'tower',name:'市楼（金井楼）',coordinate:localToGeographic(towerFrame.center),rotation:.205,height:18.5,ring:towerFrame.ring,
    description:'南大街上的过街楼，保留南北通道、三重檐、木柱与黄绿琉璃屋面。整体高度参考公开资料约 18.5 米，细部为近似复原。',
    accuracy:'位置与基底：OSM 建筑轮廓；屋顶、斗拱：近似',sources:[landmarkSurvey.tower.osm,heritageReference],view:[35,26,62]},
  {id:'rishengchang',name:'日昇昌票号',coordinate:localToGeographic(rscFrame.center),rotation:.164,height:12,ring:rscFrame.ring,
    description:'西大街南侧的晋商票号旧址。主院坐南朝北，采用三进院落，配以临街铺面、柜房、中厅、后厅和侧院。',
    accuracy:'地块：OSM 文保边界；内部布局、尺寸与立面：近似',sources:[landmarkSurvey.rishengchang.osm,'https://chiculture.org.hk/en/node/3463','https://bkso.baidu.com/item/日昇昌旧址/12766253'],view:[-8,50,-92]},
  {id:'yamen',name:'平遥县衙',coordinate:localToGeographic(yamenCenter),rotation:.17,height:17,ring:orientedParcel(yamenCenter,112,205,.17),
    description:'衙门街北侧的县衙建筑群，沿中轴表现大门、仪门、亲民堂、二堂、内宅和大仙楼，并配置两侧公廨院落。亲民堂使用 OSM 独立轮廓定位。',
    accuracy:'POI 与亲民堂等四处建筑：OSM；总边界及其余院落：推定',sources:[landmarkSurvey.yamenPOI.osm,landmarkSurvey.yamenHall.osm,'https://bkso.baidu.com/item/平遥县衙博物馆/4023172'],view:[100,160,235]},
  {id:'temple',name:'平遥文庙',coordinate:localToGeographic(templeFrame.center),rotation:.188,height:17,ring:templeFrame.ring,
    description:'古城东南部的文庙，以棂星门、泮池、大成门、五开间大成殿及后部院落表现南北中轴。大成殿采用单檐歇山屋面和深出檐。',
    accuracy:'地块：OSM 文保边界；殿宇位置、屋面及院落间距：近似',sources:[landmarkSurvey.temple.osm,'https://zh.wikipedia.org/wiki/平遥文庙',heritageReference],view:[85,150,240]},
  ...additionalHeritageSurvey.map(site=>({id:site.id,name:site.name,coordinate:localToGeographic(site.center),rotation:site.angle,height:17,ring:site.ring,site,
    description:({chenghuang:'三进院落、戏楼、献殿、城隍殿及侧院，表现琉璃檐口、匾额和院内绿化。',qingxu:'东大街北侧的清虚观，表现木牌坊、龙虎殿、三清殿和后部楼阁。',shuanglin:'城外双林寺：围墙、三进院落与主要殿堂，补充入口及树木。此版不含殿内彩塑。',zhenguo:'城外镇国寺：天王殿、万佛殿与三佛楼院落，突出深出檐、木构斗拱及古树。此版不含殿内彩塑。'})[site.id],
    accuracy:'定位：高德 POI 校核；地块：公开卫星图人工描绘；殿宇、设施和高度：近似',
    sources:['https://www.amap.com/place/'+site.poi,'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer',site.outside?'https://whc.unesco.org/en/list/812/':'https://www.aab.gov.hk/filemanager/aab/common/122meeting/AAB_43_2005-06_en.pdf'],view:[site.w*.8,65,site.d*.85]})),
].map(record=>({...record,crs:'WGS84',scale:1,approximate:true,position:geographicToLocal(record.coordinate)}));

export function heritageWorld(record,u,y,v){return [record.position[0]+u*Math.cos(record.rotation)+v*Math.sin(record.rotation),y,record.position[1]-u*Math.sin(record.rotation)+v*Math.cos(record.rotation)];}
export const heritageStops=landmarkRecords.filter(r=>r.id!=='wall').flatMap(r=>{
  const d=r.site?.d??({tower:11,rishengchang:66,yamen:203,temple:221})[r.id];
  const north=r.id==='rishengchang',sign=north?-1:1;
  const alias=r.id==='rishengchang'?' 日升昌 票号':r.id==='temple'?' 孔庙 大成殿':'';
  const axis=r.id==='shuanglin'?-10:north?-3:0;
  const front={name:r.name+' · 地标近景',keywords:r.name+alias+' 地标 古建 精修 院落',address:r.id==='tower'?'通街入口与木构细节':'入口、匾额与木构细节 · 按资料近似',eye:heritageWorld(r,north?-7:axis,r.id==='tower'?2.1:3,sign*(d/2+(north?9:15))),target:heritageWorld(r,axis,r.id==='tower'?9:5,sign*d*.3)};
  const court={name:r.name+' · 院落全景',keywords:r.name+alias+' 地标 俯瞰 全景',address:'院落布局与屋顶 · 未实测部分为近似',eye:heritageWorld(r,-(r.site?.w??50)*.8,r.id==='tower'?32:85,sign*d*.7),target:heritageWorld(r,0,2,0)};
  return [front,court];
});

export function isLandmarkParcel(x,z,radius=0) {
  return landmarkRecords.some(({ring})=>ring && (pointInRing(x,z,ring)||segments([...ring,ring[0]]).some(edge=>projectOnSegment([x,z],edge).distance<radius+1.5)));
}
