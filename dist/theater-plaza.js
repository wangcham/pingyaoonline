import * as T from 'three';
import {theaterGround} from './theater-lobby.js';

export const theaterPlazaStops=[
 ["南广场全貌",[1,39,130],[0,0,89]],
 ["票厅前石毯",[3.2,7.84,100.69],[3.2,0.14,92]],
 ["南门出厅",[3.2,1.94,103.47],[3.2,1.6,77]],
 ["西树池",[-28.6,2.27,82.27],[-36,1.32,78]],
 ["木条坐凳",[-30.3,1.68,92.35],[-34,0.86,90]],
 ["西侧步道",[-41.85,1.97,106.66],[-41,1.75,77]],
 ["分类箱",[-33.62,1.73,86.8],[-34.55,0.89,84.1]],
 ["双层花带",[-38.93,2.14,85.34],[-37.18,0.9,89.56]],
 ["西灯柱夜景",[-39.9,2.1,87.6],[-42.58,2.48,83]],
 ["西排检票口",[-23.85,1.98,85.21],[-30,1.65,73.51]],
 ["中央排水带",[8.4,1.85,86.38],[6.74,0.31,83.91]],
 ["东侧门廊",[25.21,1.92,85.57],[27.6,2.04,70.68]],
 ["叠瓦墙",[34.14,1.99,74.58],[37.2,2.91,67.15]],
 ["东侧林荫",[41.34,2.16,72.73],[40,1.56,100]],
 ["晨练场全貌",[25.54,4.34,99.15],[27.53,0.89,92.27]],
 ["健身器与石棋桌",[28.28,1.99,95.47],[26.15,1.22,91.88]],
 ["东花池收边",[32.59,1.82,97.82],[36.37,1.12,102.33]],
 ["售票厅东南角",[43,2.17,108.83],[30.25,2.14,101.94]],
 ["广场照明",[36.95,2.09,97.19],[41.84,2.06,80]],
 ["西望广场",[21.27,2.08,96.36],[-23.6,1.38,88.52]]
].map(([title,eye,target],i)=>{
 const world=([x,y,z])=>{const [u,v]=theaterGround(x,z);return [u,y,v];};
 return {name:'又见平遥 · '+title,id:'theater-plaza-'+i,eye:world(eye),target:world(target),
  keywords:'沙瓦剧场 南广场 又见平遥 树池 晨练 '+title,
  address:'剧场与票厅之间 · 参考园区实拍，铺地、绿植与设施位置为估绘'};
});

// One material and draw per design, including lettering on both sides of bins.
function plazaPanelMaterial(w,h,paint){
 const canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 paint(canvas.getContext('2d'));
 const map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const mat=new T.MeshStandardMaterial({map,roughness:.84,alphaTest:.45});
 return mat;
}
export function createPlazaLanternMaterial(){
 const mat=plazaPanelMaterial(192,1024,plazaLantern);
 mat.emissiveMap=mat.map;mat.emissive.set('#ffdb92');mat.emissiveIntensity=0;
 mat.userData.plazaLantern=1.32;
 return mat;
}
function plazaPanels(root,name,w,h,poses,paint){
 const mat=paint===plazaLantern?createPlazaLanternMaterial():plazaPanelMaterial(w,h,paint);
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(),mat,poses.length),obj=new T.Object3D();
 mesh.name=name;mesh.receiveShadow=true;
 poses.forEach(([x,y,z,width,height,yaw=0,pitch=0],i)=>{
  obj.position.set(x,y,z);obj.scale.set(width,height,1);obj.rotation.set(pitch,yaw,0,'YXZ');
  obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);
 });
 root.add(mesh);
 return mat;
}

// Original floor inlay. Leave the actual stone visible through the joints.
function plazaCarpet(g){
 g.translate(512,512);
 const line=(size,color,width)=>{
  g.strokeStyle=color;g.lineWidth=width;g.strokeRect(-size,-size,2*size,2*size);
 };
 const slate='#525452',copper='#a56644',ivory='#e2d6be';
 line(488,slate,42);line(477,ivory,5);line(450,copper,10);
 for(let i=0;i<4;i++){
  for(let k=-3;k<=3;k++){
   const x=k*110;
   g.fillStyle=slate;g.fillRect(x-47,344,94,86);
   g.strokeStyle=ivory;g.lineWidth=9;
   g.beginPath();g.moveTo(x-47,359);g.lineTo(x+27,359);g.lineTo(x+27,412);
   g.lineTo(x-26,412);g.lineTo(x-26,384);g.lineTo(x+7,384);g.stroke();
  }
  g.fillStyle=copper;g.fillRect(345,345,85,85);g.fillStyle=ivory;g.fillRect(365,365,45,45);
  g.rotate(Math.PI/2);
 }
 line(318,slate,17);line(295,copper,7);
 g.rotate(Math.PI/4);
 line(191,copper,17);line(170,slate,11);line(134,slate,48);
 g.rotate(-Math.PI/4);
 line(73,copper,28);line(50,ivory,9);
}
function plazaLantern(g){
 g.fillStyle='#efdaaa';g.fillRect(0,0,192,1024);g.strokeStyle='#564735';g.lineWidth=10;
 g.strokeRect(5,5,182,1014);
 for(let k=0;k<5;k++){
  const z=112+k*200;
  g.beginPath();g.moveTo(96,z-103);g.lineTo(181,z);g.lineTo(96,z+103);
  g.lineTo(11,z);g.closePath();g.stroke();
  g.strokeRect(65,z-33,62,66);
 }
}
function plazaLabels(g){
 g.textAlign='center';g.font='bold 51px "Microsoft YaHei", sans-serif';
 for(const [x,color,text] of [[0,'#226d96','可回收物'],[282,'#525956','其他垃圾']]){
  g.fillStyle=color;g.fillRect(x,0,230,130);
  g.fillStyle='white';g.fillText(text,x+115,107,212);
  for(const dx of [-1,0,1])g.fillRect(x+108+dx*18,20,13,28);
  g.fillRect(x+82,12,66,5);
 }
}

// The paired plazas share a clear axis. The four door queues, three ticket
// entrances and the 10 × 7 m exercise court belong to their original layers.
export function addTheaterPlaza(root,batch,skin,trees){
 const {box}=batch;
 const lamps=[],labels=[],shrubs=[],evergreens=new Set(),drains=[];
 const bronze='#51493d',steel='#3f4746',cap='#aaa895',base='#817e72';
 skin.box('stone','#a5a297',-1,.06,88.2,99,.12,43.6);
 // Low wall wash, ceramic tile reveals and stepped coping on the ticket wing.
 for(const [edge,side] of [[-20.65,-1],[27.05,1]]){
  box('#695748',edge,.283,123.42,.116,.48,38.06);
  for(let i=0;i<11;i++){
   const x=edge+side*.054,z=106.01+i*3.417;
   box('#453d34',x,2.54,z,.13,4.092,.382);
   for(let j=0;j<14;j++)box('#696154',x+side*.067,.685+j*.281,z,.064,.076,.379);
   box(bronze,x+side*.05,3.47,z,.305,.168,.516);
   skin.box('lamp','#f6dda3',x+side*.141,3.345,z,.171,.128,.357);
  }
  for(let i=0;i<15;i++)box('#966547',edge+side*.019,.71+i*.26,123.4,.047,.026,38.04);
 }
 // The small ochre fixture above the red mark is visible in the entrance photo.
 batch.lampFitting('box',bronze,38.24,4.783,67.521,.086,.117,.635);
 batch.lampFitting('stem','#b57d33',38.24,4.646,67.787,.367,.297,.367);
 batch.part('stem',steel,38.24,4.469,67.787,.394,.081,.394);
 skin.box('lamp','#efd698',38.24,4.414,67.787,.219,.039,.219);
 skin.box('stone','#aba99f',0,.134,89,64,.035,42);
 for(let i=-7;i<=7;i++){
  const x=3.2+i*4.48;
  if(x>31.8)continue;
  box('#737571',x,.154,86.08,.065,.009,36.15);
 }
 for(const z of [74,82.9,87.4,96.6,101.1]){
  box('#747670',0,.156,z,64,.01,.08);
 }
 plazaPanels(root,'南广场回纹石毯',1024,1024,[[3.2,.171,92,9,9,0,-Math.PI/2]],plazaCarpet);
 for(const z of [84,99.5]){
  for(let i=0;i<32;i++)drains.push([-31+2*i,.169,z,1.986,.207,0,-Math.PI/2]);
  for(const dz of [-.17,.17])box('#8a877e',0,.154,z+dz,64,.009,.12);
 }
 plazaPanels(root,'南广场横向排水篦',512,64,drains,g=>{
  g.fillStyle='#454b4a';g.fillRect(0,0,512,64);g.fillStyle='#92978e';
  for(let x=0;x<512;x+=16)g.fillRect(x,0,8,64);
  for(const y of [0,29,58])g.fillRect(0,y,512,6);
 });
 for(const side of [-1,1]){
  for(const z of [78,90,102]){
   const x=side*37;
   trees.tree({x,z,height:5.4,crown:3.5,base:.46});
   skin.box('stone',base,x,.232,z,5.35,.46,5.76);
   box('#655441',x,.47,z,4.84,.072,5.28);
   for(const d of [-1,1]){
    box(cap,x+d*2.53,.509,z,.37,.12,5.88);
    box(cap,x,.509,z+d*2.74,4.69,.12,.4);
    for(let j=-2;j<=2;j++)shrubs.push([x+j*.927,.78+.04*Math.cos(j+z),z+2*d,1.42,.96,1.12]);
    for(let j=-1;j<=1;j++)shrubs.push([x+1.86*d,.87,z+j,1.17,1.13,1.5]);
    for(let j=-2;j<=2;j++){
     const u=x+d*2.167,v=z+j*1.01;
     shrubs.push([u,1.178+.05*Math.cos(j+z),v,.34,.24,.36,(j+z)%3?'#d8af53':'#ad5a41']);
    }
   }
   for(let i=0;i<24;i++){
    const theta=i*2.39996,r=.43+.93*(i/24);
    shrubs.push([x+Math.cos(theta)*r,.606+.084*Math.sin(i),z+Math.sin(theta)*r,.796,.629,.759,i%2?'#728640':'#51683e']);
   }
   const u=x-side*3.35;
   // Benches face the centre, leaving the exercise garden's edge free.
   const benchZ=side===-1&&z===78?82.25:z;
   for(const d of [-1,1]){
    box(steel,u,.35,benchZ+d*.92,.57,.46,.09);
    box(steel,u+side*.255,.718,benchZ+d*.92,.073,.89,.09);
    box(steel,u,.783,benchZ+d*.92,.575,.066,.081);
   }
   for(let j=-2;j<=2;j++)box(j%2?'#956849':'#835537',u+j*.115,.613,benchZ,.105,.076,2.32);
   for(let j=0;j<3;j++)box('#845435',u+side*.27,.901+j*.126,benchZ,.086,.114,2.32);
   // Recessed path lights at the outside edge of each bed.
   box(bronze,side*44,.665,z+2,.256,1.09,.256);
   skin.box('lamp','#ead5a3',side*44,1.301,z+2,.248,.182,.248);
   batch.lampFitting('box',bronze,side*44,1.425,z+2,.325,.072,.325);
  }
  for(const z of [84,96]){
   const x=side*34.58;
   box('#535653',x,.221,z,1.38,.172,.63);
   for(const d of [-1,1]){
    const u=x+.329*d;
    box('#69685d',u,.649,z,.633,.718,.55);
    box('#242b29',u,1.102,z,.548,.19,.38);
    for(let j=-2;j<=2;j++)box(j%2?'#936847':'#815239',u+j*.112,.641,z,.084,.61,.584);
    labels.push([x,.733,z+.299*d,1.194,.301,d===1?0:Math.PI]);
   }
   for(const dx of [-.65,0,.65])box(steel,x+dx,.754,z,.052,1.016,.596);
   box(steel,x,1.257,z,1.45,.107,.69);
   box('#908975',x,1.326,z,1.38,.031,.617);
   // Four faces of each square shaft use the same lattice.
   const p=side*42.6;
   skin.box('stone',base,p,.47,z,.81,.71,.81);
   box(bronze,p,1.187,z,.589,.821,.589);
   box(bronze,p,3.144,z,.58,3.11,.58);
   for(let j=0;j<4;j++){
    const a=Math.PI*j/2;
    lamps.push([p+.297*Math.sin(a),3.137,z+.297*Math.cos(a),.529,3.006,a]);
   }
   for(const y of [.84,1.535,4.727])box(bronze,p,y,z,.723,.117,.723);
  }
  // Narrow evergreen beds leave the middle crosswalk open.
  for(const z of [76.63,89.94,103.37]){
   const x=side*46.4;
   skin.box('stone',base,x,.215,z,2.27,.43,9.12);
   box('#644f3d',x,.441,z,2.06,.047,8.95);
   for(let i=-4;i<=4;i++){
    evergreens.add(shrubs.length);
    shrubs.push([x,.87,z+i*.962,2.47,1.44+.31*Math.sin(z+i),1.68]);
   }
  }
 }
 plazaPanels(root,'南广场垃圾分类铭牌',512,130,labels,plazaLabels);
 const lantern=plazaPanels(root,'南广场格栅灯柱',192,1024,lamps,plazaLantern);
 // Keep the original planting indices for colour and orientation. Only the
 // flower beds participate in leaf fall, including in streamed tiles.
 const crown=new T.IcosahedronGeometry(.5);
 function planting(name,count){
  const mesh=new T.InstancedMesh(crown,new T.MeshStandardMaterial({roughness:1}),count);
  mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;
  root.add(mesh);return mesh;
 }
 const bushes=planting('南广场树池花带',shrubs.length-evergreens.size);
 const hedge=planting('南广场常绿树篱',evergreens.size);
 bushes.userData.seasonFoliage=true;
 const transform=new T.Object3D(),color=new T.Color();
 let hedgeCount=0;
 shrubs.forEach(([x,y,z,w,h,d,tint],i)=>{
  const evergreen=evergreens.has(i),mesh=evergreen?hedge:bushes;
  const slot=evergreen?hedgeCount++:i-hedgeCount;
  transform.position.set(x,y,z);transform.scale.set(w,h,d);
  transform.rotation.y=Math.sin(i*9)*.52;transform.updateMatrix();
  mesh.setMatrixAt(slot,transform.matrix);mesh.setColorAt(slot,color.set(tint??['#5c743c','#66844c','#798b4f','#506635'][i%4]));
 });

 // Rubber edging, tread strips on the air walker and stone chess pieces.
 for(const z of [89.75,96.25])box('#536560',27,.185,z,8.12,.035,.153);
 for(const u of [26.28,27.72]){
  box('#1e4c69',u,.297,91.55,.289,.157,.31);
  box('#ea9a33',u,1.34,91.55,.153,.158,.163);
  box('#343f42',u,1.495,91.55,.2,.087,.095);
  const x=27+(u-27)*.59;
  for(let n=-2;n<=2;n++)box('#394244',x,.461,91.55+n*.078,.337,.018,.033);
 }
 for(const x of [24,25]){
  box('#c8d2cf',x,1.499,91.911,.119,.114,.055);
  box('#384843',x+.29,1.82,91.928,.085,.091,.157);
 }
 for(const s of [-1,1]){
  for(const [j,k] of [[0,4],[2,4],[-2,4],[3,2],[-3,2],[4,1],[0,1],[-2,1]]){
   const x=29.55+j*.086,z=93+s*(k-.5)*.097;
   batch.part('stem',s===1?'#8d3528':'#363b36',x,1.141,z,.079,.032,.079);
   box('#e4c991',x,1.158,z,.038,.008,.011);
  }
 }
 return {setNight(enabled){lantern.emissiveIntensity=enabled?lantern.userData.plazaLantern:0;}};
}
