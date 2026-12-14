import {xinhuaResidence} from './xinhua-residence.js';
import {campusCommerceShops} from './campus-commerce-data.js';

const {origin:[ox,oz],angle}=xinhuaResidence,c=Math.cos(angle),s=Math.sin(angle);
const view=([u,y,v])=>[ox+u*c+v*s,y,oz-u*s+v*c];
export const shuguangWestStops=[
 ["楼前俯瞰",[166.806,92.467,660.233],[164.292,0,633.521]],
 ["羊奶店正面",[146.331,1.799,626.779],[146.259,2.061,635.126]],
 ["羊奶店门阶",[143.694,1.987,628.973],[146.695,1.939,634.451]],
 ["羊奶店东望",[140.058,2.517,628.455],[154.706,1.757,634.973]],
 ["门前电动车",[145.492,1.526,629.695],[144.375,1.208,632.945]],
 ["夜间门头",[148.517,1.887,627.28],[146.474,2.032,634.279]],
 ["眼镜店正面",[118.502,2.027,653.477],[127.341,2.091,653.421]],
 ["眼镜店沿街",[120.332,1.927,646.527],[126.984,2.167,653.376]],
 ["眼镜店北望",[120.411,2.027,662.152],[124.125,1.524,635.632]],
 ["土豆店正面",[192.865,2.138,598.685],[196.187,2.004,607.715]],
 ["土豆店门口",[198.549,1.885,600.435],[195.231,1.617,606.571]],
 ["楼前道路",[182.434,2.086,623.117],[151.87,1.694,626.859]],
 ["斜街东行",[123.758,1.996,625.161],[194.972,1.64,602.038]],
 ["住宅北院",[185.975,1.996,628.068],[152.357,1.671,629.742]],
 ["东巷入口",[204.198,1.959,616.173],[202.838,1.714,658.825]],
 ["西侧窄巷",[121.947,2.038,635.424],[122.491,1.495,668.376]]
].map(([label,eye,target])=>({name:'曙光西侧 · '+label,eye:view(eye),target:view(target),
 keywords:'小二放羊 靓视界 小杜土豆 曙光小区 '+label,address:'曙光小区西侧 · 店名按高德，门面投影和楼前场地含推测'}));

// Three parked vehicles beside the dairy entrance. Keep the quilt attached
// to the same static frame rather than a rideable vehicle that can move.
function winterScooter(site,mark,x,z,a,index){
 const paint=['#e6dfd3','#526265','#84abb7'][index],cs=Math.cos(a),sn=Math.sin(a);
 const at=(u,v)=>[x+u*cs+v*sn,z-u*sn+v*cs];
 const draw=(type,col,u,y,v,w,h,d,pitch=0,roll=0)=>{
  const [px,pz]=at(u,v);
  site.part(type,col,px,y,pz,w,h,d,a,pitch,roll);
 };
 const box=(...p)=>draw('box',...p);
 mark('winter-bike',x,z,.894,1.822,a);
 for(const k of [-1,1]){
  for(const [col,size,width] of [['#262a2b',.557,.132],['#aeafa3',.354,.159],['#495052',.183,.178]])
   draw('stem',col,0,.435,k*.549,size,width,size,0,Math.PI/2);
  box('#525958',k*.115,.605,.543,.033,.482,.032,-.183);
  box('#3f4241',k*.309,1.499,.446,.026,.293,.027,.115,k*-.25);
  draw('globe','#bbc2b9',k*.365,1.627,.481,.137,.117,.063);
 }
 box('#3a4244',0,.551,0,.427,.097,1.142);
 box(paint,0,.727,-.381,.451,.383,.574);
 draw('globe',paint,0,.738,-.517,.473,.425,.566);
 draw('globe','#453f3c',0,.974,-.306,.471,.195,.773);
 box('#8b2924',0,.799,-.805,.228,.097,.037);
 box('#314148',0,.63,-.782,.215,.116,.031);
 box(paint,0,.873,.44,.436,.702,.118,-.204);
 box('#909798',0,1.249,.416,.068,.279,.068,.219);
 box('#353e41',0,1.361,.443,.781,.058,.057);
 box('#465558',0,1.327,.423,.21,.123,.107);
 draw('globe','#f9e3a9',0,1.221,.523,.244,.131,.104);
 if(index===0){
  // Stitched pale lilac wind apron, rolled upper edge, and mitts.
  box('#c2b2c6',0,.982,.219,.654,.737,.144,.319);
  for(let j=0;j<6;j++){
   const v=.042+.039*j,y=.715+.109*j;
   draw('globe',j%2?'#b4a5b8':'#c6b8ca',0,y,v,.699,.225,.208);
  }
  for(const side of [-1,1]){
   box('#cfc6d1',side*.315,.975,.167,.041,.698,.062,.319);
   for(let j=-1;j<=1;j++)box('#a590ac',j*.192,.991,.097,.014,.396,.017,.312,side*.503);
  }
  for(const k of [-1,1])draw('globe','#cdc0cf',k*.267,1.359,.378,.307,.223,.308);
  draw('globe','#e2d7de',0,1.304,.358,.559,.074,.185);
 }else if(index===1){
  box('#c34141',-.144,1.155,.298,.276,.259,.19);
  for(const k of [-1,1])box('#bb4241',-.144+k*.08,1.31,.291,.021,.139,.033);
 }else{
  for(let j=-3;j<=3;j++)box('#404744',.063*j,1.158,.734,.017,.268,.015);
  for(const y of [1.035,1.288])box('#464947',0,y,.605,.436,.042,.302);
 }
}

export function addShuguangWestCourt(site,tools){
 const {surface,garden,seat,pole,bin,cycleRack,bays,mark,pad}=tools;
 const lanes=[],road=u=>u<209.4?597.43+(209.4-u)*.294543:597.43-(u-209.4)*.312206;
 const base=(l,r,b)=>{
  const n=x=>road(x)+2.964;
  pad([[l,n(l)],[r,n(r)],[r,b],[l,b]],'#ada99e',.149,'paving');
  surface.strip([l,road(l)+4.447],[r,road(r)+4.447],2.764,'#bdb9ae',.183,'paving');
 };
 base(104.073,201.595,635.776);base(206.536,209.4,635.035);base(209.4,273.791,635.04);
 pad([[201.595,602.828],[206.536,601.276],[206.536,617.953],[201.595,617.953]],'#a6a49c',.147,'paving');
 pad([[104.047,635.753],[201.595,635.753],[200.774,665.43],[103.262,665.43]],'#b4afa2',.148,'paving');
 pad([[206.53,635],[273.693,635],[273.279,663.53],[205.635,663.53]],'#b4afa2',.148,'paving');
 for(const [a,b,w] of [
  [[100.18,629.6],[209.4,597.43],8.93],[[209.4,597.43],[274,577.264],8.95],
  [[100.18,629.6],[99.462,667.6],8.929],[[204.237,618.23],[202.872,665.4],6.376]
 ])surface.strip(a,b,w,'#7f8079',.094,'asphalt');
 const path=(a,b,w)=>{
  lanes.push([a,b]);surface.strip(a,b,w,'#90938c',.171,'asphalt');
 };
 path([121.495,631.62],[120.893,665.169],3.977);
 path([121.22,629.01],[195.311,630.211],4.041);
 path([194.165,617.147],[193.141,663.572],4.232);
 path([206.496,629.48],[273.23,630.565],4.577);
 path([207.139,658.081],[273.04,659.152],4.681);
 path([211.456,604.265],[210.076,651.923],4.417);
 // Extend the footpath just behind the old shop row. Leave the side lane
 // and the public street edges exactly where they were surveyed.
 const axis=v=>100.18-(v-629.6)*.01887;
 for(const k of [-1,1]){
  const x=(v,d)=>axis(v)+k*d;
  const n=k===1?632.126:635.356,b=666.97;
  pad([[x(n,3.62),n],[x(n,9.42),n],[x(b,9.42),b],[x(b,3.62),b]],'#bebbb0',.218,'paving');
  surface.strip([x(n,4.114),n],[x(b,4.114),b],.205,'#ac955e',.233,'paving');
  lanes.push([[x(n,4.642),n],[x(b,4.642),b]]);
  for(const v of [641.532,655.641]){
   garden(x(v,6.011),v,3.373,1.36,1,Math.PI/2);
   pole(x(v,6.014),v+3.981,4.21);bin(x(v,6.16),v+5.273);
  }
 }
 for(const [u,z,w] of [[133.454,625.22,7.887],[163.151,617.353,15.313],[180.807,613.655,12.241],
  [225.761,602.034,13.104],[244.114,596.397,14.421],[263.6,590.372,12.056]]){
  const a=u>210?.303:.2864;
  garden(u,z,w,2.652,Math.ceil(w/5.5),a);
  const m=w/2+1;
  pole(u-m*Math.cos(a),z+m*Math.sin(a),4.09);
  bin(u+m*Math.cos(a),z-m*Math.sin(a));
 }
 for(const [u,z,n] of [[161.18,624.055,5],[181.428,621.753,5],[227.031,622.427,6],[252.985,622.838,8]])bays(u,z,n);
 for(const x of [219.184,237.443,257.363]){
  garden(x,614.937,12.023,2.595,3);pole(x+6.685,614.937,4.246);
  cycleRack(x,610.418,7);
  seat(x-6.866,614.872);
 }
 garden(261.11,601.636,13.975,3.331,3);
 cycleRack(171.915,632.977,8);cycleRack(249.748,633.887,9);
 garden(124.919,643.725,8.341,1.843,2,Math.PI/2);bin(124.951,648.741);
 garden(185.959,632.99,7.315,1.403,2);seat(179.364,632.972);
 garden(131.668,632.321,6.41,1.303,2);pole(136.485,632.378,3.983);
 bin(152.976,632.669);seat(155.087,632.836);
 for(const x of [137.162,155.937,175.214]){
  garden(x,662.613,12.312,2.784,3);
  pole(x+7.167,662.451,4.111);
  cycleRack(x,659.318,6);
 }
 // Front-facing local axes come from the already registered shop positions.
 const shop=id=>{
  const p=campusCommerceShops.find(q=>q.id===id),[x,z]=site.local([p.x,p.z]),a=p.angle-angle;
  return {a,point:(u,v)=>[x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)]};
 };
 const milk=shop('B0MDUR150X'),optics=shop('B0FFJT3A0P');
 for(let i=0;i<3;i++){
  const t=milk.point(1.422+i*.998,2.607+.078*Math.cos(i));
  winterScooter(site,mark,...t,milk.a+Math.PI+(i-1)*.037,2-i);
 }
 for(const x of [-3.147,-1.614,1.648,3.188]){
  const [u,v]=optics.point(x,2.098);
  site.box('#e4decc',u,.166,v,.072,.029,1.371,optics.a);
 }
 winterScooter(site,mark,...optics.point(2.388,2.496),optics.a+Math.PI,2);
 return lanes;
}
