import {addXinhuaWalk} from './xinhua-walk.js';
import {setWindowNight} from './building-lighting.js';
import {addParkedScooters} from './street-scooters.js';
import {createModernSite} from './modern-site.js';
import {geographicToLocal} from './landmarks/coordinates.js';
import {createShunchengParking} from './shuncheng.js';
import {clearanceRect} from './road-clearance.js';
import {createWestLinkLayout} from './west-link-survey.js';
import {resolveSurveyBuildingRecord} from './west-link-district.js';
import {woodSeat,litterStation,binLabels} from './tiansen-apron.js';

// Local zero is the archived entrance, not the building centroid. The two
// columns project toward the kerb. Keep the pedestrian opening to the west.
const entrance=[112.164641,37.196248],origin=geographicToLocal(entrance,'GCJ-02');
const angle=Math.atan2(14.9,88.8),c=Math.cos(angle),s=Math.sin(angle);
export const xinhuaResidence={
 id:'B0L2B5JWV7',name:'新华书店小区',address:'上西关街西5号',entrance,origin,angle,
 coordinate:[112.164625,37.196325],crs:'GCJ-02',estimated:true,
 source:'https://www.amap.com/place/B0L2B5JWV7'
};
const view=([u,y,v])=>[origin[0]+u*c+v*s,y,origin[1]-u*s+v*c];
export const xinhuaResidenceStops=[
 ['上西关街西5号',[.316,1.787,12.434],[-.431,1.86,-2.87]],
 ['共建共享',[-.478,1.747,4.648],[.322,1.271,-.135]],
 ['院内停车',[-.808,1.924,-3.868],[-6.238,3.802,-24.2]],
 ['封闭阳台',[-8.92,2.359,-13.348],[-10.332,6.48,-26.152]],
 ['楼下花池',[-22.382,1.627,-12.181],[-20.136,1.543,-20.686]],
 ['夜间院门',[.403,1.955,10.604],[-.379,2.261,-4.917]],
 ['院落俯瞰',[3,67,-5],[3,0,-7]],
 ['西侧车棚',[-28.515,1.963,-10.726],[-34.21,1.469,-14.215]]
].map(([label,eye,target])=>({name:xinhuaResidence.name+' · '+label,keywords:'新华书店小区 上西关街西5号 西关 单元楼 '+label,
 address:'上西关街西5号 · 高德坐标与两张照片参考，院界、尺寸及陈设估计',eye:view(eye),target:view(target)}));

export const xinhuaWalkStops=[
 ["巷口俯瞰",[0,126,18],[0,0,14]],
 ["沿街向东",[-49,2.26,13.11],[-8,2.114,10.1]],
 ["对街向西",[39,1.958,16.93],[6,2.157,20.96]],
 ["北侧街角",[18.2,1.971,15.31],[23.2,1.237,8.79]],
 ["巷口",[13.61,1.971,12.89],[18.23,1.646,27.51]],
 ["夜间街景",[-12.23,2.34,15.93],[4,2.341,8.782]],
 ["东侧院落",[21.44,1.79,-5.29],[28.71,2.414,-19.005]],
 ["对街楼下",[-1,2.11,34.675],[-19.254,1.803,45.52]],
 ["西侧墙根",[-42.221,1.873,-3.148],[-51.05,1.972,-17.41]],
 ["西院晾衣",[-54.83,1.837,-15.89],[-54.22,1.43,-9.088]],
 ["棋桌",[23.163,1.746,-11.356],[23.336,1.132,-13.571]],
 ["老砖墙",[-1.414,1.928,-5.438],[2.064,2.21,-11.558]]
].map(([label,eye,target])=>({name:'上西关街西5号 · '+label,keywords:'新华书店小区 上西关街 巷子 '+label,
 address:'西5号周边 · 道路依地图，院落与设施推测布置',eye:view(eye),target:view(target)}));

function addHouse(site,host){
 const [cx,cz]=site.local([host.x,host.z]),a=host.angle-angle,ca=Math.cos(a),sa=Math.sin(a);
 const h=resolveSurveyBuildingRecord(host).height-.55,level=h/4;
 const at=(fn,col,x,y,d,w,t,l,roll=0)=>{
  const z=host.d/2+d;
  fn(col,cx+x*ca+z*sa,y+.08,cz-x*sa+z*ca,w,t,l,a,0,roll);
 };
 const box=(...args)=>at(site.box,...args),glass=(...args)=>at(site.glass,...args);
 const cream='#e4d2aa',frame='#565552';
 // Corner windows, projecting enclosed balconies and small triangular caps.
 for(let f=0;f<4;f++){
  const y=f*level+level*.538;
  box('#c5af8b',0,(f+1)*level-.013,.039,host.w,.043,.052);
  for(const u of [-13.15,-6.39,-2.165,2.165,6.39,13.15]){
   glass('#495659',u,y,.084,1.917,1.735,.089);
   for(const k of [-1,1]){
    box(frame,u+.954*k,y,.141,.063,1.791,.073);
    box(frame,u,y+.864*k,.14,1.939,.062,.069);
   }
   box(frame,u+.208,y,.14,.049,1.69,.048);
   box(frame,u,y+.418,.14,1.876,.053,.058);
   box('#cab792',u,y-.922,.178,2.076,.091,.353);
   if(f===1&&u<0){
    box('#c9c6b7',u+.521,y-1.261,.292,.798,.483,.48);
    for(let k=-3;k<=3;k++)box('#797e75',u+.524,y-1.264+k*.054,.545,.686,.02,.016);
   }
  }
  for(const x of [-9.906,0,9.906]){
   if(x===0){
    if(f===0){
     box('#614239',0,1.303,.165,1.964,2.594,.287);
     box('#776956',0,2.711,.764,2.54,.184,1.632);
     box('#b2ad9b',0,.211,.811,2.36,.366,1.53);
     for(const k of [-1,1])box('#435655',k*.452,1.725,.317,.809,1.413,.047);
    }else glass('#526264',0,y-.254,.09,1.363,1.963,.135);
    continue;
   }
   box(cream,x,y-.571,.611,3.464,level-.765,1.25);
   box('#ceba99',x,y+1.131,.576,3.544,.114,1.43);
   glass('#4c5656',x,y+.046,1.243,3.317,2.068,.064);
   for(const k of [-2,-1,0,1,2])box('#3e4142',x+k*.832,y+.046,1.291,.046,2.088,.053);
   for(const dy of [-.974,.624,1.062])box('#454747',x,y+dy,1.298,3.344,.05,.054);
   for(const k of [-1,1]){
    box('#576164',x+1.744*k,y+.046,.623,.029,1.958,1.081);
    box(frame,x+1.777*k,y+.046,.657,.038,2.036,.044);
   }
  }
 }
 for(const k of [-1,1]){
  const x=k*13.224;
  box('#d8c4a2',x,h+.338,.069,3.671,.692,.317);
  for(let i=-10;i<=10;i++)box(cream,x+.167*i,h+.677+.37*(1-Math.abs(i)/10),.079,.17,.749*(1-Math.abs(i)/11),.265);
  for(const j of [-1,1])box('#c2aa86',x+.966*j,h+1.072,.11,2.151,.126,.487,-j*.404);
  box('#a59b84',k*14.822,h/2,.121,.097,h,.116);
 }
}

function gate(site){
 const {box}=site;
 const red='#ad3729',iron='#36383a',tile='#d9d2be';
 for(const k of [-1,1]){
  const u=2.489*k;
  box(tile,u,1.687,5.331,.707,3.004,.991);
  for(let j=0;j<10;j++)box('#8a8276',u,.371+j*.298,5.837,.708,.017,.017);
  for(let j=-2;j<=2;j++)box('#978d82',u+j*.143,1.687,5.835,.011,2.99,.015);
  box('#76372d',u,3.201,5.33,.816,.137,1.125);
  box(red,u,1.963,5.865,.356,2.291,.036);
  const text=site.sign('',u,1.963,5.894,.344,2.26,0),canvas=text.material.map.image;
  canvas.width=152;canvas.height=1104;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#ae3828';ctx.fillRect(0,0,152,1104);
  ctx.fillStyle='#291e19';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 118px "KaiTi","Microsoft YaHei",sans-serif';
  // Original couplet. The characters on the old paper are partly worn away.
  [...(k>0?'书香盈院春常在':'福气临门岁又新')].forEach((ch,i)=>ctx.fillText(ch,76,89+i*153,145));
  box('#a33324',u,3.21,5.917,.643,.183,.023);
  for(const j of [-1,1])box('#592c21',u+j*.123,3.21,5.939,.081,.083,.021);
 }
 // Grey brick returns, coping stones and the narrow service door to the east.
 for(const k of [-1,1]){
  const u=k*2.749;
  box('#969792',u,1.694,.527,.321,3.174,8.897);
  box('#646868',u,3.312,.527,.413,.158,8.991);
  for(let j=0;j<29;j++)box('#737572',u-.167*k,.276+j*.106,.527,.02,.014,8.886);
  for(let j=0;j<6;j++)box('#777973',u-.182*k,1.731,-3.424+j*1.523,.036,3.054,.041);
 }
 box('#aaa9a0',9.099,1.697,5.17,12.571,3.142,.623);
 box('#747674',9.103,3.281,5.178,12.67,.111,.758);
 for(let j=0;j<26;j++)box('#93938d',9.091,.329+j*.111,5.492,12.559,.018,.023);
 box('#3c4745',5.361,1.429,5.512,1.58,2.472,.096);
 box('#875049',5.361,2.726,5.692,1.879,.141,.572);
 box('#a4a392',4.973,1.389,5.613,.049,.343,.08);
 box('#ae3a2b',3.64,2.334,5.557,.426,.426,.056,0,0,.785);
 const paper=site.sign('福',3.64,2.334,5.593,.306,.303,0,'#ae3a2b','#28191a');
 const decal=paper.material.map.image;
 decal.width=decal.height=192;
 const pen=decal.getContext('2d');
 pen.fillStyle='#ae3a2b';pen.fillRect(0,0,192,192);pen.fillStyle='#28191a';
 pen.textAlign='center';pen.textBaseline='middle';pen.font='bold 162px "KaiTi","Microsoft YaHei",sans-serif';
 pen.fillText('福',96,102,182);paper.material.map.anisotropy=4;
 for(let i=0;i<3;i++){
  const x=6.943+i*1.124;
  box('#ada991',x,.782,5.739,.896,.664,.493);
  for(let j=-4;j<=4;j++)box('#535b58',x,.781+j*.061,5.995,.802,.027,.023);
  for(const k of [-1,1])box('#59564c',x+k*.295,.419,5.764,.053,.079,.613);
 }
 // The crossing cables hang between the side walls, above head height.
 for(const v of [3.719,-2.785]){
  for(const k of [-1,1])box(iron,2.766*k,3.773,v,.054,1.149,.062);
  for(let j=0;j<2;j++)for(let n=0;n<16;n++){
   const u=-2.766+(n+.5)*.34575;
   const h=3.637+j*.237+.056*u*u;
   box(iron,u,h,v+.07*j,.369,.023,.023,0,0,.112*u);
  }
 }
 // Board omits phone numbers and personal details. The gap to the left is clear.
 for(const x of [-.953,2.026])box(iron,x,.739,.012,.062,1.082,.067);
 for(const h of [.438,1.244])box(iron,.537,h,.019,3.029,.059,.086);
 box(iron,2.285,.953,-.001,.356,1.555,.429);
 box('#999f99',2.284,1.35,.229,.253,.249,.03);
 const banner=site.sign('',.541,.844,.069,2.836,.729,0),canvas=banner.material.map.image;
 banner.name='新华书店小区 · 入院横幅';
 canvas.width=1152;canvas.height=296;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#e7e4ce';ctx.fillRect(0,0,1152,296);
 for(let i=0;i<54;i++){
  ctx.fillStyle=i%2?'#9cbd61':'#6d9d53';ctx.fillRect(i*22,267-16*Math.sin(i*2.14),23,49);
 }
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#a64d34';ctx.font='bold 95px "Microsoft YaHei",sans-serif';
 ctx.fillText('共建共享  安全和谐',576,91,1089);
 ctx.fillStyle='#3b483d';ctx.font='bold 50px "Microsoft YaHei",sans-serif';ctx.fillText('新华书店小区',576,193);
 for(const [u,v] of [[.305,6.919],[-.797,2.563],[-6.234,-11.914]]){
  site.part('stem','#6d6960',u,.245,v,.729,.032,.729);
  site.part('stem','#918a7a',u,.271,v,.621,.022,.621);
  for(let j=-2;j<=2;j++)box('#59574d',u,.292,v+j*.078,.378,.015,.021,.23);
 }
}

export function addXinhuaResidence(scene){
 const site=createModernSite(scene,xinhuaResidence,{leafDensity:17}),{box}=site;
 const host=createWestLinkLayout().roofs.find(p=>p.xinhuaResidence);
 if(host)addHouse(site,host);
 gate(site);
 const paving=[[-38.521,-27.287],[18.438,-26.255],[18.438,10.334],[-38.521,10.334]];
 site.surface(paving,'#a7a59d',.179,'asphalt');
 site.surface(clearanceRect(-10.071,8.639,56.973,3.344),'#c4bfb5',.214);
 site.surface(clearanceRect(0,1.703,5.048,16.437),'#bdb6a7',.225,'asphalt');
 const cars=createShunchengParking(site.root,site.ground),stalls=[];
 for(const [i,u] of [-26.71,-23.766,-20.822,-17.878,-11.009,-8.065,-5.121,-2.177].entries()){
  const v=-18.354;
  stalls.push(clearanceRect(u,v,2.798,5.129));
  for(const k of [-1,1]){
   box('#e1dfd3',u+k*1.414,.201,v,.048,.016,5.061);
   box('#514e49',u+k*.624,.261,v-1.784,.543,.148,.149);
  }
  if(i!==2)cars.car(u+.032*Math.sin(i),v,.197,i%3?Math.PI:0,['#e6e3d9','#52585d','#d6d7ce','#d5d6d0','#eeede9','#485058','#e8e6e4','#deddd6'][i],4.47,i%3?1.63:1.47);
 }
 const walk=addXinhuaWalk(site,cars);
 cars.finish();
 const scooters=addParkedScooters(site.root,[...walk.scooters,...Array.from({length:7},(_,i)=>({
  u:-34.414,v:-18.916+i*1.087,side:'新华书店小区 · 车棚',angle:-Math.PI/2
 }))],()=>.201);
 for(const u of [-35.744,-33.11]){
  box('#435351',u,2.648,-15.671,.113,.127,8.57);
  for(const v of [-19.784,-15.666,-11.513])box('#4a5854',u,1.41,v,.089,2.464,.091);
 }
 box('#6f8383',-34.428,2.772,-15.671,3.16,.121,8.755);
 for(let i=0;i<26;i++)box('#bdc1b8',-34.428,2.846,-19.852+i*.336,3.141,.056,.037);
 for(let i=0;i<8;i++)box('#e5e0cd',-34.428,.193,-19.459+i*1.087,2.24,.018,.048);
 const beds=[[-22.242,-22.55,13.514,1.668],[-7.197,-22.381,11.472,1.631],
  [-23.974,-6.128,10.372,2.458],[12.674,-6.282,7.41,2.329],[12.919,-18.673,7.773,2.032],[11.228,7.958,6.188,1.374]];
 for(const [u,v,w,d] of beds){
  box('#aaa497',u,.31,v,w,.29,d);box('#737e51',u,.46,v,w-.237,.031,d-.218);
  for(let j=0;j<Math.floor(w/1.36);j++)site.part('foliage',j%2?'#637948':'#53663a',u-w/2+1.025+j*1.266,.772,v,1.531,.968,1.016);
  for(const k of [-1,1])site.trees.tree({x:u+k*w*.29,z:v,height:v< -20?3.95:5.418,crown:3.345,base:.465});
 }
 woodSeat(site,5.541,-11.264);litterStation(site,5.562,-9.236);
 const labels=binLabels(site.root,[{u:5.562,v:-9.236,kind:'bin'},...walk.bins]);
 labels.name='新华书店小区 · 分类桶';labels.material.addEventListener('dispose',()=>labels.material.map.dispose());
 site.lamp(4.921,-6.671,4.014);
 site.root.userData.court={paving,beds,stalls,host:host?.id,estimated:true};
 const controller=site.finish();
 let disposed=false;
 return {...controller,setNight(value){controller.setNight(value);setWindowNight(site.root,value);},dispose(){
  if(disposed)return;disposed=true;walk.dispose();scooters.dispose();controller.dispose();
 }};
}
