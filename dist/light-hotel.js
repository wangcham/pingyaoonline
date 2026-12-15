import * as T from 'three';
import {createUrbanBatch} from './urban-batch.js';
import {createCommerceMaterials} from './local-commerce-materials.js';

const angle=.108,c=Math.cos(angle),s=Math.sin(angle),ox=-1384.274737894,oz=294.929567913;
export const lightHotelGround=(x,z)=>[ox+c*x+s*z,oz-s*x+c*z];
const world=([x,h,z])=>{const [u,v]=lightHotelGround(x,z);return [u,h,v];};
export const lightHotelStops=[
 ["酒店两进院",[24.2,25.7,28.2],[0.05,2.54,0.07]],
 ["南楼外观",[8.19,4.46,21.78],[6.08,4.11,13.72]],
 ["牌匾与穿堂",[7.82,2.07,19.56],[7.92,4.53,14.41]],
 ["穿楼通道",[8.03,1.93,15.87],[8.03,1.88,-4.91]],
 ["北楼横匾",[8.09,2.08,4.04],[7.21,4.56,-3.85]],
 ["院内向西",[12.37,2.1,1.95],[-6.66,2.25,0.73]],
 ["砖券灯廊",[-9.24,2.04,2.58],[-4.15,2.65,-2.13]],
 ["落地长窗",[-6.33,4.56,3.83],[-7.9,6.45,-3.41]],
 ["灯带夜景",[13.41,2.37,3.51],[-3.5,3.66,-0.75]],
 ["大堂门口",[-2.98,1.94,-0.75],[-2.91,2.07,-10.55]],
 ["接待台",[-2.97,1.96,-6.24],[-2.94,1.96,-12.22]],
 ["吊灯与木饰面",[0.51,2.06,-7.88],[-3.1,2.58,-12.89]],
 ["西侧沙发",[-3.75,1.81,-7.47],[-7.4,1.29,-8.77]],
 ["院内花箱",[-11.54,1.98,1.53],[-7.19,1.13,3.68]],
 ["咖啡厅灯牌",[0.38,2.05,1.96],[-0.29,2.78,5.92]],
 ["八号楼窗座",[-2.93,1.97,7.73],[-5.77,1.56,11.39]],
 ["红笺与书架",[-4.09,1.94,10.34],[-6.99,1.55,8.41]],
 ["临窗回望",[-2.9,1.81,11.89],[-2.94,1.82,3.29]],
 ["咖啡厅夜灯",[-1.76,1.91,9.41],[-6.78,1.88,10.48]],
 ["北巷出楼",[8.01,1.93,-18.61],[8.01,2.02,6.45]]
].map(([title,eye,target],i)=>({
 name:'光影主题酒店 · '+title,id:'light-hotel-'+i,eye:world(eye),target:world(target),
 keywords:'又见平遥 光影主题酒店 八号楼 十二号楼 8号楼 12号楼 咖啡厅 '+title,
 address:'顺城路154号 · 参考高德点位及照片，院落、朝向与室内为估绘'
}));

// Two nearby POIs, no traced footprints. Keep the outline of the previous
// 29 × 32 m inferred parcel, including unobstructed approaches to both gates.
export const lightHotelWings=[
 {id:'west-interior-211',poi:'B0FFIRW4UM',gcj:[112.172592,37.202033],no:12,front:-3.6,back:-14.46,face:1,height:13.67},
 {id:'west-interior-212',poi:'B0L0Y56KJQ',gcj:[112.172522,37.201925],no:8,front:6,back:14.37,face:-1,height:10.62}
];
const rect=(l,r,t,b)=>[[l,t],[r,t],[r,b],[l,b]].map(v=>lightHotelGround(...v));
function wingRecord(wing){
 const {front,back,face,height,no}=wing,[x,z]=lightHotelGround(0,(front+back)/2);
 const t=front+.38*face,b=back+.36*face,e=front-.47*face;
 const room=[[-4.27,t],[-1.65,t],[-1.65,e],[1.75,e],[1.75,b],[-7.69,b],[-7.69,e],[-4.27,e]].map(v=>lightHotelGround(...v));
 return {...wing,name:'光影主题酒店'+no+'号楼',x,z,w:28,d:Math.abs(front-back),angle,
  ring:rect(-14,14,front,back),holes:[rect(5.37,10.63,t,back-.4*face),room],holeHeights:[4.12,3.92],
  buildingType:'hotel',floors:no===8?3:4,levels:no===8?3:4,height,
  footprintSource:'inferred-parcel',heightSource:'estimated-photo-levels',estimated:true,approximate:true,footprintEstimated:true};
}

const iron='#302d2a',mortar='#a69d8f',brick='#8a8071',wood='#633f31',brass='#b79056';
function hotelMarquee(root,labels,x,y,z,width,height,yaw,arched=false){
 const canvas=document.createElement('canvas');canvas.width=arched?768:1280;canvas.height=arched?492:260;
 const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 g.fillStyle='#262426';g.fillRect(0,arched?135:0,w,h);
 if(arched){g.beginPath();g.arc(384,190,189,0,Math.PI*2);g.fill();g.fillRect(158,96,452,201);}
 g.fillStyle='#fff3ce';
 const bulb=(u,v)=>{g.beginPath();g.arc(u,v,arched?10:6,0,Math.PI*2);g.fill();};
 for(let j=0;j<=24;j++){
  const u=18+(w-36)*j/24;
  bulb(u,h-16);
  if(!arched||j<=5||j>=19)bulb(u,arched?153:16);
 }
 for(let j=1;j<7;j++)for(const u of [18,w-18])bulb(u,arched?153+(h-169)*j/7:16+(h-32)*j/7);
 if(arched)for(let i=0;i<13;i++){
  const a=Math.PI*i/12;bulb(384+170*Math.cos(a),194-170*Math.sin(a));
 }
 const lens=arched?384:174;
 g.strokeStyle='#dfdcd3';g.lineWidth=6;
 for(const [dx,r] of [[0,62],[0,41],[-26,62]]){
  g.beginPath();g.arc(lens+dx,133,r,0,Math.PI*2);g.stroke();
 }
 g.textAlign='center';g.fillStyle='#d1444c';g.font='bold 116px "Microsoft YaHei",sans-serif';
 g.fillText('光·影主题酒店',arched?384:748,arched?417:148,arched?649:922);
 g.fillStyle='#f0e7cf';g.font='bold 38px Arial';
 g.fillText('LIGHT AND SHADOW THEME HOTEL',arched?384:745,arched?268:211,arched?628:935);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const mat=new T.MeshStandardMaterial({map,alphaTest:.5,emissive:'#ffe5c4',emissiveMap:map,emissiveIntensity:.17});
 const mesh=new T.Mesh(new T.PlaneGeometry(width,height),mat);
 mesh.position.set(x,y,z);mesh.rotation.y=yaw;mesh.name='光影灯牌 · '+labels.length;
 root.add(mesh);labels.push(mat);
}

function wingShell(root,batch,skin,labels,wing){
 const {box,part}=batch,{face:f,back,front,height:h,floors}=wing;
 const width=28,depth=wing.d,mid=(front+back)/2;
 const wall=(...p)=>skin.box('brick',brick,...p);
 const trim=(...p)=>skin.box('stone',mortar,...p);
 // Deep ground floor passages, recessed doors and closed service areas.
 wall(-10.93,2.161,mid,6.14,4.32,depth);
 wall(3.57,2.161,mid,3.54,4.32,depth);
 wall(12.34,2.161,mid,3.32,4.32,depth);
 wall(-2.98,2.159,back+f*.126,9.86,4.32,.257);
 wall(0,(h+4.18)/2,mid,width,h-4.18,depth);
 box('#423f39',0,h+.045,mid,28.23,.141,depth+.22);
 for(const side of [-1,1]){
  const x=side*13.97;
  box('#433b32',x,h-.08,mid,.376,.184,depth+.35);
  part('lamp','#ffcf73',x+side*.195,h-.193,mid,.069,.075,depth+.24);
  for(let j=0;j<3;j++){
   for(let k=0;k<floors-1;k++){
    const z=mid+(j-1)*depth*.304,y=5.927+k*3.046;
    box(iron,side*14.071,y,z,.151,1.887,1.432);
    batch.window('#53656a',side*14.164,y,z,.047,1.677,1.194);
    box(wood,side*14.212,y,z,.056,1.776,.072);
   }
  }
  const u=8+side*2.668;
  for(const y of [.47,1.02,3.75])trim(u,y,mid,.171,.187,depth);
  for(const v of [-1,1]){
   const z=mid+v*depth*.264;
   box(iron,u-side*.103,2.343,z,.155,1.964,1.363);
   box('#b9a179',u-side*.193,2.343,z,.047,1.791,1.193);
   for(let j=-3;j<=3;j++)box(wood,u-side*.245,2.344,z+j*.157,.071,1.847,.046);
   for(const y of [1.674,2.061,2.649,3.042])box(wood,u-side*.246,y,z,.075,.052,1.183);
   part('lamp','#ffdc8a',u-side*.214,3.189,z,.078,.084,1.17);
  }
 }
 for(let i=0;i<6;i++){
  const z=front-f*(i+.51)*depth/6;
  box(wood,8,4.104,z,5.481,.159,.164);
  if(i%2===0)part('lamp','#ffe4a6',8,4.008,z,.921,.052,.119);
 }
 for(const [z,d] of [[front,f],[back,-f]]){
  trim(0,h-.24,z+.054*d,28.24,.296,.352);
  part('lamp','#ffce81',0,h-.391,z+.223*d,28.23,.069,.068);
  for(const x of [-13.71,-8.041,2.124,5.095,10.935,13.71]){
   wall(x,2.134,z+d*.073,.542,4.221,.381);
   for(const y of [.429,.939,3.826,4.119])trim(x,y,z+d*.105,.653,.152,.479);
  }
  for(let k=0;k<floors-1;k++){
   const y=5.926+k*3.046;
   if(k)trim(0,y-1.334,z+.038*d,28.084,.132,.216);
   for(let j=-5;j<=5;j++){
    const x=2.477*j;
    if(k===0&&j>=2&&j<=4)continue;
    box(iron,x,y,z+.057*d,1.378,1.924,.157);
    batch.window('#586169',x,y,z+.149*d,1.174,1.72,.076);
    box('#483c32',x,y,z+.194*d,.078,1.78,.074);
    trim(x,y-.994,z+.106*d,1.537,.142,.322);
   }
  }
  for(let j=-10;j<=3;j++){
   if(z===front&&j>=-6&&j<=1)continue;
   const x=j*1.196;
   box(iron,x,2.229,z+.072*d,1.124,2.772,.191);
   batch.window('#465058',x,2.241,z+.189*d,.977,2.541,.076);
   box(brass,x,2.75,z+.233*d,.989,.056,.064);
  }
  box(iron,8,4.995,z+d*.128,5.494,1.239,.232);
  hotelMarquee(root,labels,8,4.995,z+d*.259,5.356,1.1,d>0?0:Math.PI);
 }
 // Door glazing, lintels and interior threshold.
 for(const [l,r] of [[-7.89,-4.356],[-1.567,1.873]]){
  const w=r-l,u=(l+r)/2;
  box(wood,u,2.196,front,w,4.152,.282);
  for(let j=0;j<3;j++){
   const x=l+(j+.5)*w/3;
   box('#566766',x,2.024,front,w/3-.131,2.86,.363);
   box(brass,x,2.967,front,w/3-.127,.079,.401);
  }
 }
 box(wood,-2.956,3.841,front,3.044,.767,.418);
 for(const x of [-4.373,-1.528]){
  box(iron,x,1.928,front,.124,3.447,.465);
  box(brass,x,1.558,front+f*.28,.069,.642,.102);
 }
 box('#753b33',-2.956,.196,front+f*.527,2.702,.036,1.155);
}

function reception(batch,skin){
 const {box,part}=batch;
 box('#5d4e3d',-2.96,4.143,-8.983,9.813,.188,10.611);
 skin.box('stone','#a18d71',-2.979,.133,-8.952,9.719,.136,10.769);
 for(let j=0;j<8;j++)box('#534639',-2.984,.205,-4.406-j*1.294,9.597,.008,.021);
 for(const x of [-7.76,1.719])box('#aa967e',x,2.163,-8.989,.123,4.018,10.511);
 for(let j=-3;j<=3;j++)box(iron,-2.971+j*1.533,3.933,-8.916,.109,.221,10.323);
 for(let j=0;j<7;j++)box(iron,-2.971,3.937,-4.18-j*1.569,9.691,.214,.138);
 for(let j=-1;j<=1;j++)for(let k=0;k<4;k++)part('lamp','#ffe9bd',-2.975+j*1.541,4.019,-4.957-k*1.558,1.276,.08,1.376);
 for(const x of [-5.954,-.028]){
  for(let j=0;j<2;j++){
   box('#ccbd9d',x,3.811,-6.235-j*4.382,1.277,.146,1.026);
   for(let k=-3;k<=3;k++)box('#736653',x,3.728,-6.234-j*4.382+.088*k,.779,.045,.046);
  }
 }
 for(let j=0;j<3;j++){
  const z=-5.941-2.283*j;
  box(iron,-2.975,3.718,z,9.266,.033,.026);
  for(let k=-4;k<=4;k++){
   const x=-2.975+k*1.01;
   box(iron,x,3.537,z,.024,.356,.028);
   part('bulb','#ffdfa3',x,3.272,z,.127,.184,.131);
  }
 }
 // A continuous chevron backdrop and faceted check-in desk.
 box('#3f3026',-2.979,2.156,-13.748,8.604,4.212,.147);
 for(let j=-4;j<=4;j++){
  const x=-2.979+j*.902;
  for(let k=0;k<7;k++)for(const d of [-1,1]){
   part('box',k%2?'#a67c51':'#87613d',x+d*.222,.549+k*.49,-13.623,.569,.189,.094,0,0,d*.753);
  }
  box('#342721',x+.424,2.294,-13.526,.061,4.087,.094);
  if(j%2===0)part('lamp','#fed988',x+.423,2.454,-13.409,.107,.547,.152);
 }
 box('#4b3a31',-3.381,.778,-11.019,5.154,1.146,1.006);
 for(let j=-2;j<=2;j++)box(j%2?'#625145':'#715e4d',-3.381+j*1.013,.779,-10.469,1.017,1.116,.213,.069*j);
 box('#9a8065',-3.381,1.373,-10.971,5.24,.091,1.245);
 for(const d of [-1,1]){
  const x=-3.381+d*2.067;
  part('stem',brass,x,1.595,-10.968,.138,.414,.141);
  part('shade','#ffe7b9',x,1.835,-10.968,.426,.321,.427);
  box(iron,-3.381+d*.901,1.561,-11.154,.627,.281,.072);
  const u=-2.955+d*3.874;
  part('pot','#6b4437',u,.532,-12.908,.785,.677,.789);
  for(let j=0;j<16;j++){
   const a=j*2.399,r=.24+j%4*.097;
   part('foliage',j%2?'#5f763d':'#466032',u+r*Math.sin(a),1.289+j%4*.179,-12.908+r*Math.cos(a),.344,1.224,.312,a,.713);
  }
 }
 for(const z of [-6.043,-8.481]){
  box(iron,-7.655,2.576,z,.075,1.419,1.089);
  box('#cba770',-7.611,2.576,z,.036,1.277,.954);
  for(let j=-2;j<=2;j++)part('box','#734734',-7.587,2.479+j*.156,z,.042,.065,.622,0,j*.313);
 }
 for(const z of [-6.043,-8.481]){
  box('#b8a07e',-6.99,.569,z,1.017,.714,1.71);
  box('#af936e',-7.399,1.081,z,.234,.966,1.718);
  box('#cdb48b',-6.948,.941,z,.869,.14,1.557);
  for(const d of [-1,1])box('#af9576',-6.984,.862,z+d*.806,1.018,.424,.141);
 }
 box('#3c2f25',1.592,1.925,-8.156,.216,3.294,4.27);
 for(let j=-4;j<=4;j++){
  box('#bc925b',1.463,2.037,-8.156+j*.439,.073,2.903,.376);
  part('oct','#4d3928',1.411,2.25,-8.156+j*.439,.322,.078,.322,0,0,Math.PI/2);
 }
}

function cafe(batch,skin){
 const {box,part}=batch;
 const red='#ab282b',cream='#e2ceb1';
 skin.box('stone','#b8a286',-2.983,.128,10.136,9.667,.143,8.286);
 box('#f0e5d2',-2.965,2.217,14.041,9.664,4.104,.156);
 box('#b59572',-2.98,4.099,10.053,9.646,.155,7.983);
 for(const x of [-7.74,1.708])box('#eee8d7',x,2.163,10.033,.174,4.08,7.935);
 for(let j=-3;j<=3;j++)box(wood,-2.971+j*1.453,3.972,10.158,.108,.166,7.972);
 // Wraparound bench, individual patterned cushions and corner table.
 box(wood,-7.041,.403,10.439,.919,.425,5.796);
 box(cream,-7.028,.691,10.445,.952,.182,5.795);
 box(wood,-4.738,.401,13.202,5.612,.423,.946);
 box(cream,-4.742,.691,13.206,5.667,.185,.953);
 for(let j=0;j<4;j++){
  const x=-6.384+j*1.178;
  part('box',j%2?red:'#4c787a',x,1.104,13.446,.724,.683,.213,-.114,-.216);
  part('box',cream,x,1.101,13.298,.224,.218,.041,0,0,Math.PI/4);
  const z=8.673+j*1.119;
  part('box',j%2?'#6a928d':red,-7.284,1.104,z,.21,.649,.662,.033,0,.181);
  box('#e7b05a',-7.151,1.082,z,.044,.229,.234);
 }
 for(const [x,z] of [[-5.433,11.363],[.068,10.547]]){
  part('round',wood,x,.938,z,1.283,.088,1.282);
  part('stem',iron,x,.543,z,.099,.704,.101);
  part('round',iron,x,.241,z,.541,.073,.54);
  part('stem',cream,x+.211,1.078,z,.142,.192,.143);
  part('stem','#584337',x+.211,1.174,z,.124,.009,.124);
  part('round','#a47a50',x+.086,.612,z-.929,.585,.092,.588);
  for(const dx of [-.156,.156])for(const dz of [-.158,.158])box(iron,x+.086+dx,.391,z-.929+dz,.046,.391,.047);
  box('#392c25',x,3.37,z,.031,1.408,.034);
  part('shade','#80573b',x,2.678,z,.58,.189,.58);
  part('bulb','#ffe7aa',x,2.546,z,.196,.184,.194);
 }
 box(wood,-7.38,1.757,8.561,.763,.094,2.764);
 for(let j=0;j<25;j++)box(['#ad543d','#486476','#aa8c52','#5d483f'][j%4],-7.149,1.981,7.354+.101*j,.265,.358+.062*Math.sin(j),.086);
 // Recessed light well, books, shelf supports and a single leafy pot.
 box(wood,-5.593,2.59,13.931,3.516,1.969,.164);
 box('#95a8a8',-5.593,2.591,13.826,3.348,1.841,.078);
 for(const u of [-6.466,-4.72])box(wood,u,2.599,13.758,.066,1.873,.074);
 for(const y of [2.016,3.161])box(wood,-5.58,y,13.75,3.451,.066,.066);
 for(const v of [7.591,9.49])box(wood,-7.539,1.594,v,.288,.302,.064);
 part('pot','#936345',-4.521,1.776,13.495,.308,.329,.303);
 for(let j=0;j<11;j++)part('foliage',j%2?'#48693c':'#63834b',-4.521+.168*Math.sin(j*2.4),2.023+.119*Math.cos(j),13.495+.138*Math.cos(j*2.4),.118,.446,.117,j*2.4,.899);
 box(wood,-5.52,1.553,13.56,3.617,.104,.691);
 for(let j=0;j<12;j++)box(j%2?'#806d5a':'#517480',-6.98+.124*j,1.769,13.591,.109,.342+.042*Math.cos(j),.238);
 // Lacquered wishing slips hang on branches in the cafe photo.
 for(let i=0;i<4;i++){
  const z=8.134+i*1.39;
  part('box','#4d3529',-4.325,3.65,z,6.496,.078,.085,-.059*i,0,.041);
  for(let j=0;j<6;j++){
   const x=-6.898+j*1.068+.257*Math.cos(i+j);
   const v=z+.147*i*(x+4.325)/2.5,h=.354+.334*Math.abs(Math.sin(i*3+j));
   box(red,x,3.611-h/2,v,.014,h,.014);
   box(j%3?red:'#841e28',x,3.471-h,v,.137,.287,.026,.634*j);
   box('#e7b064',x,3.488-h,v,.071,.069,.031,.634*j);
   box(red,x,3.217-h,v,.036,.252,.036);
  }
 }
}

function arcade(root,batch,skin,labels){
 const {box,part}=batch;
 skin.box('stone','#9a9891',0,.053,0,28.949,.166,31.998);
 // Extend paving to the edges of the adjoining lanes, keeping both
 // approaches connected even where the earlier block had a blank gable.
 for(const d of [-1,1]){
  skin.box('stone','#979792',0,.063,d*18.987,28.94,.13,6.116);
  for(const x of [-10.88,-3.281,3.712,12.667]){
   const z=d*20.865;
   box('#767469',x,.365,z,2.974,.48,1.414);
   for(let j=-2;j<=2;j++){
    part('foliage',j%2?'#637c44':'#4c6637',x+j*.557,.926,z,1.113,1.183,1.355);
    part('globe','#a94839',x+j*.557,1.418,z,.241,.193,.229);
   }
  }
 }
 for(const z of [-15.198,-2.656,5.064,15.062])box('#62594e',0,.14,z,28.776,.01,.11);
 for(const x of [5.45,10.55])box('#66665d',x,.143,0,.087,.012,31.848);
 for(let i=0;i<5;i++){
  const x=-12.618+i*3.243;
  for(let j=0;j<17;j++){
   const a=(j+.5)*Math.PI/17,u=x+1.586*Math.cos(a),y=2.264+1.241*Math.sin(a);
   part('box',j%2?'#9f9283':'#ac9f8f',u,y,-1.82,.315,.338,.578,0,0,a+Math.PI/2);
   part('lamp','#ffba54',u,2.264+1.206*Math.sin(a),-1.51,.323,.064,.081,0,0,a+Math.PI/2);
   box(brick,u,(y+4.104)/2,-1.831,.287,4.132-y,.453);
  }
 }
 for(let k=0;k<6;k++){
  const x=-14.24+k*3.243;
  skin.box('brick',brick,x,1.309,-1.841,.479,2.524,.567);
  for(const y of [.373,.736,2.259,2.414])box(mortar,x,y,-1.84,.625,.119,.709);
 }
 skin.box('stone',mortar,-6.115,4.183,-2.648,16.917,.257,2.284);
 for(let i=0;i<53;i++)box('#a69983',-14.239+i*.314,4.684,-1.731,.166,.857,.211);
 box('#bcaf93',-6.071,5.084,-1.747,16.967,.123,.364);
 part('lamp','#ffcf87',-6.071,4.336,-1.631,16.977,.067,.112);
 hotelMarquee(root,labels,-.097,2.975,5.731,2.837,1.786,Math.PI,true);
 for(let j=0;j<6;j++){
  const u=-13.002+j*1.272;
  box(iron,u,3.872,5.586,.117,.648,.127);
  part('globe','#c02c25',u,3.373,5.586,.587,.721,.588);
  for(const y of [3.059,3.689])box(brass,u,y,5.586,.227,.076,.221);
  box('#af2828',u,2.873,5.586,.045,.346,.052);
 }
 // Timber flower boxes, trellis fronts and small outdoor cafe tables.
 for(const [x,z,w] of [[-9.17,3.52,7.238],[2.304,3.34,3.397]]){
  // Short runs keep the sampler's axis-aligned bounds tight to the rotated bed.
  const panels=Math.ceil(w/2.1),length=w/panels;
  for(let i=0;i<panels;i++)box(wood,x-w/2+(i+.5)*length,.496,z,length,.73,.718);
  for(const d of [-1,1]){
   for(const y of [.227,.797])box('#bd8453',x,y,z+d*.384,w+.128,.099,.082);
   for(let j=.129;j<w-.248;j+=.339)for(const roll of [-.583,.583])
    part('box','#b47a48',x-w/2+j,.503,z+d*.379,.061,.657,.045,0,0,roll);
  }
  for(let k=.256;k<w;k+=.347){
   const u=x-w/2+k;
   part('foliage','#658239',u,.952,z,.563,.512,.783);
   part('globe',Math.sin(6*k)>.24?'#bc3a4c':'#d99a48',u,1.149,z+.142*Math.cos(k*7),.211,.237,.229);
  }
 }
 for(const x of [-11.419,-8.898]){
  part('round','#805634',x,.948,4.842,.845,.078,.845);
  part('stem',iron,x,.548,4.842,.073,.821,.072);
  part('round',iron,x,.177,4.842,.519,.066,.521);
  for(const d of [-1,1]){
   box(iron,x+d*.786,.591,4.842,.486,.097,.469);
   box('#4b3829',x+d*.998,.856,4.842,.054,.556,.478);
   for(const v of [-.157,.157])box(iron,x+d*.786,.344,4.842+v,.384,.401,.046);
  }
 }
 for(let j=0;j<4;j++){
  const x=3.1+j*2.614;
  for(let k=0;k<16;k++){
   const a=k/16,b=(k+1)/16,h=t=>6.386-2.203*t*(1-t),dy=h(b)-h(a);
   part('box',iron,x,(h(a)+h(b))/2,-3.6+9.6*(a+b)/2,.017,.016,Math.hypot(.6,dy),0,-Math.atan2(dy,.6));
   part('bulb','#ffca79',x,h(a)-.068,-3.6+9.6*a,.086,.113,.085);
  }
 }
}

export function addLightHotel(scene){
 const root=new T.Group();root.name='又见平遥 · 光影主题酒店院落';
 root.position.set(ox,0,oz);root.rotation.y=angle;scene.add(root);
 const wings=lightHotelWings.map(wingRecord);root.userData.heightRecords=wings;
 const shapes={round:new T.CylinderGeometry(.5,.5,1,16),oct:new T.CylinderGeometry(.5,.5,1,8),
  shade:new T.CylinderGeometry(.33,.5,1,10),pot:new T.CylinderGeometry(.5,.32,1,9),
  lamp:new T.BoxGeometry(),bulb:new T.IcosahedronGeometry(.5)};
 const batch=createUrbanBatch(root,{shapes}),skin=createCommerceMaterials(root),labels=[];
 for(const wing of wings)wingShell(root,batch,skin,labels,wing);
 reception(batch,skin);cafe(batch,skin);arcade(root,batch,skin,labels);
 const stone=skin.finish(),items=batch.finish(),lit=[];
 for(const m of items.children){
  // Bake a warm contribution into the lobby furniture. Keep it local to
  // the instances behind the front wall to avoid lighting the entire street.
  if(m.geometry!==shapes.lamp&&m.geometry!==shapes.bulb&&!m.material.userData.windowBrightness){
   m.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying float lobbyGlow;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n lobbyGlow = smoothstep(3.85,5.15,-instanceMatrix[3].z)+smoothstep(6.12,7.75,instanceMatrix[3].z);');
    shader.fragmentShader='varying float lobbyGlow;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
     '#include <emissivemap_fragment>\n totalEmissiveRadiance += lobbyGlow * diffuseColor.rgb * vec3(0.66,0.49,0.334);');
   };
  }
  if(m.geometry===shapes.lamp||m.geometry===shapes.bulb){
   m.material.emissive.set('#ffcb79');lit.push(m.material);
  }
 }
 function setNight(night){
  for(const mat of lit)mat.emissiveIntensity=night?1.03:.39;
  for(const mat of labels)mat.emissiveIntensity=night?1.294:.18;
 }
 setNight(false);
 let disposed=false;

 return {root,setNight,dispose(){
  if(disposed)return;disposed=true;stone.dispose();root.removeFromParent();
  root.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.map?.dispose();m.material.dispose();m.dispose?.();}});
  root.clear();
 }};
}
