import * as T from 'three';
import {createUrbanBatch} from './urban-batch.js';
import {createWindowMaterial} from './building-lighting.js';
import {clearanceRect} from './road-clearance.js';

const origin=[-23,-1374.7],bearing=.525,cs=Math.cos(bearing),sn=Math.sin(bearing);
export function guanyunGateWorld(u,v){return [origin[0]+u*cs+v*sn,origin[1]-u*sn+v*cs];}
const apron=[[-24,-11.35],[25,-12.37],[17.5,1.85],[-15.7,1.85]];
export const guanyunGateApron=apron.map(([u,v])=>guanyunGateWorld(u,v));
export const guanyunGateStop={id:'guanyun-factory-gate',name:'平遥牛肉集团 · 冠云厂门',keywords:'冠云 中都东街 中都东路23号 平遥牛肉集团 北门外',
 address:'中都东路23号 · 双弧翼墙、厂名石与门前落客地。依据2026年1月29日外景及两套航片，尺寸为估算。',
 eye:[-32.045,1.75,-1394.307],target:[-22.007,2,-1374.582]};
export const guanyunGateOblique={eye:[-47.315,1.85,-1381.764],target:[-21.793,1.95,-1374.012]};

function gateProfile(){
 const shape=new T.Shape();shape.moveTo(0,4.92);shape.bezierCurveTo(3.8,4.91,7.78,3.18,8.15,.16);
 shape.lineTo(1.47,.16);shape.lineTo(1.47,3.97);shape.quadraticCurveTo(.71,4.35,0,4.48);shape.closePath();
 const opening=new T.Path();opening.moveTo(1.84,.68);opening.lineTo(5.99,.68);
 opening.quadraticCurveTo(5.07,2.79,1.84,3.70);opening.closePath();shape.holes.push(opening);
 return shape;
}

// The manufacturer name, removable advertising gate and civic plaques have
// different substrates. Draw the inscriptions on transparent layers so that
// the stonework and gates keep their silhouettes and material in daylight.
function guanyunPanel(root,name,u,y,v,w,h,sw,sh,draw,light=0){
 const canvas=document.createElement('canvas');canvas.width=sw;canvas.height=sh;
 const ctx=canvas.getContext('2d');ctx.textAlign='center';ctx.textBaseline='middle';draw(ctx,sw,sh);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 const mat=new T.MeshStandardMaterial({map:tex,roughness:.73,alphaTest:.22,emissive:light?'#fffcdb':'#000000',emissiveMap:light?tex:null});
 if(light){mat.emissiveIntensity=0;mat.userData.windowBrightness=light;}
 mat.addEventListener('dispose',()=>tex.dispose());
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat);mesh.name=name;mesh.position.set(u,y,v);mesh.rotation.y=Math.PI;
 mesh.userData.hasDetailedCollider=true;root.add(mesh);
 return mesh;
}
function topMesh(root,ring,y,color,name){
 const pts=ring.map(([u,v])=>new T.Vector2(u,-v)),shape=new T.Shape(pts);
 const geo=new T.ShapeGeometry(shape);geo.rotateX(-Math.PI/2);geo.translate(0,y,0);
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.94}));mesh.name=name;mesh.receiveShadow=true;
 root.add(mesh);return mesh;
}

// The January night photos show overlapping pools of warm light at the two
// barriers. Apply their falloff only to gate surfaces, using the site's normal
// day/night material switch. This adds no scene lights or shadow passes.
function addApronNightWash(material,sourcePositions){
 material.emissive.set('#ffdb92');
 material.emissiveIntensity=0;
 material.userData.windowBrightness=1.10;
 material.onBeforeCompile=shader=>{
  shader.uniforms.guanyunWarmSources={value:sourcePositions};
  shader.vertexShader='varying vec3 vGuanyunPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   vec4 guanyunVertex=vec4(transformed,1.0);
   #ifdef USE_INSTANCING
    guanyunVertex=instanceMatrix*guanyunVertex;
   #endif
   vGuanyunPosition=(modelMatrix*guanyunVertex).xyz;
  `);
  shader.fragmentShader='varying vec3 vGuanyunPosition;\nuniform vec3 guanyunWarmSources[2];\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   float guanyunWest=1.0-smoothstep(1.0,17.0,distance(vGuanyunPosition,guanyunWarmSources[0]));
   float guanyunEast=1.0-smoothstep(1.0,17.0,distance(vGuanyunPosition,guanyunWarmSources[1]));
   totalEmissiveRadiance*=diffuseColor.rgb*min(1.18,guanyunWest+guanyunEast);
  `);
 };
 material.customProgramCacheKey=()=>'guanyunLocalNightWash';
}
function flagBanner(root,pole,v){
 const canvas=document.createElement('canvas');canvas.width=192;canvas.height=128;
 const c=canvas.getContext('2d');c.fillStyle='#bd3026';c.fillRect(0,0,192,128);c.fillStyle='#e1bb4a';
 for(const [x,y,r,rotation] of [[32,32,18,0],[63,12,6,.53],[75,24,6,.20],[75,43,6,.78],[62,56,6,.31]]){
  c.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2+rotation,b=i%2?r*.382:r;
   const xx=x+b*Math.cos(a),yy=y+b*Math.sin(a);if(i)c.lineTo(xx,yy);else c.moveTo(xx,yy);}c.closePath();c.fill();
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const geo=new T.PlaneGeometry(2.05,1.34,16,5),a=geo.attributes.position,uv=geo.attributes.uv;
 for(let j=0;j<a.count;j++){const t=(1.025-a.getX(j))/2.05;
  a.setXYZ(j,pole-2.05*t,9.55+a.getY(j)-.68*t,v+.29*Math.sin(t*6.25)*t+.17*t);uv.setX(j,t);}
 geo.computeVertexNormals();const mat=new T.MeshStandardMaterial({map:tex,side:T.DoubleSide,roughness:.93});
 mat.addEventListener('dispose',()=>tex.dispose());
 const flag=new T.Mesh(geo,mat);flag.name='门前旗杆 · 红旗';root.add(flag);
}

export function addGuanyunFactoryGate(scene){
 const root=new T.Group();root.position.set(origin[0],0,origin[1]);root.rotation.y=bearing;
 root.name='中都东街 · 冠云平遥牛肉集团厂门';scene.add(root);
 const batch=createUrbanBatch(root),box=batch.box,records=[];
 const vFront=1.46,mid=.85,base=.165;
 const solid=(id,u,v,w,d,h,angle=0)=>{
  const [x,z]=guanyunGateWorld(u,v);records.push({id:'guanyun-'+id,name:'平遥牛肉集团 · '+id,x,z,w,d,height:h,
   ring:clearanceRect(x,z,w,d,bearing+angle),angle:bearing+angle,estimated:true});
 };
 const ink=new T.MeshStandardMaterial({color:'#b1a799',roughness:.57,metalness:.08});
 const light=createWindowMaterial({color:'#e4c591',emissive:'#ffcc63',roughness:.46},1.65);
 const pipes=[];
 function pipe(points,r){
  const path=new T.CurvePath();
  for(let i=1;i<points.length;i++)path.add(new T.LineCurve3(points[i-1],points[i]));
  const mesh=new T.TubeGeometry(path,Math.max(3,points.length*2),r,5,false).toNonIndexed();pipes.push(...mesh.attributes.position.array);mesh.dispose();
 }
 const vec=(u,y,v)=>new T.Vector3(u,y,v);
 function frame(a,b,width,depth,color){
  const delta=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5),q=new T.Quaternion().setFromUnitVectors(vec(0,1,0),delta.clone().normalize());
  const e=new T.Euler().setFromQuaternion(q,'YXZ');box(color,mid.x,mid.y,mid.z,width,delta.length(),depth,e.y,e.x,e.z);
 }
 function groundLine(u,v,uu,vv,w,color,y=base+.004){
  const du=uu-u,dv=vv-v;box(color,(u+uu)/2,y,(v+vv)/2,Math.hypot(du,dv),.006,w,-Math.atan2(dv,du));
 }
 const paving=topMesh(root,apron,base,'#a5a392','厂门车道与路缘平接');paving.userData.walkableStairs=true;
 const inner=topMesh(root,[[-15.7,1.85],[17.5,1.85],[16.3,16.4],[-11.0,20]],.161,'#a19e8e','厂门内院可见车行铺面');inner.userData.walkableStairs=true;
 // The two yellow boxes flank the central hatched strip in the night views.
 for(const u of [-7.3,8.5]){
  const l=u-2.1,r=u+2.1,n=-8.85,s=-4.05;
  for(const [a,b,c,d] of [[l,n,r,n],[r,n,r,s],[r,s,l,s],[l,s,l,n]])groundLine(a,b,c,d,.108,'#c6a24b');
  for(const x of [l+.46,r-.46]){groundLine(x,n,x,s,.079,'#c6a24b');
   for(let i=0;i<6;i++){const t=n+i*.8;groundLine(x,t,x+(x<u?-.42:.42),t+.4,.067,'#c6a24b');groundLine(x+(x<u?-.42:.42),t+.4,x,t+.8,.067,'#c6a24b');}}
  const notice=guanyunPanel(root,'消防车道 · 禁止占用',u,base+.012,(n+s)/2,3.13,2.16,384,256,(c,w,h)=>{
   c.font='bold 64px "Microsoft YaHei",sans-serif';c.fillStyle='#dbd6bd';
   for(const [text,y] of [['消防车道',.28],['禁止占用',.75]])c.fillText(text,w/2,h*y,w*.95);
  });
  notice.rotation.set(-Math.PI/2,0,Math.PI);
 }
 groundLine(-3.48,-10.25,4.10,-10.25,.096,'#c9a85a');groundLine(-3.48,-2.0,4.10,-2.0,.096,'#c9a85a');
 for(const u of [-3.48,4.10])groundLine(u,-10.25,u,-2,.096,'#c9a85a');
 for(let a=-10.7;a<4.08;a+=1.5){
  const t0=Math.max(0,(-3.48-a)/7.58),t1=Math.min(1,(4.10-a)/7.58);
  if(t1>t0)groundLine(a+t0*7.58,-10.25+t0*8.25,a+t1*7.58,-10.25+t1*8.25,.085,'#c5a35a');
 }
 for(const v of [-10.9,-7.35,-3.55,.2])groundLine(-15.3,v,15.8,v,.016,'#929286',base+.002);
 for(const side of [-1,1]){
  const tip=side>0?8.37:-6.89,profile=gateProfile(),thickness=.90;
  const geo=new T.ExtrudeGeometry(profile,{depth:thickness,bevelEnabled:false,curveSegments:22});
  const mesh=new T.Mesh(geo,ink);mesh.name=(side>0?'东北':'西南')+'侧弧形翼墙';mesh.position.set(tip,0,vFront);mesh.scale.x=side;
  mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.hasDetailedCollider=true;root.add(mesh);
  for(const v of [vFront-.031,vFront+thickness+.024])for(const loop of [profile,profile.holes[0]]){
   const pts=loop.getPoints(24).map(p=>vec(tip+side*p.x,p.y,v));pipe(pts,.035);
  }
  solid(side>0?'东北翼墙':'西南翼墙',tip+side*4.72,vFront+thickness/2,6.84,thickness,4.95);
  const plaque=side>0?'山西省平遥牛肉集团有限公司':'中国共产党平遥牛肉集团委员会';
  const u=tip+side*1.66;box('#d5c9ae',u,2.01,vFront-.047,.39,3.05,.045);
  guanyunPanel(root,plaque,u,2.01,vFront-.074,.35,2.92,64,512,(c,w,h)=>{
   c.fillStyle='#413d35';c.font='bold 43px KaiTi,"Microsoft YaHei",serif';
   [...plaque].forEach((ch,i)=>c.fillText(ch,w/2,h*(i+.5)/plaque.length,50));
  });
 }
 // Dark polished trapezoid and its shallow many-sided planting bed.
 const slab=new T.Shape();slab.moveTo(-3.91,base);slab.lineTo(3.91,base);slab.lineTo(3.64,2.82);slab.lineTo(-3.63,2.82);slab.closePath();
 const sign=new T.Mesh(new T.ExtrudeGeometry(slab,{depth:.63,bevelEnabled:false}),new T.MeshStandardMaterial({color:'#585e59',roughness:.35,metalness:.12}));
 sign.position.set(mid,0,.55);sign.name='厂名石 · 梯形石屏';sign.castShadow=true;sign.userData.hasDetailedCollider=true;root.add(sign);solid('厂名石',mid,.865,7.83,.63,2.82);
 pipe(slab.getPoints().map(p=>vec(mid+p.x,p.y,.519)),.036);
 for(let u=-2.9;u<3.67;u+=.98)box('#787d74',u+mid,1.52,.543,.017,2.56,.014);
 box('#7d8079',mid,.97,.541,7.50,.019,.012);
 guanyunPanel(root,'平遥牛肉集团',mid,1.76,.522,6.94,1.97,1024,288,(c,w,h)=>{
  c.fillStyle='#79b59e';c.strokeStyle='#d8e4c7';c.lineWidth=2.3;c.font='bold 129px KaiTi,STKaiti,"Microsoft YaHei",serif';
  [...'平遥牛肉集团'].forEach((ch,i)=>{const x=w*(.086+i*.165);c.strokeText(ch,x,h*.65,131);c.fillText(ch,x,h*.65,131);});
  c.fillStyle='#72abaa';c.font='bold 29px "Microsoft YaHei",sans-serif';c.fillText('中国驰名商标',w*.231,h*.142);
  c.strokeStyle='#c8c49c';c.beginPath();c.arc(40,42,23,0,Math.PI*2);c.stroke();c.font='17px serif';c.fillStyle='#9cb6a4';c.fillText('冠云',40,43,43);
 },.66);
 const bed=[];for(let i=0;i<14;i++){const a=i*Math.PI/7;bed.push([mid+4.11*Math.cos(a),-.30+1.17*Math.sin(a)]);}
 topMesh(root,bed,.52,'#61645a','门石前花池压顶');const bedMesh=new T.Shape(bed.map(([x,z])=>new T.Vector2(x,-z)));
 const bedGeometry=new T.ExtrudeGeometry(bedMesh,{depth:.37,bevelEnabled:false});bedGeometry.rotateX(-Math.PI/2);bedGeometry.translate(0,base,0);
 const wall=new T.Mesh(bedGeometry,new T.MeshStandardMaterial({color:'#5a5d5b',roughness:.72}));wall.userData.hasDetailedCollider=true;root.add(wall);
 records.push({id:'guanyun-planter',name:'厂名石前花池',height:.61,ring:bed.map(([u,v])=>guanyunGateWorld(u,v)),estimated:true});
 for(let i=0;i<53;i++){const a=i*2.40,r=Math.sqrt((i+.5)/53);
  batch.part('globe',i%3?'#626748':'#5c6143',mid+3.72*r*Math.cos(a),.57+.09*(i%3),-.26+.77*r*Math.sin(a),.43,.34,.37);}
 batch.part('stem','#a4a69c',mid,5.13,2.97,.078,9.91,.078);flagBanner(root,mid,2.97);
 // Both road photos show a closed barrier. Keep its lattice permeable to
 // sight while the collision line stops walking into the factory compound.
 for(const [west,east,advert] of [[-8.35,mid-3.79,false],[mid+3.79,9.87,true]]){
  const v=2.28,spacing=(east-west)/11;
  for(const y of [.36,.55,1.18])box('#7d8786',(east+west)/2,y,v,east-west,.045,.052);
  for(let i=0;i<=11;i++){
   const x=west+spacing*i;box('#a4aeaa',x,1.01,v,.051,1.46,.062);
   if(i===11)continue;
   const nx=x+spacing;
   for(const [a,b] of [[.43,1.27],[1.27,.43]])frame(vec(x,a,v-.046),vec(nx,b,v-.046),.037,.04,'#b7bdb7');
   const points=[vec(x,1.69,v),vec(x+.03,1.87,v),vec(x+spacing*.5,1.92,v),vec(nx-.03,1.87,v),vec(nx,1.69,v)];
   for(let j=1;j<points.length;j++)frame(points[j-1],points[j],.042,.045,'#b9bdb5');
   if(i%2===0)box('#424948',x,.267,v,.18,.19,.20);
  }
  if(advert){
   const backing=new T.Mesh(new T.BoxGeometry(east-west-.42,1.02,.076),new T.MeshStandardMaterial({color:'#5b5e55',roughness:.68}));
   backing.position.set((east+west)/2,.976,v-.106);backing.userData.hasDetailedCollider=true;root.add(backing);
   guanyunPanel(root,'平遥牛肉 中国冠云',(east+west)/2,.976,v-.151,east-west-.47,.93,640,96,(c,w,h)=>{
    c.fillStyle='#624044';c.fillRect(0,0,w,h);c.fillStyle='#6d829a';c.fillRect(0,h*.12,w,h*.17);c.fillStyle='#d8cc9d';c.font='bold 50px "Microsoft YaHei",sans-serif';c.fillText('平遥牛肉  中国冠云',w/2,h*.57,w*.93);
   });
  }
  solid(advert?'东北广告道闸':'西南伸缩门',(west+east)/2,v,east-west,.28,1.95);
 }
 // Each picture exposes the two dark openings behind a different outer
 // jamb. The west lodge has a deeper projecting roof over the barrier.
 for(const [id,x,lf,lb,width,top,over] of [
  ['西南门房',-6.59,4.34,6.02,3.49,3.67,.67],['东北门房',8.11,4.17,6.08,3.32,3.69,.31]
 ]){
  const d=lb-lf;box('#d5d1c2',x,(top+base)/2,(lf+lb)/2,width,top-base,d);solid(id,x,(lf+lb)/2,width,d,top+.18);
  box('#ada99b',x,top+.09,(lf+lb-over)/2,width+.24,.18,d+over+.20);
  for(const u of [x-.75,x+.59]){
   box('#4d5351',u,1.52,lf-.048,.91,2.48,.061);batch.window('#6e8082',u,1.56,lf-.085,.77,2.20,.038);
   box('#4d5351',u,2.39,lf-.115,.85,.042,.050);
  }
 }
 // Lower two-storey, oblique pale industrial block behind the entrance. Its
 // front edge and returned end can both be followed in the overhead images.
 const bu=7.35,bv=16.5,bw=38.4,bd=12.4,ba=-.342,bc=Math.cos(ba),bs=Math.sin(ba);
 const office=(x,z)=>[bu+x*bc+z*bs,bv-x*bs+z*bc];
 function officeBox(color,x,y,z,w,h,d,glass=false){const [u,v]=office(x,z);(glass?batch.window:box)(color,u,y,v,w,h,d,ba);}
 officeBox('#b7ad8d',bw/2,2.78,bd/2,bw,5.22,bd);officeBox('#a9a083',bw/2,5.49,bd/2,bw+.17,.19,bd+.18);
 const om=office(bw/2,bd/2);solid('院内斜向双层厂房',...om,bw,bd,5.65,ba);
 officeBox('#98735d',bw/2,5.12,-.044,bw,.37,.075);
 for(let i=0;i<11;i++){const u=1.67+3.45*i;
  officeBox('#897f63',u,3.67,-.066,1.20,1.45,.076);officeBox('#889995',u,3.71,-.118,1.04,1.29,.052,true);
  officeBox('#b5ae8c',u,3.77,-.157,.045,1.27,.045);
  if(i%2===0)officeBox('#d2c6a0',u-1.36,2.82,-.085,.12,5.19,.14);
 }
 for(const [x,z,xx,zz] of [[0,0,bw,0],[0,0,0,bd]]){
  const a=office(x,z),b=office(xx,zz);pipe([vec(a[0],5.54,a[1]),vec(b[0],5.54,b[1])],.044);
 }
 for(const x of [0,bw]){const a=office(x,0);pipe([vec(a[0],.20,a[1]),vec(a[0],5.55,a[1])],.034);}
 // Red lantern display visible outside the NE wing in the oblique exposure.
 const da=vec(16.32,0,2.65),db=vec(24.06,0,-5.03),dv=db.clone().sub(da),dw=dv.length(),ang=-Math.atan2(dv.z,dv.x);
 const dc=da.clone().add(db).multiplyScalar(.5),back=vec(Math.sin(ang),0,Math.cos(ang));
 box('#89775e',dc.x+back.x*.30,2.82,dc.z+back.z*.30,dw,5.33,.60,ang);
 solid('东北灯笼展示墙',dc.x+back.x*.30,dc.z+back.z*.30,dw,.60,5.51,ang);
 for(let i=0;i<18;i++)for(let j=0;j<6;j++){
  const p=da.clone().addScaledVector(dv,(i+.55)/18).addScaledVector(back,-.032);
  batch.part('lantern','#bd4737',p.x,.66+j*.78,p.z,.27,.38,.18,ang);
 }
 pipe([vec(da.x,5.50,da.z),vec(db.x,5.50,db.z)],.041);
 if(pipes.length){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pipes,3));g.computeVertexNormals();
  const rim=new T.Mesh(g,light);rim.name='两翼、门石及檐口暖白灯带';root.add(rim);
 }
 const fixtures=[-6.59,8.11].map(u=>{
  const [x,z]=guanyunGateWorld(u,-.7);
  return new T.Vector3(x,3.55,z);
 });
 const grouped=batch.finish();
 const warmSurfaces=new Set([paving.material,inner.material,ink,sign.material]);
 for(const mesh of grouped.children){
  const material=mesh.material;
  if(mesh.geometry.type==='BoxGeometry'&&material.userData.windowBrightness===undefined)warmSurfaces.add(material);
  if(material.userData.windowBrightness===1.5){
   material.emissive.set('#ff2416');
   material.userData.windowBrightness=1.05;
   mesh.name='东北展示墙 · 红灯笼';
  }
 }
 for(const surface of root.children){
  if(surface.name.startsWith('消防车道')||surface.name==='平遥牛肉 中国冠云')warmSurfaces.add(surface.material);
 }
 for(const material of warmSurfaces)addApronNightWash(material,fixtures);
 root.userData.heightRecords=records;return root;
}
