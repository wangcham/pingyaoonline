import * as T from 'three';
import {registerEveningLight,updateInteriorLight} from './fixed-lighting.js';
import {addXiguanRows} from './xiguan-rows.js';
import {bakeryCounter,bakeryMenu} from './bakery-basket.js';
import {xinhuaResidence} from './xinhua-residence.js';
import {createModernSite} from './modern-site.js';
import {setWindowNight} from './building-lighting.js';
import {createSurveySurfaces} from './survey-surfaces.js';
import {clearanceRect} from './road-clearance.js';
import {woodSeat,litterStation,binLabels} from './tiansen-apron.js';
import {addParkedScooters} from './street-scooters.js';
import {createShunchengParking} from './shuncheng.js';

// Reuse 西5号's local street axes. Named shop bays follow the archived
// map labels. The bakery address places it on the SE corner, not a precise lot.
const {origin,angle}=xinhuaResidence,c=Math.cos(angle),s=Math.sin(angle);
const view=([u,y,v])=>[origin[0]+u*c+v*s,y,origin[1]-u*s+v*c];
export const yonganNorthStops=[
 ["路口俯瞰",[111,139,48],[111,0,32]],
 ["零食店",[105.827,1.91,37.265],[116.704,1.863,38.064]],
 ["电器店",[105.517,1.946,86.568],[116.5,1.741,86.15]],
 ["街口向南",[108.516,2.246,6.785],[110.101,1.73,45.063]],
 ["街口向北",[107.45,2.145,24.578],[106.991,2.414,-23.015]],
 ["沿街夜景",[105.367,1.83,47.641],[115,2.021,36.89]],
 ["东侧院里",[136.526,2.27,22.168],[134.131,1.904,50.12]],
 ["西侧楼前",[103.646,2.107,94.96],[101.34,1.86,61.53]],
 ["上西关街转角",[85.743,1.9,13.21],[110.65,1.511,12.864]],
 ["今度烘焙",[133.247,1.921,14.612],[133.487,2.412,25.127]],
 ["今度烘焙 · 面包柜",[133.779,1.729,28.038],[136.71,1.137,29.16]],
 ["零食店货架",[113.094,1.693,38.154],[115.687,1.387,39.453]]
].map(([label,eye,target])=>({name:label.startsWith('今度')?label:'永安北路 · '+label,eye:view(eye),target:view(target),
 keywords:'上西关街 永安北路 '+(label.startsWith('今度')?'今度烘焙平遥上西关店':label.includes('零食')?'赵一鸣零食':label.includes('电器')?'明旺电器':label),
 address:'上西关街与永安北路交叉口 · 店址近似，陈列参考同品牌其他分店或推测'}));

function glassPane(site,x,y,z,w,h,a,material){
 const pane=new T.Mesh(new T.PlaneGeometry(w,h),material);
 pane.position.set(x,y,z);pane.rotation.y=a;site.root.add(pane);
}

// Render every card from one atlas. Price and name use the same menu as
// the shopping challenge. The east and west cases face in opposite directions.
function pastryCards(site){
 const {x,span,first,gap,levels}=bakeryCounter;
 const canvas=document.createElement('canvas'),w=448,h=184;
 canvas.width=w*3;canvas.height=h*2;
 const ctx=canvas.getContext('2d'),pos=[],uv=[],indices=[];
 bakeryMenu.forEach(({name,price},i)=>{
  const left=i%3*w,top=Math.floor(i/3)*h;
  ctx.fillStyle='#fff5d7';ctx.fillRect(left,top,w,h);
  ctx.fillStyle='#a64823';ctx.fillRect(left+16,top+121,186,6);
  ctx.textBaseline='middle';ctx.textAlign='left';ctx.font='bold 65px "Microsoft YaHei",sans-serif';
  ctx.fillStyle='#462b1c';ctx.fillText(name,left+16,top+78,271);
  ctx.fillStyle='#a23b20';ctx.font='bold 87px "Microsoft YaHei",sans-serif';
  ctx.fillText('¥'+price,left+302,top+92,132);
  ctx.fillStyle='#79523b';ctx.font='bold 33px "Microsoft YaHei",sans-serif';
  ctx.fillText('今日出炉',left+17,top+151,171);
  for(const side of [-1,1])for(const y of levels){
   const base=pos.length/3;
   for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
    pos.push(x+side*(span-.552),y+.095+(b-.5)*.166,first+i*gap+side*(a-.5)*.407);
    uv.push((left+3+a*(w-6))/canvas.width,1-(top+3+(1-b)*(h-6))/canvas.height);
   }
   indices.push(base,base+1,base+2,base,base+2,base+3);
  }
 });
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const cards=new T.Mesh(geometry,new T.MeshStandardMaterial({map,roughness:.75,emissive:'#ffeede',emissiveMap:map,emissiveIntensity:.26}));
 cards.name='今度烘焙 · 游戏价签';site.root.add(cards);cards.material.addEventListener('dispose',()=>map.dispose());
}

function pastryShop(site,glass){
 const {box,part}=site,x=bakeryCounter.x,front=25.04;
 pastryCards(site);
 // Keep one warm light inside the shop, separate from the street light pool.
 const glow=new T.PointLight('#ffd59c',12,5.78,1.72);
 registerEveningLight(glow,22);
 glow.name='今度烘焙 · 柜台暖光';glow.position.set(x,3.352,29.351);
 glow.visible=false;site.root.add(glow);
 const cream='#d7ccba',frame='#534638';
 box('#b0aaa0',x,.14,29.47,10.7,.281,8.96);
 box(cream,x,2.503,33.848,10.7,4.576,.219);
 box('#837668',x,4.801,29.47,10.941,.205,9.22);
 box('#eee3cc',x,4.627,29.47,10.481,.161,8.792);
 for(const k of [-1,1]){
  box('#b5a18d',x+5.231*k,2.474,29.47,.226,4.535,8.912);
  box(cream,x+4.518*k,1.85,front,1.652,3.22,.372);
  box('#857561',x+4.52*k,.439,front-.22,1.649,.349,.106);
  for(const i of [1.117,2.424,3.713])box(frame,x+i*k,1.82,front,.079,3.093,.104);
  for(const j of [1.778,3.059])glassPane(site,x+j*k,1.787,front,1.226,2.923,Math.PI,glass);
  for(const y of [.368,2.906])box(frame,x+2.417*k,y,front,2.631,.081,.114);
  // Two open glass leaves flank the clear entrance.
  box('#9a7746',x+1.131*k,1.543,front-.326,.05,.629,.053);
  glassPane(site,x+1.114*k,1.56,front-.271,.539,2.484,Math.PI/2,glass);
  box('#a88b63',x+1.114*k,1.54,front-.551,.055,2.52,.05);
  box('#75716d',x+4.281*k,2.64,front-.233,.127,.428,.169);
  for(let i=0;i<4;i++)part('lantern','#ffeed1',x+2.471*k,4.535,26.412+i*1.987,.938,.078,.238);
 }
 box('#c7bda8',x,3.947,24.921,10.899,1.529,.921);
 for(let i=-51;i<=51;i++)box('#8c806e',x+i*.104,3.326,24.435,.031,.263,.075);
 const sign=site.sign('JIND  今度烘焙',x,4.049,24.443,9.951,1.094,Math.PI,'#e7e0cc','#b16c2e');
 sign.name='今度烘焙 · 上西关街';
 box('#a8a093',x,.181,24.562,10.923,.219,.84);
 box('#b3aaa0',x,.142,23.941,11.153,.163,.465);
 // Outdoor condenser, guard and stacked cartons either side of the entry.
 box('#d4d1c7',137.921,1.122,24.579,1.102,1.617,.522);
 for(const y of [.735,1.51]){
  part('stem','#515658',137.921,y,24.293,.701,.085,.701,0,Math.PI/2);
  for(let j=-4;j<=4;j++)box('#aeaca5',137.921,y+j*.071,24.239,.685,.023,.018);
 }
 for(let j=-3;j<=3;j++)box('#817f74',137.921+j*.159,1.125,24.161,.029,1.757,.044);
 for(let i=0;i<3;i++){
  box(i===2?'#ab4532':'#aa855b',129.043,.596+i*.553,24.575,.798,.55,.632);
  box('#d1b48b',129.042,.596+i*.553,24.252,.071,.547,.021);
 }
 // Tray counter with low-iron panels, slatted boards and card holders.
 for(const side of [-1,1]){
  const u=x+side*bakeryCounter.span;
  box('#9f7958',u,.577,29.451,1.061,.568,5.172);
  for(const y of bakeryCounter.levels){
   for(let j=-36;j<=36;j++)box('#dbb683',u,y,29.45+j*.07,.963,.041,.045);
   for(const [i,{tint}] of bakeryMenu.entries()){
    const z=bakeryCounter.first+i*bakeryCounter.gap;
    for(const k of [-1,0,1])for(const b of [-1,1]){
     if(i%2===0){
      const a=u+k*.254,d=z+b*.147;
      part('globe',tint,a,y+.113,d,.243,.207,.255);
      for(let j=-1;j<=1;j++){
       const col=i===0?'#f3c17e':i===2?'#462516':'#ecb058';
       part('globe',col,a+j*.045,y+.211-j*j*.012,d+.019*Math.sin(j+k),.061,.028,.079);
      }
     }
     else{
      box(tint,u+k*.257,y+.121,z+b*.172,.232,.186,.297);
      box(i===1?'#efc269':i===3?'#c98a42':'#cc8136',u+k*.257,y+.227,z+b*.172,.216,.032,.266);
      for(let m=-1;m<=1;m++)box(i===5?'#ecac58':'#ffde99',u+k*.257,y+.249,z+b*.172+m*.064,.183,.015,.018,.177);
     }
    }
    box('#423831',u-side*.521,y+.095,z,.041,.199,.446);
   }
  }
  glassPane(site,u-side*.563,1.265,29.447,5.235,1.074,Math.PI/2,glass);
  for(const j of [-1,0,1])box(frame,u-side*.56,1.252,29.446+j*2.622,.042,1.127,.047);
  for(const h of [.79,1.861])box(frame,u-side*.56,h,29.446,.064,.053,5.291);
 }
 box('#9b7052',x,.768,32.26,4.633,.982,1.012);
 box('#dfd5bd',x,1.276,32.26,4.742,.089,1.103);
 box('#373a37',x+.85,1.621,32.341,.702,.531,.165);
 for(let j=-13;j<=13;j++)box('#a07f57',x+.34*j,2.321,33.703,.071,4.02,.061);
 site.sign('今度烘焙',x,2.731,33.603,3.79,.855,Math.PI,'#866247','#ffdfb5');
 site.sign('收 银 台',x,.881,31.744,1.417,.363,Math.PI,'#654330','#ffdfb5');
 for(const a of [-1,1]){
  // Two stacks of kraft bags and handles at the register.
  for(let j=0;j<3;j++){
   const u=x+a*(1.411+.16*j),z=32.38+.103*j;
   box('#b78b58',u,1.601,z,.428,.561,.193);
   box('#8d5734',u,1.87,z,.433,.035,.205);
   for(const k of [-1,1])box('#826847',u+.092*k,1.961,z,.019,.177,.025);
   box('#826847',u,2.049,z,.198,.019,.025);
  }
 }
 return glow;
}

// Keep the host walls intact. The two shallow shop windows are recessed
// behind the display glass. They do not claim full, enterable floor plans.
function displayWindow(site,p,glass){
 const [u,v]=site.local([p.x,p.z]),a=p.angle-angle,ca=Math.cos(a),sa=Math.sin(a);
 const xy=(x,z)=>[u+ca*x+sa*z,v-sa*x+ca*z];
 function piece(kind,color,x,y,z,w,h,d,pitch=0){
  const [px,pz]=xy(x,z);site.part(kind,color,px,y,pz,w,h,d,a,pitch);
 }
 const box=(...args)=>piece('box',...args);
 const snack=p.name==='赵一鸣零食',tint=snack?'#b32c29':'#284b69',trim=snack?'#eee7dc':'#c6c9cb';
 box('#505658',0,1.647,.348,5.791,2.927,.131);
 box('#b0a698',0,.221,.783,5.88,.179,1.59);
 for(const k of [-1,1]){
  box(trim,k*2.782,1.68,.851,.217,2.871,1.163);
  box('#474644',k*.828,1.641,1.311,.087,2.706,.105);
  box('#bfad84',k*.144,1.508,1.374,.051,.509,.081);
  const [x,z]=xy(k*1.744,1.305);glassPane(site,x,1.627,z,1.765,2.612,a,glass);
  for(const h of [.392,2.85])box('#474644',1.742*k,h,1.309,1.766,.067,.09);
  if(snack){
   const palette=['#b94c32','#877eb3','#567f47','#efc041','#d9d9c8','#734134','#4e7696','#d39146'];
   for(let j=0;j<6;j++){
    const y=.438+j*.383;
    box('#dcdbd2',k*1.743,y,.848,1.811,.053,.669);
    piece('lantern','#fae8cc',k*1.743,y+.331,.986,1.767,.023,.046);
    for(let i=0;i<8;i++){
     const pos=k*1.743+(i-3.5)*.213;
     const color=palette[(i+3*j+(k+1)*2)%palette.length];
     box(color,pos,y+.174,.926,.189,.274,.228);
     box('#f4dfb4',pos,y+.203,1.044,.151,.051,.02);
     box('#ece8dd',pos,y+.035,1.189,.146,.071,.019);
     box('#454542',pos,y+.039,1.201,.073,.021,.011);
    }
   }
  }else{
   // Unverified appliance range. Keep the display free of brand and price claims.
   for(const side of [-1,1]){
    const pos=k*1.734+side*.415;
    box(side>0?'#c5c7be':'#a9aaa6',pos,.847,.879,.784,1.011,.682);
    piece('stem','#474c4e',pos,.793,1.241,.547,.093,.547,Math.PI/2);
    piece('stem','#71828a',pos,.793,1.289,.402,.027,.402,Math.PI/2);
    box('#444540',pos,1.219,1.235,.625,.112,.029);
   }
   box('#d9d8cb',k*1.731,2.269,.802,1.638,.564,.52);
   for(let j=0;j<5;j++)box('#5d6362',k*1.731,2.063+j*.029,1.08,1.426,.015,.038);
  }
 }
 box(tint,0,3.41,.856,5.871,.996,1.342);
 const [sx,sz]=xy(0,1.541);
 const sign=site.sign(p.name,sx,3.422,sz,5.804,.919,a,tint,'#fff5e4');sign.name=p.name+' · 永安北路';
 for(const k of [-2,0,2]){
  box('#464a49',k,3.983,1.427,.286,.213,.194);
  piece('lantern','#ffe8bf',k,3.963,1.538,.238,.132,.043);
  piece('lantern','#ffe5b8',k,2.894,1.086,.347,.057,.237);
 }
 return {name:p.name,host:p.buildingId,ring:clearanceRect(...xy(0,.874),5.851,1.511,a)};
}

export function addYonganNorth(scene,shopBays){
 // The side streets span over a kilometre. Bound their original instances
 // by block so an off-screen row doesn't draw with the nearest storefront.
 const site=createModernSite(scene,{name:'永安北路 · 上西关街口',origin,angle,estimated:true},{chunkSize:176,leafDensity:14,treeDetail:{size:76,enter:89,leave:117}});
 const {box,part,root,trees}=site,pads=[],fixtures=[],bins=[],bikes=[];
 const glass=new T.MeshStandardMaterial({color:'#a1c7d4',roughness:.24,transparent:true,opacity:.116,depthWrite:false,side:T.DoubleSide});
 const surface=createSurveySurfaces(root,{ground:site.ground}),cars=createShunchengParking(root,site.ground);
 function slab(ring,color='#c3bfb5',y=.22,kind='paving'){
  pads.push(ring);surface.polygon(ring,color,y,kind);
 }
 function yard(l,r,n,b){
  slab([[l,n],[r,n],[r,b],[l,b]],'#999e99',.19,'asphalt');
 }
 function mark(kind,...args){fixtures.push({kind,ring:clearanceRect(...args)});}
 const axis=v=>107.735-(v-14.06)*.00972;
 for(const k of [-1,1]){
  const x=(v,b)=>axis(v)+k*b;
  for(const [lo,hi] of [[-57,k>0?9.321:9.947],[18.011,109.472]]){
   const far=k>0?8.851:8.834;
   slab([[x(lo,3.524),lo],[x(lo,far),lo],[x(hi,far),hi],[x(hi,3.524),hi]]);
   surface.strip([x(lo,4.047),lo],[x(hi,4.047),hi],.174,'#857868',.229,'paving');
   for(let z=lo+.642;z<hi-.635;z+=1.285){
    if(Math.abs(z-14)<9)continue;
    box('#a49d8e',x(z,3.673),.15,z,.158,.197,1.274,-.00972);
   }
   for(let z=lo+7.12;z<hi-3;z+=14.81){
    box('#5c6365',x(z,3.881),.241,z,.214,.032,.659);
    for(let j=-4;j<=4;j++)box('#333639',x(z,3.881),.267,z+j*.066,.175,.034,.032);
   }
  }
 }
 // Short inset aprons reach the skewed asphalt edge at the junction.
 // Stay a few centimetres inside the walk, clear of the road marking mesh.
 for(const ring of [
  [[76,10.398],[99.166,10.398],[99.166,9.91],[104.211,9.91],[104.211,10.524],[76,10.495]],
  [[76,17.584],[104.174,17.595],[104.174,18.052],[99.082,18.051],[99.082,17.727],[76,17.727]],
  [[111.366,9.261],[116.71,9.217],[116.71,9.488],[111.366,10.071]],
  [[116.664,6.504],[137.314,6.51],[145.724,6.885],[145.724,7.492],[137.302,7.149],[116.664,9.479]],
  [[111.304,17.248],[116.352,16.671],[137.308,14.302],[145.65,14.635],[145.65,15.261],[137.311,14.502],[116.23,18.041],[111.304,18.028]]
 ])slab(ring,'#aaa9a1',.179);
 // End each apron on the corresponding approach. The east arm bends
 // twice before it reaches the parallel residential lane.
 slab([[76,5.227],[99.07,5.227],[99.181,10.414],[76,10.414]]);
 slab([[76,17.693],[99.14,17.693],[99.14,23.038],[76,23.038]]);
 slab([[116.21,18.013],[137.314,14.417],[145.689,14.938],[145.689,23.439],[116.21,23.439]]);
 slab([[116.673,6.542],[137.311,6.54],[145.73,6.911],[145.73,1.028],[116.673,1.028]]);
 yard(75.999,90.262,-37.571,-3.704);yard(93.629,99.133,-14.292,5.255);
 yard(75.995,89.964,22.916,48.261);yard(89.935,99.153,41.093,49.621);
 yard(116.692,145.657,-13.886,1.061);yard(126.119,145.657,-57,-13.864);
 yard(125.223,144.941,23.413,109.472);
 for(const [n,b] of [[41.119,47.219],[65.109,71.206],[89.088,109.472]])yard(115.423,125.246,n,b);
 const windows=shopBays.filter(p=>['明旺电器','赵一鸣零食'].includes(p.name)).map(p=>displayWindow(site,p,glass));
 const glow=pastryShop(site,glass);mark('bakery',133.47,28.968,11.193,10.678);
 function planter(x,z,w,d,n){
  mark('bed',x,z,w,d);
  box('#aba695',x,.308,z,w,.276,d);box('#6e7951',x,.459,z,w-.201,.043,d-.189);
  const m=Math.max(w,d),at=t=>[x+(w>d?t:0),z+(w>d?0:t)];
  for(let i=0;i<n;i++){
   const [u,v]=at(((i+.5)/n-.5)*m);
   trees.tree({x:u,z:v,height:5.52+i%3*.648,crown:3.866,base:.47},Math.round(u*87+v));
  }
  for(let j=0;j<Math.floor(m/.864);j++){
   const [u,v]=at(-m/2+.577+j*.853);
   part('foliage',j%3?'#64834b':'#53724a',u,.776,v,1.31,.937,1.322);
   part('globe',j%2?'#c8775e':'#dcbb66',u+.158,1.213,v,.237,.148,.237);
  }
 }
 for(const p of [[79.812,-15.931,2.956,16.841,3],[86.119,-27.847,2.217,13.992,3],
  [81.415,42.034,2.961,9.461,2],[86.391,31.194,2.788,10.647,2],
  [121.219,-5.332,7.893,2.242,2],[135.244,-9.512,15.732,3.182,3],
  [128.456,43.654,2.236,13.687,3],[141.862,30.364,2.744,17.129,4],
  [128.291,71.124,2.451,15.532,3],[129.152,97.225,19.454,3.417,4],
  [128.572,-36.423,2.661,19.735,4],[142.453,-39.253,2.781,20.364,4]])planter(...p);
 for(const k of [-1,1]){
  for(const z of [-52,-37,-16,25,44.28,67.311,92.679,104.7]){
   if(k<0&&z>99)continue;
   const x=axis(z)+k*6.242;
   mark('tree',x,z,1.196,1.48);
   box('#8d877c',x,.255,z,1.194,.111,1.479);
   for(let j=-6;j<=6;j++)box('#4a5047',x,.327,z+j*.103,1.09,.051,.076);
   trees.tree({x,z,height:6.153+.81*Math.sin(z),crown:3.641,base:.313},435+Math.round(z+70*k));
  }
  for(const z of [-42,-6,29.289,56.428,91.163]){
   const x=axis(z)+k*(k<0&&z===56.428?5.224:5.917);
   mark('lamp',x,z,.421,.421);
   part('stem','#5f6566',x,3.387,z,.163,6.516,.163);
   part('stem','#646b6e',x,.768,z,.391,1.178,.391);
   box('#626865',x-k*.725,6.526,z,1.56,.109,.134,0,0,-k*.221);
   box('#5d6767',x-k*1.858,6.703,z,1.027,.146,.443);
   part('lantern','#fff5cf',x-k*1.853,6.599,z,.893,.074,.357);
  }
 }
 for(const [u,v] of [[96.893,6.943],[95.495,21.119],[125.872,20.386],[115.694,-7.417],[128.254,54.921],[121.491,94.163]]){
  mark('bin',u,v,.607,1.071);litterStation(site,u,v);bins.push({kind:'bin',u,v});
 }
 const labels=binLabels(root,bins);labels.name='永安北路 · 分类桶';
 for(const [x,z] of [[84.172,33.816],[139.937,27.812],[139.937,33.123],[128.245,57.315],[124.258,94.074]]){
  woodSeat(site,x,z);mark('bench',x,z,.765,2.181);
 }
 for(const [x,z,side] of [[81.273,25.621,-1],[121.325,21.911,-1],[133.186,37.16,1],[122.358,-2.406,1]]){
  mark('scooters',x,z,6.357,2.279);
  for(let i=-3;i<=3;i++)box('#eae6d3',x+i*1.034,.239,z,.048,.022,2.167);
  for(let i=-3;i<3;i++)if(i!==1)bikes.push({u:x+(i+.5)*1.034,v:z,side:'永安北路',angle:(side>0?0:Math.PI)+.085*Math.sin(i+x)});
 }
 for(const [x,z,n] of [[137.337,54.628,7],[137.337,78.635,8],[135.737,-24.236,8]]){
  mark('parking',x,z,5.157,n*2.718+.152);
  for(let j=0;j<=n;j++)box('#e6e4dc',x,.209,z+(j-n/2)*2.718,5.153,.036,.073);
  for(let j=0;j<n;j++)if(j%4!==1)cars.car(x,z+(j-(n-1)/2)*2.718,.193,j%2?Math.PI/2:-Math.PI/2,['#d7d4c8','#66737a','#eae9dd','#474644'][j%4],4.439,1.542);
 }
 root.userData.block={fixtures,pads,windows,bikes,estimated:true};
 const rows=addXiguanRows(site,surface,cars,shopBays);
 cars.finish();
 const scooters=addParkedScooters(root,bikes,()=>.222),ground=surface.finish(),controller=site.finish();
 let disposed=false;
 const lightPosition=glow.getWorldPosition(new T.Vector3());
 let night=false,nearCounter=false;
 function updateCounterLight(){
  if(!disposed)updateInteriorLight(glow,night,nearCounter);
 }
 return {...controller,update(camera){
  nearCounter=camera.position.distanceToSquared(lightPosition)<38*38;
  updateCounterLight();
  if(!disposed)rows.update(camera);
  return controller.update(camera);
 },setNight(value){
  night=value;controller.setNight(value);setWindowNight(root,value);glow.intensity=value?22:12;
  updateCounterLight();
 },dispose(){
  if(disposed)return;disposed=true;rows.dispose();labels.material.map.dispose();scooters.dispose();ground.dispose();controller.dispose();
 }};
}
