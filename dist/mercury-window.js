import * as T from 'three';
import {xinhuaResidence} from './xinhua-residence.js';
import {geographicToLocal} from './landmarks/coordinates.js';

const {origin:[ox,oz],angle}=xinhuaResidence,c=Math.cos(angle),s=Math.sin(angle);
const view=([u,y,v])=>[ox+u*c+v*s,y,oz-u*s+v*c];
export const mercuryStops=[
 ["水星家纺",[-100.653,2.101,268.303],[-92.093,2.317,268.843]],
 ["橱窗",[-95.982,1.81,270.236],[-92.264,1.745,268.021]],
 ["沿街北望",[-99.878,2.076,279.714],[-96.435,1.736,254.681]],
 ["巷口",[-77.463,2.153,232.514],[-78.741,1.855,259.753]],
 ["巷弄俯瞰",[-88.413,83.193,290.865],[-85.735,0,251.256]],
 ["水星夜景",[-100.436,1.928,265.282],[-92.341,2.11,268.607]],
 ["高处俯瞰",[120,264,173],[117,0,104]],
 ["地面日景",[105.66,2.114,122.4],[105.432,1.74,157.44]],
 ["篮球场",[214.975,2.786,155.322],[216.526,1.958,172.318]],
 ["远望",[105.573,29.748,388.711],[113,1.59,155.122]]
].map(([label,eye,target],i)=>({name:i===0?'水星家纺（柳根西街店）':i>=6?'永安北路 · '+label:'水星家纺 · '+label,eye:view(eye),target:view(target),
 keywords:i>=6?'永安北路 球场 '+label:'柳根西街 水星家纺 STARZ HOME '+label,
 address:i>=6?'永安北路院巷 · 活动场位置推测':'柳根西街店附近 · 水星家纺参考高德店铺图，朝向推测'}));

// B0KGRCL0SW lies just inside the west end of a long public building.
// Only dress the closest bay. Do not replace or rename the entire building.
export const mercuryPOI={id:'B0KGRCL0SW',gcj:[112.164171,37.193737],host:'link-middle-89'};
export function addMercuryWindow(site,{mark,pad,surface,garden,seat,pole,bin,cycleRack,bays}){
 // Surveyed west edge of link-middle-89. Keep the facade module independent
 // of the regional layout generator (which itself imports street details).
 const host={x:-2049.35992795902,z:1206.0875358123913,w:146.860112782663,angle:.15};
 const [px,pz]=geographicToLocal(mercuryPOI.gcj,'GCJ-02');
 const a=host.angle-Math.PI/2,dx=Math.sin(a),dz=Math.cos(a);
 const distance=host.w/2-(px-host.x)*dx-(pz-host.z)*dz;
 const [x,z]=site.local([px+dx*distance,pz+dz*distance]);
 const turn=a-angle,co=Math.cos(turn),si=Math.sin(turn);
 const at=(u,v)=>[x+co*u+si*v,z-si*u+co*v];
 const part=(kind,col,u,y,v,w,h,d,pitch=0,roll=0)=>{
  const [cx,cz]=at(u,v);site.part(kind,col,cx,y,cz,w,h,d,turn,pitch,roll);
 };
 const box=(...args)=>part('box',...args);
 const board=(text,u,y,v,w,h,bg,ink)=>{
  const [cx,cz]=at(u,v);
  return site.sign(text,cx,y,cz,w,h,turn,bg,ink);
 };
 mark('shop',...at(0,1.482),8.824,2.83,turn);
 // Recessed bronze doors, blue-grey fascia, gold trim and stone reveals.
 const bronze='#b78858',gold='#e2bc7c',trim='#eee5d3',slate='#414958';
 box('#47382f',0,1.943,.342,8.801,3.469,.292);
 box('#c2b2a1',0,.286,1.501,8.812,.16,2.721);
 box('#874138',0,.374,1.442,2.504,.024,1.78);
 box(slate,0,4.231,1.437,8.796,1.478,2.312);
 for(const y of [3.498,4.978]){
  box(trim,0,y,1.487,8.822,.107,2.374);
  box(bronze,0,y+.027,2.692,8.811,.044,.052);
 }
 const title=board('水星  STARZ HOME',0,4.214,2.609,8.422,1.321,slate,'#fffdf4');
 title.name='水星家纺 · 柳根西街店';
 const face=title.material.map.image.getContext('2d');
 face.fillStyle=slate;face.fillRect(0,0,1024,192);
 face.font='95px "Microsoft YaHei",sans-serif';
 face.fillStyle='#292e38';face.fillText('水星  STARZ HOME',522,105,972);
 face.fillStyle='#f8f6f2';face.fillText('水星  STARZ HOME',512,96,972);
 box('#302d32',0,3.246,1.464,7.515,.402,1.836);
 board('水星家纺',0,3.237,2.396,1.489,.361,'#302d32',gold);
 for(let j=-3;j<=3;j++)part('lantern','#ffedc4',j*1.046,3.445,2.491,.16,.058,.16);
 for(const k of [-1,1]){
  box('#dad4c7',4.072*k,1.942,1.37,.664,3.184,2.28);
  for(let j=0;j<9;j++)box('#b8b4ad',4.072*k,.493+j*.36,2.517,.648,.012,.023);
  box(bronze,3.695*k,1.743,2.318,.097,2.774,.114);
  box(bronze,1.118*k,1.743,2.318,.105,2.774,.137);
  box(bronze,.043*k,1.705,2.321,.076,2.637,.123);
  box(gold,.125*k,1.753,2.543,.047,1.899,.081);
  for(const y of [.893,2.566])box(bronze,.122*k,y,2.436,.057,.041,.209);
 }
 for(const y of [.414,2.862,3.018])box(bronze,0,y,2.315,7.426,.092,.146);
 const pane=new T.Mesh(new T.PlaneGeometry(7.356,2.596),
  new T.MeshStandardMaterial({color:'#bfd4d6',transparent:true,opacity:.124,depthWrite:false,roughness:.21,side:T.DoubleSide}));
 const [gx,gz]=at(0,2.316);pane.position.set(gx,1.716,gz);pane.rotation.y=turn;site.root.add(pane);
 // Only the first two metres are visible in the photograph. Folded
 // samples sit in cubbies behind a red and cream display bed.
 for(let j=-5;j<=5;j++){
  const u=j*.649;
  box('#835d46',u,1.727,.514,.041,2.641,.406);
  if(j===5)continue;
  for(let i=0;i<4;i++){
   const y=.625+.551*i;
   box('#927057',u+.309,y,.572,.629,.05,.521);
   if(j<0)continue;
   for(let k=0;k<3;k++){
    box(['#c99887','#a2a099','#c1b182','#d7c6b0','#718292'][(i+j+k)%5],u+.316,y+.098+.143*k,.582,.545,.125,.402);
    box('#f6e5c4',u+.31,y+.099+.143*k,.791,.122,.12,.014);
   }
  }
 }
 for(let j=0;j<22;j++)box(j%2?'#8e2026':'#9f2c31',-3.519+j*.153,1.839,.871,.154,2.313,j%2?.119:.184);
 for(const k of [-1,1]){
  const u=k*2.229;
  box('#724d3b',u,.567,1.601,2.447,.381,1.24);
  box('#ecdec9',u,.814,1.61,2.454,.171,1.27);
  box(k<0?'#ad3031':'#87939f',u,.973,1.835,2.436,.196,.825);
  box(k<0?'#ecba75':'#ddd4bd',u,.986,2.208,2.434,.062,.098);
  for(const side of [-1,1])part('globe',k<0?'#db7164':'#e6d7bf',u+side*.589,1.124,1.226,1.139,.412,.69,.29);
  for(let j=-4;j<=4;j++)part('globe',k<0?'#ebbd71':'#d9cec0',u+.244*j,1.071,1.898,.097,.022,.118);
 }
 // The public photograph shows a hanging two-line card at the right.
 const tag=board('',2.631,2.349,2.281,.746,.626,'#5b463c',trim);
 const canvas=tag.material.map.image;canvas.width=348;canvas.height=288;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#594a42';ctx.fillRect(0,0,348,288);
 ctx.font='bold 83px "Microsoft YaHei",sans-serif';ctx.textAlign='center';ctx.fillStyle='#f6e9d1';
 ctx.fillText('好被芯',174,116);ctx.fillText('选水星',174,228);
 for(const y of [14,141,263])ctx.fillRect(16,y,316,6);

 // Keep the N/S mapped path open. The other paving is confined to the
 // space between the existing roof outlines and the west entrance.
 const apron=(l,r,n,b,col='#b9b7ae',y=.179)=>pad([[l,n],[r,n],[r,b],[l,b]],col,y,'paving');
 apron(-137.2,-79.353,248.325,269.736);
 apron(-107.818,-79.353,269.736,284.36);
 apron(-88.411,-79.527,226.381,248.329);
 apron(-75.541,-70.625,225.739,264.88);
 apron(-70.715,10.845,246.258,263.063);
 apron(-80.639,-74.951,261.956,264.01);
 apron(-104.88,-91.875,260.338,281.414,'#c9c2b6',.204);
 surface.strip([-77.895,225.38],[-77.58,261.38],5.257,'#96968e',.092,'asphalt');
 const skew=.016246;
 garden(-120.616,250.518,25.831,2.448,4,-skew);
 garden(-101.616,260.353,8.638,2.019,2,-skew);
 garden(-103.671,273.882,13.335,2.772,3,Math.PI/2);
 garden(-97.493,279.571,6.883,2.461,1);
 seat(-101.517,274.624);bin(-101.587,276.626);
 pole(-103.116,262.244,4.179);pole(-101.167,272.474,4.054);
 cycleRack(-98.667,262.823,6);
 cycleRack(-96.832,276.913,5);
 bays(-119.076,256.83,9);
 for(const [i,u] of [-64.72,-46.298,-26.795,-7.353,5.284].entries()){
  const v=249.719+(u+64.72)*skew,w=i===4?7.173:10.442;
  garden(u,v,w,2.294,2,-skew);
  if(i!==4){bin(u+6.017,v);pole(u+7.417,v,3.849);}
 }
 cycleRack(-44.421,257.715,8);cycleRack(-9.436,258.206,7);
 return {distance,door:at(0,2.316),centre:[x,z],estimated:true};
}
