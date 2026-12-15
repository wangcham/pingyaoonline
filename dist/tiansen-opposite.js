import * as T from 'three';
import {shunchengBuildings} from './shuncheng-buildings-data.js';
import {createSurveySurfaces} from './survey-surfaces.js';
import {createUrbanBatch} from './urban-batch.js';
import {createTreeBatch} from './vegetation.js';
import {westGroundHeight} from './west-terrain.js';
import {clearanceRect} from './road-clearance.js';

// West-facing exterior of the U-shaped satellite trace opposite the mall.
// Keep raw POIs separate from the inferred shop divisions along the wall.
const trace=id=>shunchengBuildings.find(p=>p.id==='shuncheng-north-5-'+id).ring;
const court=trace('04'),[x0,z0]=court[0],[x1,z1]=court.at(-1);
const angle=-Math.atan2(z1-z0,x1-x0),sn=Math.sin(angle),cs=Math.cos(angle);
const at=(z,u,d)=>[x0+(z-z0)*cs/-sn+u*cs+d*sn,z-u*sn+d*cs];
export const eastShunchengStores=[
 {id:'B0L0F98C6C',name:'果机优选二手店',coordinate:[112.171785,37.197660],z:776.05,width:6.48,door:1.68},
 {id:'B0FFHFKHNM',name:'绿洁管道',coordinate:[112.171906,37.197497],z:797.782,width:5.29,door:0}
];
export const eastShunchengStops=[
 ['顺城北路 · 果机优选二手店',[-1444.04,1.817,777.745],[-1437.98,1.889,776.242]],
 ['顺城北路 · 绿洁管道',[-1441.025,1.761,798.881],[-1435.27,1.882,797.62]],
 ['田森对面 · 电动车院',[-1414.037,2.26,801.08],[-1416.16,1.481,774.59]],
 ['田森对面 · 院口',[-1437.97,1.796,804.79],[-1417.89,1.691,801.57]],
 ['顺城北路 · 手机橱窗夜景',[-1443.9,1.73,774.56],[-1438.66,1.837,776.15]],
].map(([name,eye,target])=>({name,eye,target,keywords:'田森对面 顺城北路 建保通讯 凯瑞宾馆西门 '+name,address:'商铺参照高德 POI 与外观照片，门面宽度及院内布置为估计',eye,target}));

function shop(root,batch,p,lighting){
 const phone=p.id==='B0L0F98C6C',w=p.width;
 const box=(color,u,h,d,width,height,depth)=>{
  const [x,z]=at(p.z,u,d);batch.box(color,x,h,z,width,height,depth,angle);
 };
 const frame=phone?'#5a1e23':'#d8c6a7',metal='#333437';
 box(frame,0,1.739,.232,w,3.078,.094);
 box('#aaa697',0,.229,.361,w,.09,.343);
 box('#27282b',0,1.298,.291,w-.28,2.089,.061);
 const sign=(u,h,d,width,height,text,bg,ink)=>{
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=192;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=bg;ctx.fillRect(0,0,1024,192);
  ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';
  if(!phone){ctx.fillStyle='#b4b7b6';for(let n=0;n<12;n++)ctx.fillRect(n*88,1,2,189);}
  ctx.fillStyle=ink;ctx.font='bold 110px "Microsoft YaHei",sans-serif';ctx.fillText(text,510,phone?119:105,946);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const mat=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:'#ffedcf',emissiveIntensity:0});
  const mesh=new T.Mesh(new T.PlaneGeometry(width,height),mat);
  const [x,z]=at(p.z,u,d);mesh.position.set(x,westGroundHeight(x,z)+h,z);
  mesh.rotation.y=angle;mesh.name='顺城北路店招 · '+p.name;mesh.userData.poi=p.id;
  root.add(mesh);lighting.push({mat,level:phone?1.34:.28});return ctx;
 };
 box(metal,0,2.811,.344,w+.047,.942,.191);
 const ctx=sign(0,2.811,.452,w,.908,phone?p.name:'绿 洁 管 道',phone?'#302538':'#d6d6d4',phone?'#fff9ed':'#bc2f29');
 if(phone){
  ctx.font='bold 36px "Microsoft YaHei",sans-serif';ctx.fillText('建 保 通 讯',854,31,201);
  ctx.strokeStyle='#ffe1a3';ctx.lineWidth=5;ctx.strokeRect(6,6,1012,180);
 }
 for(const k of [-1,1]){
  box(frame,k*(w/2-.196),1.316,.338,.379,2.07,.11);
  box('#2e4446',p.door+k*.378,1.283,.339,.725,1.961,.029);
  box(metal,p.door+k*.782,1.294,.362,.076,2.038,.081);
  box('#c1b9a2',p.door+k*.131,1.234,.436,.033,.781,.043);
  for(const h of [.89,1.574])box('#8b8a81',p.door+k*.131,h,.401,.031,.038,.078);
 }
 box('#636968',p.door,1.302,.37,.043,2.024,.051);
 box('#999990',p.door,2.189,.39,1.57,.068,.072);
 if(phone){
  box(frame,-.017,1.316,.348,1.434,2.09,.112);
  box(frame,2.823,1.302,.34,.658,2.07,.099);
  const [x,z]=at(p.z,-1.823,.337);
  const mat=new T.MeshStandardMaterial({color:'#d4cbbc',emissive:'#ffeace',emissiveIntensity:0});
  const wall=new T.Mesh(new T.BoxGeometry(2.046,1.956,.027),mat);
  wall.position.set(x,westGroundHeight(x,z)+1.341,z);wall.rotation.y=angle;
  root.add(wall);lighting.push({mat,level:.574});
  box('#b2977d',-1.823,.558,.357,2.056,.494,.065);
  for(const h of [.854,1.302,1.75]){
   box('#eee6cd',-1.824,h,.398,2.072,.044,.111);
   for(let i=0;i<8;i++){
    const u=-2.662+i*.239;
    box('#34383c',u,h+.16,.392,.147,.277,.048);
    box(['#7297a9','#da755c','#d5ba81','#76ad94'][i%4],u,h+.158,.422,.119,.242,.018);
   }
  }
  box('#575454',-.139,1.958,.424,.828,.503,.214);
  for(let j=0;j<9;j++)box('#8a8c88',-.132,1.766+j*.046,.542,.74,.019,.018);
  for(const k of [-1,1])box('#efc986',k*(w/2-.052),1.308,.406,.037,2.027,.031);
 }else{
  for(const k of [-1,1]){
   box('#af9d80',k*1.563,1.312,.344,1.426,2.041,.091);
   box('#942b2a',k*1.169,1.324,.408,.218,1.718,.019);
   for(let j=0;j<9;j++)box('#e3b858',k*1.169,.664+j*.17,.424,.09,.078,.014);
  }
 }
}

export function addEastShuncheng(scene){
 const root=new T.Group();root.name='顺城北路 · 田森对面院落';scene.add(root);
 const batch=createUrbanBatch(root,{ground:westGroundHeight});
 const surface=createSurveySurfaces(root),green=createTreeBatch(root,{ground:westGroundHeight,leafDensity:18,park:true});
 const lighting=[];
 for(const p of eastShunchengStores)shop(root,batch,p,lighting);
 const [front,right,,,innerE,innerW,exitW,corner]=court;
 const south=trace('05'),north=trace('01');
 const floor=(r,tint,y,kind='paving')=>surface.polygon(r,tint,y,kind);
 // The existing scooter row is inside the court. Leave an uninterrupted
 // entrance between the two building traces and keep the parking stripes.
 floor([innerW,innerE,court[3],exitW],'#bcb8aa',.186);
 floor([corner,exitW,court[3],court[2],south[1],south[0]],'#999891',.179,'ground');
 floor([north[3],north[2],right,front],'#a4a099',.181,'ground');
 floor([[-1449.13,689.2],[-1431.91,689.2],north[0],north[3],front,[-1440.989,755.2]],'#c1bbae',.182);
 floor([[-1439.65,697.4],[-1432.04,696.44],[-1426.61,743.8],[-1434.23,744.8]],'#a6a5a0',.192);
 // Concrete drainage channel and individual covers down the service lane.
 const center=i=>[-1417.79+i*.103,762.51+i];
 for(const dx of [0,.054,.108])surface.strip(center(0).map((v,j)=>v+(j?0:dx)),center(37).map((v,j)=>v+(j?0:dx)),.028,'#484945',.201,'ground');
 for(let i=2;i<38;i+=7){
  const [x,z]=center(i);batch.box('#66665c',x,.212,z,.598,.044,.648,.102);
  for(let k=-4;k<=4;k++)batch.box('#99978c',x+k*.061,.244,z-k*.006,.032,.02,.561,.102);
 }
 // Low, sheltered parking along the east wall. The opposite side is the aisle.
 for(let i=0;i<6;i++){
  const z=765.14+i*5.962,x=-1410.14+(z-774)*.021;
  batch.box('#657776',x-1.296,2.714,z,2.378,.105,5.936,.021);
  for(const dx of [-.278,-2.364]){
   batch.box('#3f5351',x+dx,2.607,z,.089,.124,5.956,.021);
   batch.box('#485e5b',x+dx-.062,1.396,z-2.791,.091,2.434,.091);
  }
  for(let k=-5;k<=5;k++)batch.box('#9aaba5',x-1.297+.011*k,2.785,z+k*.523,2.426,.054,.041,.021);
 }
 // Keep the western row of existing scooters clear of high planters.
 const beds=[[-1413.784,765.32,1.42,4.27],[-1413.46,774.6,1.44,5.72],[-1413.36,786.33,1.36,4.88],
  [-1438.88,710.37,2.18,6.28],[-1437.13,722.46,1.99,6.73],[-1435.59,735.37,2.11,5.69]];
 for(const [x,z,w,d] of beds){
  const a=z<750?.121:.027;
  floor(clearanceRect(x,z,w,d,a),'#705e45',.355,'ground');
  for(const k of [-1,1]){
   batch.box('#afa896',x+k*w/2*Math.cos(a),.288,z-k*w/2*Math.sin(a),.116,.237,d+.11,a);
   batch.box('#ada594',x+k*d/2*Math.sin(a),.288,z+k*d/2*Math.cos(a),w,.237,.118,a);
  }
  green.tree({x,z,base:.345,height:5.34+Math.cos(z)*.63,crown:3.61});
  for(const k of [-1,1])green.shrub(x+k*.19,z+k*d*.275,1.14,.569,.35);
 }
 root.userData.street={beds,stores:eastShunchengStores,estimated:true};
 const paving=surface.finish();batch.finish();green.finish();
 let disposed=false;
 return {root,setNight(night){for(const {mat,level} of lighting)mat.emissiveIntensity=night?level:0;},
  dispose(){
   if(disposed)return;disposed=true;root.removeFromParent();paving.dispose();
   root.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.map?.dispose();m.material.dispose();}});
  }};
}
