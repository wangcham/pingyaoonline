import * as T from 'three';
import {createUrbanBatch} from './urban-batch.js';
import {createTreeBatch} from './vegetation.js';
import {clearanceRect} from './road-clearance.js';

const origin=[-643.25,2564.8],yaw=.18,C=Math.cos(yaw),S=Math.sin(yaw);
export function yiyuanStationeryWorld(u,v){return [origin[0]+u*C+v*S,origin[1]-u*S+v*C];}
export const yiyuanStationeryView={id:'yiyuan-stationery-row',name:'艺苑东街 · 文昌苑文具与一三五超市',keywords:'艺苑东街 春蕾苑 职业学校 文昌苑文具 智宸书苑 易得商店 一三五超市 美术用品',
 address:'平遥现代工程技术学校对面，艺苑东街北侧 · 多张高德街面和两套航片，尺寸按图估算。',eye:[-635.434,2.2,2586.2472],target:[-635.7013,2.78,2562.7149]};
export const yiyuanStationeryOblique={eye:[-661.2961,2.2,2588.5139],target:[-653.5715,2.78,2566.17]};
// POI map positions cluster on the apron and do not represent wall positions.
// The photographs show one uninterrupted shop row through these older
// shell locations. One close-up cannot be tied to an individual opening.
export const yiyuanRetailIds=new Set(['B0FFHXN5TV','B0FFH6GBNZ','B0GKPHXSBJ','B0FFFTRRKO','B0MGT18PFB','B0JD4LLW9U','B0JDPZTMGO']);
const west=-23.48,centre=-3.15,east=8.46,far=42.73;
const portions=[
 {id:'B0GKPHXSBJ',l:west,r:-19.00,label:'熙品铺子',color:'#565550',ink:'#eee6d8'},
 {l:-19.00,r:-14.95,label:'冷冻饮品',color:'#334b73',ink:'#edece1'},
 {l:-14.95,r:-11.06,label:'',color:'#aa3c41',ink:'#e9d4b0'},
 {id:'B0FFFTRRKO',l:-11.06,r:-7.33,label:'画材',color:'#353839',ink:'#e0e2d3'},
 {l:-7.33,r:centre,label:'',color:'#d6d3b9',ink:'#546c52'},
 {id:'B0KRRKOKM8',l:centre,r:1.12,label:'智宸书苑',color:'#39607c',ink:'#f0dfb4',note:'艺术培训学校',kind:'books'},
 {id:'B0FFHXN5TV',l:1.12,r:4.80,label:'文昌苑文具',color:'#a5333d',ink:'#f4e2cb',note:'办公用品　美术用品　文化用品',kind:'stationery'},
 {l:4.80,r:east,label:'智宸书苑',color:'#343d67',ink:'#ebe6d5',note:'写字　国画　托管',kind:'school'},
 {id:'B0FFMCSKI3',l:east,r:12.15,label:'易得商店',color:'#327370',ink:'#eeeada',kind:'shop'},
 {id:'B0FFH6GBNZ',l:12.15,r:15.88,label:'一三五超市',color:'#bdbeb5',ink:'#544c46',kind:'market'},
 {l:15.88,r:19.30,label:'美术用品',color:'#447a76',ink:'#dfd2aa',kind:'art'},
 {id:'B0JD4LLW9U',l:19.30,r:23.81,label:'酥先生烤鱼饭',color:'#ad4048',ink:'#f5e5cf',note:'粗粮渔粉',kind:'noodles'},
 {id:'B0JDPZTMGO',l:23.81,r:28.40,label:'张亮麻辣烫',color:'#383b40',ink:'#eee9d9',kind:'spicy'}
];
const groundFront=u=>u<centre?-.33:u<east?-.53:-1.03;
const doorAt=p=>(p.l+p.r)/2+(p.kind==='books'?.47:p.kind==='school'?.26:0);
export function surveyedYiyuanShop(shop){
 if(!yiyuanRetailIds.has(shop.id))return shop;
 const bay=portions.find(p=>p.id===shop.id);
 if(!bay)return {...shop,newBuilding:false,locationStatus:'POI only, doorway unresolved'};
 const u=(bay.l+bay.r)/2,face=groundFront(u),w=bay.r-bay.l,[x,z]=yiyuanStationeryWorld(u,face);
 const [cx,cz]=yiyuanStationeryWorld(u,face-2.12),[ax,az]=yiyuanStationeryWorld(u,face+1.05);
 return {...shop,x,z,w,angle:yaw,depth:4.24,newBuilding:false,ring:clearanceRect(cx,cz,w,4.24,yaw),
  apron:clearanceRect(ax,az,w,2.10,yaw),locationStatus:'photo-located shared building'};
}
export const yiyuanStationeryStops=portions.filter(p=>p.id).map(p=>{
 const u=doorAt(p),[x,z]=yiyuanStationeryWorld(u,10.4),[tx,tz]=yiyuanStationeryWorld(u,groundFront(u));
 return {id:'campus-shop-'+p.id,name:p.label+' · 艺苑东街',address:yiyuanStationeryView.address,keywords:yiyuanStationeryView.keywords+' '+p.label,eye:[x,2.03,z],target:[tx,2.48,tz]};
});

function lettering(root,panels){
 const W=2048,H=2048,tw=1024,th=160,atlas=document.createElement('canvas');atlas.width=W;atlas.height=H;
 const lit=document.createElement('canvas');lit.width=W;lit.height=H;
 const ctx=atlas.getContext('2d'),glow=lit.getContext('2d');glow.fillStyle='#000';glow.fillRect(0,0,W,H);
 const xyz=[],uv=[];
 panels.forEach((p,i)=>{
  const sx=(i%2)*tw,sy=Math.floor(i/2)*th;
  for(const [c,night] of [[ctx,false],[glow,true]]){
   if(night&&!p.lit)continue;
   c.save();c.translate(sx,sy);c.fillStyle=night?'#000':p.color;c.fillRect(0,0,tw,th);
   c.textAlign='center';c.textBaseline='middle';
   if(!night&&(p.kind==='shop'||p.kind==='art')){
    c.fillStyle='#737975';c.fillRect(0,0,tw,th);c.fillStyle=p.color;c.fillRect(71,11,tw-142,th-22);
   }
   if(p.kind==='noodles'){
    c.font='bold 70px "Microsoft YaHei",sans-serif';c.fillStyle=p.ink;
    c.fillText(p.label,tw*.5,th*.28,tw*.88);c.fillText(p.note,tw*.5,th*.75,tw*.83);c.restore();continue;
   }
   if(p.kind==='spicy'){
    c.fillStyle='#b4a26d';c.fillRect(0,3,tw,3);c.fillRect(0,th-6,tw,3);
    c.fillStyle='#ad4d49';c.fillRect(35,32,85,94);c.fillStyle='#ece1c7';c.font='bold 55px serif';c.fillText('亮',77,77,69);
    c.fillStyle=p.ink;c.font='italic bold 88px "Microsoft YaHei",sans-serif';c.fillText(p.label,tw*.46,th*.43,tw*.62);
    c.fillStyle='#cc7650';c.font='italic 44px KaiTi,serif';c.fillText('好吃不一样！',tw*.83,th*.60,tw*.28);c.restore();continue;
   }
   c.font=(p.hand?'bold 107px KaiTi,STKaiti,serif':'bold 104px "Microsoft YaHei",sans-serif');
   const y=p.note?th*.39:th*.52;
   if(!night){c.fillStyle='#484848';c.fillText(p.label,tw*.5+2.3,y+3.0,tw*.91);}
   c.fillStyle=night?'#fae4bf':p.ink;c.fillText(p.label,tw*.5,y,tw*.91);
   if(p.note){c.font='bold 33px "Microsoft YaHei",sans-serif';c.fillText(p.note,tw*.5,th*.84,tw*.91);}
   c.restore();
  }
  const left=(sx+.5)/W,right=(sx+tw-.5)/W,top=1-(sy+.5)/H,bottom=1-(sy+th-.5)/H;
  for(const [x,y,s,t] of [[-1,-1,left,bottom],[1,-1,right,bottom],[1,1,right,top],[-1,-1,left,bottom],[1,1,right,top],[-1,1,left,top]]){
   xyz.push(p.u+x*p.w/2,p.y+y*p.h/2,p.v);uv.push(s,t);
  }
 });
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
 const tx=new T.CanvasTexture(atlas),em=new T.CanvasTexture(lit);tx.colorSpace=em.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;
 const m=new T.MeshStandardMaterial({map:tx,emissiveMap:em,emissive:'#fff3d4',emissiveIntensity:0,roughness:.74});
 const obj=new T.Mesh(g,m);obj.name='艺苑东街 · 实拍门牌';obj.userData.panels=panels;obj.userData.hasDetailedCollider=true;root.add(obj);return m;
}

function brickPaving(root,u,v,w,d){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#84766a';ctx.fillRect(0,0,128,128);
 const tones=['#ae9384','#b29587','#aa8e80','#b19989','#a98d7f'];
 for(let i=0;i<8;i++)for(let j=-1;j<4;j++){
  const x=j*32+(i%2)*16;ctx.fillStyle=tones[(i*3+j+6)%tones.length];ctx.fillRect(x+.8,i*16+.8,30.8,14.9);
 }
 for(let i=0;i<410;i++){ctx.fillStyle=i%2?'#987e7159':'#cbb39a55';ctx.fillRect((i*31+i*i*3)%128,(i*17+i*i*9)%128,1,1);}
 const texture=new T.CanvasTexture(canvas);texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(w/1.02,d/1.02);
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
 const mat=new T.MeshStandardMaterial({map:texture,roughness:.97}),mesh=new T.Mesh(new T.PlaneGeometry(w,d),mat);
 mesh.rotation.x=-Math.PI/2;mesh.position.set(u,.315,v);mesh.receiveShadow=true;mesh.name='艺苑街错缝红砖人行道';mesh.userData.walkableStairs=true;root.add(mesh);
}

export function addYiyuanStationeryRow(parent){
 const root=new T.Group();root.name='艺苑东街北侧 · 书苑商铺连续沿街面';root.position.set(origin[0],0,origin[1]);root.rotation.y=yaw;parent.add(root);
 const shell=createUrbanBatch(root),ground=createUrbanBatch(root),box=shell.box,slab=ground.box,records=[],details=new Map(),panels=[];
 const stone='#b7ac9b',seam='#9f9686',metal='#aaa99d',brass='#a49161';
 const rect=(u,v,w,d)=>{const [x,z]=yiyuanStationeryWorld(u,v);return clearanceRect(x,z,w,d,yaw);};
 function record(id,lo,hi,n,s,h,holes=[]){
  const mid=(lo+hi)/2,v=(n+s)/2,[x,z]=yiyuanStationeryWorld(mid,v);
  return {id:'campus-retail-yiyuan-'+id,name:'艺苑东街 · '+id,x,z,w:hi-lo,d:s-n,angle:yaw,height:h,ring:rect(mid,v,hi-lo,s-n),holes,
   holeHeights:holes.map(()=>2.84),estimated:true,footprintEstimated:true,heightSource:'two-overheads-and-ground-photos'};
 }
 function floor(color,u,v,w,d,top,base=.031){slab(color,u,(top+base)/2,v,w,top-base,d);}
 const walkWest=west-.23,walkEast=far+.25,walkMid=(walkEast+walkWest)/2,walkW=walkEast-walkWest;
 // Meet the existing service road and the photographed covered car on its
 // 0.18 m surface. The paved footway rises 0.13 m at the block kerb.
 floor('#a8a192',walkMid,4.26,walkW,11.0,.312,-.02);
 floor('#af8f80',walkMid,9.00,walkW,5.67,.314);
 brickPaving(root,walkMid,9.00,walkW-.04,5.63);
 floor('#aaa89c',walkMid,15.94,walkW,8.28,.186,-.026);
 floor('#a4a193',walkMid,20.70,walkW,1.32,.187,-.02);
 for(let u=walkWest+.38;u<walkEast;u+=.76){
  const w=Math.min(.746,2*(walkEast-u));if(w>.04)floor('#b8b3a2',u,11.80,w,.24,.320,.184);
 }
 for(const u of [-1.9,3.15,8.20])floor('#c8c3aa',u,9.15,.078,4.96,.319,.313);
 for(let u=walkWest+.82;u<walkEast;u+=5.3)floor('#dbd8c4',u,15.35,.104,6.48,.192,.185);
 floor('#d7d4c0',walkMid,18.56,walkW,.10,.192,.185);
 // All three roof groups have been rectified independently. The stone middle
 // block has three separate punched windows on each of two upper floors.
 const back=-17.7;
 for(const [lo,hi,face,top,role] of [[west,centre,-.33,9.83,'西侧楼'],[centre,east,-.53,10.54,'三窗石面楼'],[east,far,-1.03,7.00,'东侧通窗楼']]){
  const w=hi-lo,u=(lo+hi)/2,d=face-back;
  box('#a7a398',u,1.61,back+.11,w,2.80,.22);
  box('#b5b1a3',u,1.66,(back+face-2.15)/2,w,3.02,d-2.15);
  for(const x of [lo+.10,hi-.10])box('#aaa596',x,1.78,(back+face)/2,.20,3.20,d);
  box(role==='东侧通窗楼'?'#c4c1b4':stone,u,(3.49+top)/2,(back+face)/2,w,top-3.49,d);
  box(role==='三窗石面楼'?'#a37670':'#9e9d91',u,top+.07,(back+face)/2,w+.08,.14,d+.13);
  const selected=portions.filter(p=>p.l>=lo-.02&&p.r<=hi+.02);
  const holes=selected.map(p=>p.kind==='stationery'?rect(doorAt(p),face+.01,1.47,.51):rect(doorAt(p),face-.67,Math.min(1.47,p.r-p.l-.40),1.91));
  records.push(record(role,lo,hi,back,face,top+.14,holes));
  floor('#aca99c',u,face-.65,w,1.65,.367,.048);
  if(role==='三窗石面楼'){
   for(let x=lo+.72;x<hi;x+=.91)box(seam,x,6.92,face+.009,.018,6.88,.018);
   for(let y=3.82;y<top;y+=.79)box(seam,u,y,face+.014,w-.03,.016,.021);
   for(const [i,x] of [lo+2.27,lo+5.66,lo+9.14].entries())for(const y of [5.35,8.61]){
    box('#706f66',x,y,face+.047,2.19,1.83,.081);
    shell.window('#7c9398',x+.13,y,face+.102,1.86,1.65,.062);
    box('#aaa99d',x,y+.55,face+.144,2.12,.065,.058);
    box('#c1beb0',x-.66,y-.12,face+.150,.055,1.33,.051);
    for(let j=0;j<8;j++)box('#747770',x-.824,y-.66+j*.13,face+.159,.31,.045,.046);
    if(y>8){panels.push({u:x+.21,y:y-.41,v:face+.175,w:1.01,h:.49,label:['软笔','写字','画画'][i],color:'#aa5152',ink:'#e2d077'});
     if(i!==1){box('#76634e',x-.86,y+.06,face+.25,.047,1.11,.047);box('#a5433d',x-.66,y+.20,face+.25,.38,.52,.040);}}
   }
  }else{
   const levels=role==='西侧楼'?[5.04,8.08]:[5.29];
   for(const y of levels){
    const pane=role==='西侧楼'?1.67:1.35,h=role==='西侧楼'?1.75:2.42;
    const n=Math.round(w/pane),bw=w/n;
    for(let j=0;j<n;j++){const x=lo+(j+.5)*bw;
     shell.window(j%4?'#8f9e9d':'#a6aaa1',x,y,face+.053,bw-.068,h,.066);
     box('#cccec2',x-bw/2+.012,y,face+.105,.065,h+.08,.067);
     if(role==='东侧通窗楼'&&j%3===0)for(let t=0;t<8;t++)box('#8d958e',x+bw*.28,y-.81+t*.157,face+.122,bw*.36,.052,.052);
    }
    for(const yy of [y-h/2,y+.47,y+h/2])box('#d3d3c6',u,yy,face+.122,w,.061,.073);
   }
   if(role==='东侧通窗楼'){
    for(let x=lo+.26;x<hi;x+=.41)box('#777c74',x,top+.34,face-.12,.029,.54,.038);
    box('#7c8075',u,top+.59,face-.12,w,.035,.04);
   }
  }
 }
 function goods(p,u,face,opening){
  const stationery=['books','stationery','school','art'].includes(p.kind),grocery=['market','shop'].includes(p.kind)||p.id==='B0GKPHXSBJ';
  if(!stationery&&!grocery)return 0;
  const x=u-(opening+.58)/2;
  box(grocery?'#797f70':'#8e775d',x,.93,face-.39,.61,1.22,.39);
  for(let y=.55;y<1.57;y+=.30){box('#a09279',x,y,face-.39,.68,.063,.46);
   for(let i=0;i<5;i++)box(['#acaa82','#9f8874','#85a496','#c5b597','#967e75'][i],x-.238+i*.118,y+.14,face-.245,.102,.205,.09);}
  if(grocery){for(let i=0;i<4;i++)box(i%2?'#a1ad92':'#bdb296',x+.37,.33+i*.22,face+.08,.42,.2,.34);}
  return 20;
 }
 function bay(p){
  const w=p.r-p.l,u=(p.l+p.r)/2,face=groundFront(u),door=doorAt(p),dw=1.46,frame=p.kind==='books'||p.kind==='stationery'||p.kind==='school'?brass:'#737b75';
  const near=face+.045;
  for(const x of [p.l+.09,p.r-.09])box(p.kind==='shop'?'#646b64':'#ada797',x,1.87,face-.11,.18,3.30,.38);
  box('#a29c8c',u,2.85,face-.17,w-.16,.205,.56);
  for(const [l,r] of [[p.l+.17,door-dw/2-.045],[door+dw/2+.045,p.r-.17]]){
   if(r-l<.10)continue;
   const mid=(l+r)/2,bw=r-l;box('#626d6c',mid,1.53,face-.63,bw,2.48,.075);
   shell.window('#697c7f',mid,1.67,face-.31,bw-.05,2.15,.05);
   box(frame,mid,.54,near,bw,.062,.085);
   if(bw>1)box(frame,mid,1.57,near,.056,2.48,.086);
  }
  for(const x of [door-dw/2,door+dw/2])box(frame,x,1.51,face-.12,.075,2.49,.13);
  box(frame,door,2.70,face-.107,dw+.05,.105,.13);
  const backGlass=p.kind==='stationery'?.27:p.kind==='school'?1.88:1.64;
  box('#60645a',door,1.47,face-backGlass,dw+.04,2.44,.057);
  for(const x of [door-.38,door+.38])shell.window('#758483',x,1.56,face-backGlass+.047,.67,2.10,.044);
  box(frame,door,1.52,face-backGlass+.088,.051,2.39,.052);
  if(p.kind==='stationery'){
   for(const dx of [-.105,.11])box('#b8ab82',door+dx,1.32,face-.16,.038,.40,.046);
   box('#dcd5be',door+.39,1.82,face-.14,.27,.35,.021);
   for(let row=0;row<3;row++)box('#a19b89',door+.39,1.91-row*.063,face-.126,.19,.013,.009);
  }else if(['shop','market','art','noodles','spicy'].includes(p.kind)){
   for(const dir of [-1,1]){
    const x=door+dir*(dw/2+.048);
    shell.window('#95aaa8',x,1.53,face-.51,.055,2.29,.68);
    box('#565e58',x,2.69,face-.51,.074,.052,.75);
    box('#8e958a',x+.039,1.47,face-.72,.047,.39,.053);
   }
  }
  if(p.kind==='shop'){
   for(const x of [p.l+.25,p.r-.31])for(let j=0;j<5;j++)
    box(j%2?'#7ea08e':'#c6c1a6',x,.43+.18*j,face+.22,.42,.17,.33);
  }else if(p.kind==='spicy'){
   box('#ae584e',u,2.59,face-.108,w-.39,.25,.062);
   for(let i=0;i<7;i++)box('#9d896e',p.l+.50+i*.44,1.65,face-1.70,.09,2.42,.17);
   box('#c0a789',p.l+.62,1.42,face-.235,.62,.93,.043);
  }
  if(p.kind==='books'||p.kind==='stationery'||p.kind==='school'){
   for(const x of [p.l+.18,p.r-.18]){box('#a94b51',x,1.62,near+.018,.143,1.83,.036);
    for(let j=0;j<8;j++)box('#b99570',x,1+j*.17,near+.04,.069,.055,.020);}
  }
  floor('#ad9e85',door,face+.12,dw+.16,.53,.373,.305);
  box(p.color,u,3.24,face+.12,w-.026,.97,.31);
  box('#948b78',u,2.76,face+.137,w-.03,.047,.34);
  if(p.label)panels.push({u,y:3.24,v:face+.291,w:w-.072,h:.95,label:p.label,note:p.note,color:p.color,ink:p.ink,kind:p.kind,lit:['market','art'].includes(p.kind)});
  const count=goods(p,door,face,dw);
  if(p.id){const [x,z]=yiyuanStationeryWorld(door,face-.17);details.set(p.id,{id:p.id,role:p.kind??'retail',goods:count,doorWidth:dw,doorCenter:[x,.37,z],
   facadePhotoReviewed:true,front:'photo-located-shop-row',apron:rect(door,face+1,dw+.40,2)});}
 }
 portions.forEach(bay);
 // At the east end the contemporary names change between the wider views.
 // Only carry the visible commercial glazing and roof to their mapped joint.
 for(let l=28.4;l<far-.2;l+=3.6){const r=Math.min(far,l+3.6),w=r-l,u=(l+r)/2,face=groundFront(u);
  box('#a39d8d',l+.09,1.72,face-.04,.18,3.13,.26);shell.window('#768684',u,1.60,face-.12,w-.23,2.40,.11);
  box('#adab98',u,3.24,face+.015,w-.04,.85,.22);}
 const trees=createTreeBatch(root,{leafDensity:32});
 for(const [i,u] of [-20.7,-11.9,23.3,38.7].entries()){
  const v=[10.4,13.8,12.8,10.4][i],pit=v<11.8?.321:.196;
  floor('#948b77',u,v,1.44,1.53,pit,pit-.055);trees.tree({x:u,z:v,base:pit,height:6.5+(i%2)*.84,crown:3.48+(i%2)*.66},i);
  shell.part('stem','#c4c3ad',u,.78,v,.23,1.14,.23);
 }
 const clipped=createTreeBatch(root,{leafDensity:24});
 for(const [i,p] of [[0,[-14.95,5.3]],[1,[16.0,5.32]]]){
  const [u,v]=p;clipped.tree({x:u,z:v,base:.314,height:2.54,crown:2.15},i+22);
 }
 trees.finish();clipped.finish();shell.finish();const steps=ground.finish();
 for(const mesh of steps.children)mesh.userData.walkableStairs=true;
 const material=lettering(root,panels);
 details.set('B0MGT18PFB',{id:'B0MGT18PFB',role:'food',goods:null,doorWidth:null,facadePhotoReviewed:true,front:'unlocated-photo',apron:null});
 return {root,records,details,material};
}
