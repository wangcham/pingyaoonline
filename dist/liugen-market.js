import {xinhuaResidence} from './xinhua-residence.js';
import {createUrbanBatch} from './urban-batch.js';
import {createWestLinkLayout} from './west-link-survey.js';

const {origin:[ox,oz],angle}=xinhuaResidence,c=Math.cos(angle),s=Math.sin(angle);
const view=([u,y,v])=>[ox+u*c+v*s,y,oz-u*s+v*c];
export const liugenMarketStops=[
 ["市场俯瞰",[269,210,544],[259,0,471]],
 ["柳根街路口",[101.525,2.412,393.164],[119.27,2.017,432.04]],
 ["北门外",[133.78,2.095,409.58],[142.24,2.626,460.102]],
 ["西排长棚",[159.67,1.899,457.562],[182.038,1.738,451.017]],
 ["棚下装卸",[176.891,1.715,455.814],[184.632,1.316,450.132]],
 ["夜间通道",[217.034,2.216,457.81],[184.991,2.002,454.76]],
 ["西排二巷",[145.824,2.172,488.827],[196.453,1.972,489.238]],
 ["中排水沟",[296.371,2.034,489.383],[265.488,1.228,486.637]],
 ["东排巷口",[317.522,2.095,453.362],[343.744,1.745,451.974]],
 ["柳根街东望",[150.561,2.387,415.039],[247.534,1.945,409.149]],
 ["市场西街",[132.155,2.124,501.146],[129.855,1.735,446.738]],
 ["街角南望",[103.972,36.176,404.549],[118.34,1.769,508.146]],
 ["东排俯瞰",[359.762,101.536,505.445],[342.173,0,467.271]],
 ["中排支路",[230.907,2.218,421.323],[234.55,1.898,521.63]],
 ["西排北侧",[160.625,2.029,423.341],[185.949,1.82,431.171]],
 ["路口西望",[398.759,2.302,409.882],[332.16,1.814,418.56]]
].map(([label,eye,target])=>({name:'柳根街市场 · '+label,eye:view(eye),target:view(target),
 keywords:'柳根西街 百川聚 农副产品 批发市场 '+label,address:'柳根街南侧 · 蓝顶长棚按影像，货区和场内设施推测'}));

// Both long faces use the measured roof frame. Keep furniture within a
// three-metre loading apron, clear of the three skew service roads.
function shedFront(site,mark,p,k,side,produce){
 const [x,z]=site.local([p.x,p.z]),a=p.angle-angle+(side<0?Math.PI:0);
 const cs=Math.cos(a),sn=Math.sin(a);
 const at=(u,v)=>[x+cs*u+sn*(v+p.d/2),z-sn*u+cs*(v+p.d/2)];
 const draw=(kind,col,u,y,v,w,h,d,pitch=0)=>{
  const [px,pz]=at(u,v);(kind==='globe'?produce:site).part(kind,col,px,y,pz,w,h,d,a,pitch);
 };
 const box=(...args)=>draw('box',...args);
 const n=Math.round(p.w/7),w=p.w/n;
 const tone=['#396e6c','#496982','#915449','#566e4c'][(k+side+1)%4];
 for(let j=0;j<n;j++){
  const u=(j+.5)*w-p.w/2,seed=k*13+j+(side<0?5:0);
  const [mx,mz]=at(u,1.592);
  // Leave the end bays beside the side lanes clear for turning.
  if((k>=3&&k<=5&&mx<243)||(k===5&&mx>307)||(k===9&&mx>393)||(k===6&&mx>300&&side>0))continue;
  mark('loading',mx,mz,w-.092,3.089,a);
  box('#9a9586',u,.212,1.551,w-.12,.101,2.96);
  box('#77807b',u,1.722,.737,w-.1,3.047,.207);
  box('#384341',u,1.574,.852,w-.63,2.649,.086);
  box(tone,u,3.296,1.831,w-.115,.133,2.386,.106);
  box(tone,u,3.072,2.987,w-.112,.268,.068);
  box('#d3d5c7',u,2.947,2.994,w-.112,.043,.082);
  for(const i of [-1,1]){
   box('#53605e',u+i*(w/2-.197),1.694,2.778,.094,2.919,.094);
   box('#cdc09b',u+i*(w/2-.197),.546,2.778,.156,.569,.154);
  }
  if(j%2===0)draw('lantern','#ffebba',u,3.092,1.98,1.748,.071,.114);
  const closed=seed%4===2;
  if(closed){
   box('#99a5a2',u,1.564,.909,w-.754,2.62,.056);
   for(let i=0;i<13;i++)box('#7e8c89',u,.38+i*.196,.949,w-.746,.022,.034);
   box('#555c59',u,.621,.967,.508,.076,.082);
   continue;
  }
  box('#758587',u,2.719,.913,w-.754,.322,.081);
  // Storage racks just behind the roller shutters, beyond the display.
  for(const i of [-1,1]){
   box('#606761',u+i*1.319,1.368,.938,.066,2.132,.065);
   for(const y of [1.485,2.069]){
    const t=u+i*.683;
    box('#857259',t,y,.967,1.342,.059,.146);
    box(y<2?'#745639':'#506666',t,y+.186,.948,1.104,.311,.11);
    box('#c6bca2',t,y+.221,1.01,.226,.087,.02);
   }
  }
  // Trolley with toe plate, two rubber wheels, upright struts and handle.
  if(seed%3===0){
   const t=u+1.728;
   for(const i of [-1,1]){
    draw('globe','#333a3b',t+i*.322,.422,1.468,.12,.316,.316);
    box('#be8738',t+i*.245,1.008,1.515,.054,1.483,.057,.142);
   }
   box('#cb933c',t,1.741,1.613,.579,.069,.068);
   box('#b5b0a1',t,.359,1.841,.627,.048,.762);
  }
  // Stacked returnable crates, bottom runners and handholds.
  for(let m=0;m<2;m++)for(let h=0;h<2+(seed+m)%3;h++){
   const t=u-2.14+m*.838,y=.444+h*.35;
   const col=['#3c7468','#b9823e','#923e32','#446580'][(seed+m+h)%4];
   box(col,t,y,1.528,.794,.327,.637);
   box(col,t,y+.147,1.528,.828,.068,.677);
   box('#303c38',t,y+.073,1.853,.262,.068,.015);
   box('#526057',t,y-.083,1.855,.687,.039,.014);
  }
  if(seed%3===1)continue;
  const t=u+.126;
  box('#78654b',t,.922,1.947,2.256,.082,1.256);
  for(const i of [-1,1])for(const j of [-1,1])box('#58645b',t+i*.938,.602,1.941+j*.472,.088,.673,.094);
  // Broad leaves, small fruit and elongated roots share one instanced
  // geometry. Stagger the upper layer to seat it on the lower four.
  for(let m=-1;m<=1;m++){
   const v=t+m*.73,type=(seed+m+7)%5;
   box('#987549',v,.996,1.937,.706,.062,1.092);
   for(const i of [-1,1]){
    box('#b39058',v+i*.336,1.097,1.937,.037,.209,1.09);
    box('#c09c63',v,1.082,1.937+i*.535,.696,.183,.037);
   }
   for(let level=0;level<2;level++)for(let i=0;i<3-level;i++)for(let l=0;l<4-level;l++){
    const du=i-1+level/2,dv=l-1.5+level/2;
    const col=['#819c40','#c84c2e','#d69938','#b1c875','#bf9366'][type];
    draw('globe',col,v+du*.201,1.14+.155*level+.018*Math.cos(i+l),1.935+dv*.227,.208,type===3?.306:.19,.236,type===3?.46:0);
   }
  }
  if(seed%5===0||k===0&&j===5){
   // Counter scale on a separate stand alongside the produce.
   box('#707978',u+1.735,.657,2.307,.65,.8,.721);
   box('#b4bcb6',u+1.735,1.133,2.307,.687,.18,.729);
   box('#d8dbce',u+1.735,1.255,2.307,.747,.055,.802);
   box('#424b45',u+1.735,1.126,2.679,.52,.104,.026);
   for(let i=-1;i<=1;i++)box('#a6cb6f',u+1.735+i*.154,1.134,2.699,.095,.043,.012);
  }
 }
 if(k===0||k===3||k===7){
  const [sx,sz]=at(0,3.049);
  site.sign(['蔬菜交易区','瓜果交易区','农副产品'][k===0?0:k===3?1:2],sx,3.166,sz,5.676,.647,a,tone,'#fff2d4');
 }
}

export function fillLiugenMarket(site,tools){
 const {box,part}=site,{surface,garden,seat,pole,bin,cycleRack,bays,mark,pad}=tools;
 const lanes=[],main=u=>409.34-(u-104.28)*.0189,axis=v=>104.28-(v-409.34)*.018615;
 const north=u=>main(u)+4.63;
 const boundaries=[
  v=>axis(v)+3.595,
  v=>231.76+(v-413.65)*.024,
  v=>311.12+(v-413.28)*.0609,
  v=>394.24+(v-413.54)*.07285
 ];
 // Pave between, never over, the mapped service lanes.
 for(const [i,b] of [528,551,521].entries()){
  const l=v=>boundaries[i](v)+(i?2.385:0),r=v=>boundaries[i+1](v)-2.385;
  const n=north(l(414))+.057,m=north(r(414))+.065;
  pad([[l(n),n],[r(m),m],[r(b),b],[l(b),b]],'#b0afa3',.166,'paving');
  const road=boundaries[i+1];
  const subgradeEnd=[528,536,514][i];
  surface.strip([road(411),411],[road(subgradeEnd),subgradeEnd],6.318,'#837e74',.092,'asphalt');
  const end=[528,531,513][i];
  const walk=[[l(n),n+2.04],[r(m),m+2.04]];
  surface.strip(...walk,3.9,'#c5bfb0',.221,'paving');
  surface.strip(...walk,.286,'#b89f6d',.23,'paving');
  lanes.push([[l(n)+.4,n+2.04],[r(m)-.4,m+2.04]]);
  for(let z=419;z<end;z+=18.25){
   const u=r(z)-1.453;
   if(i===0||i===2&&z<491)pole(u,z,4.197);
  }
 }
 const stop=(x,z,w,d)=>mark('post',x,z,w,d);
 for(const k of [-1,1]){
  const u=134.8+k*6.387,z=421.262;
  stop(u,z,.943,.992);
  box('#695d50',u,2.824,z,.774,5.354,.813);
  box('#aea593',u,.788,z,.901,1.217,.945);
  box('#b4ac9e',u,5.716,z,.978,.484,.971);
  for(let j=0;j<4;j++)box(j%2?'#313533':'#e0a83e',u,1.48+j*.154,z,.796,.151,.835);
  part('lantern','#ffebcd',u,6.176,z,.588,.596,.588);
 }
 box('#456564',134.8,5.305,421.262,12.625,1.161,.676);
 box('#a19b89',134.8,5.941,421.262,12.922,.123,.832);
 site.sign('农副产品批发市场',134.8,5.312,420.91,10.54,1.034,Math.PI,'#38605d','#fff1c4');
 site.sign('请减速慢行',134.8,5.312,421.61,6.403,.91,0,'#456564','#f4efcc');
 function path(line,w){
  lanes.push(line);
  surface.strip(...line,w,'#8b8b84',.181,'asphalt');
 }
 path([[134.8,418.544],[134.8,527.9]],8.34);
 path([[224.725,417.193],[224.725,527.91]],6.2);
 for(const [l,r,v] of [[139.01,221.531,457.315],[139.01,221.531,489.608],[236.167,308.63,456.67],
  [237.425,310.1,489.59],[238.521,312.123,522.921],[317.61,393.998,453.186],[319.2,396.549,486.303]]){
  const line=x=>v+(x-(l+r)/2)*.016245;
  path([[l,line(l)],[r,line(r)]],5.638);
  for(const side of [-1,1]){
   const edge=x=>line(x)+side*2.932;
   surface.strip([l,edge(l)],[r,edge(r)],.19,'#595e59',.198,'paving');
   for(let u=l+5;u<r-1;u+=12.215){
    box('#444e4a',u,.207,edge(u),.854,.027,.298,-.01624);
    for(let j=-4;j<=4;j++)box('#8b8e82',u+j*.09,.228,edge(u),.035,.024,.268,-.01624);
   }
  }
 }
 // Separate the small individual fruit meshes from the citywide batch.
 // Preserve the silhouettes of the tables, crates and produce trays at distance.
 const produce=createUrbanBatch(site.root,{chunkSize:44});
 for(let k=0;k<10;k++){
  const roof=createWestLinkLayout().roofs.find(p=>p.id==='link-south-'+k);
  if(!roof)continue;
  for(const side of [-1,1])shedFront(site,mark,roof,k,side,produce);
 }
 for(const x of [153,171,189,207,245,264,283,300,331,353,375]){
  const z=north(x)+5.59;
  garden(x,z,11.261,2.548,2,.01891);
  pole(x-6.398,z,4.238);
  bin(x+6.544,z);
  if(x<215)cycleRack(x,z+3.033,7);
 }
 for(const z of [433.468,449.543,472.113,499.219,516.611]){
  garden(125.689,z,9.807,2.2,2,Math.PI/2);
  bin(125.726,z-6.488);
  pole(125.639,z+5.887,4.116);
  cycleRack(129.103,z,7,Math.PI/2);
  seat(127.483,z+4.808);
  garden(143.062,z,8.34,2.213,2,Math.PI/2);
 }
 bays(166.383,522.872,9);bays(204.856,522.872,8);
 const n=414.218,b=528;
 surface.strip([axis(n),n],[axis(b),b],9.744,'#827f72',.093,'asphalt');
 for(const k of [-1,1]){
  const x=(v,d)=>axis(v)+k*d;
  pad([[x(n,3.596),n],[x(n,10.593),n],[x(b,10.593),b],[x(b,3.596),b]],'#bfbab0',.219,'paving');
  surface.strip([x(n,3.976),n],[x(b,3.976),b],.203,'#938574',.23,'paving');
  lanes.push([[x(n,4.627),n],[x(b,4.627),b]]);
  for(let v=n+.638;v<b-.636;v+=1.279)box('#a19c8a',x(v,3.702),.183,v,.175,.153,1.26,-.01861);
  for(let v=425.213;v<528;v+=24.011){
   const u=x(v,5.935);
   garden(u,v,4.551,1.149,1,Math.PI/2);
   pole(u,v+6.417,4.515);bin(u,v+7.917);
  }
 }
 const detail=produce.finish();
 detail.name='柳根街市场 · 近景果蔬';
 const chunks=detail.children.map(mesh=>{
  const {center,radius}=mesh.boundingSphere;
  return {mesh,point:site.root.localToWorld(center.clone()),radius};
 });
 return {lanes,update(camera){
  for(const {mesh,point,radius} of chunks){
   const limit=radius+(mesh.visible?68:55);
   mesh.visible=camera.position.distanceToSquared(point)<limit*limit;
  }
 }};
}
