import * as T from 'three';
import {civicSiteSurveys,civicWorld} from './civic-sites-data.js';
import {clearanceRect} from './road-clearance.js';
import {addKerbsideCars} from './kerbside-cars.js';

const survey=civicSiteSurveys.find(b=>b.id==='ziyuechen');
export const ziyuechenStops=[
 ["东门外望西",[145.3,2.24,79.57],[94.8,9.44,73.29]],
 ["竖排楼名",[117.52,2.31,76.89],[94.9,10.62,74.98]],
 ["东侧山墙",[117.49,2.28,88.34],[94.9,8.94,75.02]],
 ["门卫与道闸",[135.96,2.14,80.11],[124.24,1.81,83.47]],
 ["人行侧门",[131.45,2.13,83.81],[125.91,1.21,82.45]],
 ["入院车道",[128.13,2.22,79.62],[100.37,1.27,77.66]],
 ["拱形车棚",[113.32,2.12,79.46],[109.27,1.61,86.79]],
 ["车棚下",[110.85,2.18,82.58],[114.73,1.32,86.17]],
 ["门前夜景",[138.43,2.32,78.46],[121.41,2.5,81.97]],
 ["楼边绿化",[100.71,2.08,79.08],[96,1.56,70.4]],
 ["楼侧停车",[118.4,2.16,79.2],[106.12,1.59,72.47]],
 ["山墙细部",[104.8,10.09,76.6],[94.9,10.11,75.98]],
 ["楼顶退台",[105.33,24.9,84.31],[82.61,16.98,72.44]],
 ["南侧立面",[91.11,4.43,105.89],[69.2,9.46,80.66]],
 ["长窗和阳台",[72.47,13.93,90.5],[79.69,13.51,80.68]],
 ["东南角落日",[128.98,2.22,111.46],[81.22,9.78,78.58]],
 ["北侧楼下",[83.58,2.18,56.06],[75.61,2.95,63.17]],
 ["向外回望",[100.99,2.21,80.05],[128.34,1.511,79.36]],
 ["楼名夜景",[122.4,2.39,79.65],[94.8,10.16,75.55]],
 ["门区全景",[116.84,47.56,85.17],[108,0.35,77.41]]
].map(([title,eye,target],i)=>{
 const world=([u,y,v])=>{const [x,z]=civicWorld(survey,u,v);return [x,y,z];};
 return {name:'紫悦宸 · '+title,eye:world(eye),target:world(target),id:'ziyuechen-east-'+i,
  keywords:'紫悦宸 紫悦辰 紫悦城 东门 柳根西街 车棚 '+title,address:'参考高德东门与楼侧实景 · 字墙楼号、户型、车棚及绿化位置为估绘'};
});

const iron='#354343',slab='#5d5148',brown='#56483f',rail='#383d39',mullion='#928b7f',edge='#827564';
const pane=['#415255','#596360','#536264','#364449','#5f6563'];
// The three archived B0FFKR097X photos show the eastern gable, the long
// elevation and the roof screen. Use the same vocabulary on unseen blocks.
// Keep the six-storey survey height. The upper glazing fits within that height.
export function addZiyuechenFacade(site,b,number){
 const {u,v,w,d,h,base}=b,level=h/b.levels,top=base+h,front=v+d/2;
 const {box,glass}=site,units=Math.round(w/12.1),pitch=w/units,doors=[];
 function vent(x,y,z,side=false){
  if(side){
   box('#b1aea0',x,y,z,.576,.629,.896);
   for(let k=-2;k<=2;k++)box('#61665e',x+.296,y+.084*k,z,.043,.046,.664);
  }else{
   box('#aca795',x,y,z,.878,.615,.564);
   for(let k=-2;k<=2;k++)box('#626960',x,y+.083*k,z+.295,.64,.038,.037);
  }
 }
 for(const k of [-1,1]){
  const east=k===1,wall=u+k*w/2;
  const panel=(fn,t,y,dz,width,height,off=.107,depth=.116)=>fn(t,wall+k*off,y,v+dz,depth,height,width);
  // Broad solid return for the vertical name, recessed service windows,
  // low balcony parapets and a continuous narrow stair window on the corner.
  for(let f=0;f<b.levels;f++){
   const y=base+level*f;
   for(const [z,a,height] of [[d/2-1.093,1.21,2.24],[1.704,1.002,1.075],[-2.722,2.43,1.939]]){
    panel(box,'#453f38',y+1.775,z,a+.241,height+.249);
    panel(glass,pane[(number+f)%5],y+1.775,z,a,height,.186);
    panel(box,rail,y+1.809,z,a,.067,.266,.061);
    if(a>2)panel(box,mullion,y+1.798,z,.062,height,.272,.057);
   }
   panel(box,brown,y+.442,-2.756,5.59,.751,.349,.728);
   panel(box,slab,y+.126,-2.756,5.88,.187,.417,.859);
   panel(box,edge,y+.834,-2.756,5.713,.068,.383,.757);
   if(east&&f<b.levels-1&&f%3!==1)vent(wall+.416,y+1.246,v-.065,true);
  }
  panel(box,'#4d4840',top+.15,0,d+.36,.624,.057,.283);
  // Rooftop service head and fine rails above the flat end wall.
  box(brown,wall-k*2.23,top+1.558,v+2.716,4.87,2.867,5.83);
  box('#463f37',wall-k*2.23,top+3.044,v+2.716,5.125,.184,6.157);
  box('#736554',wall-k*2.013,top+.948,v-3.296,3.825,1.429,3.438);
  for(let j=-8;j<=8;j++)panel(box,rail,top+.87,j*.998,.055,1.142,-.226,.067);
  for(const y of [.754,1.401])panel(box,rail,top+y,0,d-.231,.051,-.231,.055);
 }
 for(const k of [-1,1]){
  const south=k>0,z=v+k*d/2,depth=number===10&&south?.19:1;
  const panel=(fn,t,x,y,width,height,off=.114,thick=.123)=>fn(t,x,y,z+k*off*depth,width,height,thick*depth);
  panel(box,'#4f463e',u,base+.502,w,1.016,.093,.206);
  for(let f=0;f<=b.levels;f++)panel(box,slab,u,base+f*level+.122,w+.117,.218,.137,.318);
  for(let j=0;j<units;j++){
   const x=u-w/2+pitch*(j+.5);
   const tone=j%2?'#5b4d43':'#625349';
   panel(box,tone,x,base+h/2,2.584,h,.165,.358);
   for(const side of [-1,1]){
    panel(box,'#756455',x+side*1.381,base+h/2,.206,h,.242,.482);
    panel(box,'#8d8e81',x+side*(pitch/2-.202),base+h/2,.098,h,.365,.104);
   }
   panel(box,'#383936',x,base+1.374,2.029,2.649,.406,.169);
   for(const side of [-1,1]){
    panel(glass,'#3c4a4a',x+side*.458,base+1.691,.831,1.656,.542);
    panel(box,'#bcb19b',x+side*.139,base+1.415,.047,.539,.639,.061);
   }
   panel(box,'#766858',x,base+2.896,3.086,.176,.742,1.566);
   panel(glass,'#dec694',x,base+2.771,.702,.066,.886,.248);
   if(!south)doors.push([x,z]);
   for(let f=0;f<b.levels;f++){
    const y=base+f*level;
    if(f){
     panel(glass,pane[(f+j)%5],x,y+1.693,1.757,1.634,.377);
     panel(box,rail,x,y+1.702,1.808,.072,.452,.054);
    }
    for(const side of [-1,1]){
     const a=x+side*.307*pitch,span=pitch*.312,upper=f===b.levels-1;
     panel(box,'#4c423b',a,y+1.677,span+.233,upper?2.757:2.042,.156,.247);
     panel(glass,pane[(f+number+j+side)%5],a,y+1.713,span,upper?2.528:1.836,.287,.091);
     for(const t of [-1,1])panel(box,mullion,a+t*span*.196,y+1.708,.066,upper?2.623:1.903,.352,.062);
     panel(box,rail,a,y+2.123,span,.068,.356,.075);
     if(south){
      panel(box,tone,a,y+.421,span+.26,.654,.337,.676);
      panel(box,slab,a,y+.116,span+.412,.157,.412,.831);
      if((j+f+side+number)%4===0&&depth===1)vent(a+side*span*.352,y+1.123,z+.655);
     }
    }
   }
  }
  panel(box,'#534639',u,top+.34,w+.583,.526,.282,.656);
  for(let j=0;j<Math.floor(w/2.2);j++)panel(box,rail,u-w/2+1.2+2.2*j,top+.947,.066,1.075,-.19,.067);
  for(const y of [.852,1.462])panel(box,rail,u,top+y,w,.056,-.194,.064);
 }
 return {number,doors,units};
}

function verticalName(site,b){
 // Transparent glyphs keep the wall visible behind the three characters.
 const canvas=document.createElement('canvas');canvas.width=320;canvas.height=1280;
 const ctx=canvas.getContext('2d');
 ctx.font='bold 275px "STKaiti","KaiTi","Microsoft YaHei",sans-serif';
 ctx.textBaseline='middle';ctx.textAlign='center';
 for(const [i,glyph] of [...'紫悦宸'].entries()){
  ctx.fillStyle='#433b34';ctx.fillText(glyph,169,224+i*409);
  ctx.fillStyle='#f2efe2';ctx.fillText(glyph,160,211+i*409);
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const mat=new T.MeshStandardMaterial({map,alphaTest:.38,roughness:.62,emissive:'#77695a',emissiveMap:map,emissiveIntensity:.17});
 const mesh=new T.Mesh(new T.PlaneGeometry(3.155,12.62),mat);
 mesh.name='紫悦宸 · 东山墙竖排楼名';mesh.rotation.y=Math.PI/2;
 mesh.position.set(b.u+b.w/2+.092,b.base+11.77,b.v+4.72);
 site.root.add(mesh);
 return map;
}

// East entrance, aligned to the existing mapped gate. Keep one unobstructed
// passage on each side of the low red welcome panel.
export function addZiyuechenGate(site,masses,facades,surface){
 const {box,glass,part}=site;
 const texture=verticalName(site,masses.find(b=>b.id==='ziyuechen-12'));
 const objects=[],cars=[];
 function reserve(kind,x,z,w,d){
  objects.push({kind,x,z,ring:clearanceRect(x,z,w,d)});
 }
 function paving(x,z,w,d,t,y,kind='paving'){
  surface.polygon(clearanceRect(x,z,w,d),t,y,kind);
 }
 const [gx,gz]=survey.gate;
 paving(112.41,80.693,33.92,21.773,'#a9a494',.303);
 paving(112.63,gz-.411,33.48,5.155,'#737977',.341,'asphalt');
 paving(96.883,74.154,1.49,8.925,'#b9b3a0',.325);
 paving(98.035,63.99,2.16,13.176,'#b9b3a0',.324);
 paving(111.31,83.791,31.705,2.076,'#aaa288',.327);
 for(const z of [gz-2.798,gz+1.93])paving(112.65,z,33.21,.101,'#d7d4c3',.352);
 for(let j=0;j<7;j++)paving(121.27,gz-2.264+j*.607,2.467,.263,'#c6c8b7',.359);
 // The adjacent Xingping trace bends past the gate. Span the unmapped
 // ground seam with an apron and flare the mouth at its centre line.
 const approach=[];
 function approachPad(x,z,w,d,t,y,kind='paving'){
  paving(x,z,w,d,t,y,kind);approach.push(clearanceRect(x,z,w,d));
 }
 approachPad(137.53,80.447,16.54,20.032,'#a49f90',.308);
 approachPad(149.12,79.31,7.432,7.152,'#a6a597',.316);
 approachPad(141.202,gz-.411,23.81,5.155,'#737977',.341,'asphalt');
 for(const z of [gz-2.798,gz+1.93])approachPad(138.714,z,18.754,.101,'#d7d4c3',.352);
 approachPad(136.15,83.791,18.312,2.076,'#aaa288',.327);
 for(const [i,[x,z,w,d]] of [[134.522,73.354,8.339,3.799],[137.783,87.646,12.127,3.954]].entries()){
  approach.push(clearanceRect(x,z,w,d));
  paving(x,z,w,d,'#71884c',.382,'ground');
  for(const k of [-1,1]){
   box('#939588',x,.431,z+k*(d/2-.101),w,.217,.198);
   box('#939588',x+k*(w/2-.112),.432,z,.218,.218,d-.349);
   site.trees.tree({x:x+k*w*.33,z,height:6.6+i*.75,crown:4.13,base:.391},783+i*27+k);
   part('stem','#deddd1',x+k*w*.33,1.019,z,.51,1.167,.51);
   for(let j=0;j<8+i*4;j++)part('foliage',j%3?'#54713d':'#6c844f',x-w/2+.662+j,.836,z+k*1.146,1.194,.961,1.066);
  }
  part('stem',iron,x,2.787,z,.145,4.94,.145);
  box(iron,x,5.276,z,.532,.105,.549);
  glass('#efdfbd',x,5.594,z,.431,.572,.433);
  part('roof',iron,x,5.881,z,.773,.245,.762);
 }
 // Raised barrier on the north edge, separate walk-in opening to the south.
 reserve('barrier',gx-.495,gz-3.114,.705,.74);
 box('#515c59',gx-.495,1.011,gz-3.114,.597,1.423,.566);
 box('#e5d8bb',gx-.495,3.285,gz-3.114,.129,3.234,.142);
 for(let j=0;j<5;j++)box('#b04936',gx-.495,1.993+j*.601,gz-3.114,.139,.266,.151);
 glass('#aaca9a',gx-.177,1.326,gz-3.114,.049,.147,.273);
 const px=gx-.352,pz=gz+2.897;
 reserve('welcome',px,pz,.538,1.794);
 box('#8f2d21',px,.962,pz,.144,1.106,1.639);
 for(const k of [-1,1]){
  box(iron,px,1.065,pz+k*.817,.205,1.487,.155);
  box('#c8a459',px+.088,.964+.487*k,pz,.03,.037,1.563);
 }
 site.sign('紫悦宸欢迎您',px+.11,1.009,pz,1.553,.52,Math.PI/2,'#8f2d21','#e2bc68');
 // Corrugated service hut and framed windows beside the gate.
 reserve('hut',123.203,87.641,8.23,5.966);
 box('#485a57',123.203,1.948,87.641,7.517,3.279,5.337);
 for(let j=0;j<41;j++)box('#384946',119.54+j*.183,1.96,84.94,.064,3.185,.12);
 for(let j=0;j<29;j++)box('#3b4b48',127.018,1.964,85.12+j*.18,.134,3.197,.056);
 box('#364b47',123.2,3.667,87.641,8.166,.223,5.94);
 box('#89513a',127.114,1.791,86.167,.16,2.953,1.86);
 box('#c7c6b6',127.218,1.589,86.167,.117,2.404,1.476);
 glass('#3d5757',127.237,2.946,86.167,.088,.242,1.49);
 box('#6e6652',127.317,1.65,85.566,.103,.372,.085);
 for(let j=0;j<3;j++){
  const x=120.961+j*1.449;
  box('#c3c4b6',x,2.013,84.83,1.457,1.606,.165);
  glass('#527071',x,2.015,84.726,1.321,1.455,.079);
  box(iron,x,2.196,84.664,1.344,.068,.042);
 }
 box('#b2afa0',122.398,1.211,84.738,4.572,.106,.368);
 for(const k of [-1,1]){
  const x=125.817;
  box(k>0?'#bab277':'#8b3527',x,2.063+k*.338,84.753,1.467,.645,.078);
  for(let j=-1;j<=1;j++)box(k>0?iron:'#e8d8be',x,2.063+k*.338+j*.137,84.697,1.125,.047,.037);
 }
 // Shallow barrel roof. The translucent bays are separated by curved
 // galvanised ribs like those in both sunset views.
 const roofX=108.925,roofZ=87.421,span=16.274;
 reserve('shelter',roofX,roofZ,span+.212,5.99);
 paving(roofX,roofZ,span+.222,6.156,'#8c9189',.336);
 const arc=j=>{const a=(j-6)*Math.PI/16;return [2.45+1.565*(Math.cos(a)-.383),roofZ+3.176*Math.sin(a)];};
 const sheets=[];
 for(let j=0;j<12;j++){
  const [y,z]=arc(j),[y1,z1]=arc(j+1),a=-Math.atan2(y1-y,z1-z),d=Math.hypot(y1-y,z1-z);
  for(let k=-4;k<=4;k++)part('box','#aeb7af',roofX+span*k/8,(y+y1)/2,(z+z1)/2,.084,.092,d+.019,0,a);
  const l=roofX-span/2,r=roofX+span/2;
  sheets.push(l,y,z,l,y1,z1,r,y,z,r,y,z,l,y1,z1,r,y1,z1);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(sheets,3));geo.computeVertexNormals();
 const roof=new T.Mesh(geo,new T.MeshStandardMaterial({color:'#668985',side:T.DoubleSide,roughness:.418,transparent:true,opacity:.53,depthWrite:false}));
 roof.name='紫悦宸 · 弧顶非机动车棚';site.root.add(roof);
 for(const k of [-1,1]){
  for(let j=-4;j<=4;j++)box(iron,roofX+span*j/8,1.389,roofZ+k*2.93,.092,2.259,.096);
  for(const t of [2,4,6]){const [y,z]=arc(6+k*t);box(iron,roofX,y-.05,z,span+.136,.074,.091);}
 }
 for(let j=-7;j<=7;j++){
  const x=roofX+j*.985;
  box('#d9d5c5',x,.344,roofZ,.08,.014,3.52);
  box('#64766e',x,1.137,roofZ+1.56,.089,1.565,.1);
  box('#ece4c8',x,1.702,roofZ+1.54,.242,.321,.17);
  if(j%4===1||j%4===-2)continue;
  const tone=['#42635e','#ac4d41','#a7afa8','#435267','#745739'][(j+10)%5];
  for(const k of [-1,1]){
   part('globe','#2f3333',x,.604,roofZ+k*.636,.132,.543,.54);
   box('#a7ab9e',x,.603,roofZ+k*.636,.167,.152,.147);
  }
  box(tone,x,.79,roofZ+.435,.476,.455,.892);
  box('#34322d',x,1.034,roofZ+.416,.482,.147,.789);
  box(iron,x,.644,roofZ-.231,.297,.081,.766);
  box(tone,x,.967,roofZ-.66,.318,.797,.242);
  box(iron,x,1.393,roofZ-.62,.718,.066,.078);
  box('#a9a993',x,1.07,roofZ-.922,.479,.281,.338);
  box('#eddfbc',x,1.306,roofZ-.821,.261,.137,.057);
 }
 // The east-facing reference includes a tall tree, clipped shrubs and cars.
 for(const [i,[x,z,w,d]] of [[98.783,72.725,1.995,5.572],[117.362,72.963,5.409,5.964],[123.786,72.74,5.718,5.642],[98.078,87.052,3.858,6.147]].entries()){
  reserve('planting',x,z,w,d);
  paving(x,z,w,d,'#71884c',.394,'ground');
  for(const k of [-1,1]){
   box('#949988',x,.443,z+k*(d/2-.102),w,.235,.198);
   box('#949988',x+k*(w/2-.102),.44,z,.196,.24,d-.349);
  }
  site.trees.tree({x,z,height:[11.52,6.17,5.66,7.01][i],crown:i?3.98:4.13,base:.407},161+i*31);
  part('stem','#d3d3bd',x,1.114,z,.559,1.384,.559);
  for(let j=0;j<12;j++){
   const t=j*Math.PI/6;
   part('foliage',j%2?'#476534':'#658048',x+Math.cos(t)*(w/2-.725),.947,z+Math.sin(t)*(d/2-.813),1.225,1.183,1.311);
  }
 }
 for(let i=0;i<5;i++){
  const u=101.312+2.903*i,v=73.165;
  reserve('car',u,v,2.771,5.587);
  paving(u,v,2.872,5.75,'#86897f',.317,'asphalt');
  for(const k of [-1,1])box('#d6d3bb',u+k*1.392,.328,v,.06,.018,5.578);
  box('#424b48',u,.41,v-2.288,1.72,.17,.182);
  if(i!==3)cars.push({u,v,model:['crossover','saloon','estate','saloon','hatch'][i],paint:['#cfd2c9','#435256','#e3e0d2','#928476','#717b81'][i],angle:Math.PI/2,label:'紫悦宸 · 东门车位'});
 }
 addKerbsideCars(site.root,cars,.33);
 for(const k of [-1,1]){
  const x=118.152+.342*k;
  box(k>0?'#355c65':'#456855',x,.891,85.72,.647,1.121,.645);
  box('#26312d',x,1.233,85.384,.459,.143,.057);
  box('#d5d4bb',x,.849,85.385,.262,.183,.036);
 }
 box(iron,118.152,1.564,85.72,1.526,.135,.877);
 reserve('bin',118.152,85.72,1.54,.933);
 site.root.userData.ziyuechen={objects,facades,cars,roof,approach};
 return ()=>texture.dispose();
}
