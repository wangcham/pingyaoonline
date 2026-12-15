import * as T from 'three';
import {greenGateWorld} from './green-estate.js';
import {greenRimAxis} from './green-rim.js';
import {clearanceRect} from './road-clearance.js';
import {addParkedScooters} from './street-scooters.js';

const yaw=.17;
const point=(x,y,z)=>{const [u,v]=greenGateWorld(x,z);return [u,y,v];};
const ring=(x,z,w,d)=>clearanceRect(...greenGateWorld(x,z),w,d,yaw);
export const greenLaneStops=[
 ["七排屋顶",[152.28,124.02,-86.52],[152.21,0.34,-98.72]],
 ["路东向北",[114.58,2.08,-19.93],[129.04,1.38,-80.22]],
 ["南端小巷",[135.21,2.12,-14.26],[182.66,1.26,-14.53]],
 ["南排院门",[145.42,2.16,-14.42],[145.41,1.74,-20.12]],
 ["门前台阶",[154.11,1.94,-17.21],[154.12,1.06,-20.27]],
 ["南巷转弯",[160.9,2.21,-36.96],[186.32,1.36,-37.92]],
 ["巷口背墙",[134.39,2.12,-36.93],[149.74,1.75,-32.28]],
 ["院边纳凉处",[124.32,2.12,-37.01],[134.26,1.51,-49.4]],
 ["西侧夜景",[121.19,2.19,-60.5],[147.46,1.63,-64.95]],
 ["瓦顶和晒台",[149.94,25.61,-63.19],[150.39,0.26,-76.82]],
 ["门窗细部",[143.64,2.04,-62.9],[143.66,1.61,-68.78]],
 ["树下小路",[127.21,2.11,-84.71],[141.1,1.23,-87.69]],
 ["巷内向北",[159.74,2.15,-65.35],[159.52,1.55,-131.16]],
 ["中段小院",[130.46,2.08,-107.45],[153.18,1.4,-108.3]],
 ["灯笼与门框",[143.81,2.08,-110.52],[143.73,2.01,-115.03]],
 ["沿墙的绿化",[137.21,2.07,-131.09],[145.38,1.26,-126.44]],
 ["巷道向西",[158.92,2.03,-132.57],[127.83,1.68,-132.5]],
 ["北排巷口",[133.8,2.17,-156.77],[152.21,1.71,-157.42]],
 ["巷内夜景",[150.93,2.16,-157.18],[142.46,1.83,-162.85]],
 ["北端俯瞰",[145.31,54.33,-143.52],[145.73,0.36,-162.62]]
].map(([title,eye,target],i)=>({name:'绿色都城东街坊 · '+title,id:'green-lane-'+i,eye:point(...eye),target:point(...target),
 keywords:'上西关街 绿色都城 东侧 街坊 巷口 平房 '+title,address:'东侧街坊 · 屋顶按两幅图的非重叠部分布置。分户、门窗、配色、院内物件均为估绘'}));

const stone='#92958c',iron='#404d4a',red='#a74830',gold='#d1a256';
function tools(site){
 const box=(t,x,y,z,w,h,d,a=0,pitch=0,roll=0)=>site.box(t,...point(x,y,z),w,h,d,yaw+a,pitch,roll);
 const part=(k,t,x,y,z,w,h,d,a=0,pitch=0,roll=0)=>site.part(k,t,...point(x,y,z),w,h,d,yaw+a,pitch,roll);
 const glass=(t,x,y,z,w,h,d,a=0)=>site.glass(t,...point(x,y,z),w,h,d,yaw+a);
 return {box,part,glass};
}

// The repeated bays describe a plausible subdivision, not street numbers.
function frontage(site,row){
 const {box,part,glass}=tools(site);
 const {l,r,n,s,index,doors,span,top}=row;
 const width=r-l,centre=(l+r)/2,z=(n+s)/2;
 const pitched=index%3!==1,tile=['#575957','#6c716c','#595e60'][index%3];
 if(pitched){
  part('roof',tile,centre,top+.748,z,width+.422,1.296,s-n+.81);
  for(const side of [-1,1]){
   box('#474e4d',centre,top+.752,z+side*((s-n)/2+.382),width+.4,.154,.171);
   box('#675244',centre,top+.598,z+side*((s-n)/2+.238),width+.34,.141,.212);
  }
  box('#444c4b',centre,top+2.055,z,width+.608,.171,.219);
  for(let j=0;j<Math.ceil(width/.357);j++){
   const x=l+.113+j*.357;
   box('#6f7169',x,top+1.477,z+2.443,.052,.056,5.06,0,.243);
   part('stem','#5d6260',x,top+.757,s+.422,.109,.173,.116,0,Math.PI/2);
  }
 }else{
  // Masonry parapets, drain outlets and rooftop solar water heaters.
  for(const k of [-1,1])box('#646a65',centre,top+.808,z+k*((s-n)/2-.108),width+.23,.116,.327);
  for(const x of doors){
   for(const k of [-1,1])box(iron,x+k*.953,top+.811,z-1.93,.086,1.198,.085);
   part('stem','#aab5b1',x,top+1.51,z-1.89,.608,2.5,.616,0,0,Math.PI/2);
   box('#3d586f',x,top+.85,z-.923,2.294,.114,2.12,0,.465);
   for(let j=-7;j<=7;j++)box('#78909d',x+j*.149,top+.931,z-.906,.022,.033,2.105,0,.465);
   box('#a8b2ab',x,top+.423,z+.031,2.424,.136,.122);
  }
 }
 for(const k of [-1,1]){
  const u=k<0?l-.096:r+.096;
  box('#86867c',u,.655,z,.167,.782,s-n-.041);
  for(let j=0;j<5;j++)box('#aba898',u,.367+j*.149,z,.184,.019,s-n-.064);
  box('#c5c2ad',u,2.988,z,.184,.132,s-n);
  box('#6f7b73',u+k*.109,1.78,z-2.04,.231,.697,.557);
  for(let j=0;j<4;j++)box('#414e4e',u+k*.235,1.697+j*.082,z-2.04,.029,.036,.413);
  box('#73776e',u+k*.128,2.421,z-2.04,.074,.674,.082);
 }
 for(const [j,x] of doors.entries()){
  const seed=index*7+j,frame=['#5c352e','#384e52','#663c30','#505044'][seed%4];
  const face=['#aea99a','#a39077','#bba68b','#9b9b8d','#ad8066'][seed%5];
  const stripe=seed%2?'#827862':'#797b71';
  box(face,x,1.893,s+.023,span-.021,3.036,.053);
  box(stripe,x,.64,s+.065,span-.023,.762,.074);
  for(let i=0;i<5;i++)box('#a9a294',x,.327+i*.154,s+.11,span-.027,.018,.025);
  for(const k of [-1,1]){
   box(stone,x+k*1.097,1.571,s+.178,.208,2.653,.364);
   box('#766e5f',x+k*1.097,.552,s+.24,.327,.612,.429);
   box(frame,x+k*.481,1.605,s+.107,.938,2.414,.092);
   const trim=seed%3===1?'#85775c':'#744e3b';
   for(const y of [.692,1.664,2.545]){
    box(trim,x+k*.487,y,s+.178,.84,.083,.068);
    part('globe',gold,x+k*.795,y,s+.221,.057,.061,.039);
   }
   for(let p=0;p<4;p++)box(trim,x+k*(.212+p*.177),2.09,s+.164,.026,.745,.038);
   box(iron,x+k*.117,1.381,s+.193,.087,.28,.065);
   part('globe',gold,x+k*.117,1.449,s+.247,.107,.101,.073);
   box(red,x+k*1.094,1.718,s+.378,.183,1.657,.018);
   // Deep window reveals, transom and external grille on each side.
   const u=x+k*span*.328;
   box('#d3c7b2',u,1.883,s+.102,2.337,1.748,.131);
   glass('#51717b',u,1.896,s+.174,2.11,1.536,.054);
   box(frame,u,2.248,s+.233,2.208,.079,.087);
   for(const m of [-1,1])box(frame,u+m*.392,1.887,s+.239,.072,1.61,.066);
   box(stone,u,1.032,s+.238,2.533,.147,.429);
   if((seed+k)%3){
    for(let m=-3;m<=3;m++)box(iron,u+m*.307,1.672,s+.381,.026,1.115,.029);
    for(const y of [1.186,2.224])box(iron,u,y,s+.353,2.172,.051,.143);
   }else for(let m=-1;m<=1;m++){
    box('#955b40',u+m*.465,1.228,s+.294,.313,.243,.304);
    part('foliage','#4e7440',u+m*.465,1.468,s+.314,.477,.398,.378);
    part('globe',m?'#be7354':'#dbab4f',u+m*.465,1.665,s+.334,.132,.112,.135);
   }
   // Discreet ventilation windows and exposed conduits on the back.
   box('#6a706b',u,2.349,n-.07,1.626,.814,.157);
   glass('#47636a',u,2.349,n-.164,1.442,.667,.047);
   for(let m=-2;m<=2;m++)box(iron,u+m*.279,2.349,n-.207,.027,.702,.044);
  }
  for(let i=0;i<2;i++)box(stone,x,.289+i*.083,s+.693-i*.134,2.637,.133,1.187-i*.26);
  box('#655444',x,2.898,s+.184,2.561,.247,.329);
  part('roof',tile,x,3.048,s+.283,3.08,.432,1.727);
  box('#454e49',x,3.49,s+.283,3.178,.108,.181);
  box('#494d49',x,3.019,s+1.106,3.077,.104,.116);
  if(seed%4!==1){
   for(const k of [-1,1]){
    const u=x+k*1.247;
    box(iron,u,2.856,s+.827,.023,.298,.023);
    part('lantern','#b03825',u,2.548,s+.827,.388,.396,.385);
    for(const y of [2.337,2.757])part('stem',gold,u,y,s+.827,.228,.059,.228);
    box('#8e3622',u,2.208,s+.827,.031,.238,.031);
   }
  }else glass('#ecdbb2',x,2.77,s+.519,.68,.112,.191);
  const end=x+span/2-.174;
  part('stem','#737d79',end,1.884,s+.267,.117,3.107,.125);
  box('#716f65',end,.369,s+.341,.164,.151,.369);
  box('#74786c',x,1.653,n-.148,.673,.778,.263);
  box('#a9986c',x,1.783,n-.286,.267,.169,.026);
  box('#696d64',x,2.436,n-.183,.083,.878,.079);
 }
}

// One atlas and one draw for the paper couplets. Keep the upper line on
// the right when facing the door. Heights are above the same entry slab.
function addLaneCouplets(site,rows){
 const verses=[
  ['一帆风顺年年好','万事如意步步高','吉星高照'],
  ['天增岁月人增寿','春满乾坤福满门','四季平安'],
  ['迎春迎喜迎富贵','接财接福接平安','喜气盈门'],
  ['家和事顺添百福','人兴财旺纳千祥','福满人间']
 ];
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1024;
 const ctx=canvas.getContext('2d');
 ctx.textAlign='center';ctx.textBaseline='middle';
 for(const [i,v] of verses.entries()){
  ctx.fillStyle=['#ab3021','#9b2c1e','#be3d25','#ae3220'][i];
  ctx.fillRect(i*256,0,256,1024);
  ctx.fillStyle=i===1?'#302321':'#f2cb76';
  ctx.font='bold 108px KaiTi, STKaiti, serif';
  for(let k=0;k<2;k++)for(let j=0;j<7;j++)ctx.fillText(v[k][j],i*256+64+k*128,79+j*121);
  ctx.font='bold 56px KaiTi, STKaiti, serif';
  ctx.fillText(v[2],i*256+128,966);
 }
 const positions=[],uv=[];
 function sheet(x,y,z,w,h,left,top,right,bottom){
  for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   positions.push(...point(x+(a-.5)*w,y+(b-.5)*h,z));
   uv.push((left+(right-left)*a)/1024,1-(bottom+(top-bottom)*b)/1024);
  }
 }
 for(const {index,s,doors} of rows)for(const [j,x] of doors.entries()){
  const u=((index*7+j)%verses.length)*256;
  sheet(x+1.094,1.718,s+.394,.181,1.655,u+1,2,u+127,887);
  sheet(x-1.094,1.718,s+.394,.181,1.655,u+129,2,u+255,887);
  sheet(x,2.894,s+.365,.953,.212,u+1,911,u+255,1022);
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.computeVertexNormals();
 const material=new T.MeshStandardMaterial({map,roughness:.96});
 material.addEventListener('dispose',()=>map.dispose());
 const mesh=new T.Mesh(geometry,material);
 mesh.name='东街坊 · 门上春联';mesh.receiveShadow=true;site.root.add(mesh);
}

export function addGreenLanes(site,buildings){
 const {box,part,glass}=tools(site),pads=[],features=[],bikes=[];
 const rows=buildings.filter(b=>b.laneEnd).map(b=>{
  const {index,l,r}=b.laneEnd,count=Math.round((r-l)/9.5),span=(r-l)/count;
  const doors=Array.from({length:count},(_,j)=>l+(j+.5)*span);
  const lane=[-157.5,-132.55,-108.96,-85.56,-62.93,-38.69,-14.39][index];
  return {...b.laneEnd,doors,span,top:b.base+b.h,lane};
 });
 const pad=(poly,tone,y,kind='pavers')=>{
  const r=poly.map(p=>greenGateWorld(...p)),mesh=site.surface(r,tone,y,kind);
  mesh.userData.walkableStairs=true;mesh.name='绿色都城东侧 · 里巷铺面';pads.push(r);
 };
 const rect=(l,r,n,s,...a)=>pad([[l,n],[r,n],[r,s],[l,s]],...a);
 function street(l,n,s,tone){
  const edge=z=>greenRimAxis(z)+4.445;
  pad([[edge(n),n],[l,n],[l,s],[edge(s),s]],tone,.219);
 }
 function add(kind,x,z,w,d){
  features.push({kind,x,z,ring:ring(x,z,w,d)});
 }
 function garden(x,z,w,d,num){
  add('bed',x,z,w+.148,d+.149);
  box('#75814e',x,.297,z,w,.156,d);
  for(const k of [-1,1]){
   box('#a09e89',x+k*w/2,.322,z,.119,.215,d+.056);
   const pieces=Math.ceil(w/.896);
   for(let i=0;i<pieces;i++){
    const u=x+w*((i+.5)/pieces-.5);
    box(stone,u,.321,z+k*d/2,w/pieces-.015,.229,.092);
    part('foliage',i%2?'#5c8042':'#64814c',u,.554,z+k*(d/2-.46),1.158,.573,1.083);
    if((i+k+num)%3===0)part('globe',k>0?'#d3946d':'#e3b657',u,.859,z+k*(d/2-.45),.169,.156,.163);
   }
  }
  const count=Math.max(1,Math.round(d/5.4));
  for(let j=0;j<count;j++){
   const v=z+d*((j+.5)/count-.5),[a,b]=greenGateWorld(x,v);
   site.trees.tree({x:a,z:b,height:4.89+(num+j)%4*.82,crown:3.81,base:.37},71*num+j);
   part('stem','#dddccf',x,.814,v,.539,.939,.539);
   for(let i=-1;i<=1;i++)part('foliage','#687f45',x+i*.924,.497,v+.625,1.29,.636,.874);
  }
 }
 function bins(x,z){
  add('refuse',x,z,1.819,.92);
  for(const k of [-1,1]){
   const u=x+k*.398;
   box(k===1?'#406153':'#435861',u,.814,z,.675,.969,.616);
   box('#647368',u,1.314,z,.726,.089,.698);
   box('#384a45',u,1.319,z+.372,.398,.067,.083);
   for(const t of [-1,1]){
    box('#deded4',u,.918,z+t*.314,.266,.137,.015);
    part('stem',iron,u+t*.332,.351,z-.195,.185,.072,.185,0,0,Math.PI/2);
   }
  }
 }
 function stool(x,z){
  add('stool',x,z,.819,.562);
  box('#9b7255',x,.693,z,.785,.081,.41);
  for(const k of [-1,1]){
   box('#745440',x+k*.281,.478,z,.081,.406,.347,0,0,k*.116);
   box('#835f43',x,.44,z+k*.117,.604,.073,.047);
  }
 }
 function clothesline(x,z,i){
  add('rack',x,z,2.94,.811);
  for(const k of [-1,1]){
   box(iron,x+k*1.298,1.27,z,.058,2.086,.055);
   box(iron,x+k*1.298,.274,z,.112,.105,.725);
  }
  box(iron,x,2.288,z,2.702,.056,.056);
  for(const k of [-1,1]){
   const u=x+k*.568;
   box(k===1?'#b07a63':i%2?'#d1c2ad':'#7e9497',u,1.844,z,.927,.927,.054);
   box('#ded2bd',u,1.508,z,.927,.059,.067);
   for(const t of [-1,1])box('#b18d64',u+t*.308,2.269,z+.034,.047,.144,.065);
  }
 }
 // Match the gable offsets. The last, longer row closes the north-south
 // alley with a T junction, before the public street on the south.
 street(161.79,-181.13,rows[0].n-.034,'#a6a596');
 const end=rows.at(-1);
 rect(157.16,161.79,rows[0].n-.034,end.n-.035,'#a29f94',.221);
 rect(158.13,161.164,-180.29,end.n-2.269,'#818782',.241,'asphalt');
 rect(161.79,197.56,-49.97,end.n-.035,'#9c9b8f',.217);
 for(const row of rows){
  const {l,r,n,s,index:i,doors,lane}=row;
  const edge=rows[i+1]?.n??-8.93;
  frontage(site,row);
  street(l-.034,n-.034,s+.034,i%2?'#a29b8a':'#a69d8c');
  street(r+.015,s+.034,edge-.034,i%2?'#a09f91':'#ada591');
  const east=i>=5?197.31:161.66;
  rect(greenRimAxis(lane)+1.85,east,lane-1.698,lane+1.698,'#898a82',.237,'asphalt');
  // Worn concrete strips and a short grille at each lane mouth.
  for(const k of [-1,1]){
   for(let j=0;j<3;j++)box(i%2?'#999990':'#93958c',l+2.45+j*3.34,.244,lane+k*.956,3.178,.011,.226);
   const x=l-.642,v=lane+k*1.46;
   box('#525c58',x,.259,v,.773,.028,.337);
   for(let j=-4;j<=4;j++)box('#84897f',x+j*.083,.276,v,.026,.015,.32);
  }
  for(const [j,x] of doors.entries()){
   rect(x-1.21,x+1.21,s+.032,lane-1.766,'#b4ad9e',.23);
   if((i+j)%3===0)stool(x+2.73,s+1.573);
   else{
    const u=x+2.694,v=s+1.836;
    const [px,pz]=greenGateWorld(u,v);
    bikes.push({u:px,v:pz,angle:yaw+(j%2?.113:-.148),detail:true,side:'上西关街北侧里巷',cover:i%2?'#7e655f':null});
    add('bike',u,v,1.43,2.48);
   }
  }
  if(i<6){
   bins(r-1.41,lane+2.831);
   clothesline(l+4.12,lane+3.013,i);
   const u=l+11.23;
   garden(u,lane+3.17,4.031,1.922,i+7);
  }else{
   bins(139.48,-18.41);
   garden(175.32,-11.31,5.514,2.13,19);
  }
 }
 for(const [i,q] of [[134.79,-143.64,3.205,9.96],[133.61,-120.52,6.176,11.75],
   [131.27,-96.94,7.191,12.98],[129.37,-74.11,7.175,12.443],
   [128.3,-51.33,6.98,13.39],[129.27,-27.51,9.511,14.15],
   [120.59,-25.95,3.776,11.251],[120.43,-7.98,5.79,6.227],
   [178.56,-45.21,6.26,5.471],[187.74,-45.12,6.29,5.398],
   [170.82,-34.32,6.28,2.177],[192.84,-34.61,6.419,2.479]].entries())garden(...q,28+i);
 for(const [x,z] of [[135.23,-48.25],[135.19,-51.16],[134.65,-78.19],[135.62,-25.5],[138.15,-18.72]])stool(x,z);
 bins(135.96,-33.98);bins(137.89,-115.01);bins(165.59,-44.32);
 addLaneCouplets(site,rows);
 const {meshes}=addParkedScooters(site.root,bikes,(x,z)=>site.ground(x,z)+.22);
 for(const mesh of meshes){mesh.name='东侧街坊 · '+mesh.name;mesh.computeBoundingSphere();}
 return {rows,bikes,pads,features};
}
