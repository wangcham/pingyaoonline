import * as T from 'three';
import {createUrbanBatch} from './urban-batch.js';

// Yi De has one doorway. The adjoining supermarket and art supply fronts
// share a name and a continuous sales floor, inferred from the two night views.
export const marketDepth=9.47;
export function isMarketBay(p){return ['shop','market','art'].includes(p.kind);}
export function marketOpening(p,face,world){
 const u=(p.l+p.r)/2;
 const l=p.kind==='art'?p.l-.18:p.l+.28,r=p.kind==='market'?p.r+.18:p.r-.28;
 return [[u-.71,.32],[u+.71,.32],[u+.71,-.89],[r,-.89],[r,-marketDepth+.38],
  [l,-marketDepth+.38],[l,-.89],[u-.71,-.89]].map(([x,z])=>world(x,face+z));
}

const stock=[
 ['矿泉水','#4386b7'],['绿茶','#268359'],['苏打水','#95b74d'],['橙汁','#dc7f25'],
 ['红茶','#b83d2e'],['纯牛奶','#419699'],['汽水','#39735c'],['酸奶','#906295'],
 ['水彩笔','#476f95'],['油画棒','#b24938'],['彩铅','#bc7f23'],['马克笔','#394c69'],
 ['素描','#498a77'],['速写','#966744'],['水粉','#ac4c6d'],['画纸','#736fa4']
];
function marketLabels(root){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const c=canvas.getContext('2d'),pos=[],uv=[],tiles=[];
 const rect=(tone,x,y,w,h)=>{c.fillStyle=tone;c.fillRect(x,y,w,h);};
 const text=(s,x,y,size,tone,w)=>{c.font='bold '+size+'px "Microsoft YaHei",sans-serif';c.fillStyle=tone;c.fillText(s,x,y,w);};
 c.textAlign='center';c.textBaseline='middle';
 const ivory='#fffbe0',red='#ae201b',ink='#333737';
 for(const [i,[s,tone]] of stock.entries()){
  const x=(i%4)*256,y=Math.floor(i/4)*184;
  tiles.push([x,y,256,184]);
  rect(tone,x,y,256,184);
  rect('#ffffff32',x+5,y+5,246,174);
  rect('#fff7db',x+1,y+26,254,84);
  text(s,x+128,y+67,51,tone,212);
  if(i<8){
   for(let j=0;j<3;j++){
    c.beginPath();c.fillStyle=['#62af99','#afd6bd',ivory][j];
    c.moveTo(x+7,y+146+j*11);
    c.quadraticCurveTo(x+72,y+103+j*18,x+121,y+132+j*15);
    c.quadraticCurveTo(x+186,y+173+j*9,x+249,y+114+j*13);
    c.lineTo(x+249,y+177);c.lineTo(x+7,y+177);c.fill();
   }
  }else{
   for(let j=0;j<9;j++)rect(stock[(j+2)%8][1],x+16+j*25,y+116+j%3*7,21,54-j%3*7);
  }
 }
 const signs=[
  ['充电站','#ffc728',red],['小心台阶','#bc3d2b',ivory],['营业中','#a62826',ivory],['打印　复印',ivory,ink],
  ['水彩　画纸','#355f78',ivory],['本周推荐','#eece85',red],['收银处','#316d60',ivory],['饮料区','#346886',ivory]
 ];
 signs.forEach(([title,bg,tone],i)=>{
  const x=i%4*256,y=736+Math.floor(i/4)*144;
  tiles.push([x,y,256,144]);rect(bg,x,y,256,144);rect(tone,x+13,y+14,230,3);rect(tone,x+13,y+127,230,3);
  text(title,x+128,y+73,55,tone,214);
 });
 function label(id,x,y,z,w,h,yaw=0){
  const [a,b,c,d]=tiles[id];
  for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
   pos.push(x+i*w*.5*Math.cos(yaw),y+j*h*.5,z-i*w*.5*Math.sin(yaw));
   uv.push((a+c/2+i*(c/2-1))/1024,1-(b+d/2-j*(d/2-1))/1024);
  }
 }
 function finish(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const m=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:'#fff8e7',emissiveIntensity:.37,roughness:.72});
  const mesh=new T.Mesh(g,m);mesh.name='易得与一三五 · 包装和标牌';mesh.userData.hasDetailedCollider=true;root.add(mesh);
 }
 return {label,finish};
}

export function addYiyuanMarkets({root,floor,face,portions}){
 const batch=createUrbanBatch(root),{label,finish}=marketLabels(root);
 const box=(tone,x,y,z,...dims)=>batch.box(tone,x,y,face+z,...dims);
 const tube=(tone,x,y,z,...dims)=>batch.part('stem',tone,x,y,face+z,...dims);
 const sign=(id,x,y,z,...dims)=>label(id,x,y,face+z,...dims);
 const slab=(tone,x,z,...dims)=>floor(tone,x,face+z,...dims);
 const black='#302b2c',steel='#a9aaa5',white='#faf7ed',ivory='#e5d3b5',red='#b53129',blue='#386482';
 const counts={shop:0,market:0,art:0},half=Math.PI/2,d=marketDepth;
 function carton(i,x,y,z,w,h,depth,a=0){
  const f=depth/2+.004;
  box(stock[i][1],x,y,z,w,h,depth,a);
  sign(i,x+Math.sin(a)*f,y,z+Math.cos(a)*f,w*.965,h*.964,a);
  counts[x<12.15?'shop':x<15.88?'market':'art']++;
 }
 function bottle(i,x,y,z){
  const h=.196+.014*(i%3);
  tube(stock[i][1],x,y+h*.5,z,.102,h,.105);
  tube(i%2?white:ivory,x,y+h*.53,z,.105,h*.41,.106);
  tube(i%3?blue:red,x,y+h+.018,z,.048,.04,.049);
 }
 function stack(x,z,n,ids,a=0){
  // Individual beverage cases are shorter than a walkable step. Bind them
  // with two vertical straps so a full stack blocks the same area as a rack.
  for(const dx of [-.197,.197])box('#d2c695',x+dx,.389+n*.112,z,.017,n*.224,.411);
  for(let j=0;j<n;j++){
   const id=ids[j%ids.length];
   carton(id,x,.501+j*.224,z,.511,.219,.39,a);
   box('#eee6cf',x,.602+j*.224,z,.518,.016,.397,a);
  }
 }
 function shelf(x,z,side,seed,art=false,levels=6){
  const a=side*half;
  box(art?'#b18661':'#acaaaa',x-side*.174,.479+levels*.157,z,.031,.158+levels*.314,1.238);
  box(art?'#8d6d47':'#777770',x,.435,z,.428,.083,1.22);
  for(const dir of [-1,1])box(steel,x,.487+levels*.158,z+dir*.61,.397,.177+levels*.316,.038);
  for(let j=0;j<levels;j++){
   const y=.481+j*.316;
   box(white,x,y,z,.43,.042,1.211);
   box(art?blue:red,x+side*.211,y,z,.029,.039,1.212);
   if(!art&&(j+seed)%3===0){
    for(let k=0;k<9;k++)bottle((j+seed+Math.floor(k/3))%8,x+side*.118,y+.022,z-.521+k*.13);
   }else{
    for(let k=0;k<5;k++){
     const idx=(art?8:0)+(j+seed+Math.floor(k/2))%8;
     const h=.181+(idx%4)*.027;
     carton(idx,x+side*.054,y+.025+h/2,z-.466+k*.233,.218,h,.239,a);
    }
   }
   for(const dz of [-.446,.01,.427])sign(21,x+side*.232,y,z+dz,.116,.046,a);
  }
 }
 function portal(p){
  const u=(p.l+p.r)/2,w=p.r-p.l;
  // Glossy black reveals, folded door leaves, kick plates and pull handles.
  for(const side of [-1,1]){
   box(black,u+side*(w/2-.144),1.532,.05,.272,2.452,.163);
   for(const x of [.751,w/2-.29])box(black,u+side*x,1.566,.034,.061,2.399,.107);
   for(const y of [.454,2.37,2.69])box(black,u+side*(w/4+.245),y,.056,w/2-.979,.063,.082);
   for(const y of [.442,2.341])box(black,u+side*.733,y,-.378,.049,.062,.815);
   for(const x of [.728,.795])box(steel,u+side*x,1.423,-.751,.026,1.892,.027);
   box(black,u+side*.764,1.421,-.772,.039,1.891,.045);
   box(steel,u+side*.68,1.484,-.663,.03,.582,.034);
   for(const y of [1.211,1.761])box(steel,u+side*.712,y,-.663,.079,.026,.032);
  }
  box(black,u,2.367,.019,w-.16,.063,.107);
  box(black,u,2.713,.034,w,.105,.206);
  box(steel,u,2.76,.141,w,.034,.297);
  slab('#90806e',u,.271,w,.615,.412,.259);
  slab('#685d52',u,.235,1.691,.424,.419,.385);
  if(p.kind==='shop'){
   box(red,u,.375,.586,1.385,.093,.018);
   sign(17,u,.376,.598,1.339,.09);
   // Brown marble return and an over-door transom, as in the closer view.
   for(const x of [8.76,11.86])box('#372f2a',x,1.558,-.417,.172,2.367,.866);
   box('#524840',u,2.659,.295,w-.17,.068,.635);
   tube('#ffedbe',u,2.611,.387,.214,.042,.214);
   tube('#40362c',u-1.098,2.524,.39,.265,.44,.288,0,half);
   tube('#181816',u-1.098,2.524,.622,.209,.042,.21,0,half);
   // The photograph shows the yellow charging cabinet to the left
   // and green drink cases filling the narrow right sidelight.
   box('#ffc323',8.904,.991,.352,.429,1.151,.439);
   box(black,8.904,1.426,.58,.258,.147,.028);
   box('#92c6ae',8.904,1.43,.603,.216,.109,.023);
   sign(16,8.904,1.218,.576,.398,.183);
   for(let j=0;j<5;j++){
    box('#88633f',8.901,.582+j*.108,.578,.314,.055,.026);
    box('#b2e488',9.01,.582+j*.108,.597,.02,.019,.019);
   }
   stack(11.461,-.351,6,[1,6,1]);
   for(let i=0;i<4;i++)for(let j=0;j<2;j++)bottle(1,11.271+i*.122,1.736+j*.259,-.223);
   stack(9.23,-.488,4,[3,2,3]);
   stack(9.423,-1.403,5,[2,0,5,2,0]);
   tube('#4c443d',11.86,.352,.602,.102,.042,.106,0,half);
  }else{
   sign(18,u,2.483,.109,.505,.167);
   sign(19,u+(p.kind==='market'?1.086:-1.08),1.599,.097,.511,.267);
   box(red,u+(p.kind==='market'?-1:1)*(w/2-.149),1.672,.146,.163,1.875,.034);
   for(let j=0;j<9;j++)box('#6a2d23',u+(p.kind==='market'?-1:1)*(w/2-.149),.911+j*.192,.171,.089,.106,.017);
  }
 }
 portions.filter(isMarketBay).forEach(portal);
 // The small west shop and the wider two-bay neighbour have separate walls.
 for(const [lo,hi] of [[8.46,12.15],[12.15,19.3]]){
  const mid=(lo+hi)/2,w=hi-lo;
  slab('#b4a48f',mid,-d/2,w-.101,d,.386,.18);
  const n=Math.round(w/.76);
  for(let i=0;i<n;i++)for(let j=0;j<12;j++){
   const edge=i===0||i===n-1;
   slab(edge?'#bcaf98':(j+i)%2?'#e0d9c9':'#ddd5c3',lo+(i+.5)*w/n,-(j+.5)*d/12,w/n-.009,d/12-.01,.396,.379);
  }
  box(white,mid,3.201,-d/2,w-.056,.505,d);
  box(white,mid,1.653,-d+.097,w-.07,2.667,.184);
  for(const x of [lo+.132,hi-.132])box(white,x,1.65,-d/2,.135,2.691,d);
  for(const side of [-1,1])for(let j=0;j<5;j++){
   const x=mid+side*w*.26,z=-.951-j*1.797;
   box('#adada5',x,2.921,z,.166,.05,1.574);
   box('#fff7dc',x,2.887,z,.107,.031,1.501);
  }
 }
 for(let j=0;j<5;j++){
  shelf(8.903,-2.415-j*1.243,1,2*j);
  shelf(11.718,-2.415-j*1.243,-1,1+j);
  shelf(12.578,-1.819-j*1.243,1,4+j);
  shelf(18.91,-1.816-j*1.243,-1,5+j,true);
 }
 for(const x of [9.068,9.625,10.193,10.748,11.305])stack(x,-8.901,4+Math.round(x*3)%3,[2,5,4]);
 sign(23,10.306,2.219,-9.262,1.609,.422);
 for(const x of [12.604,13.141])stack(x,-.377,7,[5,4,5,2]);
 stack(15.472,.285,3,[3,5,4]);
 stack(18.814,-.447,4,[0,5]);
 // Double-sided low shelves on the seam have a cross aisle at both ends.
 for(const side of [-1,1])for(let j=0;j<3;j++)shelf(15.631+side*.18,-3.728-j*1.252,side,j+2,true,4);
 for(let j=0;j<6;j++)carton(8+j%4,15.631,.557+j*.207,-2.983,.64,.192,.184);
 for(const x of [15.388,15.874]){
  tube('#9a6439',x,1.872,-3.252,.157,.278,.157);
  for(let j=-2;j<=2;j++)tube(stock[10+j][1],x+j*.021,2.116,-3.247,.023,.302+j*.031,.024,0,0,-j*.1);
 }
 // Art island: shallow timber ledges, paper pads, paint sets and upright rolls.
 // Clip strips above the till end cap, with small packets of brushes.
 for(const x of [15.391,15.861]){
  box('#868273',x,1.321,-2.825,.024,1.439,.032);
  for(let j=0;j<6;j++)carton(8+(j*2+(x>15.6?1:0))%8,x,.897+j*.185,-2.783,.161,.181,.061);
 }
 const ix=17.472;
 for(const dz of [-.522,0,.522])box('#b08762',ix,1.114,-4.66+dz,.446,1.434,.522);
 for(let j=0;j<5;j++){
  const y=.475+j*.279;
  box('#d4a06e',ix,y,-3.806,.557,.043,.459);
  for(const side of [-1,1])carton(8+(j+side+2)%8,ix+side*.13,y+.128,-3.761,.242,.205,.187);
  for(const side of [-1,1])for(let k=0;k<5;k++)
   carton(8+(j+k)%8,ix+side*.217,y+.128,-4.135-k*.281,.243,.248,.084,side*half);
 }
 box('#2a6278',ix,1.782,-3.809,.566,.218,.097);
 sign(20,ix,1.782,-3.754,.57,.206);
 for(const side of [-1,1]){
  const x=ix+side*.286;
  box('#7e7e7c',x,1.406,-4.111,.022,1.939,.035);
  for(let j=0;j<5;j++)carton(j%2?9:10,x,1.432+j*.182,-4.062,.119,.163,.045);
 }
 for(let j=0;j<4;j++)tube(j%2?ivory:white,ix-.131+j*.088,1.986,-4.409,.084,.324+j*.05,.087,0,0,.062*(1-j));
 // Counter at the rear, two framed colour studies above it.
 for(let i=-2;i<=2;i++)box('#976d4e',15.771+i*.856,.875,-8.859,.856,.971,.703);
 box(white,15.771,1.389,-8.859,4.332,.064,.771);
 sign(22,15.796,.928,-8.501,1.017,.399);
 // Tapered grip on the card reader, register, receipt reel and bag hooks.
 box(black,16.495,1.449,-8.787,.413,.053,.313);
 box(black,16.495,1.581,-8.787,.073,.223,.079);
 box(black,16.495,1.738,-8.787,.448,.259,.055);
 box('#456158',16.495,1.738,-8.754,.385,.189,.024);
 for(let i=0;i<3;i++)box('#acdfad',16.406,1.787-i*.047,-8.736,.153-i*.032,.016,.015);
 box('#313537',16.968,1.492,-8.682,.165,.154,.198,0,.117);
 tube('#e2e0ce',16.966,1.601,-8.751,.091,.134,.096,0,0,half);
 for(let i=0;i<3;i++){
  box('#423830',17.355+i*.132,1.204,-8.462,.029,.196,.067);
  box(i%2?ivory:white,17.354+i*.132,.906,-8.428,.127,.475,.045);
 }
 // Loose pencils and card samples at the end of the art run.
 for(const x of [15.702,16.064]){
  tube('#876341',x,1.523,-8.675,.112,.187,.118);
  for(let j=-2;j<=2;j++)tube(stock[5+j][1],x+.016*j,1.648,-8.675,.017,.175+.011*j,.016,0,0,-.09*j);
 }
 for(const [i,x] of [14.66,16.76].entries()){
  box('#755337',x,2.241,-9.239,.833,1.043,.072);
  box(white,x,2.241,-9.19,.757,.962,.05);
  if(i===0){
   for(let j=0;j<8;j++)box(stock[8+j][1],x-.272+j*.078,2.206+.102*Math.sin(j*.923),-9.156,.079,.356+.183*Math.sin(j*.813),.022);
  }else{
   box('#b5d0d4',x,2.242,-9.162,.622,.767,.014);
   tube('#da834f',x+.129,2.477,-9.143,.183,.029,.177,0,half);
   for(let j=0;j<9;j++){
    const h=.257+.127*Math.cos(j*1.12);
    box(j%2?'#547378':'#568878',x-.276+j*.069,1.862+h/2,-9.141,.07,h,.02);
   }
   box('#3e6357',x,1.925,-9.12,.622,.139,.017);
  }
 }
 for(let j=0;j<4;j++)carton(12+j,14.26+j*.315,1.566,-8.643,.292,.283,.218);
 for(let j=0;j<4;j++)stack(18.137+j%2*.523,-8.917+Math.floor(j/2)*.471,3,[3,0,5]);
 for(const x of [10.307,13.983,17.624]){
  tube('#bf7550',x,5.004,.191,.669,.09,.674,0,half);
  tube('#edc082',x,5.004,.244,.543,.03,.549,0,half);
  for(let j=0;j<4;j++)box('#e19d62',x,5.004,.263,.033,.545,.02,0,0,Math.PI*j/4);
 }
 finish();
 const meshes=batch.finish();meshes.name='易得商店与一三五超市 · 连续开间';
 for(const m of meshes.children)m.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',
   '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse += diffuseColor.rgb * 0.35;');
 };
 return counts;
}
