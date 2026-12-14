import * as T from 'three';
import {createUrbanBatch} from './urban-batch.js';

// Keep the three party walls aligned with the returns on the rear lane.
// The corner photo shows the noodle shop's door left of the warming cabinet.
// The burger shop's exact bay is inferred. Do not assign a POI to the lease.
export const eastEndBays=[
 {l:28.4,r:31.84,door:30.12,depth:8.31,id:'B0MUSDAGWC',name:'牛约堡',kind:'burger'},
 {l:31.84,r:35.286,depth:2.15,kind:'lease'},
 {l:35.286,r:38.756,door:36.465,depth:9.33,id:'B0MRDD9A2A',name:'肉大大砂锅油泼面',kind:'earthen'}
];
export function eastEndOpenings(face,world){
 return eastEndBays.filter(b=>b.id).map(({l,r,door,depth})=>[
  [door-.634,.315],[door+.634,.315],[door+.634,-.781],[r-.254,-.781],
  [r-.254,-depth+2.433],[l+.254,-depth+2.433],[l+.254,-.781],[door-.634,-.781]
 ].map(([x,z])=>world(x,face+z)));
}

function signs(root){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const c=canvas.getContext('2d'),pos=[],uv=[],tiles=[];
 c.textAlign='center';c.textBaseline='middle';
 const white='#fff8ea',ink='#302c30',orange='#ed702c',brown='#5b3026',red='#bc3323',yellow='#f6d476';
 function rect(tone,x,y,w,h){c.fillStyle=tone;c.fillRect(x,y,w,h);}
 function tile(x,y,w,h,bg){tiles.push([x,y,w,h]);rect(bg,x,y,w,h);}
 function text(s,x,y,size,w,tone,font='"Microsoft YaHei",sans-serif'){
  c.fillStyle=tone;c.font='bold '+size+'px '+font;c.fillText(s,x,y,w);
 }
 function circle(tone,x,y,r){
  c.fillStyle=tone;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
 }
 function bun(x,y,r){
  circle('#e6a745',x,y,r*.83);rect(brown,x-r,y-3,2*r,r*.32);
  rect('#76a341',x-r*.94,y-9,r*1.88,9);rect(yellow,x-r*.93,y+11,r*1.86,8);
  rect('#d68732',x-r*.84,y+18,r*1.68,r*.27);
  for(let j=-2;j<=2;j++)circle(white,x+j*r*.253,y-r*.537+j*j*.041*r,2);
 }
 tile(0,0,1024,208,'#302f38');
 rect(orange,0,183,1024,25);bun(130,102,84);
 for(const [shift,tone] of [[7,'#16151a'],[0,white]]){
  text('牛约堡',518+shift,99+shift,142,521,tone);
  text('牛肉',878+shift,63+shift,64,163,tone);text('汉堡',878+shift,132+shift,64,163,tone);
 }
 tile(0,208,1024,208,'#f7e4cf');text('肉大大',511,256,64,449,brown,'KaiTi,serif');
 text('砂锅油泼面',508,353,98,865,brown,'KaiTi,serif');
 rect('#ab4b36',641,223,24,39);text('面',653,244,19,21,white);
 // Only the final character from the previous tenant's fascia is legible.
 tile(0,416,1024,192,'#e5c7ad');
 for(let i=0;i<4;i++)rect('#d6ac88',65,462+i*27,614-i*73,11);
 rect('#bc6c50',0,577,1024,31);text('饭',863,507,133,176,'#ba4934');
 for(let i=0;i<4;i++){
  const x=i*256;
  tile(x,608,256,251,i<2?'#56453a':i===2?orange:'#f4cc79');
  c.save();c.translate(0,608);
  if(i<2){
   text(i?'全国':'现点',x+128,48,64,202,white);text(i?'连锁':'现做',x+128,113,63,202,white);
   bun(x+128,195,63);
  }else if(i===2){
   text('牛肉汉堡',x+128,51,43,223,white);circle(white,x+128,152,81);bun(x+128,164,69);
  }else{
   text('砂锅油泼面',x+128,49,41,223,ink);
   circle(brown,x+128,151,89);circle('#d14b23',x+128,151,78);
   for(let j=0;j<35;j++){
    const a=2.4*j,r=64*Math.sqrt(j/35);
    circle([yellow,white,'#74943b'][j%3],x+128+r*Math.cos(a),151+r*Math.sin(a),11);
   }
  }
  c.restore();
 }
 for(const [i,[name,bg,fg]] of [
  ['房屋出租',red,yellow],['欢迎光临',red,white],['保 温 柜','#de9e44',white],['点 单',ink,white],
  ['取 餐',ink,white],['职 中 店',ink,white],['砂锅面',brown,white],['油泼面',brown,white]
 ].entries()){
  const x=256*(i%4),y=859+82*Math.floor(i/4);
  tile(x,y,256,82,bg);text(name,x+128,y+43,49,229,fg);
 }
 function panel(i,x,y,z,w,h,a=0,horizontal=false){
  const [l,t,tw,th]=tiles[i];
  for(const [m,n] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
   if(horizontal)pos.push(x+m*w/2,y,z-n*h/2);
   else pos.push(x+m*w/2*Math.cos(a),y+n*h/2,z-m*w/2*Math.sin(a));
   uv.push((l+tw/2+m*(tw/2-1))/1024,1-(t+th/2-n*(th/2-1))/1024);
  }
 }
 function finish(){
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.computeVertexNormals();
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=6;
  const material=new T.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:'#fff0ce',emissiveIntensity:.09,roughness:.78});
  const mesh=new T.Mesh(geometry,material);mesh.name='职中东巷 · 临街店招与窗贴';mesh.userData.hasDetailedCollider=true;
  root.add(mesh);return material;
 }
 return {panel,finish};
}

export function addEastEnd({root,floor,face}){
 const {panel,finish}=signs(root);
 const batch=createUrbanBatch(root,{shapes:{disc:new T.CylinderGeometry(.5,.5,1,12),
  wheel:new T.TorusGeometry(.209,.044,6,20),pot:new T.CylinderGeometry(.5,.357,1,12)}});
 const part=(kind,tone,x,y,z,...dims)=>batch.part(kind,tone,x,y,face+z,...dims);
 const box=(...args)=>part('box',...args);
 const disc=(tone,x,y,z,w,h,...angles)=>part('disc',tone,x,y,z,w,h,w,...angles);
 const slab=(tone,x,z,...dims)=>floor(tone,x,face+z,...dims);
 const sign=(i,x,y,z,...dims)=>panel(i,x,y,face+z,...dims);
 const dark='#342e2b',black='#262428',orange='#cf5b24',oak='#ba885b',red='#ac3727',
  steel='#acaea9',white='#faf3de',brown='#704335',gold='#eab65f',half=Math.PI/2;
 function plant(x,z){
  part('pot','#6a4b3a',x,.638,z,.438,.471,.438);
  disc('#473328',x,.886,z,.474,.079);
  for(let i=0;i<10;i++){
   const a=2.4*i;
   disc('#75623c',x+.112*Math.sin(a),1.107,z+.116*Math.cos(a),.029,.517,0,.19*Math.cos(a),-.19*Math.sin(a));
   for(let j=0;j<3;j++){
    const radius=.258-j*.064;
    part('foliage',['#627638','#40592b','#83944b'][(i+j)%3],
     x+radius*Math.sin(a),1.207+.159*j+.061*Math.sin(i),z+radius*Math.cos(a),.213,.166,.278,a,.37);
   }
  }
 }
 function scooter(){
  // A single stationary step-through outside the corner shop. Keep the lane
  // and the diagonal walk to the next doorway clear.
  const x=38.522,z=1.627;
  for(const dir of [-1,1]){
   const v=z+dir*.536;
   part('wheel',black,x,.571,v,1,1,1,half);
   disc(steel,x,.571,v,.342,.088,0,0,half);
   disc('#565557',x,.571,v,.191,.113,0,0,half);
   for(const side of [-1,1]){
    box(black,x+side*.076,.758,v,.035,.417,.056,0,dir*.134);
    box('#87867d',x+side*.107,.487,z+.089,.028,.369,.042,0,.36);
   }
   box(red,x,.835,v,.189,.08,.447);
  }
  box('#7c2827',x,.634,z,.348,.168,.784);
  for(const dir of [-1,1]){
   box(steel,x+dir*.207,.913,z+.356,.028,.053,.283);
   box('#e8b060',x+dir*.205,.844,z+.446,.026,.029,.143);
  }
  box('#484743',x,.737,z,.313,.046,.822);
  box(red,x,.873,z+.352,.368,.319,.488);
  box(black,x,1.069,z+.355,.397,.113,.544);
  part('globe','#514d49',x,1.128,z+.372,.396,.114,.545);
  box('#fb974a',x,.974,z+.604,.258,.073,.017);
  box(red,x,.922,z-.357,.377,.571,.136,0,.29);
  disc('#5c5a55',x,1.289,z-.266,.068,.432,0,.265);
  box('#35383a',x,1.491,z-.209,.671,.049,.043);
  box(red,x,1.411,z-.26,.29,.176,.156);
  disc('#fadf9f',x,1.413,z-.347,.122,.049,0,half);
  for(const side of [-1,1]){
   box('#3a3732',x+side*.273,1.496,z-.217,.158,.06,.077);
   box(steel,x+side*.216,1.603,z-.258,.018,.239,.021,0,.144,side*-.413);
   part('globe',black,x+side*.271,1.724,z-.281,.142,.097,.062);
   box(black,x+side*.186,1.142,z-.601,.018,.232,.358);
  }
  for(const dz of [-.768,-.424]){
   for(let k=-3;k<=3;k++)box(black,x+k*.059,1.142,z+dz,.016,.218,.019);
   for(let j=0;j<4;j++)box(black,x,1.064+j*.062,z+dz,.388,.014,.017);
  }
  box('#545654',x,1.038,z-.598,.386,.03,.352);
 }
 function warmingCabinet(){
  const x=38.021;
  box('#a7a7a2',x,1.313,.416,.864,1.787,.577);
  box('#edc466',x,2.166,.428,.902,.183,.604);
  sign(9,x,2.167,.734,.858,.161);
  for(const side of [-1,1]){
   const u=x+side*.21;
   box('#585954',u,1.352,.716,.403,1.393,.042);
   box('#dadad3',u,1.352,.743,.363,1.351,.024);
   for(const t of [-1,1])for(let j=0;j<10;j++)box('#bbbdb9',u,.783+j*.126,.763,.384,.013,.009,0,0,t*.444);
   box('#565753',x+side*.046,1.423,.802,.021,.306,.057);
   for(let j=0;j<3;j++)box('#606261',u,.487+j*.048,.733,.316,.021,.027);
  }
  box('#b8b5a7',37.345,.749,.393,.026,.774,.023,0,0,.128);
  box('#a16f52',37.389,.425,.409,.199,.056,.134);
 }
 function table(x,z,burger,loaded){
  const s=burger?1:-1;
  for(const dir of [-1,1]){
   const b=z+dir*.579;
   for(const dx of [-1,1])box(black,x+dx*.187,.637,b,.033,.438,.28);
   box(burger?orange:oak,x,.876,b,.44,.086,.38);
   box(burger?orange:brown,x,1.032,b+dir*.188,.437,.332,.057);
  }
  box(dark,x,.461,z,.452,.09,.397);
  box(black,x,.825,z,.098,.719,.101);
  box(burger?'#e3c09b':oak,x,1.183,z,.818,.076,.676);
  box('#92673f',x-s*.287,1.292,z-.197,.171,.137,.184);
  box(white,x-s*.287,1.383,z-.197,.089,.081,.013);
  disc(dark,x-s*.263,1.309,z+.165,.106,.166);
  for(let i=-1;i<=1;i++)box(burger?red:oak,x-s*.261+i*.023,1.477,z+.165,.013,.233,.013,0,0,-i*.12);
  if(!loaded)return;
  if(burger){
   box('#904028',x+.046,1.241,z+.056,.511,.033,.413);
   box(white,x+.046,1.262,z+.056,.471,.011,.376);
   for(const [y,tone,r] of [[1.292,gold,.184],[1.327,brown,.178],[1.359,'#78a448',.196],[1.377,red,.166]])
    disc(tone,x,y,z+.101,r,.035);
   part('globe','#e9a44e',x,1.413,z+.101,.186,.083,.189);
   disc(red,x+.208,1.356,z-.035,.104,.178);
   disc(white,x+.208,1.452,z-.035,.121,.015);
   disc(white,x+.202,1.513,z-.035,.013,.127,0,.077);
  }else{
   disc(dark,x,1.256,z,.372,.061);
   part('pot','#704334',x,1.365,z,.332,.168,.332);
   disc('#b62f1d',x,1.448,z,.288,.008);
   for(const dir of [-1,1])box('#572d20',x+dir*.164,1.424,z,.066,.028,.078);
   for(let j=0;j<12;j++){
    const a=j*2.4;
    box(j%3?white:'#7d9a38',x+.072*Math.cos(a),1.462,z+.061*Math.sin(a),.026,.012,.089,a);
   }
   for(const dx of [-.017,.017])box(dark,x+.048+dx,1.476,z,.009,.009,.349,.342);
  }
 }
 function openShop(b){
  const {l,r,depth:d,door}=b,x=(l+r)/2,w=r-l,burger=b.kind==='burger';
  const trim=burger?orange:brown;
  slab('#8c8275',x,-d/2,w-.02,d,.389,.125);
  for(let i=0;i<5;i++)for(let j=0;j<12;j++)slab((i+j)%2?'#ccc2b4':'#d3c7b1',x+(i-2)*w/5,-(j+.5)*d/12,w/5-.009,d/12-.009,.396,.381);
  box(white,x,3.17,-d/2,w,.572,d);
  box(white,x,1.62,-d+.13,w,2.779,.233);
  for(const side of [-1,1]){
   const u=x+side*(w/2-.163);
   box(burger?'#efe6d7':'#d7c19c',u,1.668,-d/2,.142,2.661,d);
   box(trim,u-side*.089,.716,-d/2,.054,.641,d);
   for(let j=0;j<20;j++)box(burger?'#ab4820':'#59382f',u-side*.129,.774,-.128-j*.39,.032,.543,.024);
   box(burger?orange:oak,u-side*.087,2.71,-d/2,.117,.131,d);
   box(dark,u-side*.093,1.065,-d/2,.06,.063,d);
   box(burger?orange:black,u,1.556,.014,.203,2.387,.227);
   box(dark,door+side*.658,1.494,.059,.053,2.229,.086);
   box(steel,door+side*.658,1.465,.623,.043,2.086,.056);
   for(const y of [.442,2.483])box(dark,door+side*.658,y,.301,.053,.061,.684);
   box('#847f75',door+side*.603,1.517,.514,.029,.504,.034);
   // Light mesh drapes gathered at the sides so the central strip is passable.
   for(let k=0;k<4;k++)box(k%2?'#9e9990':'#c1bfaf',door+side*(.638+.044*k),1.447,-.126-.021*(k%2),.046,2.051,.036);
   for(let j=0;j<4;j++){
    const v=-1.077-j*1.746;
    box('#87877f',x+side*.666,2.853,v,.271,.046,.697);
    box('#fff2d4',x+side*.666,2.828,v,.243,.026,.647);
   }
  }
  box(dark,x,2.564,-.023,w-.104,.156,.126);
  box(dark,x,2.691,.038,w,.126,.275);
  box(burger?orange:black,x,3.24,.121,w-.01,.977,.313);
  sign(burger?0:1,x,3.241,.289,w-.019,.962);
  slab('#af9c85',x,.365,w,.927,.411,.304);
  if(burger){
   for(const side of [-1,1]){
    const u=x+side*1.096;
    box('#524539',u,1.482,-.021,.705,2.122,.064);
    sign(side<0?3:4,u,1.632,.019,.686,1.349);
    plant(u,.557);
    for(let j=0;j<2;j++)disc('#ffecb4',x+side*(.42+j*.812),2.722,.163,.097,.054);
   }
   sign(12,x+1.36,2.814,.293,.551,.097);
   slab(red,x,.543,1.088,.62,.423,.405);
   sign(8,x,.429,.545,.976,.359,0,true);
  }else{
   box('#45413b',x+.771,1.455,-.102,1.189,2.057,.073);
   warmingCabinet();scooter();
   // Roof return and the multi-pane window above the last shop.
   box('#9a7252',x,6.817,.193,w+.094,.137,.644);
   for(let j=0;j<19;j++)box('#685447',l+.091+j*.182,6.914,.193,.067,.066,.658);
   for(const dx of [-1.267,-.872,.592,1.135])box(steel,x+dx,5.221,.161,.053,2.286,.062);
   for(let i=0;i<7;i++)box(i%2?'#9faeaa':'#879997',x+.992+i*.074,5.123,.181,.071,1.631,.037);
  }
  const seat=x+(burger?-1:1)*1.017;
  for(let i=0;i<2;i++){
   const z=burger?-2.485-i*1.982:-3.589-i*2.144;
   table(seat,z,burger,i===0);
   const side=burger?-1:1,wall=x+side*(w/2-.271);
   box(dark,wall,1.908,z,.045,.752,.706);
   sign(burger?5:6,wall-side*.029,1.907,z,.669,.711,-side*half);
  }
  // Wall ledge for trays and bagged orders, opposite the two small tables.
  const edge=x+(burger?1:-1)*1.317;
  for(let j=0;j<3;j++){
   const v=-1.977-j*1.391;
   box(oak,edge,1.11,v,.376,.076,1.379);
   box(dark,edge,.724,v,.137,.713,.178);
   for(let k=0;k<4;k++)box(k%2?trim:'#efe5c5',edge,1.166+k*.036,v,.267,.033,.398);
  }
  const counter=-d+1.844;
  for(let i=-2;i<=2;i++)box(trim,x+i*.588,.879,counter,.587,.974,.644);
  box(white,x,1.384,counter,3.054,.085,.723);
  for(const side of [-1,1]){
   sign(side<0?10:11,x+side*.793,.958,counter+.332,.663,.271);
   box('#56504a',x+side*.683,2.244,-d+.287,1.282,.826,.094);
   sign(burger?5:6,x+side*.683,2.263,-d+.348,.69,.72);
   if(!burger)sign(side<0?13:14,x+side*.683,1.691,-d+.308,.739,.212);
   for(const dx of [-.476,.476])for(let j=0;j<6;j++){
    box(white,x+side*.683+dx,2.452-j*.083,-d+.353,.179,.022,.012);
   }
  }
  for(let i=0;i<3;i++){
   const a=x+.309+i*.342;
   if(burger){
    box('#be915d',a,1.59,counter,.273,.331,.191);
    box('#b55b32',a,1.725,counter,.285,.02,.208);
    box(white,a,1.585,counter+.101,.151,.106,.013);
   }else{
    for(let j=0;j<4;j++)part('pot',j%2?white:'#e8d4b0',a,1.496+j*.054,counter,.282,.137,.282);
   }
  }
  box(steel,x,.922,-d+.498,2.936,1.104,.516);
  box('#75695c',x,1.473,-d+.524,2.949,.054,.586);
  for(const dx of [-.268,0,.268]){
   disc(burger?red:steel,x+dx,1.618,-d+.479,.181,.23);
   disc(burger?gold:black,x+dx,1.752,-d+.479,.186,.043);
  }
  box(black,x-.691,1.567,counter,.085,.296,.081);
  box(black,x-.691,1.764,counter,.439,.248,.063);
  box('#466364',x-.691,1.764,counter+.039,.405,.201,.018);
  box(black,x-.237,1.506,counter+.079,.214,.151,.229);
  box(white,x-.237,1.611,counter+.087,.123,.113,.012,0,.289);
  for(const dx of [-.526,.527])for(let j=-3;j<=3;j++)box('#553728',x+dx+j*.082,.665,counter+.331,.024,.379,.026);
  for(let j=0;j<3;j++)box(white,x-.709,1.817-j*.05,counter+.053,.248,.009,.013);
 }
 for(const b of eastEndBays){
  if(b.id){openShop(b);continue;}
  // One closed shop, a partly stripped sign and a paper letting notice.
  const u=(b.l+b.r)/2,w=b.r-b.l;
  box('#d5a67d',u,3.24,.111,w,.966,.305);
  sign(2,u,3.241,.29,w-.017,.95);
  box('#322f2d',u,1.496,-.137,w,2.559,.19);
  for(const side of [-1,1]){
   box('#4b5351',u+side*.827,1.482,-.009,1.581,2.221,.061);
   box(steel,u+side*.108,1.367,.073,.036,.526,.047);
   box(black,u+side*.021,1.517,.046,.049,2.267,.046);
   for(let k=0;k<4;k++)box('#626863',u+side*.827,2.206+k*.082,.031,1.579,.048,.018);
   box('#a59d87',u+side*1.443,.532,.041,.107,.071,.078);
  }
  box('#b88f52',u,1.239,.108,.298,.081,.056);
  box('#755033',u,1.171,.123,.077,.109,.066);
  sign(7,u+.863,1.864,.062,1.174,.451);
  slab('#ad9d86',u,.207,w,.649,.401,.312);
 }
 const material=finish(),meshes=batch.finish();
 meshes.name='职中东巷 · 两处餐馆和招租门脸';
 for(const mesh of meshes.children)mesh.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',
   '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse += diffuseColor.rgb * 0.29;');
 };
 return material;
}
