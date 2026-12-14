import {parkedBike} from './bike-parking.js';
import * as T from 'three';
import {createUrbanBatch} from './urban-batch.js';
import {createCommerceMaterials} from './local-commerce-materials.js';
import {createTreeBatch} from './vegetation.js';
import {clearanceRect} from './road-clearance.js';

const gardenOrigin=[-258.5,1622],gardenYaw=.154,gardenCos=Math.cos(gardenYaw),gardenSin=Math.sin(gardenYaw);
export function shuguangGardenWorld(u,v){return [gardenOrigin[0]+u*gardenCos+v*gardenSin,gardenOrigin[1]-u*gardenSin+v*gardenCos];}
function gardenLocal(x,z){const dx=x-gardenOrigin[0],dz=z-gardenOrigin[1];return [dx*gardenCos-dz*gardenSin,dx*gardenSin+dz*gardenCos];}
export function gardenReplacesFixture(p){
 const [u,v]=gardenLocal(p.x,p.z);
 return p.kind==='cycle-rack'&&u> -4&&u<0&&v> -6&&v< -3;
}
// An earlier centreline crosses the three blocks west of the gate. The roof
// ends on both overhead views show the western access bending past them.
export function gardenWestLane(p){
 const [u,v]=gardenLocal(p.x,p.z);
 if(u< -86||u> -83||v<0||v>92)return p;
 function side(v){
  const trace=[[-4,-94.25],[14,-94.25],[30,-91.85],[43,-91.85],[63,-88.13],[77,-88.13],[90,-84.92],[94,-84.93]];
  const j=trace.findIndex(q=>q[0]>=v),[v0,x0]=trace[Math.max(0,j-1)],[v1,x1]=trace[j<0?trace.length-1:j];
  return shuguangGardenWorld(v0===v1?x0:x0+(x1-x0)*(v-v0)/(v1-v0),v);
 }
 const a=side(v-p.w/2),b=side(v+p.w/2),w=Math.hypot(b[0]-a[0],b[1]-a[1]),angle=-Math.atan2(b[1]-a[1],b[0]-a[0]);
 const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;return {...p,x,z,w,angle,ring:clearanceRect(x,z,w,p.d,angle)};
}
export function gardenEntryLinks(p){
 if(p.hostId!=='south-shuguang-138')return [p];
 const [u]=gardenLocal(...p.a),points=[p.a,shuguangGardenWorld(u,15.35),shuguangGardenWorld(3.3,15.35)];
 return points.slice(1).map((b,i)=>{
  const a=points[i],w=Math.hypot(b[0]-a[0],b[1]-a[1]),angle=-Math.atan2(b[1]-a[1],b[0]-a[0]);
  return {...p,a,b,ring:clearanceRect((a[0]+b[0])/2,(a[1]+b[1])/2,w,1.78,angle)};
 });
}
export function gardenSidewalkPlan(p){
 if(p.road!=='曙光街')return [p];
 const [u,v]=gardenLocal(p.x,p.z);
 if(v< -8.1||v> -6.3||u+p.w/2< -90.1||u-p.w/2>64.2)return [p];
 const slope=Math.cos(p.angle-gardenYaw),a=(-90.1-u)/slope,b=(64.2-u)/slope;
 return [[-p.w/2,Math.min(p.w/2,a,b)],[Math.max(-p.w/2,a,b),p.w/2]].filter(([l,r])=>r-l>.03).map(([l,r])=>{
  const t=(l+r)/2,w=r-l,x=p.x+t*Math.cos(p.angle),z=p.z-t*Math.sin(p.angle);return {...p,x,z,w,ring:clearanceRect(x,z,w,p.d,p.angle)};
 });
}
export const shuguangGardenView={eye:[-264.03,2.05,1608.84],target:[-256.66,2.08,1625.05]};
export const shuguangGardenStreet={id:'shuguang-garden-street',name:'曙光花园 · 北门西侧五间商铺',keywords:'曙光东街 曙光中街 曙光花园北门 眼镜 水暖 住宅 商街',address:'曙光花园北门西侧，曙光街南侧 · 高德地面实拍及两套卫星影像，铺位和踏高估算',
 eye:[-277.97,2.30,1606.10],target:[-270.38,2.4,1624.3]};
// From the east gable towards the west, in the order visible from the road.
export const shuguangGardenShops=[
 {id:'B0H0ULOD5O',label:'生熟肉特产店',u:-7.43,w:3.62,kind:'meat'},
 {id:'B0G21LAWEZ',label:'法律服务所',u:-11.05,w:3.62,kind:'office'},
 {id:'B0FFJ039C7',label:'张氏修脚堂',u:-14.67,w:3.62,kind:'footcare'},
 {id:'B0FFGB5L8U',label:'博视明眼镜',u:-18.48,w:4.0,kind:'optics'},
 {id:'B0FFFX1IRL',label:'二强水暖',u:-22.50,w:4.04,kind:'plumbing'},
];
export const shuguangGardenShopStops=shuguangGardenShops.map(p=>{
 const [x,z]=shuguangGardenWorld(p.u,-10.45),[tx,tz]=shuguangGardenWorld(p.u,-1.87);
 return {id:'shuguang-garden-'+p.id,name:p.label+' · 曙光花园北门',keywords:p.label+' 曙光东街 曙光中街 住宅北门',address:shuguangGardenStreet.address,eye:[x,2.10,z],target:[tx,2.47,tz]};
});

function gardenSignAtlas(root,panels){
 const rows=panels.length,W=1024,H=128,canvas=document.createElement('canvas');canvas.width=W;canvas.height=2**Math.ceil(Math.log2(rows*H));
 const ctx=canvas.getContext('2d'),allHeight=canvas.height,positions=[],uv=[];
 const glow=document.createElement('canvas');glow.width=W;glow.height=allHeight;const light=glow.getContext('2d');light.fillStyle='#000';light.fillRect(0,0,W,allHeight);
 for(const [i,p] of panels.entries()){
  const base=i*H;ctx.save();ctx.translate(0,base);ctx.fillStyle=p.background;ctx.fillRect(0,0,W,H);
  ctx.textAlign='center';ctx.textBaseline='middle';
  if(p.id==='gate'){
   for(let j=0;j<1600;j++){ctx.fillStyle=['#303738','#242b2c','#343a37'][j%3];const x=(j*1723+Math.floor(j/9)*19)%W,y=(j*619+Math.floor(j/7)*23)%H;ctx.fillRect(x,y,1.2,.9);}
   ctx.font='italic bold 85px KaiTi,STKaiti,"Microsoft YaHei",serif';ctx.fillStyle='#b7a25a';
   ctx.save();ctx.scale(1.48,1);for(const [k,ch] of [...p.label].entries())ctx.fillText(ch,(145+k*240)/1.48,75,132);ctx.restore();
   ctx.fillStyle='#89453d';ctx.fillRect(480,7,66,10);
  }else if(p.id==='office-plaque'){
   ctx.fillStyle='#d4c49a';ctx.fillRect(0,0,W,H);
   ctx.fillStyle='#3b3d33';ctx.font='bold 11px "Microsoft YaHei",sans-serif';
   const name='平遥县城西街道法律服务所';ctx.scale(30,1);
   [...name].forEach((ch,j)=>ctx.fillText(ch,W/60,7+j*9.8,22));
  }else{
   const optics=p.id==='optics',normal=['footcare','office','plumbing'].includes(p.id);
   ctx.font='bold 68px "Microsoft YaHei",sans-serif';
   const center=optics?W*.56:W/2;ctx.fillStyle=normal?'#6e7777':'#3e4548';ctx.fillText(p.label,center+3,73,optics?W*.73:W*.86);
   ctx.fillStyle=p.ink;ctx.fillText(p.label,center,69,optics?W*.73:W*.86);
   if(p.id==='meat'){
    light.fillStyle='#ff9e8b';light.textAlign='center';light.textBaseline='middle';light.font=ctx.font;light.fillText(p.label,center,base+69,W*.86);
   }
   if(optics){ctx.fillStyle='#eaece3';ctx.beginPath();ctx.ellipse(129,65,38,36,0,0,2*Math.PI);ctx.fill();
    ctx.strokeStyle='#465968';ctx.lineWidth=4;for(const x of [119,139]){ctx.beginPath();ctx.ellipse(x,65,8,6,0,0,2*Math.PI);ctx.stroke();}ctx.fillStyle='#465968';ctx.fillRect(126,62,6,3);}
  }
  ctx.restore();
  const low=1-(base+127.5)/allHeight,high=1-(base+.5)/allHeight;
  for(const [sx,sy,s,t] of [[1,-1,0,low],[-1,-1,1,low],[-1,1,1,high],[1,-1,0,low],[-1,1,1,high],[1,1,0,high]]){
   positions.push(p.u+sx*p.w/2,p.y+sy*p.h/2,p.v);uv.push(s,t);
  }
 }
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.computeVertexNormals();
 const atlas=new T.CanvasTexture(canvas);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8;
 const emissive=new T.CanvasTexture(glow);emissive.colorSpace=T.SRGBColorSpace;
 const mat=new T.MeshStandardMaterial({map:atlas,roughness:.66,metalness:.07,emissive:'#ffd1b5',emissiveMap:emissive,emissiveIntensity:0});
 const mesh=new T.Mesh(geom,mat);mesh.name='曙光花园石刻及沿街门牌';mesh.userData.panels=panels;mesh.userData.hasDetailedCollider=true;
 root.add(mesh);return mat;
}

export function addShuguangGardenFront(scene){
 const root=new T.Group();root.name='曙光花园北门与西侧连续铺面';root.position.set(gardenOrigin[0],0,gardenOrigin[1]);root.rotation.y=gardenYaw;scene.add(root);
 const shell=createUrbanBatch(root),floors=createUrbanBatch(root),skin=createCommerceMaterials(root),box=shell.box,step=floors.box,panels=[],records=[];
 const west=-90.1,east=-5.62,front=-1.80,back=13.78,top=14.53,landing=.654;
 const solid=(id,u,v,w,d,height)=>{const [x,z]=shuguangGardenWorld(u,v);const p={id:'shuguang-garden-'+id,name:'曙光花园 · '+id,x,z,w,d,height,angle:gardenYaw,ring:clearanceRect(x,z,w,d,gardenYaw),estimated:true};records.push(p);return p;};
 function floor(color,u,v,w,d,y,base=.04){step(color,u,(base+y)/2,v,w,y-base,d);}
 function panel(id,label,u,y,v,w,h,background,ink){panels.push({id,label,u,y,v,w,h,background,ink});}
 // The south-side footway is raised above the service lane. It gives way to
 // a nearly flush driveway at the apartment entrance.
 floor('#9b9d92',-12.4,-8.05,155.6,3.60,.167,-.02);
 floor('#a7a79a',-94.25,-4.70,3.65,10.02,.194);
 for(const [lo,hi,v] of [[west,east,-4.37],[8.85,64.2,-5.65]]){
  const w=hi-lo,lip=v-2.45;floor('#baaa9f',(lo+hi)/2,v,w,4.94,.265);
  for(let u=lo+.40;u<hi;u+=.80){
   floor('#b9b6ac',u,lip,Math.min(.786,2*(hi-u)+.01),.245,.279,.14);
   if(Math.round((u-lo-.40)/.8)%2===0)floor('#ad9e94',u,v,.012,4.68,.270,.257);
  }
  for(let k=0;k<5;k++)floor('#aca299',(lo+hi)/2,v-1.78+k*.79,w-.05,.012,.270,.257);
 }
 floor('#b8b4a7',1.62,-1.2,14.52,14.20,.203);
 floor('#a6a599',.95,26.56,9.08,55.62,.191);
 for(const v of [-5.35,2.10,13.28,22.86,36.20])floor('#99998e',1.55,v,9.30,.022,.206,.194);
 // The low stand in the wider ground photo is off to the east of the driveway.
 for(const off of [-.89,.89])box('#737a70',6.92+off,.31,-4.25,.059,.24,.06);
 box('#7e8378',6.92,.438,-4.25,1.83,.059,.06);
 // Desaturated paint, continuous window ribbons and a shallow projecting fascia
 // are visible along the shared west building, including over the five units.
 const mid=(west+east)/2,w=east-west,d=back-front;
 box('#a1a39d',mid,(4.04+top)/2,(back+front)/2,w,top-4.04,d);
 box('#a4a598',mid,2.01,7.61,w,3.76,back*2-15.22);
 box('#9c9c8f',mid,top+.13,(back+front)/2,w+.35,.26,d+.30);
 box('#c8c6b6',mid,top+.025,front-.115,w+.23,.11,.17);
 for(let floorId=0;floorId<3;floorId++){
  const y=5.73+floorId*3.33;const sections=49,bay=w/sections;
  for(let i=0;i<sections;i++){
   const u=west+(i+.5)*bay;
   skin.box('glass',['#9faeae','#8e9c9e','#8b999b','#a6b4b2'][i%4],u,y,front-.055,bay-.061,1.81,.060);
   box('#d5d4c3',u-bay/2+.021,y,front-.105,.058,1.89,.058);
   if(i%3!==0)box('#cccec0',u,y+.42,front-.110,bay-.065,.037,.054);
  }
  for(const sy of [y-.94,y+.94])box('#d0cfc1',mid,sy,front-.092,w+.04,.075,.084);
  for(let u=west+.75;u<east;u+=1.55)box('#929690',u,y+1.58,front-.019,.013,1.06,.023);
  for(let i=0;i<9;i++){const u=west+(i+.54)*w/9;
   box('#bdbbb0',u,y-.75,front-.37,.65,.44,.56);
   box('#858b83',u,y-.74,front-.668,.38,.24,.027);
  }
 }
 for(const u of [west-.01,east+.01])skin.box('stone','#b0aca1',u,top/2+.1,(back+front)/2,.15,top-.20,d);
 const occupied=solid('临街商住楼',mid,(back+front)/2,w,d,top+.25);occupied.holes=[];occupied.holeHeights=[];
 const retailStart=shuguangGardenShops.at(-1).u-shuguangGardenShops.at(-1).w/2;
 // The remainder is recognisable as a row, but its individual tenancies are
 // not fixed by the five matching shopfronts.
 const rest=retailStart-west,bays=15,bw=rest/bays;
 box('#c2bbab',west+rest/2,2.07,front+.31,rest,3.80,.62);
 for(let j=0;j<bays;j++){const u=west+(j+.5)*bw,baseColor=['#878781','#8d8c82','#948b7b','#919288'][j%4];
  box('#96978e',u,3.45,front-.24,bw-.02,.72,.80);box(baseColor,u,3.46,front-.671,bw-.10,.58,.08);
  skin.box('glass','#737f7d',u,1.80,front-.035,bw*.69,2.33,.065);
  for(const du of [-1,0,1])box('#9b9c8f',u+du*bw*.339,1.81,front-.106,.052,2.38,.061);
  floor('#aa9e8e',u,-2.82,bw+.012,2.12,landing,.229);
  if(j%2===0)for(let i=0;i<3;i++)floor('#b4a99a',u,-4.81+i*.31,1.40,.34,.385+i*.116,.22);
 }
 for(const p of shuguangGardenShops){
  const {u,w:bay,kind}=p,door=u+(kind==='plumbing'?-.24:0),opening=kind==='optics'?2.11:kind==='office'?2.07:2.25;
  const publicFaces={meat:['生熟肉特产店','#6e4948','#f3c9b4'],office:['法律服务所','#8e989a','#77a9c7'],footcare:['张氏修脚堂','#939799','#9e95aa'],optics:['博视明眼镜','#385d80','#f1eee3'],plumbing:['二强水暖','#939998','#83a1b7']};
  const [label,bg,ink]=publicFaces[kind],out=front-.90,low=3.19,high=3.96;
  box('#68675f',u,(low+high)/2,front-.40,bay+.012,high-low,.97);
  box('#b4afa2',u,3.11,front-.37,bay+.014,.16,1.03);
  panel(kind,label,u,(low+high)/2,out-.009,bay-.032,.717,bg,ink);
  for(const side of [-1,1]){
   const end=u+side*bay/2,inside=door+side*opening/2,ow=Math.abs(end-inside),cx=(inside+end)/2;
   const col=kind==='optics'?'#385577':kind==='plumbing'?'#9f9e92':'#c9c5b4';
   box(col,cx,1.91,front+.053,ow,2.52,.31);
   if(kind!=='optics')for(let xx=cx-ow/2+.10;xx<cx+ow/2;xx+=.15)box('#9f9f92',xx,1.90,front-.11,.012,2.44,.015);
   if(kind!=='optics')for(let y=.77;y<3.10;y+=.32)box('#aeada1',cx,y,front-.112,ow,.012,.016);
   box('#949384',inside,1.82,front-.027,.067,2.31,.175);
  }
  floor('#958c7b',u,-2.91,bay+.012,2.38,landing,.216);
  floor('#a8a091',u,front+.99,bay-.025,2.31,landing,.216);
  for(let i=0;i<3;i++)floor(i===2?'#b4a99b':'#b0a697',door,-4.83+i*.305,kind==='meat'?1.86:1.52,.327,.362+i*.126,.213);
  // Small recesses are bounded at the sides, rear and overhead. The shop
  // photograph shows the meat shop open, and both glass office doors shut.
  const cavityEnd=front+1.92,openingRing=clearanceRect(...shuguangGardenWorld(door,(front-.12+cavityEnd)/2),opening+.015,cavityEnd-front+.15,gardenYaw);
  occupied.holes.push(openingRing);occupied.holeHeights.push(3.16);
  for(const s of [-1,1])box('#c0b8a8',door+s*(opening/2+.035),1.9,front+1.00,.065,2.50,2.01);
  box('#9d927d',door,1.90,cavityEnd,opening,2.52,.12);
  const closed=kind==='optics'||kind==='office';
  if(closed){
   const paneY=1.77,glass=kind==='optics'?'#6e807f':'#667b76';
   skin.box('glass',glass,door,paneY,front+.04,opening-.070,2.13,.045);
   solid(kind+'玻璃门',door,front+.05,opening,.10,2.99);
   for(const delta of [-.5,0,.5])box('#acaa99',door+delta*opening,paneY,front-.016,.043,2.17,.049);
   for(const y of [landing+.05,2.44,2.85])box('#b2b0a0',door,y,front-.018,opening-.03,.052,.049);
   for(const dx of [-.113,.113])box('#c0b69b',door+dx,1.60,front-.074,.036,.38,.043);
  }else{
   const shutter=kind==='plumbing'?'#53727e':'#7f8070';
   for(let i=0;i<6;i++)box(i%2?shutter:'#929489',door,2.78+i*.043,front-.022,opening,.038,.11);
   // The interior stops at a shallow counter line through the street-visible bay.
   for(let k=0;k<3;k++)box(['#9c8b70','#887953','#a59473'][k],door+.21,1.21+k*.33,front+1.73,opening*.56,.075,.23);
   for(const s of [-1,1])box('#a3a597',door+s*(opening/2-.04),1.75,front+.11,.048,2.15,.05);
  }
  if(kind==='office'){panel('office-plaque','平遥县城西街道法律服务所',door+.5*opening+.216,1.83,front-.137,.229,1.80,'#d5c69f','#4b4b3d');}
  if(kind==='optics'){
   box('#bcbbb1',u,2.94,front-.185,opening+.27,.26,.32);floor('#ad6256',door,front-.30,1.40,.48,landing+.012,.63);
   box('#c4c0b1',u+bay/2-.18,2.45,front-.186,.18,.29,.12);
  }
 }
 // The sign sits in front of the small central booth. The lane and two
 // flanking kiosks leave a clear opening on its west side in both street views.
 const signU=2.66,signV=.39,stone='#353b38';
 floor('#55544b',signU,signV,5.56,1.23,.43,.198);
 box(stone,signU,1.34,signV,5.30,1.80,.56);solid('石刻景墙',signU,signV,5.52,1.22,2.26);
 box('#474c46',signU,2.265,signV,5.32,.067,.59);
 panel('gate','曙光花园',signU,1.34,signV-.288,5.18,1.69,'#2a3030','#b9a35d');
 function kiosk(id,u,v,w,d,h,color,trim){
  skin.box('stone',color,u,h/2+.13,v,w,h-.26,d);solid(id,u,v,w,d,h+.13);
  box(trim,u,h+.075,v,w+.20,.15,d+.21);
  for(const face of [-1,1])for(let j=0;j<2;j++){
   const xu=u+(j-.5)*w*.44,z=v+face*(d/2+.025);
   box('#a4aaa0',xu,1.52,z,w*.37,1.03,.066);skin.box('glass','#768683',xu,1.52,z+face*.047,w*.33,.93,.039);
   box('#bfbcaf',xu,1.53,z+face*.077,.041,.95,.040);
  }
 }
 kiosk('门旁白墙蓝边小房',7.21,3.47,3.03,5.77,2.74,'#d6d1c1','#578094');
 kiosk('石刻后值班小房',2.00,5.64,3.53,6.36,2.33,'#b3b4a2','#687c75');
 kiosk('西侧门亭',-4.36,3.94,2.32,4.97,2.54,'#cfccbe','#577888');
 // The peach side building and projecting balconies frame the left side of
 // the entrance in both ground images. The apartment block further east is
 // already modelled and lies behind this frontage.
 const el=8.92,er=61.05,ef=-3.76,eb=11.05,eh=10.25,em=(el+er)/2;
 box('#d3b49d',em,eh/2+.10,(ef+eb)/2,er-el,eh-.20,eb-ef);solid('街口东侧楼',em,(ef+eb)/2,er-el,eb-ef,eh);
 box('#af8676',em,eh+.10,(ef+eb)/2,er-el+.29,.21,eb-ef+.33);
 for(let n=0;n<3;n++){
  const y=1.83+n*3.20;
  for(let j=0;j<12;j++){
   const u=el+2.34+j*4.28;skin.box('glass','#878f88',u,y+.13,ef-.044,2.01,1.50,.077);box('#c2b8a9',u,y+.13,ef-.097,.059,1.54,.07);
  }
  if(n>0){
   for(const v of [-.92,3.45,7.80])skin.box('glass','#8e938c',el-.044,y+.08,v,.078,1.58,2.2);
   box('#bb8e80',el-.51,y-1.06,(ef+eb)/2,1.03,.24,eb-ef);
   box('#d4ad9a',el-.94,y-.68,(ef+eb)/2,.14,.59,eb-ef);
  }
 }
 // West-side cream apartments visible down the street axis. Footprints follow
 // the first two long red roofs; their eastern neighbours already exist.
 for(const [r,lo,hi,v,dep] of [[0,-88.4,-3.35,35.34,12.5],[1,-85.2,-2.4,69.26,12.0]]){
  const x=(lo+hi)/2,w=hi-lo,h=17.78;
  box('#d7cbb0',x,h/2+.11,v,w,h-.22,dep);solid('西侧院楼'+r,x,v,w,dep,h);
  for(const side of [-1,1]){const half=dep/2+.23,rise=.76;
   shell.box('#b88272',x,h+rise/2,v+side*half/2,w+.44,.105,Math.hypot(half,rise),0,side*Math.atan2(rise,half));}
  box('#ad7968',x,h+.81,v,w+.6,.12,.27);
  for(let n=0;n<6;n++){const y=1.67+n*2.86;
   for(let j=0;j<17;j++){const u=lo+2.82+j*4.77,z=v-dep/2;
    skin.box('glass',j%3?'#829095':'#9ba7a3',u,y,z-.074,1.41,1.32,.082);box('#c6c5b9',u,y,z-.137,.06,1.36,.055);}
   for(const dv of [-3.85,0,3.85]){box('#c6beac',hi+.29,y,v+dv,.57,1.93,2.58);skin.box('glass','#8e9b9e',hi+.618,y+.14,v+dv,.074,1.29,2.23);
    box('#d0cfc1',hi+.673,y+.14,v+dv,.060,1.32,.063);}
  }
 }
 const cycles=createUrbanBatch(root,{shapes:{tyre:new T.TorusGeometry(.5,.034,5,24)}});
 function bike(u,v,yaw,tint){
  cycles.trackBike(parkedBike('bicycle',u,.266,v,yaw-Math.PI/2,tint));
  const c=Math.cos(yaw),s=Math.sin(yaw),at=([x,y,z])=>new T.Vector3(u+x*c+z*s,y+.266,v-x*s+z*c);
  function bar(a,b,r,color='#686e69'){const x=at(a),y=at(b),d=y.clone().sub(x),pos=x.add(y).multiplyScalar(.5);
   const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()),'YXZ');
   cycles.part('stem',color,pos.x,pos.y,pos.z,r*2,d.length(),r*2,e.y,e.x,e.z);}
  for(const x of [-.47,.52]){const p=at([x,.31,0]);cycles.part('tyre','#434743',p.x,p.y,p.z,.61,.61,.61,yaw);
   for(let i=0;i<8;i++){const a=i*Math.PI/4;bar([x,.31,0],[x+.286*Math.cos(a),.31+.286*Math.sin(a),0],.006);}}
  for(const [a,b] of [[[-.47,.31,0],[-.044,.23,0]],[[-.044,.23,0],[-.15,.71,0]],[[-.15,.71,0],[-.47,.31,0]],[[-.044,.23,0],[.39,.68,0]],[[.39,.68,0],[.52,.31,0]]])bar(a,b,.025,tint);
  bar([-.15,.71,0],[-.18,.81,0],.021);bar([-.27,.824,0],[-.09,.824,0],.043,'#434743');bar([.39,.68,0],[.34,.92,0],.019);bar([.34,.92,-.21],[.34,.92,.21],.022);
  cycles.trackBike(null);
 }
 bike(-9.15,-4.49,-.14,'#8a9182');bike(-25.94,-4.87,-.22,'#657c76');bike(-30.32,-4.68,-.63,'#9d8270');cycles.finish().name='店前自行车';
 const trees=createTreeBatch(root,{leafDensity:34});for(const [i,u] of [-80,-66,-50,-35.4,-9.3,17.7,35.2,53.8].entries()){
  trees.tree({x:u,z:-18.21+(i%2)*.47,height:7.13+i%3*.48,crown:5.22+i%3*.34,base:.14},i);
 }trees.finish();const signMaterial=gardenSignAtlas(root,panels);skin.finish();shell.finish();
 const walk=floors.finish();walk.name='曙光花园前路缘、台阶与临街平台';for(const mesh of walk.children)mesh.userData.walkableStairs=true;
 root.userData.heightRecords=records;return {root,setNight(value){signMaterial.emissiveIntensity=value?1.35:0;}};
}
