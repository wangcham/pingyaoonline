import * as T from 'three';
import {createUrbanBatch} from './urban-batch.js';
import {createTreeBatch} from './vegetation.js';
import {clearanceRect} from './road-clearance.js';
import {localToGeographic} from './landmarks/coordinates.js';

const yuebiOrigin=[1640.90,1108.92],yuebiAngle=.339,yuebiC=Math.cos(yuebiAngle),yuebiS=Math.sin(yuebiAngle);
export function yuebiWorld(u,v){return [yuebiOrigin[0]+u*yuebiC+v*yuebiS,yuebiOrigin[1]-u*yuebiS+v*yuebiC];}
export function yuebiLocal(x,z){const dx=x-yuebiOrigin[0],dz=z-yuebiOrigin[1];return [dx*yuebiC-dz*yuebiS,dx*yuebiS+dz*yuebiC];}
export const yuebiGateStop={id:'yuebi-second-school-gate',name:'岳壁乡第二初级中学 · 南门',keywords:'岳壁乡第二初级中学校 南门 校门 学校 校园村路',address:'岳壁乡第二初级中学校南侧村路，白瓷砖门柱与蓝顶侧房 · 依公开地面照和两套卫星图估算',
 eye:[1640.75,2.12,1120.37],target:[1642.06,2.30,1105.54]};
export const yuebiPublicLane=['residential',5.45,'岳壁乡二中南侧村路',[[-52.02,4.76],[-31,4.95],[5,4.69],[40.4,4.43]].map(q=>yuebiWorld(...q))];
// This 6.7-m LoD1 polygon lies wholly within the photographed west wing.
export const yuebiReplacedAtlasIds=new Set(['8194']);
// The coarse four-storey estimate crosses the school wing and the village
// lane beside it. Keep its outer end and orientation on the far side of the lane.
export function yuebiTrimRegionalEstimate(p){
 if(p.id!=='regional-east-gate-81')return;
 const ring=clearanceRect(p.x,p.z,p.w,p.d,p.angle),minU=Math.min(...ring.map(q=>yuebiLocal(...q)[0]));
 const cut=(44.7-minU)/Math.cos(p.angle-yuebiAngle);
 p.x+=cut/2*Math.cos(p.angle);p.z-=cut/2*Math.sin(p.angle);p.w-=cut;p.coordinate=localToGeographic([p.x,p.z]);
}

function yuebiTileMaterial(){
 // A 1.44 m square of glazed, nearly white wall tiles with narrow grey grout.
 const size=192,cell=32,px=new Uint8Array(size*size*4),relief=new Uint8Array(px.length);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4,bx=Math.floor(x/cell),by=Math.floor(y/cell),joint=x%cell===0||y%cell===0,edge=x%cell===1||y%cell===1;
  const gray=joint?137:edge?216:227+(bx*13+by*17+bx*by*19)%9+((x*19+y*31)%5)-2;
  px.set([gray,gray-1,gray-6,255],i);const h=joint?54:edge?155:190;
  relief.set([h,h,h,255],i);
 }
 const texture=(bytes,color)=>{const t=new T.DataTexture(bytes,size,size);t.wrapS=t.wrapT=T.RepeatWrapping;
  if(color)t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;};
 return new T.MeshStandardMaterial({map:texture(px,true),bumpMap:texture(relief,false),bumpScale:.009,roughness:.54,side:T.DoubleSide});
}

export function addYuebiSchoolGate(scene){
 const root=new T.Group();root.name='岳壁乡第二初级中学 · 临街南门与前场';
 root.position.set(yuebiOrigin[0],0,yuebiOrigin[1]);root.rotation.y=yuebiAngle;scene.add(root);
 const batch=createUrbanBatch(root),box=batch.box,groundBatch=createUrbanBatch(root),tiles=[],tileUV=[],prints=[],records=[],tread=groundBatch.box;
 const material=yuebiTileMaterial(),vGate=-1.15,deck=.233;
 function hit(id,u,v,w,d,height){
  const [x,z]=yuebiWorld(u,v);records.push({id:'yuebi-gate-'+id,name:'岳壁二中 · '+id,x,z,w,d,angle:yuebiAngle,ring:clearanceRect(x,z,w,d,yuebiAngle),height,estimated:true});
 }
 function rod(color,a,b,diameter){
  const p=new T.Vector3(...a),q=new T.Vector3(...b),vec=q.clone().sub(p),len=vec.length(),centre=p.add(q).multiplyScalar(.5);
  const quat=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),vec.normalize()),e=new T.Euler().setFromQuaternion(quat,'YXZ');
  batch.part('stem',color,centre.x,centre.y,centre.z,diameter,len,diameter,e.y,e.x,e.z);
 }
 const art=(id,u,y,v,w,h)=>prints.push({id,u,y,v,w,h});
 function tileFace(points,horizontal=false){
  const [[x,y,z]]=points;
  const alongX=Math.abs(points[1][0]-x)>=Math.abs(points[1][2]-z);
  for(const n of [0,1,2,0,2,3]){const p=points[n];tiles.push(...p);tileUV.push((alongX?p[0]:p[2])/1.44,(horizontal?p[2]:p[1])/1.44);}
 }
 function tiledPier(u,v,w,d,hLeft,hRight=hLeft,bottom=deck){
  const x=u-w/2,X=u+w/2,z=v-d/2,Z=v+d/2,a=[x,bottom,Z],b=[X,bottom,Z],c=[X,hRight,Z],d1=[x,hLeft,Z],ep=[x,bottom,z],f=[X,bottom,z],g=[X,hRight,z],h=[x,hLeft,z];
  tileFace([a,b,c,d1]);tileFace([f,ep,h,g]);tileFace([ep,a,d1,h]);tileFace([b,f,g,c]);tileFace([d1,c,g,h],true);
 }
 // The corner of the lane at the west end touches the mapped unnamed road.
 const bands=[[-52.02,4.76],[-31,4.95],[5,4.69],[40.4,4.43],[47.2,4.42]];
 for(let i=1;i<bands.length;i++){
  const [a,v]=bands[i-1],[b,z]=bands[i],len=Math.hypot(b-a,z-v),yaw=-Math.atan2(z-v,b-a);
  tread('#939693',(a+b)/2,.068,(v+z)/2,len+.036,.20,5.45,yaw);
  tread('#b8b4a5',(a+b)/2,.111,(v+z)/2-3.75,len+.045,.20,2.19,yaw);
  tread('#aaa79c',(a+b)/2,.084,(v+z)/2+3.39,len+.024,.15,1.41,yaw);
  tread('#858680',(a+b)/2,.160,(v+z)/2-2.59,len+.031,.021,.24,yaw);
  for(let s=.39;s<len;s+=.82){
   const u=a+s*(b-a)/len,sv=v+s*(z-v)/len,dropped=u> -1.5&&u<5.6;
   tread('#aaa99e',u,dropped?.168:.179,sv-2.77,Math.min(.808,len-s+.38),dropped?.030:.075,.24,yaw);
   if(s+.39<len&&Math.round((s-.39)/.82)%3===0)tread('#a5a499',u,.209,sv-3.76,.020,.008,1.7,yaw);
  }
 }
 // The thin, northbound alley between the east wing and the adjacent houses
 // joins this street. Its continuation beyond the first block is unresolved.
 tread('#a9aaa0',41.93,.068,-26.4,4.63,.20,61.42);
 tread('#90938c',39.60,.145,-25.4,.12,.056,55.02);
 tread('#b9b4a5',2.4,.107,-2.40,31.8,.238,8.9);
 // West and east blue-roof rows frame the open threshold on both photographs.
 function wing(id,lo,hi,back,front){
  const u=(lo+hi)/2,v=(back+front)/2,w=hi-lo,d=front-back,h=3.26;
  box('#adafa4',u,(h+deck)/2,v,w,h-deck,d);hit(id,u,v,w,d,h+.18);
  box('#9b9e94',u,.46,v,w+.09,.52,d+.09);
  const half=d/6+.055,roofRise=.32;
  for(let row=0;row<3;row++){
   const axis=back+(row+.5)*d/3;
   for(const side of [-1,1]){const pitch=side*Math.atan2(roofRise,half),z=axis+side*half/2;
    batch.box(side<0?'#7693aa':'#8faabd',u,h+roofRise/2,z,w+.36,.10,Math.hypot(half,roofRise),0,pitch);
    for(let off=-w/2+.10;off<w/2;off+=.33)batch.box('#a1b9c7',u+off,h+roofRise/2+.061,z,.024,.031,Math.hypot(half,roofRise),0,pitch);
   }
   box('#708fa3',u,h+roofRise+.074,axis,w+.44,.11,.17);
  }
  const end=lo<0?hi:lo,side=lo<0?1:-1;
  for(let y=.59;y<3.15;y+=.20)box('#95968c',end+side*.014,y,v,.028,.021,d-.10);
 }
 wing('西侧蓝顶房',-40.2,-13.05,-17.6,.18);wing('东侧蓝顶房',13.33,39.35,-19.48,-.45);
 // Wall sections are behind the two independent openings. Their brickwork
 // differs from the glazed tiles on the gateways.
 for(const [lo,hi] of [[-13.07,-3.84],[7.23,13.35]]){
  const u=(lo+hi)/2,w=hi-lo;box('#858779',u,1.32,vGate,w,2.20,.44);hit('灰砖界墙'+lo,u,vGate,w,.44,2.48);
  for(let row=0;row<15;row++){
   const y=.34+row*.145;box('#a5a59a',u,y,vGate+.226,w-.02,.013,.015);
   for(let x=lo+.13+row%2*.145;x<hi-.06;x+=.29)box('#96988a',x,y+.070,vGate+.233,.013,.128,.008);
  }box('#a3a396',u,2.44,vGate,w+.05,.11,.49);
 }
 const left=-3.86,middle=-.97,right=6.36;
 tiledPier(left,vGate,.94,1.01,3.93);hit('人行门西柱',left,vGate,.94,1.01,3.93);
 tiledPier(middle,vGate,1.35,1.04,3.93);hit('人行门东柱',middle,vGate,1.35,1.04,3.93);
 const wid=middle-left+1.23;
 tiledPier((middle+left)/2+.07,vGate,wid,1.11,4.15,4.15,3.34);
 box('#673d3c',(middle+left)/2+.07,3.76,vGate+.568,wid+.12,.105,.119);
 box('#783f3b',(middle+left)/2+.07,4.18,vGate+.01,wid+.21,.084,1.20);
 tiledPier(right,vGate,1.81,1.38,4.47,3.37);hit('校名东柱',right,vGate,1.81,1.38,4.47);
 const rightX=right-.17;
 box('#302824',rightX,1.98,vGate+.718,.28,2.75,.049);art('school',rightX,1.98,vGate+.751,.267,2.67);
 box('#9e926b',right+.37,2.05,vGate+.709,.55,.65,.046);
 box('#455f78',right+.37,1.52,vGate+.738,.56,.33,.044);art('blueNotice',right+.37,1.52,vGate+.765,.54,.31);
 box('#daca44',middle,2.91,vGate+.552,1.17,.73,.065);art('notice',middle,2.91,vGate+.590,1.13,.69);
 box('#919188',middle,2.27,vGate+.556,.70,.44,.05);art('noSmoking',middle,2.27,vGate+.589,.68,.425);
 box('#bfc0b6',middle,1.65,vGate+.55,.20,.26,.05);
 // The near image shows a fully extended stainless grille. The second image
 // shows the lane open; this version folds the main grille against its east post.
 function grille(id,lo,hi,v,height,spacing){
  const n=Math.max(3,Math.round((hi-lo)/spacing)),step=(hi-lo)/n;
  for(let i=0;i<=n;i++){const u=lo+i*step;rod('#868a80',[u,.31,v],[u,height,v],.061);batch.part('globe','#414a42',u,.278,v,.144,.134,.14);
   if(i<n){rod('#a7aa9c',[u,.48,v+.054],[u+step,height-.18,v+.054],.052);rod('#858a80',[u,height-.18,v-.04],[u+step,.48,v-.04],.048);}
  }
  box('#747b73',(lo+hi)/2,.41,v,hi-lo,.068,.154);
  hit(id,(lo+hi)/2,v,hi-lo+.08,.22,height);
 }
 grille('侧门折叠格栅',left+.51,middle-.69,vGate-.13,1.47,.40);
 grille('主门收拢格栅',4.31,right-.95,vGate-.15,1.51,.19);
 // Short returns immediately inside the tiled piers are also visible as
 // separate dark eaves between the blue roof rows on both overhead images.
 for(const [lo,hi] of [[-13.1,-3.6],[6.65,13.37]]){
  const u=(lo+hi)/2,w=hi-lo,v=-4.86,d=4.62,h=2.93;
  box('#c5c1b2',u,(h+.22)/2,v,w,h-.22,d);hit('门边矮房'+lo,u,v,w,d,h+.17);
  box('#a6b2b3',u,h+.09,v,w+.27,.19,d+.30);
  if(lo>0){
   box('#647c9f',lo-.028,1.04,v,.054,1.48,d-.12);
   box('#a5a6a0',lo-.060,1.92,v,.074,1.32,1.64);
   box('#738380',lo-.108,1.92,v,.043,1.22,1.53);
   box('#c4c5bc',lo-.144,1.92,v,.034,1.22,.057);
  }
 }
 // The forecourt centreline leads to a small sculpture and the orange,
 // two-storey street-facing building. Side rooms remain closed.
 tread('#b7aa99',0,.086,-23.40,66.6,.165,48.2);
 tread('#c5b4a2',1.45,.117,-15.3,7.55,.196,29.2);
 for(let v=-29;v< -1;v+=2.2)box('#af9f8e',1.45,.218,v,7.52,.006,.021);
 const main={u:-.8,v:-47.65,w:60.5,d:23.7,h:7.62},front=main.v+main.d/2;
 box('#b78069',main.u,(main.h+.18)/2,main.v,main.w,main.h-.18,main.d);hit('院内临街可见教学楼',main.u,main.v,main.w,main.d,main.h);
 box('#a39687',main.u,.58,front+.055,main.w,.85,.19);box('#b57d61',main.u,4.12,front+.11,main.w,.27,.25);
 box('#b08b7a',main.u,main.h+.14,main.v,main.w+.35,.27,main.d+.39);box('#946653',main.u,main.h+.32,front+.05,main.w+.30,.18,.33);
 for(let i=0;i<17;i++){
  const u=main.u+(i-8)*3.44;
  for(const y of [2.22,5.73]){
   box('#c7b2a1',u,y,front+.116,1.96,1.78,.12);box('#627775',u,y,front+.197,1.80,1.63,.07);
   box('#c8bbaa',u,y,front+.25,.068,1.66,.052);box('#ccbdaa',u,y+.22,front+.252,1.82,.066,.052);
  }
  box('#bc856e',u+1.38,5.75,front+.27,.34,3,.46);
 }
 const porch=1.05;
 for(const u of [porch-5.0,porch-1.55,porch+1.55,porch+5.0])box('#994e42',u,1.77,front+1.19,.35,3.05,.41);
 box('#9a5246',porch,3.47,front+.83,12.08,.58,1.82);
 box('#b2876b',porch,3.80,front+.82,12.33,.13,1.96);
 for(let j=0;j<9;j++)box('#b79a66',porch+(j-4)*1.10,3.48,front+1.752,.23,.23,.022);
 // The silver sail-like sculpture and low, clipped shrubs are visible through
 // the gate; distant text and the exact figures are unresolved in both images.
 const plinthV=-27.78;box('#935849',.85,.54,plinthV,2.77,.68,1.69);box('#a96550',.85,.91,plinthV,3.03,.15,1.82);hit('雕塑台',.85,plinthV,3.03,1.82,1.08);
 batch.part('globe','#b9b7a7',.85,1.37,plinthV,.88,.82,.88);
 const blade=[];for(const flip of [-1,1]){
  const u=.85,points=[[u-.98,1.39,plinthV],[u+.30,1.81,plinthV+.25*flip],[u+1.46,3.79,plinthV-.15*flip],[u+.57,2.08,plinthV+.34*flip],[u-.47,1.72,plinthV+.23*flip]];
  for(const i of [0,1,2,0,2,3,0,3,4])blade.push(...points[i]);
 }
 const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(blade,3));bg.computeVertexNormals();
 const sail=new T.Mesh(bg,new T.MeshStandardMaterial({color:'#b5b8ac',metalness:.40,roughness:.49,side:T.DoubleSide}));sail.name='从南门可见的庭院雕塑';root.add(sail);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;batch.part('globe',i%2?'#687744':'#617343',.85+3.13*Math.cos(a),.61,plinthV+2.02*Math.sin(a),1.05,.83,.88);}
 // The village lane and rail are retained where the two overhead views agree.
 // Thin utility leads are only placed across the street-visible gate frontage.
 for(const v of [1.0,1.42])rod('#585a52',[-16,4.62,v],[13.5,4.23,v-.15],.025);
 const trees=createTreeBatch(root,{leafDensity:35});
 trees.tree({x:13.1,z:11.96,height:8.26,crown:7.45,base:.14,form:'willow'});
 trees.finish();
 const tg=new T.BufferGeometry();tg.setAttribute('position',new T.Float32BufferAttribute(tiles,3));tg.setAttribute('uv',new T.Float32BufferAttribute(tileUV,2));tg.computeVertexNormals();
 const tileMesh=new T.Mesh(tg,material);tileMesh.name='岳壁二中白瓷砖门柱';tileMesh.castShadow=true;tileMesh.receiveShadow=true;root.add(tileMesh);
 const ids=prints.map(q=>q.id),canvas=document.createElement('canvas');canvas.width=512;canvas.height=ids.length*512;const ctx=canvas.getContext('2d');
 ids.forEach((id,i)=>{
  const base=i*512;ctx.save();ctx.translate(0,base);ctx.textAlign='center';ctx.textBaseline='middle';
  if(id==='school'){ctx.fillStyle='#2f2925';ctx.fillRect(0,0,512,512);ctx.fillStyle='#a34a49';ctx.font='bold 40px "Microsoft YaHei",sans-serif';ctx.scale(9,1);
   [...'岳壁乡第二初级中学校'].forEach((ch,j)=>ctx.fillText(ch,256/9,26+48*j,44));
  }else if(id==='noSmoking'){
   ctx.fillStyle='#b8b7a9';ctx.fillRect(0,0,512,512);ctx.strokeStyle='#864b46';ctx.lineWidth=16;ctx.beginPath();ctx.arc(256,163,66,0,Math.PI*2);ctx.stroke();
   ctx.beginPath();ctx.moveTo(208,111);ctx.lineTo(304,212);ctx.stroke();ctx.fillStyle='#4b4e46';ctx.fillRect(222,169,68,13);
   ctx.font='bold 93px "Microsoft YaHei",sans-serif';ctx.fillText('禁烟学校',256,375,463);
  }else if(id==='notice'){
   ctx.fillStyle='#c5b646';ctx.fillRect(0,0,512,512);ctx.strokeStyle='#7d7537';ctx.lineWidth=3;ctx.strokeRect(10,14,492,483);
   for(let k=0;k<13;k++){ctx.fillStyle='#928744';ctx.fillRect(31,56+k*33,450,.9);}for(const x of [36,109,281,425,478])ctx.fillRect(x,53,1.1,428);
  }else{ctx.fillStyle='#3a5676';ctx.fillRect(0,0,512,512);ctx.strokeStyle='#c5d0c5';ctx.lineWidth=9;ctx.strokeRect(8,10,495,490);
   ctx.strokeStyle='#bbd0d0';ctx.lineWidth=18;ctx.beginPath();ctx.ellipse(74,245,41,76,0,0,Math.PI*2);ctx.stroke();
   ctx.strokeStyle='#ae6b6c';ctx.beginPath();ctx.moveTo(49,196);ctx.lineTo(99,290);ctx.stroke();
   for(let i=0;i<2;i++)for(let j=0;j<5;j++){ctx.fillStyle='#bdc8bd';ctx.fillRect(146+j*61,142+i*119,28,46);}
  }ctx.restore();
 });
 const atlas=new T.CanvasTexture(canvas);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8;
 const pos=[],uv=[];prints.forEach((p,i)=>{const b=1-(i+1)/ids.length,t=1-i/ids.length;for(const [x,y,a,bb] of [[-1,-1,0,b],[1,-1,1,b],[1,1,1,t],[-1,-1,0,b],[1,1,1,t],[-1,1,0,t]]){pos.push(p.u+x*p.w/2,p.y+y*p.h/2,p.v);uv.push(a,bb);}});
 const ag=new T.BufferGeometry();ag.setAttribute('position',new T.Float32BufferAttribute(pos,3));ag.setAttribute('uv',new T.Float32BufferAttribute(uv,2));ag.computeVertexNormals();
 const signage=new T.Mesh(ag,new T.MeshStandardMaterial({map:atlas,roughness:.83}));signage.name='岳壁二中校名与告示';signage.userData.panels=prints;
 // The four plaques sit on solid piers. Their combined bounding box spans air.
 signage.userData.hasDetailedCollider=true;root.add(signage);
 batch.finish();const deckMesh=groundBatch.finish();deckMesh.name='岳壁二中村路与门前铺装';
 root.userData.heightRecords=records;return root;
}
