import * as T from 'three';

// The roundabout and close-up photographs show the same two-sided screen.
// Signs are a snapshot of that elevation, not assertions of current tenancy.
function cornerPanels(){
 const positions=[],uv=[],indices=[];
 function add(east,x,y,z,w,h,left,bottom,right,top){
  const first=positions.length/3;
  for(const [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   positions.push(x+(east?0:dx*w/2),y+dy*h/2,z-(east?dx*w/2:0));
   uv.push(dx<0?left:right,dy<0?bottom:top);
  }
  indices.push(first,first+1,first+2,first,first+2,first+3);
 }
 function geometry(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();return g;
 }
 return {add,geometry};
}

function redScreen(root,x,y,z){
 // Open fretwork with shadows on a dark backing. One repeat spans two
 // interlocking crosses. Keep both faces on one mesh, including the corner.
 const tile=document.createElement('canvas');tile.width=tile.height=256;
 const ctx=tile.getContext('2d');
 for(let u=0;u<=256;u+=128)for(let v=0;v<=256;v+=128){
  const line=(a,b,w,h)=>{
   ctx.fillStyle='#733039';ctx.fillRect(u+a-2,v+b+2,w+2,h);
   ctx.fillStyle='#b84c55';ctx.fillRect(u+a,v+b,w,h);
   ctx.fillStyle='#da7774';ctx.fillRect(u+a,v+b,w,1.4);
  };
  line(-4,-36,8,72);line(-36,-4,72,8);
  line(-36,28,72,8);line(28,-36,8,72);
  line(60,-68,8,136);line(-68,60,136,8);
  line(-36,-36,8,34);line(-36,-36,34,8);
  line(-4,32,8,32);line(32,-4,32,8);
 }
 const map=new T.CanvasTexture(tile);map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
 map.colorSpace=T.SRGBColorSpace;
 const panels=cornerPanels();
 panels.add(true,x,y,z-7,14,8,0,0,14,8);
 panels.add(false,x-9,y,z,18,8,0,0,18,8);
 const mat=new T.MeshStandardMaterial({map,roughness:.69,metalness:.08,alphaTest:.29,
  emissive:'#ff9874',emissiveMap:map,emissiveIntensity:.14,side:T.DoubleSide});
 mat.addEventListener('dispose',()=>map.dispose());
 const mesh=new T.Mesh(panels.geometry(),mat);mesh.name='田森 · 转角双面红格栅';
 mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
}

function cornerLettering(s,x,y,z){
 // Reuse the site's night-lit sign material and texture lifetime. All the
 // signs including the small vertical lettering share one atlas.
 const mesh=s.sign('',0,0,0,1,1),canvas=mesh.material.map.image;
 canvas.width=1536;canvas.height=1024;
 const ctx=canvas.getContext('2d'),panels=cornerPanels();
 function panel(east,du,h,dv,w,height,a,b,p,q,color){
  panels.add(east,x+du,y+h,z+dv,w,height,(a+2)/1536,1-(b+q-2)/1024,(a+p-2)/1536,1-(b+2)/1024);
  ctx.fillStyle=color;ctx.fillRect(a,b,p,q);
 }
 const text=(content,u,v,size,ink,width)=>{
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=ink;
  ctx.font='bold '+size+'px "Microsoft YaHei",sans-serif';ctx.fillText(content,u,v,width);
 };
 // Original travel poster with a tiled skyline instead of the transient ad.
 panel(true,.255,13.31,-7,11.92,4.878,0,0,1200,490,'#39212c');
 ctx.fillStyle='#ebad68';ctx.beginPath();ctx.arc(954,172,122,0,Math.PI*2);ctx.fill();
 for(let i=0;i<18;i++){
  const x=i*73,h=312+27*Math.sin(i*1.9);
  ctx.fillStyle='#602c26';ctx.fillRect(x,h,74,490-h);
  ctx.fillStyle='#ae5137';ctx.fillRect(x,h,74,10);
  for(let n=0;n<3;n++){
   ctx.fillStyle='#f4a44b';ctx.fillRect(x+n*21+8,h+28,10,24);
  }
 }
 for(let i=0;i<3;i++){
  const y=303-i*82,r=176-i*32;
  ctx.fillStyle='#682625';ctx.fillRect(932-r,y,r*2,85);
  for(let k=-r+10;k<r;k+=26){
   ctx.fillStyle='#f9be5a';ctx.fillRect(932+k,y+16,11,40);
  }
  ctx.fillStyle='#281f27';ctx.beginPath();ctx.moveTo(932-r-47,y+9);
  ctx.lineTo(932-r+48,y-38);ctx.lineTo(932+r-48,y-38);
  ctx.lineTo(932+r+47,y+9);ctx.fill();
  ctx.fillStyle='#ed9947';ctx.fillRect(932-r-47,y+7,r*2+94,6);
 }
 text('晋 商 故 里',360,129,116,'#ffdf9c',630);
 text('平 遥 古 城    ·    P I N G Y A O',364,242,40,'#f3bd7b',550);
 ctx.strokeStyle='#d29654';ctx.lineWidth=5;ctx.strokeRect(15,15,1170,460);
 panel(true,.047,4.56,-7,13.92,1.355,0,504,1392,136,'#e3d9c7');
 text('KOLOGO',720,577,101,'#96846c',707);
 text('KOLOGO',716,572,101,'#fffef5',707);
 ctx.beginPath();ctx.arc(302,571,49,0,Math.PI*2);ctx.fillStyle='#b62037';ctx.fill();
 text('G',302,573,82,'#fff6e3',80);
 panel(true,-1.985,9.83,.715,2.23,7.65,1210,0,168,491,'#e8e3d6');
 ctx.strokeStyle='#922838';ctx.lineWidth=3;ctx.strokeRect(1218,8,152,475);
 [...'冠陶平遥牛肉'].forEach((c,i)=>text(c,1294,60+i*75,62,'#912439',120));
 panel(true,-1.043,1.92,-1.304,.902,3.51,1395,0,139,492,'#eeeada');
 ['弓老师贵金属','金·银永传承'].forEach((line,j)=>[...line].forEach((c,i)=>text(c,1432+j*65,48+78*i,55,'#956728',60)));
 panel(true,-.958,2.59,-3.314,1.033,1.033,0,656,176,176,'#ec531e');
 text('mi',87,748,100,'#ffffff',153);
 panel(true,-.335,6.744,-3.314,1.36,1.41,192,656,184,189,'#f1eee7');
 ctx.fillStyle='#b41d2e';for(const u of [202,348])ctx.fillRect(u,661,17,179);
 text('KFC',285,753,59,'#241f25',116);
 panel(false,-6.38,4.567,-.06,9.56,1.302,395,656,982,137,'#e3d9c7');
 text('弓 老 师 贵 金 属',886,729,82,'#876434',882);
 panel(false,-4.34,14.11,.105,6.5,1.21,395,847,834,158,'#762f3b');
 text('田 森 汇',810,928,110,'#e2d49c',736);
 mesh.geometry.dispose();mesh.geometry=panels.geometry();mesh.name='田森 · 转角招牌与灯箱';
 mesh.material.map.anisotropy=4;mesh.material.map.needsUpdate=true;
}

export function addTiansenCorner(s,south){
 const x=south.u+south.w/2+2.243,y=south.base,z=south.v+south.d/2+1.248;
 const box=(c,u,h,v,w,hh,d)=>s.box(c,x+u,y+h,z+v,w,hh,d);
 const metal='#484140',trim='#bba983',buff='#e1d6c3';
 box('#41282e',-9.054,12.312,-7.058,17.91,8,13.891);
 redScreen(s.root,x,y+12.312,z);
 for(const h of [8.321,16.318]){
  box(metal,-9,h,0,18,.088,.098);
  box(metal,0,h,-7,.098,.088,14);
 }
 box(metal,0,12.32,0,.093,8,.094);
 box('#8d8781',.122,13.276,-7,.223,5.188,12.148);
 for(let i=0;i<7;i++)for(const upper of [true,false]){
  const v=-12.49+i*1.83,h=upper?15.967:10.63;
  box(metal,.591,h,v,.978,.058,.064);
  const a=upper?-.63:.63;
  s.box('#4b4743',x+1.071,y+h,z+v,.127,.235,.419,0,0,a);
  s.box('#e6d7ad',x+1.012,y+h+(upper?-.043:.043),z+v,.038,.196,.386,0,0,a);
 }
 // Upper open gallery, buff tiled piers with thin brick-red bands.
 box('#282528',-9,8.225,-7,18,.163,14);
 for(let i=0;i<67;i++)box('#906349',-1.134,8.099,-.12-i*.207,2.24,.145,.077);
 for(const v of [-.516,-5.012,-9.52,-13.509]){
  box('#d5b27d',-.596,6.7,v,.721,3.16,.718);
  for(let i=0;i<24;i++)box('#957451',-.226,5.254+i*.127,v,.018,.012,.724);
  for(const h of [5.58,7.579])box('#863f34',-.596,h,v,.752,.147,.752);
 }
 // Continue the colonnade around the corner, with a recessed dark shop wall.
 box('#484038',-1.651,6.761,-7,.196,3.041,13.961);
 box('#484038',-9.75,6.761,-.763,16.369,3.041,.086);
 for(let j=0;j<13;j++){
  box('#293737',-1.504,6.712,-.63-j*1.061,.068,2.813,1.009);
  box('#293737',-2.382-j*1.251,6.712,-.677,1.207,2.813,.058);
 }
 for(const u of [-5.14,-9.642,-14.137,-17.592]){
  box('#d5b27d',u,6.723,-.419,.721,2.91,.606);
  for(const h of [5.58,7.579])box('#863f34',u,h,-.356,.752,.147,.651);
 }
 for(const h of [5.458,6.19]){
  box(metal,-.596,h,-7,.057,.058,12.98);
  box(metal,-9.127,h,-.237,17.12,.058,.057);
 }
 for(let i=0;i<64;i++)box(metal,-.596,5.814,-.54-i*.204,.03,.765,.028);
 for(let i=0;i<82;i++)box(metal,-.626-i*.208,5.814,-.237,.03,.765,.028);
 box('#e7ded2',-2.067,9.83,.715,.148,7.79,2.338);
 for(const h of [6.246,10.89,13.347])box(metal,-2.17,h,.21,.13,.11,1.11);
 box(buff,-1.215,4.557,-7,2.47,1.444,14);
 box(buff,-9,4.557,-.639,18,1.444,1.089);
 for(const h of [3.84,5.274]){
  box(trim,.012,h,-7,.124,.08,14);
  box(trim,-9,h,-.09,18,.08,.124);
 }
 // Shallow display window, not a surveyed electronics shop interior.
 box('#495957',-1.593,1.946,-7.281,.11,3.874,12.927);
 box(buff,-1.734,1.958,-13.824,1.219,3.804,.242);
 for(const v of [-4.164,-7.771,-11.335]){
  s.glass('#ece9d6',x-1.372,y+3.642,z+v,.32,.062,2.938);
  box('#9d8063',-1.423,2.953,v,.17,.057,3.123);
  for(let j=0;j<6;j++){
   const col=['#e2d7bf','#aa6d54','#86a2a4','#c2b19f'][j%4];
   box(col,-1.417,3.144,v+1.136-j*.454,.164,.32,.207);
  }
 }
 for(let i=0;i<11;i++){
  const v=-1.792-i*1.19;
  box('#c3c0b5',-1.12,1.961,v,.096,3.759,.073);
  box('#e5ddd0',-1.298,.322,v-.554,.416,.294,1.106);
  if(i===10)continue;
  box('#b9a07d',-1.34,.996,v-.571,.419,.109,1.095);
  box('#7c8e89',-1.527,1.948,v-.554,.056,1.257,.966);
  for(const k of [.244,.705]){
   box('#46403e',-1.221,.632,v-k,.047,.661,.052);
   box('#302d29',-1.244,1.17,v-k,.074,.254,.152);
   box(i%2?'#66949e':'#c8a269',-1.201,1.179,v-k,.016,.201,.119);
  }
 }
 box(buff,-1.392,1.92,-1.304,.668,3.819,.942);
 box('#e7541b',-1.079,2.59,-3.314,.211,1.04,1.04);
 box('#ede7da',-.471,6.74,-3.314,.242,1.433,1.39);
 box('#423931',-.47,7.619,-3.314,.067,.471,.088);
 for(let i=0;i<97;i++)box('#d5c6ac',-1.063,3.777,-.118-i*.143,2.098,.102,.078);
 // South-facing glazed doors set back under the wraparound awning.
 box('#2b393b',-7.832,1.965,-.921,12.078,3.788,.135);
 for(const u of [-7.259,-9.543,-11.827]){
  box('#594636',u,.563,-.633,2.18,.786,.349);
  box('#d2ad70',u,.979,-.617,2.21,.068,.394);
  s.glass('#ffefc5',x+u,y+1.583,z-.627,2.117,.051,.368);
  box('#846b48',u,1.636,-.627,2.206,.064,.399);
  for(const k of [-1,1])box('#ae8859',u+k*1.061,1.276,-.467,.035,.581,.042);
  for(let j=0;j<5;j++){
   const px=u-.836+.414*j;
   box('#8e252b',px,1.054,-.634,.277,.107,.206);
   s.part('stem','#f9d169',x+px,y+1.142,z-.633,.194,.072,.19);
  }
 }
 for(let i=0;i<11;i++){
  const du=-2.124-i*1.142;
  box('#282728',du,1.927,i<4?-.789:-.327,.081,3.804,.173);
  if(i>=4)box('#83958f',du+.051,1.958,-.252,.014,3.645,.023);
 }
 for(const u of [-6.12,-13.544])box('#282728',u,1.927,-.558,.088,3.804,.625);
 for(const h of [.295,3.324,3.719])box('#413934',-9.829,h,-.302,7.51,.083,.106);
 for(const u of [-7.259,-9.543,-11.827]){
  box('#706552',u,2.458,-.812,1.25,.986,.073);
  box('#a84136',u,2.458,-.757,1.127,.863,.068);
  for(let j=-2;j<=2;j++)box('#e0af59',u+j*.168,2.458,-.709,.044,.388-.08*Math.abs(j),.026);
 }
 for(const side of [-1,1]){
  box('#c2a16d',-4.408+side*.124,1.514,-.613,.048,1.24,.069);
  for(const h of [1.009,2.043])box('#987341',-4.408+side*.124,h,-.678,.052,.056,.14);
 }
 cornerLettering(s,x,y,z);
 s.root.userData.corner={x,y,z,door:[x-4.408,z-.79],estimated:true,source:'https://store.is.autonavi.com/showpic/1d12fa83a7c5de6d0000009079940448?type=pic'};
}
