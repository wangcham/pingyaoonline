import {clearancePolygonsOverlap} from './road-clearance.js';

// L18 satellite traces. u increases southeast along the shop row. Positive v
// faces Huitong Road. The three-storey count comes from AMap ground photos.
const shulinOrigin=[-2898.9,1715],shulinCos=.535,shulinSin=-Math.sqrt(1-shulinCos**2);
const shulinAngle=Math.atan2(shulinSin,shulinCos),shulinPitch=5.55,shulinLeft=-90.075,shulinRight=59.775;
const shulinDepth=13.25,shulinHeight=10.55,shulinPassage=-15.15,shulinClearWidth=4.64,shulinSoffit=4.85;
export function shulinWorld(u,v){
 return [shulinOrigin[0]+u*shulinCos+v*shulinSin,shulinOrigin[1]-u*shulinSin+v*shulinCos];
}
function shulinRect(l,r,b,f){return [[l,b],[r,b],[r,f],[l,f]].map(([u,v])=>shulinWorld(u,v));}
const shulinFootprint=shulinRect(shulinLeft,shulinRight,-shulinDepth,0);
const shulinCourt=shulinRect(shulinLeft,shulinRight,-shulinDepth-2,25.2);
const shulinHole=shulinRect(shulinPassage-shulinClearWidth/2,shulinPassage+shulinClearWidth/2,-shulinDepth-.05,.05);
export const shulinShops=[
 {bay:11,id:'B0H24SMFE0',name:'干烂猪肉切疙瘩',board:'#963f3c',ink:'#fff4e3'},
 {bay:18,id:'B0JG1DFXAP',name:'燕日姐擦圪抖',board:'#af5b3a',ink:'#ffd449'},
 {bay:20,id:'B0H3HRZBI5',name:'营丰面馆',board:'#955452',ink:'#fff8ef'},
 {bay:22,id:'B0LUX5NA6R',name:'中国兰州拉面',board:'#efc349',ink:'#813542'}
];
export const shulinBayCenter=i=>shulinLeft+(i+.5)*shulinPitch;
export const shulinBeds=[[-90.075,-72.4],[-65.8,-50.2],[-45.1,-18.2],[-12.0,18.2],[24.6,55.4]];
export function shulinFrontageRecord(block,old){
 const [x,z]=shulinWorld((shulinLeft+shulinRight)/2,-shulinDepth/2);
 return {...old,name:'书林家园 · 汇通路商楼',x,z,u:x-block.origin[0],v:z-block.origin[1],
  w:shulinRight-shulinLeft,d:shulinDepth,angle:shulinAngle,rotation:shulinAngle,
  levels:3,levelsEstimateRange:[3,3],floors:3,height:shulinHeight,confidence:.64,
  heightSource:'three-visible-storeys-amap-ground-photo-height-estimated',footprintSource:'AMap and Esri World Imagery Z18',
  ring:shulinFootprint,holes:[shulinHole],holeHeights:[shulinSoffit],shulinFront:true};
}
export function shulinCourtIntersects(ring){
 if(!ring.some(([x,z])=>Math.abs(x-shulinOrigin[0])<101&&Math.abs(z-shulinOrigin[1])<103))return false;
 return clearancePolygonsOverlap(ring,shulinCourt);
}
export function addShulinFrontage(site,record,distant){
 const origin=site.root.userData.survey.origin,local=(u,v)=>{
  const [x,z]=shulinWorld(u,v);return [x-origin[0],z-origin[1]];
 };
 const base=Math.max(...shulinFootprint.map(p=>site.ground(p[0]-origin[0],p[1]-origin[1])))+.04;
 const put=(fn,color,u,y,v,w,h,d,turn=0)=>{
  const [x,z]=local(u,v);fn(color,x,base+y,z,w,h,d,shulinAngle+turn);
 };
 const box=(...p)=>put(site.box,...p),window=(...p)=>put(site.glass,...p),far=(...p)=>put(distant.box,...p);
 const face='#815d50',stone='#534843',sill='#574b43',frame='#665547',cap='#a19889';
 const center=(shulinLeft+shulinRight)/2,width=shulinRight-shulinLeft;
 const shopByBay=new Map(shulinShops.map(shop=>[shop.bay,shop]));
 const openingLeft=shulinPassage-shulinClearWidth/2,openingRight=shulinPassage+shulinClearWidth/2;
 // Building clearance has the same daylight opening as both levels of detail.
 site.root.userData.heightRecords.push({...record,id:'C04-11-'+record.id,buildingType:'commercial',base});
 const top=(shulinHeight+shulinSoffit)/2;
 box(face,center,top,-(shulinDepth+.33)/2,width,shulinHeight-shulinSoffit,shulinDepth-.33);
 far(face,center,top,-shulinDepth/2,width,shulinHeight-shulinSoffit,shulinDepth);
 for(const [a,b] of [[shulinLeft,openingLeft],[openingRight,shulinRight]]){
  far(face,(a+b)/2,shulinSoffit/2,-shulinDepth/2,b-a,shulinSoffit,shulinDepth);
  const outer=a===shulinLeft?a:a+.18,inner=b===shulinRight?b:b-.18;
  box(stone,(outer+inner)/2,shulinSoffit/2,-(shulinDepth+1.02)/2,inner-outer,shulinSoffit,shulinDepth-1.02);
  box(face,(a+b)/2,4.205,-.52,b-a,.53,1.04);
 }
 box('#a4998c',shulinPassage,shulinSoffit+.015,-shulinDepth/2,shulinClearWidth,.05,shulinDepth);
 for(const side of [-1,1]){
  const u=shulinPassage+side*(shulinClearWidth/2+.12);
  box('#8a7161',u,shulinSoffit/2,-shulinDepth/2,.24,shulinSoffit,shulinDepth);
  box('#69655f',u,.31,-shulinDepth/2,.274,.44,shulinDepth);
 }
 box('#8b8279',center,shulinHeight+.04,-shulinDepth/2,width+.12,.08,shulinDepth+.14);
 box(cap,center,shulinHeight-.08,.04,width+.07,.10,.16);
 box(face,center,7.14,-.142,width,.80,.376);
 box(face,center,10.18,-.142,width,.75,.376);
 // Joint colours around the four named bays are visible in the wide photos.
 const neighbouringBoards=new Map([[12,'#ae6d64'],[14,'#474c48'],[15,'#ad6862'],[17,'#52624a'],[19,'#c6b7ad'],[21,'#97696b'],[23,'#82544c']]);
 for(let i=0;i<27;i++){
  const u=shulinBayCenter(i),w=shulinPitch-.53,shop=shopByBay.get(i);
  box(face,u-shulinPitch/2+.1325,7.18,-.148,.265,6.60,.37);
  box(face,u+shulinPitch/2-.1325,7.18,-.148,.265,6.60,.37);
  // Each upper glazed opening has a high transom and narrower operable panes.
  for(const [floor,y] of [[2,5.62],[3,8.67]]){
   if(i===13&&floor===2)continue;
   const shades=['#667d80','#78888b','#718282','#94a2a0','#647676','#84918c'];
   const cuts=[-.5,-.28,.06,.35,.5];
   for(let j=0;j<4;j++)window(shades[(i+2*floor+(j===2?2:0)+(i%3===0?j:0))%shades.length],
    u+(cuts[j]+cuts[j+1])*w/2,y,-.208,(cuts[j+1]-cuts[j])*w,2.22,.082);
   for(const t of cuts)box('#444a48',u+t*w,y,-.12,.073,2.25,.07);
   box('#484c48',u,y+.56,-.107,w,.068,.073);
   box(sill,u,y-1.14,-.052,w+.12,.11,.24);
   if((i+floor)%4===0)box('#87918b',u+.421*w,y-.33,-.158,.145*w,.88,.052);
  }
  if(i===13){
   box(face,u,5.785,-.14,w,1.87,.38);
   box('#53524c',u,5.57,.06,w,1.06,.13);
   box('#4f6c81',u,5.58,.139,w-.17,.83,.05);
   continue;
  }
  box('#514741',u-w/2-.135,1.95,-.06,.27,3.90,.36);
  box('#514741',u+w/2+.135,1.95,-.06,.27,3.90,.36);
  const board=shop?.board??neighbouringBoards.get(i)??'#77675c';
  box(board,u,3.45,.08,w+.06,.91,.164);
  box('#655548',u,2.975,.12,w+.09,.065,.15);
  // Transom, bronze entrance frame and paired full-height doors sit behind
  // the sign and stone piers. Dark glass retains the setback at street level.
  const open=i===11||i===18;
  if(open){
   window('#5d7071',u,2.75,-.245,w,.52,.10);
   for(const side of [-1,1]){
    window('#5c6d6b',u+side*w*.38,1.34,-.245,w*.24,2.18,.10);
    const length=w*.258,turn=side*1.06,hinge=u+side*length;
    const mid=hinge-side*length*Math.cos(turn)/2,v=-.18+length*Math.sin(1.06)/2;
    window('#736f61',mid,1.37,v,length,2.08,.042,turn);
    for(const along of [-length/2,length/2]){
     box(frame,mid+along*Math.cos(turn),1.37,v-along*Math.sin(turn),.075,2.19,.07,turn);
    }
    for(const y of [.30,2.44])box(frame,mid,y,v,length+.07,.09,.075,turn);
   }
  }else window('#546367',u,1.65,-.245,w,2.71,.10);
  box(frame,u,2.46,-.145,w,.095,.10);
  for(const f of (open?[-.5,-.258,.258,.5]:[-.5,-.258,0,.258,.5]))box(frame,u+w*f,1.33,-.13,.081,2.21,.13);
  box(frame,u,.25,-.13,w,.09,.13);
  if(!open)for(const delta of [-.11,.11])box('#b3a48c',u+delta,1.33,-.021,.032,.39,.065);
  if(shop){
   const [x,z]=local(u,.179),label=site.sign(shop.name,x,base+3.45,z,w-.13,.79,shulinAngle,shop.board,shop.ink);
   label.name='汇通路 · '+shop.name;
   const map=label.material.map,ctx=map.image.getContext('2d');
   if(i===20){
    ctx.fillStyle='#9a5353';ctx.fillRect(0,0,1024,192);
    ctx.fillStyle='#477466';ctx.fillRect(0,0,294,192);
    ctx.fillStyle='#f2eee0';ctx.font='bold 111px "Microsoft YaHei", sans-serif';ctx.fillText(shop.name,643,98,723);
    map.needsUpdate=true;
   }
   if(i===22){
    ctx.fillStyle='#e9c859';ctx.fillRect(0,0,1024,192);
    Array.from(shop.name).forEach((char,n)=>{
     ctx.fillStyle='#d6b65a';ctx.fillRect(n*1024/6,0,4,192);
     ctx.fillStyle=shop.ink;ctx.font='bold 110px "Microsoft YaHei", sans-serif';ctx.fillText(char,(n+.5)*1024/6,108,150);
    });
    map.needsUpdate=true;
   }
   if(i===11){box('#903c37',u,.337,.36,2.18,.024,.68);for(const v of [.12,.24,.36,.48,.6])box('#593b34',u,.351,v,2.13,.008,.025);}
   if(i===20)for(const side of [-1,1])box('#ac4438',u+side*(w/2-.06),1.50,.10,.128,1.65,.055);
   if(i===22){
    box('#c9ccc4',u+1.86,.66,.39,.80,.64,.51);
    box('#515b57',u+1.86,.64,.657,.49,.46,.035);
    for(let l=0;l<6;l++)box('#9ca49c',u+1.66+l*.079,.64,.683,.023,.43,.022);
   }
  }
 }
 // A low threshold borders the shopfronts. The raised strip stops at the
 // passage. Its paved approach and the court behind share a level surface.
 const surface=(l,r,b,f,y,color)=>site.surface(shulinRect(l,r,b,f).map(([x,z])=>[x-origin[0],z-origin[1]]),color,y,'pavers');
 surface(shulinLeft,shulinRight,0,25.2,.221,'#938e85');
 surface(openingLeft,openingRight,-shulinDepth-1.9,.10,.224,'#9b968c');
 for(const [a,b] of [[shulinLeft,openingLeft],[openingRight,shulinRight]]){
  surface(a,b,-.5,1.02,.346,'#a6a199');
  box('#817e75',(a+b)/2,.246,.995,b-a,.125,.052);
 }
 // Ground photos at these two shops show transverse white parking strokes.
 for(const i of [20,22]){
  const u=shulinBayCenter(i)-1.52;
  box('#d2cbb7',u,.191,3.9,.075,.016,4.35);
 }
 // Both overhead images show two parking bands separated by a planted strip.
 // Access paths split the strip; the third path lines up with the daylight opening.
 for(const [a,b] of shulinBeds){
  const bed=shulinRect(a+.11,b-.11,8.76,15.84).map(([x,z])=>[x-origin[0],z-origin[1]]);
  site.surface(bed,'#78815a',.34,'ground');
  for(const v of [8.65,15.95])box('#9b9a83',(a+b)/2,.26,v,b-a,.14,.22);
  for(const u of [a,b])box('#9b9a83',u,.26,12.30,.22,.14,7.3);
 }
 const trees=[[-84,12.5],[-75.1,11.8],[-60.5,12.5],[-52.5,12.2],[-40,12.9],[-26.6,11.2],
  [-8.1,12.3],[3.3,11.7],[14.2,13.4],[29.8,11.8],[42.5,13.5],[51.9,12.1]];
 trees.forEach(([u,v],i)=>{
  const [x,z]=local(u,v),h=4.5+(i%4)*.39,crown=3.7+(i%3)*.53;
  site.trees.tree({x,z,height:h,crown,base:.32},i+630);
  distant.part('foliage','#677e59',x,base+h*.72,z,crown,h*.6,crown);
  distant.part('stem','#706758',x,base+h*.26,z,.19,h*.52,.19);
 });
 // Low yellow rails bordering planting are visible in both AMap ground views.
 for(const u of [-29,-21.8,10,15.7]){
  for(const sign of [-1,1])box('#bd9c4d',u+sign*.94,.46,16.11,.095,.53,.095);
  box('#d8b356',u,.71,16.11,1.96,.09,.09);
 }
 return {passage:shulinPassage,width:shulinClearWidth,soffit:shulinSoffit,depth:shulinDepth,base};
}
