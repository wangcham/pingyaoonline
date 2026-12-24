import {mapData} from './map-data.js';
import {cityPlanScope} from './city-plan-data.js';
import {citySurfaceRoads} from './city-extension.js';
import {createRingQuery,makeGrid,pointInRing,projectOnSegment,sample,segments} from './geography.js';
import {regionalReserved,regionalOpenGround,regionalInRoof,regionalRoadClear,regionalClearanceRoads,regionalAlleys,regionalDetailClear} from './regional-survey.js';
import {landPatch,openLandClear} from './open-land.js';
import {clearanceRect} from './road-clearance.js';
import {huijiBedOffset} from './huiji-bridge.js';
import {isMoatCorridor} from './moat-data.js';
import {createUrbanBatch} from './urban-batch.js';
import {schoolWorld} from './school-sites-data.js';

export function createFringeBoundary(){
  const scope=createRingQuery(cityPlanScope.boundary);
  const highways=citySurfaceRoads.filter(([kind])=>kind==='trunk').flatMap(r=>segments(r[3]));
  // Reject rays from town that cross a national road or its urban continuation.
  return (x,z)=>scope.contains(x,z)&&!highways.some(({start:[a,b],end:[c,d]})=>{
    const det=x*(d-b)-z*(c-a);
    if(Math.abs(det)<1e-8)return false;
    const s=(a*d-b*c)/det,t=(a*z-b*x)/det;
    return s>=0&&s<=1&&t>=0&&t<=1;
  });
}

// Use only existing bank centrelines, park outlines and surveyed field edges.
// Plant locations are illustrative. Do not generate new parcels or surfaces.
export function planFringeDetail(reserved=[]){
  const grid=makeGrid(48),plots=[],inside=createFringeBoundary();
  // regionalRoadClear checks the public street grid. Also keep the extra
  // surveyed lanes, rail corridors and mapped waterways free of planting.
  for(const [,width,,path] of regionalClearanceRoads.slice(citySurfaceRoads.length)){
    for(const line of segments(path)){
      const [x,z]=line.start,[u,v]=line.end,p=width/2+6;
      grid.add({contains:(a,b,pad)=>projectOnSegment([a,b],line).distance<width/2+pad},
        Math.min(x,u)-p,Math.min(z,v)-p,Math.max(x,u)+p,Math.max(z,v)+p);
    }
  }
  for(const ring of [...reserved,...mapData.areas.filter(([kind])=>kind==='water').map(([,ring])=>ring)]){
    if(!ring?.length)continue;
    const q=createRingQuery(ring),[l,t,r,b]=q.bounds;
    grid.add(q,l-5,t-5,r+5,b+5);
  }
  function place(kind,area,x,z,angle,r,border){
    if(!inside(x,z)||regionalReserved(x,z,r+4)||isMoatCorridor(x,z,r+5)||
       huijiBedOffset(x,z)<0||!regionalRoadClear(x,z,r+1)||regionalInRoof(x,z,r+3))return;
    if(border&&(!pointInRing(x,z,border.ring)||border.edges.some(e=>projectOnSegment([x,z],e).distance<r+1)))return;
    if(grid.at(x,z).some(q=>q.contains(x,z,r+1)))return;
    for(let i=Math.floor((x-r)/24);i<=Math.floor((x+r)/24);i++){
      for(let j=Math.floor((z-r)/24);j<=Math.floor((z+r)/24);j++){
        const p=landPatch(i,j);
        if(!p)continue;
        if(p.kind!=='grove'||Math.hypot(p.x-x,p.z-z)<r+3)return;
        if(p.clear&&Math.hypot(Math.abs(p.x-x)-7,Math.abs(p.z-z)-6)<r+3)return;
      }
    }
    plots.push({kind,area,x,z,angle,r});
    grid.add({contains:(u,v,pad)=>Math.hypot(x-u,z-v)<r+pad+2},x-r-8,z-r-8,x+r+8,z+r+8);
  }
  const river=mapData.water.find(([w,p])=>w===7&&p.length>100);
  const fields=regionalOpenGround.filter(g=>g.kind==='field').map(g=>createRingQuery(g.ring));
  // A dedicated sequence preserves procedural building and tree locations.
  let seed=32187;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(const line of segments(river[1])){
    const [a,b]=line.start,[c,d]=line.end,angle=Math.atan2(b-d,c-a);
    for(let s=2+random()*5;s<line.length;s+=5+random()*8){
      const [u,v]=sample(line,s/line.length);
      if(u<780||u>2600||v>1800||v< -610)continue;
      for(const side of [-1,1]){
        if(random()<.13)continue;
        const willow=random()<.22,jitter=random();
        let off=side*(willow?11+jitter*6:8.55+jitter*3.6);
        const along=(random()-.5)*5;
        // Keep planting close to the mapped bank where it cuts through
        // cropland. Preserve the existing 11 m water clearance corridor.
        const x=u+Math.cos(angle)*along,z=v-Math.sin(angle)*along;
        if(fields.some(q=>q.contains(x+Math.sin(angle)*off,z+Math.cos(angle)*off,4))){
          off=side*(willow?9.8+jitter*1.6:8.55+jitter*1.25);
        }
        place(willow?'willow':'reed',u<1200?'桥东':'惠济河',
          u+Math.sin(angle)*off+Math.cos(angle)*along,v+Math.cos(angle)*off-Math.sin(angle)*along,
          angle+(random()-.5)*.87,willow?3:1.9);
      }
    }
  }
  function borderPlants(ring,area,park){
    const edges=segments([...ring,ring[0]]),border={edges,ring};
    for(const e of edges){
      const [a,b]=e.start,[c,d]=e.end,angle=Math.atan2(b-d,c-a);
      const count=Math.floor(e.length/(park?15:39));
      for(let i=0;i<count;i++){
        const [u,v]=sample(e,(i+.5)/count);
        for(const side of [-1,1]){
          const off=side*(park?5:8);
          const kind=park?(i%4===1?'bench':'garden'):'orchard';
          place(kind,area,u+Math.sin(angle)*off,v+Math.cos(angle)*off,
            angle+(kind==='bench'&&side===1?Math.PI:0),park?2.1:3.8,border);
        }
      }
    }
    if(!park)return;
    const [left,top,right,bottom]=createRingQuery(ring).bounds;
    // Small asymmetric groups with open lawns between them. The public
    // path and pond checks apply to each individual crown, not just its centre.
    for(let u=left+9;u<right;u+=23)for(let v=top+10;v<bottom;v+=21){
      const x=u+random()*15,z=v+random()*15;
      if(!pointInRing(x,z,ring)||random()<.23)continue;
      const angle=random()*Math.PI*2;
      place('shade',area,x,z,angle,3.6,border);
      const t=angle+1.8;
      place('garden',area,x+Math.sin(t)*10,z+Math.cos(t)*10,angle,2.1,border);
      if(random()<.61)place('shade',area,x+Math.sin(angle)*12,z+Math.cos(angle)*12,t,3.6,border);
    }
  }
  for(const [kind,ring] of mapData.areas){
    if(kind==='park'&&ring[0][0]>200&&ring[0][1]<-250)borderPlants(ring,'城东公园绿地',true);
  }
  for(const g of regionalOpenGround){
    if(g.kind==='field'&&['north-villages','north-gate','east-gate','northeast','southeast'].includes(g.frame))borderPlants(g.ring,g.frame,false);
  }
  // Retain large open field interiors. Use the measured edge direction
  // and keep gaps in each row so the field can be approached from either side.
  for(const {ring,frame,kind} of regionalOpenGround){
    if(frame!=='north-villages'||kind!=='field')continue;
    const edges=segments([...ring,ring[0]]),border={edges,ring};
    for(const line of edges){
      const [a,b]=line.start,[c,d]=line.end,angle=Math.atan2(b-d,c-a);
      for(let distance=10,i=0;distance<line.length-5;distance+=10.5,i++){
        if(i%8===7)continue;
        const [u,v]=sample(line,distance/line.length);
        const row=Math.floor(i/8);
        for(const side of [-1,1]){
          const plot=(type,inset,r)=>place(type,frame,u+Math.sin(angle)*side*inset,
            v+Math.cos(angle)*side*inset,angle,r,border);
          if(i%8<5)plot('poplar',6.6,3.4);
          if((row+Math.round(a))%2===0&&i%8<4)plot('trellis',17.7,3.8);
          else if(i%8===5)plot('sheaves',14.9,2.8);
        }
      }
    }
  }
  // Only use open pockets along the separately traced village lanes.
  // Do not infer a new house, driveway or road from nearby roof rows.
  for(const lane of regionalAlleys){
    if(lane.frame!=='north-villages')continue;
    for(const line of segments(lane.points)){
      const [a,b]=line.start,[c,d]=line.end,angle=Math.atan2(b-d,c-a);
      for(let t=9;t<line.length-7;t+=17){
        const [u,v]=sample(line,t/line.length);
        for(const side of [-1,1]){
          const off=side*(lane.width/2+7.5),x=u+Math.sin(angle)*off,z=v+Math.cos(angle)*off;
          if(!openLandClear(x,z,2.2)||!regionalDetailClear(clearanceRect(x,z,6.6,5,angle)))continue;
          place('jujube',lane.frame,x,z,angle,3.3);
        }
      }
    }
  }
  return plots;
}

export function addFringeDetail(scene,reserved=[]){
  // School survey details include parcels outside the campus boundary.
  // Use only the features accepted by the original site's clearance checks.
  const exclusions=[...reserved];
  for(const {userData:{survey,schoolDetails}} of scene.children){
    if(!survey||!schoolDetails)continue;
    for(const {ring} of schoolDetails.furniture){
      if(ring?.length)exclusions.push(ring.map(p=>schoolWorld(survey,...p)));
    }
  }
  const plots=planFringeDetail(exclusions),seasonTrees=[],batch=createUrbanBatch(scene,{chunkSize:256});
  for(const {x,z,angle,kind} of plots){
    const c=Math.cos(angle),s=Math.sin(angle);
    function draw(shape,color,u,y,v,w,h,d,roll=0){
      batch.part(shape,color,x+u*c+v*s,y,z-u*s+v*c,w,h,d,angle,0,roll);
    }
    // Only tree trunks emit autumn leaves. Reeds, benches and trellises share the same batch.
    const tree=(u,height,crown)=>seasonTrees.push({x:x+u*c,y:0,z:z-u*s,height,crown});
    const phase=Math.sin(x*.78+z*.31);
    if(kind==='reed'){
      const count=phase<-.4?3:phase>.4?5:4;
      for(let i=0;i<count;i++){
        const h=.85+.38*Math.cos(i*3+x),u=(i-(count-1)*.5)*.52,v=.56*Math.sin(z+i*1.6);
        if(Math.cos(x+i)>0)draw('globe',i%2?'#98927e':'#aba48d',u,.12,v,.72+.36*phase,.32+.14*phase,.48);
        draw('foliage',i%2?'#687e43':'#809247',u,.23,v+.18,.82,.57,.78);
        for(const k of [-1,0,1]){
          const height=h*(k?.82:1);
          draw('stem',k?'#89954d':'#ac9149',u+k*.12,height*.47,v+.26,.112,height,.112,-k*.32+phase*.18);
        }
      }
    }else if(kind==='willow'){
      const y=4.45+phase*.94;
      tree(0,y+1.3,5);
      draw('stem','#706046',0,y*.43,0,.42,y*.9,.42,.09);
      for(const k of [-1,1])draw('stem','#705944',k*.65,y*.68,0,.23,2.45,.23,-k*.68);
      draw('foliage','#69814a',0,y,0,4.4,2.6,4.3);
      for(let i=0;i<9;i++){
        const t=i*2*Math.PI/9,h=y*(.68+.21*Math.cos(i*4+x));
        draw('foliage',i%2?'#859c50':'#769047',1.91*Math.cos(t),y+.4-h/2,1.91*Math.sin(t),1.16,h,1.22);
      }
    }else if(kind==='shade'){
      const y=4.35+phase*.88;
      tree(0,y+2.83,5.77);
      draw('stem','#6f5845',0,y*.41,0,.34,y*.86,.34);
      for(let i=0;i<4;i++){
        const u=Math.cos(i*1.57),v=Math.sin(i*1.57),h=y+Math.cos(x+i)*.66;
        draw('foliage',['#547445','#709248','#648742','#84a053'][i],u*1.14,h,v*1.14,3.49,3.46,3.35);
      }
      draw('foliage','#89a055',0,y+1.39,0,3.48,2.88,3.27);
    }else if(kind==='poplar'){
      for(const u of [-2.1,2.1]){
        const h=7.85+phase*1.21+.63*Math.sin(z+u);
        tree(u,h,2.07);
        draw('stem','#73604b',u,h*.33,0,.25,h*.66,.25);
        draw('foliage','#557246',u,h*.57,0,2.07,h*.58,1.96);
        draw('foliage',phase>0?'#809b55':'#748d48',u+.16,h*.78,0,1.62,h*.48,1.53);
      }
    }else if(kind==='trellis'){
      for(const u of [-3,0,3]){
        draw('stem','#938068',u,1.05,0,.15,2.08,.15);
        draw('box','#76614b',u,1.98,0,.13,.11,2.02);
      }
      for(const v of [-.84,0,.84])draw('box','#796b56',0,2.04,v,6.67,.075,.08);
      for(let i=-3;i<=3;i++){
        const u=i*.92,v=.42*Math.sin(i*4+z);
        draw('foliage',i%2?'#688341':'#89a14e',u,2.12,v,1.52,.76,1.55);
        if(i%2)draw('foliage','#597537',u,1.79,-v,1.04,.97,1.11);
      }
    }else if(kind==='sheaves'){
      for(let i=-1;i<=1;i++){
        const h=1.39+.22*Math.sin(x+i),u=i*1.33,v=.44*Math.sin(i*2+z);
        draw('stem','#b09251',u,h*.48,v,1.06,h,.99);
        draw('stem','#866436',u,h*.62,v,1,.13,.97);
        for(const side of [-1,1])draw('stem',side<0?'#bd9b55':'#ceae62',u+side*.15,h*.91,v,.52,h*.6,.71,side*.36);
      }
    }else if(kind==='jujube'){
      tree(0,5.375,5.15);
      draw('stem','#604931',0,1.19,0,.32,2.48,.31,.07);
      for(const k of [-1,1]){
        draw('stem','#674e35',k*.62,2.24,0,.18,1.92,.18,-k*.75);
        draw('foliage',k>0?'#708743':'#58703d',k*1.03,3.15+k*.24,0,3.09,2.56,3.17);
      }
      draw('foliage','#88a555',.14,4.12,0,2.95,2.51,2.72);
      for(let i=-2;i<=2;i++)draw('foliage','#658446',i*.93,.32,1.52,1.14,.66,.93);
    }else if(kind==='orchard'){
      for(const u of [-2.1,2.1]){
        tree(u,3.565,3.01);
        draw('stem','#715641',u,1,0,.22,2.1,.22);
        for(const k of [-1,1]){
          draw('stem','#715641',u+k*.36,1.65,0,.15,1.34,.15,-k*.65);
          draw('foliage',k<0?'#507046':'#7e934d',u+k*.52,2.4+k*.21,0,1.97,1.91,2.54);
        }
      }
    }else if(kind==='garden'){
      for(let i=-2;i<=2;i++){
        draw('foliage',i%2?'#557249':'#77904a',i*.61,.4,.18*Math.cos(i),1.03,.86+.25*Math.cos(i),1.08);
        draw('foliage',i%2?'#af6c67':'#b18a56',i*.53,.28,-.72,.67,.53,.65);
      }
    }else{
      for(const u of [-.78,.78]){
        draw('box','#48534c',u,.26,0,.16,.51,.52);
        draw('box','#48534c',u,.68,.26,.1,.75,.14);
      }
      for(const j of [-1,0,1])draw('box','#ae7750',0,.53,j*.18,2.15,.09,.16);
      for(const y of [.78,.98])draw('box','#976343',0,y,.16,2.15,.17,.09);
      for(const u of [-1.5,1.5])draw('foliage','#567443',u,.4,.2,.93,.92,.96);
    }
  }
  const root=batch.finish();
  root.userData.seasonTrees=seasonTrees;
  root.name='惠济河岸、公园与村边补植';
  return {root,plots};
}
