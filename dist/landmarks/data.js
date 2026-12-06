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
// Camera offsets use the same local axes as the reconstructed buildings.
const commonsPhoto=file=>'https://commons.wikimedia.org/wiki/File:'+file;
const oldTownPhotoViews={
  shuanglin:{detail:'天王殿与琉璃脊',eye:[-10,2.1,60.5],target:[-10,4.55,47.98],photos:[
    ['双林寺门楼','https://store.is.autonavi.com/showpic/3c08b251586d451ba93611087b475351'],
    ['天王殿正面','https://n.sinaimg.cn/sinacn20115/213/w2048h1365/20190221/ed86-htfpvzc2286743.jpg']]},
  zhenguo:{detail:'万佛殿深檐斗拱',eye:[-10.7,2.05,12.6],target:[0,3.8,2.8],photos:[
    ['山门','https://store.is.autonavi.com/showpic/a43f0da32c5640dd8f78b5de3b751466'],
    ['万佛殿','https://store.is.autonavi.com/showpic/dc3cd59f3bdebb92e810802eba95d567'],
    ['万佛殿木构','https://szbwgvue.chwhyun.cn/wanfodian/']]},
  tower:{detail:'南大街看市楼',eye:[.25,2.4,29],target:[0,8.7,0],photos:[
    ['市楼南面',commonsPhoto('Pingyao_Shilou_2013.08.26_13-21-52.jpg')],
    ['市楼北面',commonsPhoto('Pingyao_Shilou_2013.08.25_07-01-33.jpg')],
    ['通街木构与回廊',commonsPhoto('20250606_Pingyao_Shilou.jpg')]]},
  rishengchang:{detail:'票号前院与穿堂',eye:[-4.7,1.9,-22],target:[-3,3,-7],photos:[
    ['西大街正门',commonsPhoto('山西平遥日升昌票号前门_-_panoramio.jpg')],
    ['中厅',commonsPhoto('日昇昌中厅.JPG')],
    ['票号院内',commonsPhoto('山西平遥古城日升昌票号院内_-_panoramio.jpg')]]},
  yamen:{detail:'亲民堂月台',eye:[3,2.8,26],target:[3,3.9,-1],photos:[
    ['亲民堂正面','https://imaginoso.com/china/pingyao/ancient-county-government-office-primary-law-court-qinmin-hall-south-elevation'],
    ['大堂与大仙楼','https://imaginoso.com/t/architecture/ancient-county-government-office-pingyao-china']]},
  temple:{detail:'泮池与大成门',eye:[-5.8,3.0,91],target:[0,3.2,56],photos:[
    ['棂星门',commonsPhoto('Pingyao_Wenmiao_2013.08.25_10-16-52.jpg')],
    ['泮池与大成门',commonsPhoto('Pingyao_Wenmiao_2013.08.25_10-18-34.jpg')],
    ['文庙建筑踏查','https://archaeology.sxu.edu.cn/rcpy/yxsx/69a59b2eadb84f06a3fa28e27e3743cc.htm']]},
  chenghuang:{detail:'献殿与城隍殿',eye:[3,3.2,20],target:[0,5,-6],photos:[
    ['临街牌楼',commonsPhoto('76632-Pingyao_(49217094778).jpg')],
    ['献殿与正殿',commonsPhoto('Pingyao_Chenghuang_Miao_2013.08.25_09-42-57.jpg')],
    ['戏楼',commonsPhoto('Pingyao_Chenghuang_Miao_2013.08.25_09-45-51.jpg')]]},
  qingxu:{detail:'纯阳宫抱厦',eye:[.4,2.75,19],target:[0,3.7,-7],photos:[
    ['纯阳宫抱厦',commonsPhoto('Pingyao_Qingxu_Guan_2013.08.25_09-11-58.jpg')],
    ['临街山门',commonsPhoto('20250606_Pingyao_Xian_Bowuguan.jpg')],
    ['后院砖窑',commonsPhoto('Pingyao_Qingxu_Guan_2013.08.25_08-56-34.jpg')]]},
};
export const landmarkRecords=[
  {id:'wall',name:'平遥古城墙',coordinate:localToGeographic([-71.5,622.7]),rotation:0,height:30,
    description:'沿现有 OSM 不规则城墙走向建模，保留南墙曲折、六座城门及瓮城关系。城台、城楼、垛口和角楼为近似复原。',
    accuracy:'城墙走向：OSM；墙体截面、门洞、角楼：近似',sources:['https://www.openstreetmap.org/way/87994740','https://www.openstreetmap.org/way/1213225809','https://www.openstreetmap.org/way/1213225807'],view:[-260,660,1530]},
  {id:'tower',name:'市楼（金井楼）',coordinate:localToGeographic(towerFrame.center),rotation:.205,height:18.5,ring:towerFrame.ring,
    description:'南大街穿过楼底，两侧砖台各开券洞。外挑回廊环绕中层，上覆三重琉璃檐和歇山楼顶。整体高度参考公开资料约 18.5 米，细部为近似复原。',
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
    description:({chenghuang:'街面四柱三楼牌坊中高侧低，穿过戏楼可见敞口献殿与城隍殿。',qingxu:'东大街北侧的清虚观，从木牌坊与山门入院，穿过龙虎殿，到纯阳宫抱厦、三清殿及后院三孔砖窑。',shuanglin:'双林寺位于古城外。从门楼入院，沿中轴可以看到天王殿的琉璃脊、大雄宝殿及月台。此版不含殿内彩塑。',zhenguo:'镇国寺位于古城外。穿过山门可近看万佛殿的深出檐和木构斗拱，后院为三佛楼。此版不含殿内彩塑。'})[site.id],
    accuracy:'定位：高德 POI 校核；地块：公开卫星图人工描绘；殿宇、设施和高度：近似',
    sources:['https://www.amap.com/place/'+site.poi,'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer',site.outside?'https://whc.unesco.org/en/list/812/':'https://www.aab.gov.hk/filemanager/aab/common/122meeting/AAB_43_2005-06_en.pdf'],view:[site.w*.8,65,site.d*.85]})),
].map(record=>({...record,photoView:oldTownPhotoViews[record.id],crs:'WGS84',scale:1,approximate:true,position:geographicToLocal(record.coordinate)}));

export function heritageWorld(record,u,y,v){return [record.position[0]+u*Math.cos(record.rotation)+v*Math.sin(record.rotation),y,record.position[1]-u*Math.sin(record.rotation)+v*Math.cos(record.rotation)];}
export const heritageStops=landmarkRecords.filter(r=>r.id!=='wall').flatMap(r=>{
  const d=r.site?.d??({tower:11,rishengchang:66,yamen:203,temple:221})[r.id];
  const north=r.id==='rishengchang',sign=north?-1:1;
  const alias=r.id==='rishengchang'?' 日升昌 票号':r.id==='temple'?' 孔庙 大成殿':'';
  const axis=r.id==='shuanglin'?-10:north?-3:0;
  const front={name:r.name+' · 地标近景',keywords:r.name+alias+' 地标 古建 精修 院落',address:r.id==='tower'?'通街入口与木构细节':'入口、匾额与木构细节 · 按资料近似',eye:north?heritageWorld(r,-3.6,2.6,-43.2):heritageWorld(r,axis,r.id==='tower'?2.1:3,d/2+15),target:north?heritageWorld(r,-3,3.3,-30.5):heritageWorld(r,axis,r.id==='tower'?9:5,d*.3)};
  const court={name:r.name+' · 院落全景',keywords:r.name+alias+' 地标 俯瞰 全景',address:'院落布局与屋顶 · 未实测部分为近似',eye:heritageWorld(r,-(r.site?.w??50)*.8,r.id==='tower'?32:85,sign*d*.7),target:heritageWorld(r,0,2,0)};
  if(!r.photoView)return [front,court];
  const {detail,eye,target}=r.photoView;
  return [front,{photoLandmark:r.id,name:r.name+' · '+detail,keywords:r.name+alias+' 实景 照片 '+detail,address:detail+' · 按实景照片复原',
    eye:heritageWorld(r,...eye),target:heritageWorld(r,...target)},court];
});

for(const [id,detail,eye,target] of [
 ['shuanglin','大雄宝殿月台',[-4,2,-7],[-10,5.3,-33]],
 ['zhenguo','后院三佛楼',[2,2.2,-12],[0,5,-33]],
]){
 const site=landmarkRecords.find(r=>r.id===id);
 heritageStops.push({name:site.name+' · '+detail,keywords:site.name+' 古建 院落 '+detail,address:'从院内看'+detail+' · 建筑尺度为近似值',
  eye:heritageWorld(site,...eye),target:heritageWorld(site,...target)});
}

export function isLandmarkParcel(x,z,radius=0) {
  return landmarkRecords.some(({ring})=>ring && (pointInRing(x,z,ring)||segments([...ring,ring[0]]).some(edge=>projectOnSegment([x,z],edge).distance<radius+1.5)));
}
