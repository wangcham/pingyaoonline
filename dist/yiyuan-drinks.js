import * as T from 'three';
import {createUrbanBatch} from './urban-batch.js';

export const drinkDepth=8.73;
export function drinkOpening(u,v,world){
 return [[-.712,.28],[.712,.28],[.712,-.81],[1.442,-.81],[1.442,-6.21],
  [-1.442,-6.21],[-1.442,-.81],[-.712,-.81]].map(([x,z])=>world(u+x,v+z));
}

// Only the first two characters and orange striped background can be read
// on the supermarket's neighbour. Leave the business category unassigned.
function addEastWindow({shell,record,floor,print}){
 const u=-27.302,v=7.221,w=7.258,d=8.931;
 const box=(tone,x,y,z,...dims)=>shell.box(tone,u+x,y,v+z,...dims);
 const glass=(x,y,z,...dims)=>shell.window('#677d87',u+x,y,v+z,...dims);
 const dark='#393438',grey='#707374',stone='#8f8583',rim='#b1aaa0';
 const footprint=record('超市东邻',u-w/2,u+w/2,v-d,v,10.381);
 footprint.id='campus-retail-chunlei-east-window';
 box(stone,0,5.21,-d/2,w,10.043,d);
 box('#5e6062',0,10.291,-d/2,w+.085,.18,d+.04);
 for(let i=-2;i<=2;i++)box(dark,i*w/5,5.27,.011,w/5,10.057,.099);
 for(const y of [5.211,8.32]){
  for(let i=-1;i<=1;i++){
   const x=i*2.33;
   glass(x,y,.078,2.127,2.431,.059);
   box('#4e5155',x+.516,y,.132,.052,2.44,.061);
   box('#4e5155',x,y+.588,.136,2.125,.052,.073);
   box('#777675',x,y-1.253,.105,2.21,.084,.151);
   for(let j=0;j<4;j++)box('#696367',x-1.155,y-.974+j*.628,.073,.13,.028,.041);
  }
 }
 for(const side of [-1,1]){
  const x=side*2.222;
  glass(x,1.529,.101,2.393,2.394,.116);
  for(const dx of [-1.21,0,1.21])box('#554f48',x+dx,1.575,.181,.048,2.453,.083);
  box(grey,x,.405,.201,2.511,.153,.291);
  box('#757b78',x,2.342,.179,2.459,.042,.051);
  glass(side*.484,1.521,.141,.912,2.361,.071);
  for(const edge of [.025,.954])box('#7f7b74',edge*side,1.546,.203,.051,2.407,.043);
  box(rim,side*.127,1.562,.275,.047,.637,.047);
  for(const y of [1.259,1.864])box(rim,side*.127,y,.224,.053,.038,.117);
 }
 print(1,u-2.211,1.576,v+.232,2.196,1.311);
 print(2,u+2.241,1.619,v+.232,1.804,1.171);
 box('#a9502a',0,3.278,.258,w,.995,.442);
 print(0,u,3.281,v+.485,w-.06,.945);
 box('#dbb698',0,3.837,.258,w,.089,.539);
 for(let j=-3;j<=3;j++)box('#faf0ce',j,2.759,.342,.274,.045,.075);
 floor('#bbb5a7',u,v+1.07,w+.13,2.25,.309,.086);
 floor('#a59e8c',u,v+.396,w,.781,.374,.297);
 floor('#a04638',u,v+.404,1.886,.619,.381,.365);
 // The gable faces the recess in front of Xipin. Cable trunking, split
 // units and stone skirting break up the exposed, otherwise blank wall.
 const x=w/2;
 box('#7d7263',x+.036,.498,-d/2,.104,.514,d);
 for(let i=0;i<12;i++)box('#a29682',x+.074,.526,-.377-i*.738,.061,.432,.718);
 for(const z of [-.274,-7.631]){
  shell.part('stem','#afa794',u+x+.132,5.181,v+z,.13,9.886,.126);
  for(let i=0;i<5;i++)box('#5e5c54',x+.104,1.28+i*1.939,z,.282,.048,.208);
 }
 for(let level=0;level<2;level++){
  const y=4.247+level*3.082;
  box('#554e48',x+.079,y+.703,-3.881,.058,.052,7.258);
  for(const z of [-1.872,-4.892]){
   box('#d2c7b0',x+.201,y,z,.381,.613,.997);
   for(let j=-3;j<=3;j++)box('#716f67',x+.404,y+j*.064,z,.026,.036,.793);
   for(const dz of [-.32,.32])box('#625c50',x+.218,y-.346,z+dz,.492,.049,.058);
   box('#705f51',x+.102,y+.49,z+.334,.06,.471,.071);
  }
 }
 for(let j=-4;j<=4;j++)floor('#978c78',u+j*.814,v+1.491,.013,1.434,.314,.302);
 for(const z of [.847,1.494,2.112])floor('#978c78',u,v+z,w+.13,.016,.315,.302);
 floor('#69665d',u+x+.192,v-.362,.273,.531,.324,.294);
 for(let j=0;j<6;j++)floor('#3c4240',u+x+.192,v-.561+j*.078,.205,.039,.329,.32);
 box('#848b84',x+.098,1.653,-2.696,.173,.816,.643);
 box('#405454',x+.193,1.777,-2.696,.037,.233,.451);
 for(let j=0;j<5;j++)box('#565852',x+.196,1.321+j*.043,-2.696,.033,.018,.395);
 box('#817663',x+.094,2.946,-2.841,.081,1.793,.067);
 return footprint;
}

// Printed signs share one atlas. All lettering and illustrations are drawn
// here, without a character logo, photograph, phone number or order details.
function shopSigns(root){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1024;
 const c=canvas.getContext('2d'),pos=[],uv=[];
 c.textBaseline='middle';c.textAlign='center';
 const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const txt=(s,x,y,size,ink,w)=>{c.fillStyle=ink;c.font='bold '+size+'px "Microsoft YaHei",sans-serif';c.fillText(s,x,y,w);};
 const rows=[
  [0,0,1024,152],[0,152,512,274],[512,152,512,274],[0,426,1024,242],
  [0,668,512,184],[512,668,448,184],[0,852,512,172],[512,852,448,172],[960,668,64,356]
 ];
 const red='#c9212c',white='#fff9e6',gold='#ffdd71';
 rect('#ac5129',0,0,1024,152);
 for(let j=0;j<13;j++)rect('#ca743a',0,j*12,1024,7);
 for(let j=0;j<6;j++){
  c.fillStyle=['#abc23b','#ed8a33','#528dd4'][j%3];c.beginPath();
  c.arc(129+Math.cos(Math.PI*j/3)*39,76+Math.sin(Math.PI*j/3)*39,19,0,Math.PI*2);c.fill();
 }
 txt('汇 爱',431,80,107,'#713421',412);txt('汇 爱',428,76,107,white,412);
 for(let i=0;i<3;i++)rect('#f7d8ae',699+i*23,54,174-i*46,5);
 rect('#26749c',0,152,512,274);txt('暑 假',256,231,89,white,425);txt('暑期活动',256,344,77,gold,470);
 rect('#f2d9a8',512,152,512,274);txt('欢 迎 光 临',768,233,69,'#9c4728',463);txt('营业中',768,346,72,'#713421',415);
 rect(white,0,426,1024,242);
 for(let i=0;i<4;i++){
  const x=128+i*256;
  rect(red,x-123,432,248,52);
  txt(['冰淇淋','鲜果系列','奶茶系列','清茶系列'][i],x,459,34,white,218);
  for(let j=0;j<3;j++)txt(['原味甜筒','香草圣代','脆皮雪糕','鲜柠檬水','黄桃果霸','鲜橙果茶','珍珠奶茶','红豆奶茶','椰果奶茶','茉莉绿茶','冰鲜红茶','四季春茶'][3*i+j],x,517+j*54,32,'#683c29',217);
 }
 for(const [x,t] of [[256,'点 单'],[736,'取 餐']]){
  rect(red,x-256,668,512,184);txt(t,x,763,93,white,407);
 }
 rect('#f1dbac',0,852,512,172);txt('黄桃果霸',256,938,77,'#8f3919',460);
 rect('#25383c',512,852,448,172);txt('欢迎光临',736,940,64,'#b9e8ca',418);
 rect(red,960,668,64,356);
 for(const [i,s] of Array.from('冰淇淋与茶').entries())txt(s,992,710+i*68,48,white,55);
 function print(id,x,y,z,w,h,a=0){
  const [tx,ty,tw,th]=rows[id];
  for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
   pos.push(x+i*w/2*Math.cos(a),y+j*h/2,z-i*w/2*Math.sin(a));
   uv.push((tx+tw/2+i*(tw/2-1))/1024,1-(ty+th/2-j*(th/2-1))/1024);
  }
 }
 function finish(){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=6;
  const m=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:'#fff5e3',emissiveIntensity:.34,roughness:.77});
  const obj=new T.Mesh(g,m);obj.name='艺苑东街 · 饮品单与超市东邻';obj.userData.hasDetailedCollider=true;root.add(obj);
 }
 return {print,finish};
}

export function addYiyuanDrinks({shell,root,floor,record,u,face,w}){
 const {print,finish}=shopSigns(root);
 const eastWindow=addEastWindow({shell,record,floor,print});
 const batch=createUrbanBatch(root);
 const box=(color,x,y,z,...dims)=>batch.box(color,u+x,y,face+z,...dims);
 const round=(color,x,y,z,...dims)=>batch.part('stem',color,u+x,y,face+z,...dims);
 const sign=(id,x,y,z,...dims)=>print(id,u+x,y,face+z,...dims);
 const red='#d32232',charcoal='#2e3030',cream='#f9f4e9',copper='#b56441',steel='#a6aca8';
 const d=drinkDepth;
 floor('#d9d4c3',u,face-d/2,w-.21,d,.386,.133);
 for(let i=0;i<11;i++)floor('#b3ada1',u,face-.773-i*.776,w-.19,.012,.391,.381);
 for(let i=-2;i<=2;i++)floor('#b3ada1',u+i*.739,face-d/2,.012,d,.392,.381);
 box(cream,0,3.213,-d/2,w-.08,.489,d);
 box(cream,0,1.68,-d+.063,w-.12,2.736,.122);
 for(const side of [-1,1]){
  box(cream,side*1.813,1.632,-d/2,.134,2.733,d);
  box(red,side*1.725,.918,-d/2,.038,.077,d);
  box('#826751',side*1.719,.461,-d/2,.05,.147,d);
  box(red,side*1.566,1.556,-.045,.392,2.413,.291);
  for(const dx of [.744,1.353])box(red,side*dx,1.557,-.031,.077,2.405,.094);
  for(const y of [.461,2.433,2.694])box(red,side*1.049,y,-.021,.682,.101,.111);
  for(const y of [.525,2.501])box(red,side*.742,y,-.409,.061,.074,.756);
  box(red,side*.742,1.509,-.774,.073,2.056,.071);
  box('#b79760',side*.677,1.525,-.712,.043,.381,.046);
  box(red,side*1.042,1.248,-.011,.587,.126,.069);
  box(cream,side*1.042,1.248,.03,.524,.023,.014);
  sign(8,side*1.566,1.632,.107,.301,1.753);
  for(let j=0;j<4;j++){
   box('#b1aaa1',side*.912,2.933,-1.241-j*1.572,.457,.056,.713);
   box('#fff6ce',side*.912,2.893,-1.241-j*1.572,.402,.032,.657);
  }
 }
 box(red,0,2.641,-.035,1.537,.243,.143);
 floor('#a41b2b',u,face-.398,1.421,.881,.402,.381);
 // Pale table tops, black underframes and orange-backed metal chairs.
 function seat(x,z,dir){
  for(const a of [-1,1])for(const b of [-1,1])box(charcoal,x+a*.173,.617,z+b*.15,.031,.453,.037);
  box(copper,x,.863,z,.417,.079,.403);
  for(const a of [-1,1])box(charcoal,x+a*.161,1.044,z+dir*.192,.034,.412,.032);
  box(copper,x,1.234,z+dir*.207,.418,.304,.057,0,dir*.086);
 }
 let cups=0;
 function tea(x,y,z,tone){
  round('#edbe69',x,y+.042,z,.115,.081,.115);
  round(tone,x,y+.131,z,.121,.124,.121);
  round('#f2d4a1',x,y+.191,z,.128,.044,.128);
  round('#d27441',x,y+.217,z,.139,.012,.139);
  round(cream,x+.009,y+.271,z,.015,.128,.015,0,.123);
  for(const side of [-1,1]){
   box(cream,x,y+.133,z+side*.056,.071,.052,.008);
   for(let j=0;j<3;j++)box('#64533d',x,y+.123+j*.011,z+side*.061,.052-j*.006,.004,.002);
  }
  cups++;
 }
 for(const [i,z] of [-2.077,-4.428].entries()){
  const x=-1.189;
  for(let j=-5;j<=5;j++)box('#c58c60',-1.716,1.954,z+j*.123,.046,1.127,.107);
  round('#fff1cb',-1.672,1.975,z,.862,.028,.862,0,0,Math.PI/2);
  round(i?'#aac44a':'#eeab40',-1.65,1.975,z,.751,.028,.751,0,0,Math.PI/2);
  for(let j=0;j<4;j++)box('#fef1b4',-1.631,1.975,z,.021,.697,.024,0,j*Math.PI/4);
  box('#fcf0d5',-1.705,2.529,z,.058,.053,1.43);
  seat(x,z-.637,-1);seat(x,z+.637,1);
  box(charcoal,x,.446,z,.477,.091,.413);
  round(charcoal,x,.81,z,.09,.662,.093);
  box(charcoal,x,1.123,z,.836,.062,.693);
  box(cream,x,1.171,z,.837,.048,.691);
  tea(x+.138,1.197,z-.083,i?'#764322':'#892e11');
  box('#f1cb8a',x-.239,1.272,z+.148,.229,.151,.123);
  box(cream,x-.239,1.372,z+.148,.126,.075,.011);
  sign(6,x-.239,1.273,z+.214,.213,.079);
 }
 for(let j=0;j<3;j++){
  const z=-1.71-j*1.597;
  box('#98432d',1.699,1.966,z,.074,1.075,.889);
  box('#f3d6a2',1.654,1.966,z,.026,1.006,.825);
  sign(6,1.633,2.246,z,.761,.257,-Math.PI/2);
  for(let k=-1;k<2;k++){
   box(k?'#cd612a':'#e6a12b',1.63,1.826,z+k*.181,.048,.298,.157);
   box(cream,1.627,1.982,z+k*.181,.052,.032,.172);
   box(red,1.628,2.038,z+k*.181,.052,.09,.027);
  }
 }
 // Solid pickup counter across the service end, register and tea equipment.
 box(red,0,.884,-6.619,3.427,.987,.639);
 box('#d3c8ac',0,.499,-6.619,3.441,.154,.663);
 box('#fcf5e8',0,1.399,-6.611,3.511,.104,.737);
 for(let i=-7;i<=7;i++)box('#b91e2a',i*.213,.96,-6.283,.018,.711,.026);
 sign(4,-.858,.935,-6.252,.762,.298);
 sign(5,.857,.935,-6.252,.762,.298);
 box(charcoal,-.853,1.491,-6.587,.381,.074,.332);
 box(charcoal,-.853,1.623,-6.606,.081,.232,.066);
 box(charcoal,-.853,1.771,-6.606,.523,.293,.065);
 sign(7,-.853,1.775,-6.569,.486,.227);
 for(let j=0;j<3;j++)tea(.627+j*.204,1.452,-6.534,['#ae5817','#5d331a','#ba8148'][j]);
 round('#cfb995',1.392,1.562,-6.443,.154,.221,.15);
 for(let i=0;i<8;i++)round(i%2?cream:red,1.348+i*.012,1.715,-6.449+.028*Math.sin(i),.011,.202,.011,0,.042*i);
 box(steel,0,.871,-8.166,3.438,1.016,.716);
 box('#6c5144',0,1.394,-8.156,3.471,.048,.754);
 for(let i=-2;i<3;i++){
  const x=i*.552;
  round(steel,x,1.726,-8.11,.363,.594,.363);
  round(charcoal,x,2.051,-8.11,.374,.075,.374);
  box(charcoal,x,1.546,-7.877,.048,.091,.143);
  box(red,x,1.798,-7.929,.119,.118,.028);
 }
 box(red,0,2.572,-7.695,3.324,.801,.157);
 sign(3,0,2.568,-7.607,3.26,.756);
 const fixtures=batch.finish();fixtures.name='艺苑东街 · 饮品店桌椅和吧台';
 for(const o of fixtures.children)o.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',
   '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse += diffuseColor.rgb * 0.3;');
 };
 finish();
 return {cups,eastWindow};
}
