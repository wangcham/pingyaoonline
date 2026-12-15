import * as T from 'three';
import {mapData} from './map-data.js';
import {createUrbanBatch} from './urban-batch.js';
import {createStreetSurfaceMaterial} from './street-surfaces.js';
import {westGroundHeight} from './west-terrain.js';

// Map nodes are unevenly spaced along the circle. Registration to the extrema
// keeps the eastern kerb clear of the 9 m wide mapped carriageway.
const tau=Math.PI*2;
const mid=axis=>{
 const values=mapData.roundabout.map(p=>p[axis]);
 return (Math.min(...values)+Math.max(...values))/2;
};
export const shunchengIsland={
 center:[mid(0),mid(1)],kerb:10.39,asphalt:20.82,
 source:'https://store.is.autonavi.com/showpic/6aec7a2c70e883080000000730538826?type=pic',
 estimated:true
};
export const shunchengIslandStops=[
 ['转盘花坛与田森',[-1446.396,1.62,883.475],[-1447.36,2.46,868.887]],
 ['顺城北路进转盘',[-1451.63,1.98,842.05],[-1439.9,2.83,869.16]],
 ['新华书店与环岛',[-1420.11,2.283,878.33],[-1448.91,3.496,865.621]],
 ['环岛高杆灯',[-1440.33,3.29,899.12],[-1439.7,6.87,869]],
].map(([name,eye,target])=>({name,eye,target,keywords:'顺城路 上西关街 田森 绿篱 绿岛 转盘 路缘 路牌 '+name,
 address:'顺城路与上西关街交叉口 · 绿化与路缘参考照片，灯具和尺寸为估计'}));

// Curved strips share a single vertex-colour batch. Explicit edges at every
// stone joint keep the alternating painted faces sharp around the bend.
function strips(root,name,material){
 const xyz=[],colors=[],indices=[],uv=[];
 function quad(points,tint,coords=[[0,0],[1,0],[1,1],[0,1]]){
  const first=xyz.length/3,c=new T.Color(tint);
  for(let i=0;i<4;i++){
   const [a,r,y]=points[i];
   xyz.push(r*Math.sin(a),y,r*Math.cos(a));colors.push(c.r,c.g,c.b);uv.push(...coords[i]);
  }
  indices.push(first,first+1,first+2,first,first+2,first+3);
 }
 function finish(){
  const g=new T.BufferGeometry();
  for(const [key,items,size] of [['position',xyz,3],['color',colors,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(items,size));
  g.setIndex(indices);g.computeVertexNormals();
  material.vertexColors=true;material.side=T.DoubleSide;
  const mesh=new T.Mesh(g,material);mesh.castShadow=mesh.receiveShadow=true;
  mesh.name=name;root.add(mesh);
 }
 return {quad,finish};
}

function paintKerb(root){
 const ring=strips(root,'转盘 · 黄黑路缘与排水带',new T.MeshStandardMaterial({roughness:.91}));
 const r=shunchengIsland.kerb;
 for(let i=0;i<168;i++){
  const a=tau*i/168,b=tau*(i+1)/168;
  const strip=(r0,y0,r1,y1,color,from=a,to=b)=>ring.quad([[from,r0,y0],[to,r0,y0],[to,r1,y1],[from,r1,y1]],color);
  strip(r+.317,.157,r,.169,i%3?'#aaa897':'#9a9a8c');
  strip(r,.162,r,.392,'#59564d');
  strip(r+.003,.168,r+.003,.386,i%2?(i%5?'#e3bb61':'#d3ad6b'):'#3a3b37',a+.00069,b-.00069);
  strip(r,.392,r-.022,.421,'#bfb595');
  strip(r-.022,.421,r-.231,.421,i%4?'#c7ba9a':'#b5ad96');
  strip(r-.231,.421,r-.231,.315,'#736a56');
 }
 ring.finish();
}

// Taper the shoots and darken their lower leaves so the beds remain legible
// at eye level. A single instanced fan also supplies the small red flowers.
function sprays(){
 const geometry=new T.BufferGeometry(),xyz=[],rgb=[],uv=[];
 for(let i=0;i<5;i++){
  const angle=tau*i/5;
  const point=(a,r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r];
  const tip=point(angle,.252+.068*(i%3),[.282,.384,.486,.225,.159][i]);
  for(let j=0;j<4;j++){
   const petal=k=>point(angle,.201,-.341).map((n,l)=>n+point(tau*k/4,.261,0)[l]);
   xyz.push(...petal(j),...petal(j+1),...tip);
   rgb.push(.81,.81,.81,1.54,1.54,1.47,3.06,3.26,2.67);
   uv.push(.04,.02,.61,.01,.33,.96);
  }
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geometry.computeVertexNormals();
 return geometry;
}

function beds(root,batch){
 let state=2741;
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 // Fine leaves for clipped surfaces. Repeat in local metres, including the top.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#91998a';ctx.fillRect(0,0,192,192);
 for(let i=0;i<3800;i++){
  ctx.fillStyle=['#585c4d','#9fa495','#c5cbb7','#eceacf','#868e78'][i%5];
  ctx.beginPath();ctx.ellipse(192*random(),192*random(),1+random(),2+3*random(),random()*tau,0,tau);ctx.fill();
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
 const hedge=strips(root,'转盘 · 修剪绿篱',new T.MeshStandardMaterial({map,roughness:.93}));
 const bush=(a,r,y,w,h,d,tint,tilt=0)=>batch.part('spray',tint,r*Math.sin(a),y,r*Math.cos(a),w,h,d,a,tilt);
 for(let k=0;k<4;k++){
  const axis=k*tau/4-.105;
  for(let i=0;i<42;i++){
   const a=axis-.484+i*.968/42,b=a+.968/42,top=1.096;
   const side=(r,y,s,z,col,depth)=>hedge.quad([[a,r,y],[b,r,y],[b,s,z],[a,s,z]],col,[[a*9,0],[b*9,0],[b*9,depth],[a*9,depth]]);
   side(9.623,.337,9.585,top-.055,'#567536',.715);
   side(9.585,top-.055,9.533,top,'#8eac4d',.072);
   side(9.533,top,8.62,top,'#a3ba54',.92);
   side(8.62,top,8.62,.337,'#486731',.765);
   if(i===0||i===41){
    const t=i===0?a:b;
    hedge.quad([[t,8.62,.337],[t,9.623,.337],[t,9.574,top],[t,8.62,top]],'#618039');
   }
   for(let j=0;j<3;j++){
    const t=a+(b-a)*random(),r=9.72+random()*.304;
    bush(t,r,.472,.174,.235+random()*.15,.173,j===0?'#762c37':'#a93a39',random()*.42);
   }
  }
  // Denser, untopped evergreens turn the corners between the red flower beds.
  for(let j=0;j<14;j++){
   const a=axis+.492+j*.586/14;
   for(let n=0;n<5;n++){
    const r=8.67+random()*.89;
    bush(a+random()*.047,r,.661,.474,.717+random()*.57,.57,n%2?'#315f43':'#466b3b',random()*.72);
   }
  }
 }
 hedge.finish();
 for(const [r,count,h] of [[7.59,79,1.04],[6.22,62,.79],[4.876,45,1.29],[3.03,29,1.48]]){
  for(let i=0;i<count;i++){
   const a=i*tau/count;
   const palette=r===6.22?['#804333','#772d36','#8a3b3f']:['#3e663f','#3c7259','#29593c'];
   for(let j=0;j<4;j++)bush(a+random()*.056,r+.61-random()*1.21,.532+h*.204,.986,h*(.91+random()*.46),1.28,palette[j%3],random()*.73);
  }
 }
 return map;
}

function approachSigns(root,batch){
 // Each circular blue face looks out toward an incoming lane.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#f3f4eb';ctx.fillRect(0,0,256,256);ctx.translate(128,128);
 ctx.fillStyle='#13559d';ctx.beginPath();ctx.arc(0,0,122,0,tau);ctx.fill();
 ctx.fillStyle=ctx.strokeStyle='#fffef4';ctx.lineWidth=20;
 for(let i=0;i<3;i++){
  ctx.beginPath();ctx.arc(0,0,78,1.225,-.084,true);ctx.stroke();
  ctx.beginPath();ctx.moveTo(78,-42);ctx.lineTo(43,-5);ctx.lineTo(57,8);ctx.lineTo(78,-14);
  ctx.lineTo(99,8);ctx.lineTo(113,-5);ctx.closePath();ctx.fill();ctx.rotate(tau/3);
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const signs=new T.InstancedMesh(new T.CircleGeometry(.502,48),new T.MeshStandardMaterial({map,roughness:.55,emissiveMap:map,emissive:'#ffffff',emissiveIntensity:.13}),4);
 signs.name='转盘 · 环形行驶标志';
 for(const [idx,angle] of [.53,1.78,3.545,4.834].entries()){
  const sn=Math.sin(angle),cs=Math.cos(angle),x=sn*9.41,z=cs*9.41;
  batch.part('stem','#888d85',x,1.681,z,.086,2.68,.086);
  batch.part('signBack','#899397',x,2.871,z,1.028,.092,1.028,angle,Math.PI/2);
  for(const y of [2.64,3.091])batch.box('#68726d',x-sn*.053,y,z-cs*.053,.718,.052,.049,angle);
  signs.setMatrixAt(idx,new T.Matrix4().makeRotationY(angle).setPosition(x+sn*.05,2.871,z+cs*.05));
 }
 signs.computeBoundingSphere();root.add(signs);
}

function centralLight(root,batch){
 batch.part('stem','#b5afa2',0,.63,0,2.881,.642,2.881);
 batch.part('stem','#878b82',0,.992,0,1.342,.14,1.342);
 batch.part('stem','#dfdfd7',0,7.238,0,.406,12.411,.406);
 for(const y of [1.2,3.12,7.39,12.41,13.01])batch.part('stem','#aaada7',0,y,0,.441,.088,.441);
 batch.box('#aeafa8',0,1.791,.196,.231,.526,.041);
 const bulbs=new T.InstancedMesh(new T.BoxGeometry(.488,.053,.282),new T.MeshStandardMaterial({color:'#e9e1cb',emissive:'#ffdf9d',emissiveIntensity:0}),8);
 bulbs.name='转盘 · 高杆灯灯盘';
 for(let i=0;i<8;i++){
  const a=tau*i/8,x=Math.sin(a),z=Math.cos(a);
  batch.box('#686d68',x*.639,13.256,z*.639,.113,.09,1.06,a);
  batch.box('#7b7f76',x*.871,13.243,z*.871,.774,.126,.076,a);
  batch.box('#666d67',x*1.159,13.264,z*1.159,.569,.194,.36,a);
  bulbs.setMatrixAt(i,new T.Matrix4().makeRotationY(a).setPosition(x*1.159,13.155,z*1.159));
  batch.part('stem','#56564d',x*.474,1.089,z*.474,.088,.136,.088);
 }
 bulbs.computeBoundingSphere();root.add(bulbs);
 return bulbs;
}

export function addShunchengIsland(scene){
 const root=new T.Group(),{center:[cx,cz],asphalt}=shunchengIsland;
 root.position.set(cx,westGroundHeight(cx,cz),cz);root.name='上西关街 · 顺城路转盘';
 scene.add(root);
 const spray=sprays();
 const batch=createUrbanBatch(root,{shapes:{spray,signBack:new T.CylinderGeometry(.5,.5,1,40)}});
 const disc=(r,y,mat,name)=>{
  const geo=new T.CircleGeometry(r,128);geo.rotateX(-Math.PI/2);
  const mesh=new T.Mesh(geo,mat);mesh.name=name;mesh.receiveShadow=true;mesh.position.y=y;root.add(mesh);
 };
 // The fixed light pool fades at the outside of the circular road. Avoid
 // adding another shadow-casting light to every camera view of the city.
 const road=createStreetSurfaceMaterial('road-asphalt'),size=128;
 const glow=new Uint8Array(size*size*4);
 for(let i=0;i<size*size;i++){
  const r=Math.hypot((i%size+.5)/size-.5,(Math.floor(i/size)+.5)/size-.5)*2;
  const v=Math.round(255*Math.max(0,Math.min(1,(1-r)*3.5))**2);
  glow.set([v,v,v,255],i*4);
 }
 road.emissiveMap=new T.DataTexture(glow,size,size);
 road.emissiveMap.magFilter=T.LinearFilter;road.emissiveMap.needsUpdate=true;
 road.emissive.set('#ffeabd');road.emissiveIntensity=0;
 disc(asphalt,.144,road,'转盘 · 环形车道');
 disc(10.21,.344,new T.MeshStandardMaterial({color:'#63523c'}),'转盘 · 种植土');
 paintKerb(root);
 const leaves=beds(root,batch);
 approachSigns(root,batch);
 const lights=centralLight(root,batch);
 const parts=batch.finish();
 const foliage=parts.children.find(m=>m.geometry===spray);
 foliage.material.map=leaves;
 foliage.material.vertexColors=true;foliage.name='转盘 · 桧柏与花带';
 let disposed=false;
 return {root,setNight(night){lights.material.emissiveIntensity=night?2.36:0;road.emissiveIntensity=night?.047:0;},
  dispose(){
   if(disposed)return;disposed=true;root.removeFromParent();
   const textures=new Set();
   root.traverse(o=>{
    if(!o.isMesh)return;
    o.geometry.dispose();o.material.dispose();
    for(const t of [o.material.map,o.material.bumpMap,o.material.emissiveMap])if(t)textures.add(t);
   });
   textures.forEach(t=>t.dispose());
  }};
}
