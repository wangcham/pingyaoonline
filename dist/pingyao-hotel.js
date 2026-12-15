import * as T from 'three';
import {shunchengBuildings} from './shuncheng-buildings-data.js';
import {createUrbanBatch} from './urban-batch.js';
import {createCommerceMaterials} from './local-commerce-materials.js';

export const courtyardHotel={
 id:'B0FFIYS0T7',name:'平遥饭店',host:'shuncheng-north-4-17',gcj:[112.172107,37.200150],
 address:'顺城路154号又见平遥园区内3号楼',estimated:true
};
// GCJ-02 lies inside the traced six-sided roof. Replace just the west edge.
const host=shunchengBuildings.find(p=>p.id===courtyardHotel.host);
const a=host.ring[0],b=host.ring.at(-1);
const span=Math.hypot(b[0]-a[0],b[1]-a[1]);
const yaw=-Math.atan2(b[1]-a[1],b[0]-a[0]),c=Math.cos(yaw),s=Math.sin(yaw);
const ox=(a[0]+b[0])/2,oz=(a[1]+b[1])/2;
export const courtyardHotelGround=(x,z)=>[ox+c*x+s*z,oz-s*x+c*z];
// Keep the traced footprint for vehicles. Only the walker's ground floor has
// a recessed opening. The full-height wings and guest rooms stay closed.
export const courtyardHotelLobby=[
 [-1.56,1.1],[1.56,1.1],[1.56,-.56],[9.28,-.56],[9.28,-15.18],
 [-9.28,-15.18],[-9.28,-.56],[-1.56,-.56]
].map(p=>courtyardHotelGround(...p));
export const courtyardHotelStops=[
 ["饭店沿街全貌",[0.1,4.9,30.1],[0,4.8,0.4]],
 ["三跨门廊",[0.13,2.09,16.8],[0,4.15,0.5]],
 ["北端立面",[-18.57,2.12,12.18],[-9.7,4.25,0.35]],
 ["檐顶题字",[5.82,7.62,16.92],[0,10.68,-0.03]],
 ["喷泉石沿",[-3.32,1.75,13.21],[0,1.08,9.61]],
 ["花圃与柱灯",[6.24,2.11,11.62],[3.48,1.82,6.73]],
 ["南侧回望",[17.18,2.12,9.97],[1.2,2.36,2.4]],
 ["灯笼门扇",[-2.85,2.09,5.37],[0.18,2.66,-0.55]],
 ["饭店夜景",[0.16,2.58,23.03],[0,4.7,-0.38]],
 ["厅门向内",[0.27,1.96,1.86],[0,2.34,-10.3]],
 ["大堂中轴",[0.04,1.96,-2.84],[0,2.28,-12.38]],
 ["木案与花器",[-2.15,1.93,-5.46],[0,1.41,-7.79]],
 ["吊灯与格顶",[1.29,2.22,-4.68],[0,3.62,-9.8]],
 ["木格服务台",[-2.67,1.92,-4.06],[-7.22,1.55,-7.11]],
 ["隔扇与壁饰",[1.76,1.9,-10.35],[0,1.99,-15.08]],
 ["大堂东望",[-4.04,2.09,-10.61],[0.82,1.92,-9.18]],
 ["南侧休息区",[3.26,1.94,-9.97],[7.34,1.44,-6.09]],
 ["门厅望街",[0.14,1.85,-4.38],[0.05,2.11,8.17]],
 ["堂内晚灯",[-2.84,2.18,-3.59],[1.34,2.52,-9.8]],
 ["园区三号楼俯瞰",[-19.9,35.1,35.2],[2.91,0,-10.43]]
].map(([title,eye,target],i)=>{
 const place=([x,h,z])=>{const [u,v]=courtyardHotelGround(x,z);return [u,h,v];};
 return {name:courtyardHotel.name+' · '+title,id:'courtyard-hotel-'+i,keywords:'平遥饭店 又见平遥园区 三号楼 大堂 顺城路 '+title,
  address:courtyardHotel.address+' · 参考高德实拍，入口朝向及室内陈设为估绘',eye:place(eye),target:place(target)};
});

const bronze='#62412b',iron='#392e25',brass='#c09452',cream='#e1d1ad',oak='#613726';
function hotelFacade(root,batch,skin,light){
 const {box,part}=batch;
 const brick=(...args)=>skin.box('brick','#bcad95',...args);
 const stone=(...args)=>skin.box('stone','#c3b7a3',...args);
 brick(0,7.16,-.164,span,5.44,.4);
 for(const d of [-1,1]){
  brick(d*(span/4+4.53),2.2,-.164,span/2-9.06,4.5,.4);
  stone(d*15.65,.429,.07,13.1,.77,.25);
  for(const x of [10.18,20.83,21.64]){
   brick(d*x,5,.123,.71,10,.408);
   stone(d*x,9.86,.212,.93,.27,.494);
  }
  // Twin lamps and iron brackets on the plain brick wings.
  for(const x of [13.52,18.31]){
   const u=d*x;
   box(iron,u,2.27,.873,.16,4.36,.179);
   box(bronze,u,.411,.873,.424,.646,.398);
   for(const j of [-1,1]){
    part('box',iron,u+j*.359,3.836,.873,.908,.087,.098,0,0,j*.637);
    box(iron,u+j*.698,4.168,.873,.12,.42,.13);
    part('shade',cream,u+j*.698,4.484,.873,.345,.425,.344);
    box(iron,u+j*.698,4.738,.873,.507,.089,.51);
   }
  }
  for(let j=0;j<9;j++){
   const u=d*(10.91+.994*j);
   box(bronze,u,.844,.214,.208,.107,.182);
   light(u,.918,.214,.14,.039,.105);
  }
  box('#6c6254',d*15.46,9.527,.135,10.57,.146,.226);
  for(let i=0;i<18;i++)box('#887560',d*(10.86+i*.533),9.139,.079,.244,.323,.193);
  for(const z of [.18,2.802]){
   box(iron,d*10.13,1.17,z,.75,1.92,.784);
   box(brass,d*10.13,1.95,z,.85,.14,.836);
  }
  // Pair of muntined side windows and the central double doors.
  box(bronze,d*5.42,2.249,-.163,7.52,4.54,.43);
  for(let i=0;i<6;i++){
   const x=d*(2.407+i*1.192);
   batch.window('#5c5341',x,2.486,.078,1.092,3.31,.102);
   for(const y of [1.33,3.19,3.66])box(cream,x,y,.168,1.096,.062,.086);
   box(cream,x,2.491,.17,.045,3.384,.085);
   box(cream,x,.639,.146,1.109,.216,.16);
  }
  box(iron,d*1.72,2.149,-.117,.22,4.268,.69);
  box(brass,d*1.69,1.727,.261,.086,.826,.122);
  box(oak,d*1.87,1.73,-.816,.108,3.162,1.36,.28*d);
  box(brass,d*1.848,1.59,-1.411,.147,.603,.071);
 }
 box(oak,0,3.883,-.056,3.637,1.25,.567);
 for(let j=-5;j<=5;j++)light(j*.285,3.84,.241,.189,.821,.072);
 // Three bays under a deep portico with stone piers and shallow iron arches.
 for(const x of [-10.08,-3.36,3.36,10.08]){
  brick(x,2.37,2.658,.843,4.713,.885);
  for(const y of [.376,4.32])stone(x,y,2.658,1.059,.382,1.123);
  box(iron,x,4.614,2.658,1.194,.176,1.184);
  light(x,3.68,3.145,.236,.579,.151);
 }
 for(const x of [-6.72,0,6.72]){
  for(let i=0;i<18;i++){
   const u=(i+.5)/18*Math.PI;
   part('box',bronze,x+2.988*Math.cos(u),3.464+.839*Math.sin(u),3.029,
    Math.hypot(2.988*Math.sin(u),.839*Math.cos(u))*.184,.102,.099,0,0,Math.atan2(-.839*Math.cos(u),2.988*Math.sin(u)));
  }
  for(let i=-2;i<=2;i++)light(x+i*1.133,4.449,1.468,.153,.09,2.281);
  for(const dx of [-1.965,1.965]){
   const u=x+dx;
   box(iron,u,4.102,1.724,.043,1.048,.043);
   part('globe','#cb3724',u,3.24,1.724,.585,.836,.585);
   for(const y of [2.89,3.604])box(brass,u,y,1.724,.297,.088,.296);
   box('#b22e20',u,2.72,1.724,.068,.342,.074);
  }
  for(const y of [6.617,8.507]){
   box('#5b493d',x,y,.116,5.934,1.686,.264);
   for(let i=-3;i<=3;i++){
    const u=x+i*.815;
    batch.window('#4c5355',u,y,.282,.696,1.487,.112);
    box(cream,u,y+.309,.356,.695,.054,.049);
    box('#b19268',u,y,.357,.039,1.49,.041);
   }
  }
  stone(x,7.56,.15,6.14,.178,.448);
 }
 stone(0,4.921,1.57,22.72,.567,3.527);
 box(bronze,0,4.691,3.364,22.51,.224,.113);
 light(0,4.579,3.318,22.42,.044,.125);
 for(let i=-31;i<=31;i++)part('box','#ae9c80',i*.344,5.421,3.041,.345,.344,.16,0,0,Math.PI/4);
 stone(0,5.701,3.041,21.93,.146,.396);
 stone(0,9.949,.102,22.62,.24,1.12);
 for(const side of [-1,1]){
  for(const x of [3.36,10.08])brick(x*side,7.58,.123,.514,4.53,.594);
  for(let j=0;j<7;j++)light(7.68*side,10.253+j*.174,.067,4.861,.073,.121);
  for(const x of [4.17,5.123,10.22])box(iron,x*side,10.794,.14,.168,1.623,.257);
  part('box',brass,4.648*side,10.779,.211,.66,.66,.082,0,0,Math.PI/4);
 }
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=224;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#353a3a';ctx.fillRect(0,0,1024,224);
 ctx.strokeStyle='#bc995f';ctx.lineWidth=5;ctx.strokeRect(12,12,1000,200);
 ctx.font='bold 164px KaiTi, serif';ctx.textAlign='center';ctx.fillStyle='#ffe2a5';
 ctx.fillText('平 遥 饭 店',512,163,944);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const sign=new T.Mesh(new T.PlaneGeometry(8.12,1.771),new T.MeshStandardMaterial({map,emissiveMap:map,emissive:'#ffd997',emissiveIntensity:0}));
 sign.name='平遥饭店楼顶横匾';sign.position.set(0,10.856,.319);root.add(sign);
 box(iron,0,10.849,.114,8.236,1.863,.367);
 return sign;
}

function hotelHall(batch,skin,light){
 const {box,part}=batch;
 const walnut='#432c21',marble='#50473d';
 box(walnut,0,2.23,-15.454,18.87,4.54,.429);
 box('#493627',0,4.461,-7.78,18.97,.205,15.396);
 skin.box('stone','#8a7864',0,.113,-7.64,18.97,.172,15.61);
 for(let i=-5;i<=5;i++)for(let j=0;j<9;j++){
  const x=1.652*i,z=-.866-j*1.67;
  box((i+j)%2?'#85715b':'#70604e',x,.201,z,1.633,.014,1.65);
  if(Math.abs(i)<3)part('box',marble,x,.211,z,.72,.009,.72,Math.PI/4);
 }
 for(const side of [-1,1]){
  box(walnut,side*9.407,2.258,-7.75,.251,4.514,15.408);
  box(brass,side*3.87,.218,-7.61,.079,.014,15.13);
  for(let i=0;i<10;i++){
   const z=-.87-i*1.506;
   box('#77533c',side*9.22,2.25,z,.16,3.89,1.437);
   for(let k=0;k<5;k++)box(walnut,side*9.09,2.49,z-.54+k*.265,.146,3.084,.086);
   box(brass,side*8.997,3.175,z,.08,.051,1.31);
  }
  for(const z of [-4.44,-11.84]){
   const x=side*5.437;
   skin.box('stone',marble,x,2.278,z,.919,4.459,.928);
   for(const y of [.412,4.078]){
    box(iron,x,y,z,1.157,.396,1.169);
    box(brass,x,y+.197,z,1.163,.046,1.189);
   }
   for(const dx of [-.419,.419])box(brass,x+dx,2.298,z,.051,3.573,.96);
  }
  // Brass planters and broad leaves framing the reception hall.
  for(const z of [-3.381,-12.867]){
   const u=side*5.353;
   part('pot',brass,u,.566,z,.687,.721,.687);
   part('stem',iron,u,.907,z,.812,.079,.812);
   for(let i=0;i<17;i++){
    const a=i*2.4,r=.19+i%4*.112;
    part('foliage',['#385e34','#61783a','#536639'][i%3],u+Math.sin(a)*r,1.526+.35*Math.sin(i),z+Math.cos(a)*r,.287,1.12,.274,a,.622);
   }
  }
  for(let k=0;k<6;k++){
   const x=side*(3.45+k*.381);
   light(x,2.175,-15.193,.161,3.239,.132);
   for(let j=0;j<8;j++)box(bronze,x,1.014+j*.39,-15.103,.176,.089,.042);
  }
  for(let k=0;k<4;k++)box(brass,side*(2.543+k*.121),2.26,-15.124,.06,3.343,.211);
  box(brass,side*2.447,2.26,-15.087,.117,3.464,.251);
  box(walnut,side*3.77,4.048,-7.818,.492,.556,15.04);
  light(side*3.591,3.791,-7.828,.125,.12,15.11);
  light(side*7.234,4.273,-7.818,.149,.127,14.654);
  for(let i=0;i<10;i++)light(side*4.708,4.309,-.963-i*1.501,.133,.092,.131);
 }
 for(let i=-2;i<=2;i++)box(bronze,i*1.477,4.247,-7.827,.128,.278,15.091);
 for(let j=0;j<10;j++)box(walnut,0,4.153,-.671-j*1.573,7.275,.259,.124);
 // A pair of six-arm chandeliers over the central walkway.
 for(const z of [-7.797,-12.893]){
  part('stem',brass,0,3.649,z,.106,1.462,.106);
  part('globe','#c09349',0,3.103,z,.441,.637,.441);
  for(let k=0;k<6;k++){
   const t=k*Math.PI/3,x=Math.sin(t)*.81,v=Math.cos(t)*.81;
   box(brass,x*.5,3.033,z+v*.5,.052,.061,.848,t);
   part('stem',brass,x,3.166,z+v,.067,.348,.067);
   part('shade','#ffdea1',x,3.417,z+v,.317,.289,.317);
   for(let n=0;n<3;n++)part('globe',cream,x,2.944-n*.107,z+v,.071,.095,.071);
  }
 }
 // Centre table with turned foot, vase and flowering branches.
 const z=-7.797;
 for(const [y,w,h] of [[.307,.965,.186],[.616,.37,.519],[.877,.693,.155],[1.026,2.404,.137],[1.114,2.29,.043]])
  part('round',h<.1?brass:oak,0,y,z,w,h,w);
 part('globe',cream,0,1.382,z,.379,.511,.379);
 part('stem',brass,0,1.619,z,.198,.171,.198);
 for(let i=0;i<14;i++){
  const a=i*2.4,r=.214+i%3*.11,y=.471+.147*Math.cos(i);
  part('box','#5b6a38',Math.sin(a)*r/2,1.661+y/2,z+Math.cos(a)*r/2,.021,Math.hypot(r,y),.024,a,Math.atan2(r,y));
  part('globe',i%3?'#d09a47':'#e6d8b1',Math.sin(a)*r,1.675+y,z+Math.cos(a)*r,.139,.164,.189);
 }
 for(let j=0;j<3;j++){
  part('box',j%2?brass:bronze,0,2.317,-15.187+j*.055,2.345-j*.376,2.345-j*.376,.053,0,0,Math.PI/4);
 }
 for(const y of [.74,3.788])box(brass,0,y,-15.077,5.072,.082,.181);
 // The photographed desks are at the edge of the frame. Side furnishings
 // are interpreted to keep a clear route around the centre table.
 box(oak,-7.571,.77,-7.723,1.298,1.124,4.719);
 box('#bda387',-7.528,1.322,-7.739,1.463,.121,4.821);
 for(const y of [.374,1.147])box(brass,-6.903,y,-7.723,.071,.062,4.731);
 for(let i=-9;i<=9;i++)box(bronze,-6.901,.765,-7.731+i*.244,.076,.712,.103);
 for(const v of [-6.496,-8.93]){
  box(iron,-7.601,1.532,v,.117,.29,.151);
  box('#292a24',-7.601,1.776,v,.094,.417,.708);
  box('#aa8752',-7.538,1.764,v,.056,.092,.181);
 }
 for(const v of [-6.319,-9.411]){
  box('#a5805d',8.032,.561,v,.964,.638,2.424);
  box('#90714b',8.441,1.012,v,.31,.891,2.427);
  for(const d of [-1,1])box(oak,8.013,.747,v+d*1.12,1.035,.747,.202);
  for(const d of [-1,0,1])box(cream,7.931,.897,v+d*.636,.749,.166,.613);
  part('round',walnut,6.74,.631,v,1.069,.092,1.069);
  part('stem',brass,6.74,.394,v,.302,.441,.302);
 }
}

function hotelApproach(batch,skin,light){
 const {box,part}=batch;
 skin.box('stone','#96938a',0,.041,11.187,span,.163,22.597);
 skin.box('stone','#b4ab9d',0,.118,2.122,22.819,.13,4.761);
 for(const side of [-1,1]){
  for(const x of [3.43,10.92,18.73])box('#5e594e',side*x,.131,12.692,.19,.015,17.091);
  for(const z of [4.944,14.571,18.114])box('#6b665f',side*11.05,.135,z,22.079,.016,.171);
  for(const v of [6.121,13.489]){
   const x=side*7.672;
   box('#524135',x,.545,v,.771,.912,.772);
   box(brass,x,2.128,v,.378,2.358,.377);
   light(x,2.691,v,.415,1.94,.415);
   for(const d of [-1,1])for(const k of [-1,1])box(bronze,x+d*.216,2.622,v+k*.216,.057,2.087,.056);
   for(let j=0;j<7;j++)box(bronze,x,1.789+j*.315,v,.472,.081,.473);
   box(bronze,x,3.741,v,.591,.156,.591);
  }
  for(const z of [5.83,14.37]){
   skin.box('stone','#797b70',side*16.899,.257,z,7.779,.508,3.658);
   for(let j=-3;j<=3;j++)for(const d of [-1,1]){
    const x=16.91+j*1.026;
    part('foliage',j%2?'#43603d':'#697d41',side*x,.832,z+d*.724,1.684,1.284,1.889);
    part('globe',j%2?'#c28440':'#9c4131',side*x,1.416,z+d*.789,.342,.278,.383);
   }
   for(const d of [-1,1])box(iron,side*(16.748+d*1.14),.367,z+2.548,.137,.485,.563);
   for(let k=-2;k<=2;k++)box(oak,side*16.748,.627,z+2.548+k*.119,2.664,.07,.106);
  }
  const x=side*1.192;
  box('#58574c',x,.306,9.782,.287,.413,7.143);
  box('#a89980',x,.534,9.782,.336,.088,7.196);
  box('#754d39',side*1.84,.266,9.782,.989,.305,7.181);
  for(let j=-8;j<=8;j++){
   const z=9.782+j*.396;
   part('foliage','#597440',side*1.84,.594,z,1.131,.622,.653);
   for(const d of [-1,1])part('globe',(j+d)%3?'#b53c37':'#d79537',side*(1.84+d*.199),.856,z,.246,.208,.261);
  }
  // Fixed parabolic water streams with individual nozzles.
  for(let j=-3;j<=3;j++){
   const z=9.78+j*.976;
   part('stem',brass,side*.901,.541,z,.099,.206,.099);
   const peak=1.245-.092*Math.abs(j);
   for(let i=0;i<14;i++){
    const h=t=>.61+4*peak*t*(1-t)-.129*t,t=i/14,q=(i+1)/14;
    const dx=-side*1.043/14,dy=h(q)-h(t);
    part('jet','#b5d6d2',side*(.901-1.043*(q+t)*.5),(h(q)+h(t))*.5,z,.028,Math.hypot(dx,dy)+.007,.028,0,0,Math.atan2(-dx,dy));
   }
  }
  box('#a59780',0,.352,9.782+side*3.518,2.178,.441,.213);
 }
 box('#518380',0,.327,9.782,2.118,.27,6.942);
}

export function addCourtyardHotel(scene,buildings){
 const same=(p,q)=>p[0]===q[0]&&p[1]===q[1];
 const edge=(p,q)=>(same(a,p)&&same(b,q))||(same(b,p)&&same(a,q));
 if(!buildings.some(m=>m.id===host.id&&m.ring.some((p,i,r)=>edge(p,r[(i+1)%r.length]))))return null;
 const root=new T.Group();root.name='又见平遥园区三号楼 · 平遥饭店';
 root.position.set(ox,0,oz);root.rotation.y=yaw;scene.add(root);
 const shapes={round:new T.CylinderGeometry(.5,.5,1,24),shade:new T.CylinderGeometry(.331,.5,1,10),
  pot:new T.CylinderGeometry(.5,.34,1,10),lamp:new T.BoxGeometry(),jet:new T.BoxGeometry()};
 const batch=createUrbanBatch(root,{shapes}),skin=createCommerceMaterials(root);
 const light=(...args)=>batch.part('lamp','#ffda93',...args);
 const sign=hotelFacade(root,batch,skin,light);
 hotelApproach(batch,skin,light);hotelHall(batch,skin,light);
 const stone=skin.finish(),items=batch.finish(),lit=[];
 for(const m of items.children){
  // Bake a warm contribution into the lobby furniture. Keep it local to
  // the instances behind the front wall to avoid lighting the entire street.
  if(![shapes.lamp,shapes.shade,shapes.jet].includes(m.geometry)&&!m.material.userData.windowBrightness){
   m.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying float lobbyGlow;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n lobbyGlow = smoothstep(0.15,1.75,-instanceMatrix[3].z);');
    shader.fragmentShader='varying float lobbyGlow;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
     '#include <emissivemap_fragment>\n totalEmissiveRadiance += lobbyGlow * diffuseColor.rgb * vec3(0.59,0.41,0.24);');
   };
  }
  if(m.geometry===shapes.shade||m.geometry===shapes.lamp||m.geometry===shapes.jet){
   m.material.emissive.set(m.geometry===shapes.jet?'#79a5ac':'#ffbc63');lit.push(m.material);
  }
 }
 function setNight(night){
  for(const mat of lit)mat.emissiveIntensity=night?1.03:.39;
  sign.material.emissiveIntensity=night?1.42:.15;
 }
 setNight(false);
 let disposed=false;
 return {root,setNight,replace:(id,p,q)=>id===host.id&&edge(p,q),dispose(){
  if(disposed)return;disposed=true;stone.dispose();root.removeFromParent();
  root.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.map?.dispose();m.material.dispose();m.dispose?.();}});
  root.clear();
 }};
}
