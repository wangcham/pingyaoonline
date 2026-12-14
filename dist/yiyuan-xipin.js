import * as T from 'three';
import {createUrbanBatch} from './urban-batch.js';

// Coordinates are relative to the threshold. The entrance, counter, tracks
// and island follow the two photographs. Rack spacing and stock are inferred.
export const xipinDepth=9.55;
export function xipinOpening(u,v,world){
 return [[-.72,.36],[.72,.36],[.72,-.77],[1.58,-.77],[1.58,-9.32],
  [-1.58,-9.32],[-1.58,-.77],[-.72,-.77]].map(([x,z])=>world(u+x,v+z));
}

const packs=[
 ['酥梨干','#bf3929'],['蓝莓干','#555797'],['枣夹核桃','#e69b28'],['小米锅巴','#b83d28'],
 ['葵花籽','#28654e'],['山楂片','#dd4a49'],['桃酥','#9a4524'],['麦香饼','#c67f25'],
 ['青梅','#6b993d'],['山西核桃','#862a24'],['花生糖','#dfa42e'],['薄荷糖','#448aa0']
];

// One small texture and a single draw call cover both sides of the island,
// wall displays, till, sale cards and rear poster. No photo textures.
function shopPrint(root,u,v){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const c=canvas.getContext('2d'),tiles=[],pos=[],uv=[];
 c.textAlign='center';c.textBaseline='middle';
 function tile(x,y,w,h,bg){
  tiles.push([x,y,w,h]);c.fillStyle=bg;c.fillRect(x,y,w,h);
 }
 function text(label,x,y,size,ink,width){
  c.fillStyle=ink;c.font='bold '+size+'px "Microsoft YaHei",sans-serif';c.fillText(label,x,y,width);
 }
 packs.forEach(([name,tone],i)=>{
  const x=i%6*128,y=Math.floor(i/6)*176;
  tile(x,y,128,176,tone);
  c.fillStyle='#ffffff51';
  for(const dy of [5,10,163,168])c.fillRect(x+4,y+dy,120,2);
  c.fillRect(x+9,y+15,4,142);
  text('熙 品',x+64,y+32,17,'#fff0c5',92);
  text(name,x+64,y+68,27,'#fff9ed',107);
  c.fillStyle='#f9e1a2';c.beginPath();c.arc(x+64,y+118,34,0,Math.PI*2);c.fill();
   c.fillStyle=['#e9be4a','#3a427d','#9d391e','#cc7724','#5c482b','#b22a22',
   '#bc6d27','#d38a32','#8f9c3a','#984417','#c47434','#538a84'][i];
  for(let j=0;j<(i%3===0?1:6);j++){
   const dx=x+64+Math.sin(j*2.4)*j*4,dy=y+118+Math.cos(j*2.4)*j*4;
   if(i===3||i===7||i===11)c.fillRect(dx-10,dy-10,20,20);
   else{c.beginPath();c.arc(dx,dy,i%3===0?23:10,0,Math.PI*2);c.fill();}
  }
 });
 tile(768,0,256,352,'#c61932');
 text('全 场',896,78,58,'white',225);text('8.8',875,207,139,'white',170);text('折',987,238,35,'white',43);
 text('熙 品 铺 子',896,311,23,'#ffebbf',225);
 tile(0,352,352,672,'#b82f29');
 text('熙品铺子',176,420,55,'#fff3da',312);text('xipin Store',176,477,36,'#ffdaac',298);
 c.fillStyle='#f5cf89';c.beginPath();c.arc(176,674,142,0,Math.PI*2);c.fill();
 for(let j=0;j<10;j++){
  const x=90+j%4*56,y=612+Math.floor(j/4)*60+j%3*10;
  c.fillStyle=j%2?'#a72b23':'#c43929';c.beginPath();c.arc(x,y,31,0,Math.PI*2);c.fill();
  c.fillStyle='#658137';c.fillRect(x-8,y-36,14,13);
 }
 text('一口枣香',176,888,52,'#ffe2b5',300);text('平 遥 好 味 道',176,962,29,'white',313);
 tile(352,352,672,304,'#f9f4eb');
 text('开间零嘴小铺',688,449,69,'#3d3029',595);text('遇见美好食光',688,556,55,'#bf3938',577);
 for(let i=0;i<4;i++){
  const x=352+336*(i%2),y=656+112*Math.floor(i/2);
  tile(x,y,336,112,i%2?'#96512e':'#494136');
  text(['果干蜜饯','糕点饼干','糖果零嘴','坚果炒货'][i],x+168,y+56,51,'#ffebbd',304);
 }
 tile(352,880,336,144,'#263942');text('收银',520,921,35,'#e9eaec',280);text('￥ 0.00',520,976,39,'#edb854',298);
 tile(688,880,336,144,'#f8e99e');text('本周推荐',856,951,54,'#b53522',286);
 function label(index,x,y,z,w,h,a=0){
  const [tx,ty,tw,th]=tiles[index];
  for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
   pos.push(u+x+i*w*.5*Math.cos(a),y+j*h*.5,v+z-i*w*.5*Math.sin(a));
   uv.push((tx+tw*.5+i*(tw*.5-1))/1024,1-(ty+th*.5-j*(th*.5-1))/1024);
  }
 }
 function finish(){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const mat=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:'#fff2da',emissiveIntensity:.32,roughness:.83});
  const obj=new T.Mesh(g,mat);obj.name='熙品铺子 · 海报与零食包装';obj.userData.hasDetailedCollider=true;root.add(obj);
 }
 return {label,finish};
}

function tileFinish(root,u,face){
 // Painted contact shadows keep the cabinets grounded in the low-cost renderer.
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=576;
 const c=canvas.getContext('2d');
 for(let j=0;j<14;j++)for(let i=0;i<6;i++){
  const x=i*42.667,y=j*41.143;
  c.fillStyle=['#dec4a3','#e7ccac','#e3c39c'][(i+5*j)%3];c.fillRect(x,y,42.667,41.143);
  for(let k=0;k<35;k++){
   c.fillStyle=k%2?'#8056330a':'#fffdf718';
   c.fillRect(x+((k+4)*19)%37,y+((i*j+k)*17)%39,5,1);
  }
  c.fillStyle='#92684284';c.fillRect(x,y,42.667,.7);c.fillRect(x,y,.7,41.143);
  c.fillStyle='#fff1de8f';c.fillRect(x,y+.8,42.667,.7);
 }
 for(let i=0;i<32;i++){
  c.fillStyle='#351d1010';
  c.fillRect(0,0,21+i,576);c.fillRect(235-i,0,21+i,576);
  c.fillRect(104-i*.51,149-i*.61,48+i,178+i*1.22);
  c.fillRect(43-i*.52,400-i*.58,44+i,120+i);
  c.fillRect(0,0,256,i);
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const mat=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:'#fff4e0',emissiveIntensity:.28,roughness:.42});
 const mesh=new T.Mesh(new T.PlaneGeometry(4.08,9.52),mat);
 mesh.rotation.x=-Math.PI/2;mesh.position.set(u,.383,face-4.76);mesh.name='熙品铺子 · 暖色地砖';
 mesh.receiveShadow=true;mesh.userData.walkableStairs=true;root.add(mesh);
}

export function addXipinShop({root,shell,floor,u,face,w}){
 const room=createUrbanBatch(root),{label,finish}=shopPrint(root,u,face);
 const box=(tone,x,y,z,...dims)=>room.box(tone,u+x,y,face+z,...dims);
 const slab=(tone,x,z,...dims)=>floor(tone,u+x,face+z,...dims);
 const metal='#443932',oak='#ae7b50',cream='#f3ebdb',white='#fcfaf0',half=Math.PI/2;
 const depth=xipinDepth;
 slab('#bda78d',0,-depth/2,w-.26,depth,.377,.18);
 tileFinish(root,u,face);
 for(const side of [-1,1]){
  box(cream,side*2.013,1.72,-depth/2,.071,2.89,depth);
  box(oak,side*1.952,.458,-depth/2,.065,.148,depth);
 }
 box(cream,0,3.27,-depth/2,w-.17,.43,depth);
 box(cream,0,1.686,-depth+.051,4.16,2.827,.106);
 box('#512c21',-.568,1.732,-9.414,1.586,2.589,.071);
 label(13,-.568,1.732,-9.372,1.537,2.536);
 // Closed stockroom at the far right; keep the doorway out of the walkable cut.
 box(metal,1.114,1.495,-9.401,1.187,2.208,.078);
 box('#635f53',1.114,1.459,-9.353,1.048,2.118,.037);
 box('#cec2a6',.766,1.38,-9.318,.154,.037,.062);

 // Rose-gold doors are folded to the sides to allow walk-in access.
 for(const side of [-1,1]){
  box('#b19b85',side*1.718,1.638,-.09,.674,2.62,.318);
  box('#c2ad96',side*1.718,1.638,.085,.648,2.60,.05);
  for(let j=0;j<5;j++)box('#847565',side*1.718,.753+j*.462,.112,.657,.012,.014);
  for(const x of [.749,1.369])box('#876344',side*x,1.553,-.011,.068,2.435,.111);
  box('#675d50',side*1.053,.463,-.033,.6,.173,.104);
  box('#886247',side*1.052,2.615,-.023,.609,.17,.102);
  for(const y of [.426,2.534])box('#896348',side*.752,y,-.382,.064,.09,.744);
  box('#896348',side*.752,1.498,-.737,.055,2.139,.065);
  box('#c3ab7d',side*.698,1.505,-.681,.053,.465,.052);
  box('#b82f28',side*1.059,1.925,-.016,.526,.726,.036);
  label(side<0?12:13,side*1.059,1.925,.007,.508,.703);
  label(side<0?13:12,side*1.059,1.925,-.038,.508,.703,Math.PI);
  for(const y of [1,1.2,1.4])box('#d7bd76',side*1.054,y,-.043,.393,.039,.029);
 }
 box('#8e6749',0,2.646,-.011,2.763,.163,.11);
 slab('#955d43',0,.272,3.97,.602,.393,.361);
 slab('#b62226',0,-.65,1.399,1.279,.397,.378);
 for(let j=0;j<15;j++)slab('#922120',0,-.104-j*.076,1.374,.012,.4,.39);

 // Glazed display counter, screen, cables, scanner, receipt roll and candy.
 for(const dz of [-.7485,-.2495,.2495,.7485])box(white,-.979,.927,-1.914+dz,.614,1.078,.499);
 box('#9d7457',-.98,.446,-1.914,.638,.108,2.014);
 box('#e5d9c7',-.978,1.472,-1.914,.652,.074,2.048);
 label(14,-.668,1.008,-1.914,1.73,.686,half);
 box('#343330',-.945,1.535,-1.29,.377,.046,.413);
 box('#302e2b',-.953,1.648,-1.29,.056,.219,.089);
 box('#231f23',-.938,1.809,-1.29,.069,.272,.439);
 label(19,-.898,1.809,-1.29,.387,.223,half);
 box('#312f2b',-.877,1.599,-1.77,.242,.182,.206);
 room.part('stem',white,u-.814,1.728,face-1.777,.111,.144,.111,0,half);
 box('#231f24',-.816,1.59,-1.08,.112,.165,.13);
 box('#ab2625',-.756,1.62,-1.08,.012,.02,.094);
 let count=0;
 function product(index,x,y,z,a,width,height,d){
  box(packs[index][1],x,y,z,width,height,d,a);
  const f=d/2+.003;
  label(index,x+f*Math.sin(a),y,z+f*Math.cos(a),width*.97,height*.98,a);count++;
 }
 for(let j=0;j<5;j++)for(let k=0;k<2;k++)product((j+2*k)%6,-.832,1.63+k*.235,-2.067-j*.176,half,.162,.228,.268);

 // Facing racks with alternating shelf cards and timber backboards.
 function rack(x,z,dir,levels,seed){
  const a=dir*half,range=[[0,1,5,8],[3,6,7],[10,11,5],[2,4,9]][seed%4];
  box(oak,x-dir*.156,.492+levels*.156,z,.046,.206+levels*.312,1.18);
  for(const side of [-1,1])box(metal,x,.451+levels*.159,z+side*.589,.368,.148+levels*.318,.029);
  for(let j=0;j<levels;j++){
   const y=.51+j*.312;
   box('#e0ac78',x,y,z,.384,.041,1.168);
   box(metal,x+dir*.19,y,z,.021,.063,1.167);
   for(let k=0;k<6;k++){
    const id=range[(seed+Math.floor(k/3)+j)%range.length],h=.172+(id%5)*.024;
    const dx=x+dir*(.047+.013*Math.sin(k+j+seed)),dz=z+(k-2.5)*.187;
    if(id===4||id===11){
     room.part('stem',packs[id][1],u+dx,y+.126,face+dz,.171,.207,.171);
     room.part('stem',id===4?oak:cream,u+dx,y+.247,face+dz,.155,.032,.155);
     label(id,dx+dir*.087,y+.127,dz,.109,.154,a);count++;
    }else{
     product(id,dx,y+.022+h*.5,dz,a,.169,h,.184);
     if([0,1,2,8].includes(id))box(packs[id][1],dx,y+.031+h,dz,.053,.017,.176);
    }
   }
   for(const dz of [-.287,.287])label(20,x+dir*.205,y,z+dz,.148,.056,a);
  }
  if(levels===6){
   box(metal,x,2.473,z,.396,.321,1.185);
   label(15+seed%4,x+dir*.203,2.473,z,1.152,.297,a);
  }
 }
 for(const side of [-1,1])for(let i=0;i<6;i++)rack(side*1.777,-1.575-i*1.204,-side,6,i+(side+1)*3);
 for(const side of [-1,1])for(let i=0;i<2;i++)rack(side*.169,-5.157-i*1.204,side,4,i+2);
 box(metal,0,.978,-4.401,.733,1.196,.293);
 // Hanging sample strips and two shelf talkers interrupt the regular bays.
 for(const side of [-1,1]){
  box('#cfb28b',side*1.518,1.57,-2.167,.019,1.115,.06);
  for(let i=0;i<6;i++)product((i+6+side)%12,side*1.51,2.02-i*.165,-2.085,0,.139,.169,.048);
  for(const z of [-4.585,-5.774]){
   box(cream,side*.399,1.366,z,.22,.158,.019);
   label(20,side*.399,1.364,z+.014,.21,.109);
  }
 }
 for(let j=0;j<4;j++){
  const y=.476+j*.287;
  box(oak,0,y,-4.252,.746,.036,.285);
  for(let k=0;k<4;k++)product((k+j*2)%12,(k-1.5)*.171,y+.126,-4.196,0,.163,.21,.154);
 }
 for(let k=0;k<3;k++)for(let j=0;j<3;j++)
  product(3+k,(k-1)*.172,1.67+j*.197,-4.443,0,.162,.19,.19);
 for(const x of [-1.148,1.148]){
  box('#8a8680',x,3.018,-4.816,.047,.064,8.726);
  for(let j=0;j<6;j++){
   const z=-.892-j*1.459;
   room.part('stem','#d6cabb',u+x,2.89,face+z,.139,.218,.135,0,.241,Math.sign(x)*-.29);
   room.part('globe','#fff6ce',u+x*.969,2.786,face+z-.025,.126,.05,.125);
  }
 }
 for(const z of [-4.21,-7.815]){
  box('#b7ab9b',0,2.998,z,1.312,.062,.125);
  box('#fff8df',0,2.952,z,1.237,.034,.109);
 }
 finish();
 const furniture=room.finish();furniture.name='熙品铺子 · 收银台与岛架';
 for(const mesh of furniture.children){
  // Under the ceiling, retain the colour of the goods under track lighting.
  mesh.material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',
    '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse += diffuseColor.rgb * 0.34;');
  };
 }
 // The wide shot shows a red pointed marquee, with a free path beneath it.
 const x=u-.39,z=face+5.61;
 for(const a of [-1,1])for(const b of [-1,1]){
  shell.box('#9b9487',x+1.414*a,1.469,z+1.395*b,.056,2.313,.057);
  shell.box('#66635c',x+1.414*a,.393,z+1.395*b,.185,.159,.173);
 }
 for(const a of [-1,1]){
  shell.box('#b32735',x+a*1.489,2.547,z,.046,.261,2.988);
  shell.box('#c03539',x,2.547,z+a*1.489,2.981,.261,.05);
 }
 const canopy=new T.Mesh(new T.ConeGeometry(2.127,1.169,4),new T.MeshStandardMaterial({color:'#c32b38',side:T.DoubleSide}));
 canopy.name='熙品铺子 · 红色尖顶棚';canopy.position.set(x,3.25,z);canopy.rotation.y=Math.PI/4;
 canopy.castShadow=true;root.add(canopy);
 return count;
}
