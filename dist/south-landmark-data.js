import {geographicToLocal} from './landmarks/coordinates.js';
import {createRingQuery} from './geography.js';
import {clearancePolygonsOverlap} from './road-clearance.js';
import {siteToWorld} from './west-sites-data.js';

// The eye hospital has an Amap POI. The other locations and all building
// dimensions are approximate placements along the mapped Shuguang Street.
const eyeHospitalPOI=[112.183991,37.190578];
const sites=[
 {id:'traffic',name:'平遥交警大队',keywords:'公安 交警 交通警察 曙光路28号',address:'曙光路28号',
  origin:[-865,1744],angle:.15+Math.PI,w:61,d:49,color:'#d5d6cf',accent:'#254c70',
  buildings:[['办公楼',0,-9,43,19,4],['门卫',25,12,6,5,1]],parking:'来访停车'},
 {id:'old-hospital',name:'平遥县旧人民医院',keywords:'旧县医院 老医院 老人民医院 县医院 曙光街61号',address:'曙光街61号',
  origin:[-452,1565],angle:.15,w:90,d:96,color:'#d5c9b9',accent:'#813b3c',
  buildings:[['原门诊楼',-8,6,57,23,4],['原住院楼',-8,-31,62,20,5],['附楼',33,-9,13,38,2]],parking:'旧人民医院停车场'},
 {id:'old-court',name:'平遥旧法院楼',keywords:'旧法院 老法院 平遥县人民法院 审判楼',address:'曙光街中段',
  origin:[-551,1690],angle:.15+Math.PI,w:70,d:57,color:'#d6c8ab',accent:'#633b33',
  buildings:[['审判楼',0,-9,51,23,4],['附属用房',27,14,9,9,1]],parking:'院内停车'},
 {id:'eye-hospital',name:'平遥康明眼科医院',keywords:'康明眼科 康明医院 康明 曙光东街73号',address:'曙光东街73号',
  origin:geographicToLocal(eyeHospitalPOI,'GCJ-02'),angle:.15,w:65,d:50,color:'#d9ded8',accent:'#207270',
  buildings:[['门诊楼',0,4,43,20,4],['附楼',-12,-15,20,12,2]],parking:'门诊停车'},
];

export const southLandmarkSites=sites.map(site=>{
 const {w,d}=site;
 const boundary=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(p=>siteToWorld(site,...p));
 return {...site,boundary,approximate:true};
});
const queries=southLandmarkSites.map(s=>createRingQuery(s.boundary));
export const isSouthLandmark=(x,z,pad=0)=>queries.some(q=>q.contains(x,z,pad));
export const southLandmarkIntersects=ring=>southLandmarkSites.some(s=>clearancePolygonsOverlap(ring,s.boundary));

export const southLandmarkStops=southLandmarkSites.map(site=>{
 const [x,z]=siteToWorld(site,-17,site.d/2+5),[tx,tz]=siteToWorld(site,0,site.buildings[0][2]);
 return {id:site.id,name:site.name,keywords:`南城 曙光街 ${site.keywords}`,
  address:`${site.address} · ${site.id==='eye-hospital'?'高德点位，建筑外观估算':'位置与建筑外观估算'}`,
  eye:[x,7,z],target:[tx,7,tz]};
});
