import * as T from 'three';
import {createUrbanBatch} from './urban-batch.js';
import {clearanceRect} from './road-clearance.js';

// Northeast corner of the southern shop row. Local +u runs west along the
// frontage, +v points towards the carriageway; the side alley is east of u=0.
export const changyuanFront={x:-705.97,z:1146.49,angle:-Math.PI+.182};
export const changyuanView={eye:[-728.69,2.8,1125.25],target:[-724.16,3.3,1149.84]};
const cyCos=Math.cos(changyuanFront.angle),cySin=Math.sin(changyuanFront.angle);
export function changyuanWorld(u,v){return [changyuanFront.x+u*cyCos+v*cySin,changyuanFront.z-u*cySin+v*cyCos];}
function changyuanLocal(x,z){
 const dx=x-changyuanFront.x,dz=z-changyuanFront.z;return [dx*cyCos-dz*cySin,dx*cySin+dz*cyCos];
}
export function isChangyuanShopParcel(x,z,pad=0){
 if(Math.abs(x-changyuanFront.x)>55+pad||Math.abs(z-changyuanFront.z)>26+pad)return false;
 const [u,v]=changyuanLocal(x,z);return u>=-2.85-pad&&u<=37.48+pad&&v>=-12.62-pad&&v<=6.63+pad;
}
export function changyuanSidewalkPlan(p){
 if(!isChangyuanShopParcel(p.x,p.z,p.w/2+2))return [p];
 const uv=p.ring.map(([x,z])=>changyuanLocal(x,z)),us=uv.map(q=>q[0]),vs=uv.map(q=>q[1]);
 const minU=Math.min(...us),maxU=Math.max(...us),minV=Math.min(...vs),maxV=Math.max(...vs);
 if(minU>=-2.86&&maxU<.52&&minV>=-11.70&&maxV<6.63)return [];
 if(minV<2.07||maxV>6.63||minU>=37.48||minU<-.05)return [p];
 if(maxU<=37.48)return [];
 const [u]=changyuanLocal(p.x,p.z),slope=Math.cos(p.angle-changyuanFront.angle),cut=(37.48-u)/slope;
 const left=slope>0?cut:-p.w/2,right=slope>0?p.w/2:cut,w=right-left,t=(right+left)/2;
 const x=p.x+t*Math.cos(p.angle),z=p.z-t*Math.sin(p.angle);
 return [{...p,x,z,w,ring:clearanceRect(x,z,w,p.d,p.angle)}];
}
const cyUnits=[
 {id:'yulong',name:'裕隆堂醋坊',l:0,r:10.38,h:7.48,d:11.82},
 {id:'between',l:10.38,r:18.34,h:6.84,d:12.62},
 {id:'sanbao',name:'三宝碗托',l:18.34,r:23.12,h:6.84,d:12.62},
 {id:'shukang',name:'舒康足浴',l:23.12,r:28.84,h:6.84,d:12.62},
 {id:'west',l:28.84,r:32.55,h:6.70,d:12.20},
 {id:'jianyimian',name:'见一面饭馆',l:32.55,r:37.48,h:6.70,d:12.20}
];
export const changyuanShopStops=cyUnits.filter(p=>p.name).map(p=>{
 const [x,z]=changyuanWorld((p.l+p.r)/2,0),[ex,ez]=changyuanWorld((p.l+p.r)/2,13.3);
 return {id:'changyuan-'+p.id,name:p.name+' · 昌源西街北四巷',keywords:p.name+' 昌源西街 柳根中街 小南门',address:'昌源西街北四巷南排 · 公开实拍及影像判读',eye:[ex,2.25,ez],target:[x,2.95,z]};
});

function changyuanBoard(ctx,id){
 ctx.textAlign='center';ctx.textBaseline='middle';
 if(id==='wine'||id==='vinegar'){
  ctx.fillStyle='#234c40';ctx.fillRect(0,0,1024,240);ctx.strokeStyle='#c6a45c';ctx.lineWidth=7;ctx.strokeRect(12,11,1000,218);
  ctx.lineWidth=2;ctx.strokeRect(23,22,978,196);
  for(const x of [30,994])for(const y of [30,210]){ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.stroke();}
  ctx.font='bold 152px "KaiTi","FangSong",serif';ctx.fillStyle='#d0ab56';ctx.fillText(id==='wine'?'汾酒竹叶青':'裕隆堂醋坊',514,132,911);
 }else if(id==='sanbao'){
  ctx.fillStyle='#dfdbce';ctx.fillRect(0,0,1024,240);ctx.fillStyle='#a74c45';ctx.font='bold 151px "KaiTi","FangSong",serif';ctx.fillText('三宝碗托',482,111,847);
  ctx.font='bold 44px "KaiTi",serif';ctx.fillText('大碗面',874,195,241);
 }else if(id==='shukang'){
  ctx.fillStyle='#51433e';ctx.fillRect(0,0,1024,240);ctx.fillStyle='#d0b069';ctx.font='bold 149px "Microsoft YaHei",sans-serif';ctx.fillText('舒康足浴',512,126,900);
 }else{
  ctx.fillStyle='#d1c5ae';ctx.fillRect(0,0,1024,240);ctx.lineWidth=4;ctx.strokeStyle='#9c886e';ctx.strokeRect(7,8,1010,224);ctx.fillStyle='#a04339';ctx.font='bold 154px "KaiTi","FangSong",serif';ctx.fillText('见一面饭馆',507,121,931);
 }
}

export function addChangyuanShopRow(parent){
 const root=new T.Group();root.name='昌源西街北四巷 · 临街商铺';root.position.set(changyuanFront.x,0,changyuanFront.z);root.rotation.y=changyuanFront.angle;parent.add(root);
 const records=[];root.userData.heightRecords=records;
 const batch=createUrbanBatch(root),box=batch.box,glazing=[],curtains=[],maps=[],boards=[],terrain={p:[],col:[],uv:[]},bricks={p:[],col:[],uv:[]},color=new T.Color();
 function opaque(kind,col,points){
  const b=kind==='brick'?bricks:terrain; color.set(col);
  const width=Math.hypot(...points[1].map((p,i)=>p-points[0][i])),height=Math.hypot(...points[3].map((p,i)=>p-points[0][i])),scale=kind==='brick'?.96:1.25;
  const uv=[[0,0],[width/scale,0],[width/scale,height/scale],[0,height/scale]];
  for(const i of [0,1,2,0,2,3]){b.p.push(...points[i]);b.col.push(color.r,color.g,color.b);b.uv.push(...uv[i]);}
 }
 function tex(kind,col,u,y,v,w,h,d){
  const a=w/2,b=h/2,c=d/2,at=(dx,dy,dz)=>[u+dx,y+dy,v+dz];
  for(const side of [-1,1]){
   opaque(kind,col,[at(-a*side,-b,c*side),at(a*side,-b,c*side),at(a*side,b,c*side),at(-a*side,b,c*side)]);
   opaque(kind,col,[at(a*side,-b,c*side),at(a*side,-b,-c*side),at(a*side,b,-c*side),at(a*side,b,c*side)]);
  }
  opaque(kind,col,[at(-a,b,c),at(a,b,c),at(a,b,-c),at(-a,b,-c)]);
 }
 function hit(id,u,v,w,d,h){
  const [x,z]=changyuanWorld(u,v);records.push({id:'changyuan-'+id,name:id,x,z,w,d,height:h,angle:changyuanFront.angle,ring:clearanceRect(x,z,w,d,changyuanFront.angle),estimated:true});
 }
 function quad(arr,a,b,c,d){arr.push(...a,...b,...c,...a,...c,...d);}
 function clear(u,y,v,w,h){quad(glazing,[u-w/2,y-h/2,v],[u+w/2,y-h/2,v],[u+w/2,y+h/2,v],[u-w/2,y+h/2,v]);}
 function sign(id,name,u,y,v,w,h){
  boards.push({id,name,u,y,v,w,h});
 }
 function upperWindow(u,w,center,height,count){
  box('#434b4a',u,center,.061,w+.105,height+.105,.10);tex('glass','#647675',u,center,.122,w,height,.051);
  for(let i=1;i<count;i++)box('#505654',u-w/2+i*w/count,center,.163,.055,height,.057);
  if(w>2.2)box('#59605c',u,center+height*.23,.162,w,.047,.041);
  box('#aaa89d',u,center-height/2-.07,.094,w+.17,.12,.19);
 }
 function envelope(p){
  const w=p.r-p.l,u=(p.l+p.r)/2,h=p.h,d=p.d,kind=p.id==='yulong'?'brick':p.id==='jianyimian'||p.id==='west'?'stone':'brick',col=p.id==='yulong'?'#999c98':p.id==='jianyimian'||p.id==='west'?'#ccc7b3':'#aeb2a8';
  const floor=.30;
  tex(kind,col,u,(h+3.16)/2,-d/2,w,h-3.16,d);
  tex('roof',p.id==='yulong'?'#7a8993':'#999a8c',u,h+.07,-d/2,w-.03,.135,d-.03);
  tex('paving','#b1ad9b',u,floor/2,-d/2,w,floor,d);
  tex('plaster','#716f61',u,1.73,-(d+2.04)/2,w,2.86,d-2.04);
  hit(p.id+'后墙',u,-(d+2.04)/2,w,d-2.04,h);
  for(const side of [-1,1]){const a=side===-1?p.l+.075:p.r-.075;tex(kind,col,a,1.73,-.99,.15,2.86,2.15);hit(p.id+'侧墙'+side,a,-1.02,.15,2.12,3.2);}
  box('#8e8b7f',u,h+.18,-d+.075,w,.22,.15);
  for(const a of [p.l+.07,p.r-.07])box('#909287',a,h+.17,-d/2,.14,.22,d);
 }
 // Two open shop bays with turned glass leaves and split transparent PVC curtains.
 // Their centres are clear from the pavement to the first interior wall.
 function vinegarOpening(left,right){
  const u=(left+right)/2,w=right-left,midY=1.55,leaf=.81,door=1.92;
  for(const side of [-1,1]){
   const pier=side===-1?left:right;
   box('#363d39',pier,1.69,-.015,.093,2.79,.12);
   const wing=(w-door)/2,px=u+side*(w/2-wing/2),hinge=u+side*door/2;
   clear(px,midY,-.042,wing,2.47);box('#424641',hinge,1.54,-.021,.059,2.48,.072);
   const inner=hinge-side*.115;
   quad(glazing,[hinge,.32,-.015],[inner,.32,leaf],[inner,2.81,leaf],[hinge,2.81,-.015]);
   for(const y of [.36,2.77])box('#66685e',(hinge+inner)/2,y,leaf/2,.057,.055,leaf,side*-.14);
   box('#6c6b5f',inner,1.56,leaf,.043,2.46,.043);box('#b4b3a1',inner,1.43,leaf+.035,.034,.29,.035);
   for(let j=0;j<4;j++){
    const top=hinge-side*(.11+j*.09),tie=hinge+side*(.11+j*.039),low=hinge-side*(.04+j*.035);
    quad(curtains,[top-.048,2.73,-.085],[top+.048,2.73,-.085],[tie+.047,1.36,-.125],[tie-.047,1.36,-.125]);
    quad(curtains,[tie-.047,1.36,-.125],[tie+.047,1.36,-.125],[low+.05,.37,-.12],[low-.05,.37,-.12]);
   }
   tex('plaster','#d1c4a5',px,1.16,-1.35,Math.max(.49,wing-.19),.70,.37);
   for(let j=-1;j<=1;j++)box(j&1?'#88785f':'#a38f73',px+j*.19,1.70,-1.34,.12,.36,.12);
  }
  box('#535954',u,2.84,-.035,w,.075,.143);tex('glass','#768580',u,2.99,-.051,w-.10,.24,.04);
 }
 function vinegar(){
  const w=10.38;
  for(const [u,ww] of [[.24,.48],[5.14,.87],[10.10,.56]]){
   tex('brick','#929796',u,1.71,-.023,ww,2.83,.26);hit('醋坊砖柱'+u,u,-.023,ww,.26,3.2);
  }
  for(const [l,r,id,label] of [[.48,4.70,'wine','汾酒竹叶青'],[5.58,9.83,'vinegar','裕隆堂醋坊']]){
   const u=(l+r)/2;vinegarOpening(l+.025,r-.025);
   tex('brick','#919695',u,3.78,-.035,r-l,1.19,.24);
   box('#94794a',u,3.83,.155,r-l-.37,.97,.12);sign(id,label,u,3.83,.227,r-l-.46,.87);
  }
  // The shallow tiled cover spans both green signboards.
  box('#686b62',w/2,4.49,.26,w+.07,.12,.65);
  for(let u=.02;u<w;u+=.18)box('#808079',u,4.54,.26,.054,.088,.65);
  for(const [u,ww,count] of [[2.04,1.46,2],[4.36,1.10,2],[7.84,3.75,3]])upperWindow(u,ww,5.84,1.73,count);
  box('#83715d',w/2,7.32,.095,w+.16,.29,.25);
  for(let u=.14;u<w-.22;u+=.39){
   box('#b4a16e',u,7.34,.235,.24,.032,.02);box('#b4a16e',u+.10,7.28,.237,.034,.15,.02);
   box('#b4a16e',u+.17,7.22,.237,.125,.032,.02);
  }
  box('#67665e',w/2,7.55,.046,w+.24,.14,.36);
  tex('paving','#aaa99e',w/2,.18,.485,w,.30,.97);
 }
 function outlet(p){
  const {l,r,id}=p,u=(l+r)/2,w=r-l,foot=id==='shukang',noodle=id==='sanbao',rice=id==='jianyimian';
  const stone=rice||id==='west'?'#c6c2ad':'#a8aca2',trim=rice?'#dedac8':'#aaa593';
  for(const a of [l+.17,r-.17]){
   tex(rice||id==='west'?'stone':'brick',stone,a,1.80,-.028,.34,3.0,.24);hit(id+'铺柱'+a,a,-.01,.34,.26,3.2);
  }
  box('#b6aa8d',u,3.79,.08,w,.89,.20);box('#584b42',u,3.80,.195,w-.07,.65,.08);
  if(noodle||foot||rice)sign(id,p.name,u,3.81,.246,noodle?w-.26:rice?w-.19:w-.20,noodle?.93:.7);
  if(id==='between'){
   for(const a of [l+.66,r-.56])tex('stone','#c5c2b1',a,3.37,-.005,.45,6.09,.22);
   // Only the immediate neighbours appear in the photos. Continue the observed
   // pilasters and dark windows; no independent business or doorway is assigned.
   tex('stone','#c6c3b2',u,1.61,.018,.48,2.65,.20);
   for(const side of [-1,1]){
    const m=u+side*1.83;
    tex('glass','#667471',m,1.62,-.034,2.79,2.46,.075);
    box('#979b90',m,1.63,.034,.052,2.43,.043);box('#999b91',m,2.48,.036,2.79,.052,.044);
    upperWindow(m,2.57,5.43,1.49,2);
   }
   hit('无牌相邻开间',u,-.026,w-.65,.16,3.16);tex('paving','#aba99f',u,.174,.42,w,.267,.84);return;
  }
  const sideGap=(w-(noodle?2.03:rice?2.48:w-1.08))/2,doorW=w-2*sideGap;
  for(const side of [-1,1]){
   const b=u+side*(doorW/2+.059);box(trim,b,1.50,.053,.118,2.40,.16);
   const wing=Math.max(0,sideGap-.36);
   if(wing>.03){
    const wx=u+side*(doorW/2+.12+wing/2);tex(noodle?'brick':'plaster',noodle?'#aaa99b':'#a8ab9b',wx,1.57,-.022,wing,2.55,.145);
   }
  }
  box('#aaa79b',u,2.76,.075,doorW+.21,.095,.16);
  const shutter=foot?'#a9a79a':'#b3b0a4';
  for(let i=0;i<8;i++)box(i%2?shutter:'#96958a',u,2.84+i*.051,.10,doorW+.34,.048,.16);
  for(const side of [-1,1]){
   const px=u+side*doorW/4;
   tex('glass',foot?'#496960':rice?'#526366':'#737d72',px,1.49,-.015,doorW/2-.045,2.29,.037);
   box(trim,px+side*doorW/4,1.48,.047,.071,2.35,.083);box('#bcbaaa',px,2.30,.041,doorW/2,.049,.066);
   if(foot)for(let j=0;j<7;j++)box(j%3?'#4b6e63':'#537969',px-doorW*.21+j*doorW*.065,1.32,.011,.058,1.92,.021);
   box('#a6a69b',u+side*.109,1.48,.095,.027,.38,.056);
  }
  box(trim,u,1.49,.037,.066,2.33,.08);
  hit(id+'闭合门扇',u,-.015,doorW,.105,2.81);
  if(noodle){
   // Stainless exhaust descends beside the entrance; the outlet stops outside the door.
   box('#959e9b',l+.54,4.69,.27,.23,3.35,.31);box('#858f89',l+.54,2.94,.37,.24,.25,.48);
   for(const y of [3.07,4.50,5.84])box('#b0b5ab',l+.54,y,.285,.255,.048,.35);
   for(const a of [u-doorW/2-.24,u+doorW/2+.24])box('#9b5547',a,1.56,.116,.103,1.31,.043);
   box('#c2c5b4',r-.19,5.90,.29,.72,.47,.47);for(let j=0;j<5;j++)box('#858e83',r-.38+j*.093,5.90,.537,.036,.26,.025);
  }
  if(rice){box('#a0473b',u,2.84,.205,.88,.20,.042);box('#bdbdaa',l+.04,2.91,.40,.67,.48,.43);}
  const count=w>6?3:2;if(!rice)for(let i=0;i<count;i++)upperWindow(l+(i+.5)*w/count,w/count*.76,5.42,1.49,2);
  tex('paving','#aaa99d',u,.174,.42,w,.267,.84);
 }
 cyUnits.forEach(p=>{envelope(p);if(p.id==='yulong')vinegar();else outlet(p);});
 // The actual kerb has a narrow pedestrian strip, then a road-side apron.
 // Its outer edge joins the existing mapped lane. The corner also wraps into the alley.
 const apron=[[-1.10,-11.70],[0,-11.70],[0,0],[37.48,0],[37.48,2.07],[-1.12,2.07]];
 const sidewalk=new T.Shape(apron.map(([u,v])=>new T.Vector2(u,-v))),sg=new T.ShapeGeometry(sidewalk);sg.rotateX(-Math.PI/2);
 const pts=sg.attributes.position,uv=sg.attributes.uv;
 for(let i=0;i<pts.count;i++)uv.setXY(i,pts.getX(i)/1.4,pts.getZ(i)/1.4);
 const sidewalkMap=document.createElement('canvas');sidewalkMap.width=sidewalkMap.height=128;const path=sidewalkMap.getContext('2d');path.fillStyle='#aaa697';path.fillRect(0,0,128,128);
 path.strokeStyle='#8f8d82';path.lineWidth=1;
 for(let y=0;y<128;y+=16)for(let x=-32;x<128;x+=32)path.strokeRect(x+(y%32===0?0:16),y,32,16);
 const tile=new T.CanvasTexture(sidewalkMap);tile.colorSpace=T.SRGBColorSpace;tile.wrapS=tile.wrapT=T.RepeatWrapping;maps.push(tile);
 const sidewalkMesh=new T.Mesh(sg,new T.MeshStandardMaterial({map:tile,roughness:.92}));sidewalkMesh.position.y=.242;sidewalkMesh.receiveShadow=true;sidewalkMesh.name='昌源街街口与入巷人行砖';root.add(sidewalkMesh);
 // Actual dark asphalt slopes from the flush outer edge to the existing lane.
 opaque('asphalt','#898a84',[[-1.12,.108,6.63],[37.48,.108,6.63],[37.48,.117,2.07],[-1.12,.117,2.07]]);
 box('#a6a297',18.18,.175,2.047,38.60,.128,.092);
 // Open street corner follows the alley. Its old paved strip remains beyond this edge.
 opaque('asphalt','#898a84',[[-1.12,.117,2.07],[-1.12,.117,-11.70],[-2.85,.109,-11.70],[-2.85,.109,2.07]]);
 function sheet(name,data,opacity,tint){
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(data,3));geom.computeVertexNormals();
  const mesh=new T.Mesh(geom,new T.MeshStandardMaterial({color:tint,transparent:true,opacity,depthWrite:false,roughness:.35,metalness:.16,side:T.DoubleSide}));
  mesh.name=name;root.add(mesh);
 }
 sheet('醋坊两樘敞开玻璃门与固定边窗',glazing,.29,'#91a4a1');sheet('醋坊向两侧系起的透明软帘',curtains,.53,'#c9ccc6');
 batch.finish();
 // Light mortar and darker grey brick in the actual shopfront photographs.
 const masonry=document.createElement('canvas');masonry.width=masonry.height=256;const mc=masonry.getContext('2d');mc.fillStyle='#d8d7c9';mc.fillRect(0,0,256,256);
 for(let row=0;row<16;row++)for(let col=-1;col<4;col++){
  const x=64*col+row%2*32,y=row*16,t=135+Math.round(8*Math.sin(row*33+col*4));
  mc.fillStyle='rgb('+t+','+(t+1)+','+(t-2)+')';mc.fillRect(x+1.3,y+1.2,61.4,13.6);
 }
 const brickMap=new T.CanvasTexture(masonry);brickMap.colorSpace=T.SRGBColorSpace;brickMap.wrapS=brickMap.wrapT=T.RepeatWrapping;brickMap.anisotropy=8;maps.push(brickMap);
 function bake(name,b,map){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('color',new T.Float32BufferAttribute(b.col,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,map,roughness:.85,side:T.DoubleSide}));m.name=name;m.castShadow=true;m.receiveShadow=true;root.add(m);
 }
 bake('店面浅灰勾缝砖',bricks,brickMap);
 const grain=document.createElement('canvas');grain.width=grain.height=64;const gc=grain.getContext('2d');gc.fillStyle='#e8e8e4';gc.fillRect(0,0,64,64);
 for(let i=0;i<380;i++){gc.fillStyle=i%2?'#dededb':'#f0f0eb';gc.fillRect((i*13)%64,(i*23+Math.floor(i/7))%64,1,1);}
 const grainMap=new T.CanvasTexture(grain);grainMap.colorSpace=T.SRGBColorSpace;grainMap.wrapS=grainMap.wrapT=T.RepeatWrapping;maps.push(grainMap);bake('店面墙体、窗面与路侧铺装',terrain,grainMap);
 const cv=document.createElement('canvas');cv.width=1024;cv.height=256*boards.length;
 const ctx=cv.getContext('2d'),bp=[],bu=[];
 for(const [i,{id,u,y,v,w,h}] of boards.entries()){
  ctx.save();ctx.translate(0,256*i+8);changyuanBoard(ctx,id);ctx.restore();
  quad(bp,[u-w/2,y-h/2,v],[u+w/2,y-h/2,v],[u+w/2,y+h/2,v],[u-w/2,y+h/2,v]);
  const low=1-(256*i+247)/cv.height,high=1-(256*i+9)/cv.height;
  bu.push(.001,low,.999,low,.999,high,.001,low,.999,high,.001,high);
 }
 const boardMap=new T.CanvasTexture(cv);boardMap.colorSpace=T.SRGBColorSpace;boardMap.anisotropy=8;maps.push(boardMap);
 const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(bp,3));bg.setAttribute('uv',new T.Float32BufferAttribute(bu,2));bg.computeVertexNormals();
 const signs=new T.Mesh(bg,new T.MeshStandardMaterial({map:boardMap,roughness:.79,emissive:'#f9e4c8',emissiveMap:boardMap,emissiveIntensity:0}));signs.name='昌源街实拍招牌';signs.userData.changyuanBoards=boards;root.add(signs);
 return {root,setNight(value){signs.material.emissiveIntensity=value?.18:0;},dispose(){
  const gs=new Set(),ms=new Set();root.traverse(m=>{if(m.geometry)gs.add(m.geometry);if(m.material)ms.add(m.material);});
  gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());for(const map of maps)map.dispose();
  const textures=new Set();for(const m of ms)if(m.map)textures.add(m.map);for(const map of textures)if(!maps.includes(map))map.dispose();
  root.removeFromParent();
 }};
}
