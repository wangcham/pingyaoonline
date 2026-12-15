import * as T from 'three';
import {makeGrid,segments} from './geography.js';
import {citySurfaceRoads} from './city-extension.js';
import {roadEvidenceFor} from './road-evidence.js';
import {regionalClearanceRoads,regionalOpenGround} from './regional-survey.js';
import {southCityAlleys,southCityOpenGround} from './south-city-survey.js';
import {clearancePolygonsOverlap,clearanceRect,createRoadClearance} from './road-clearance.js';
import {createUrbanBatch} from './urban-batch.js';
import {createTreeBatch,createTreeDistanceLOD} from './vegetation.js';
import {createStreetSurfaceMaterial} from './street-surfaces.js';
import {southLandmarkSites} from './south-landmark-data.js';
import {mapData} from './map-data.js';
import {schoolSites,schoolSiteIntersects} from './school-sites-data.js';

// Pair the two independently mapped carriageways at the same easting. The east
// end crosses farms, so limit the paved outer walks to built-up sections.
// Tree rows and openings follow the overhead views cited in street-roof-rows.
// Exact kerbs, planting and paving are illustrative.
const pairedBoulevardPlans={
  '双林大道':{west:-2000,east:1300,fields:[[574,1300],[-2000,-1800]],
    junctions:[[-1747,17],[-1267,30],[-837,15],[-665,14],[-211,13],[-63,17],[210,11],[416,20],[660,11],[1067,10]]},
  '曙光街':{west:-2400,east:350,fields:[],
    junctions:[[-2270,21],[-2140,8],[-1954,9],[-1828,21],[-1555,8],[-1331,31],[-1194,8],[-1049,8],[-919,14],[-623,8],[-503,19],[-402,7],[-134,18],[-76,8],[23,8],[146,10],[350,13]]},
};
// Generic campus paving was generated on both sides of each one-way
// carriageway. The two inner rows cross the central planting strip.
export function inShuguangMedian(x,z){
  const {west,east}=pairedBoulevardPlans['曙光街'];
  if(x<west||x>east||z<1490||z>1980)return false;
  let sides=0;
  for(const [,width,name,points] of citySurfaceRoads){
    if(name!=='曙光街')continue;
    for(const {start:a,end:b,length} of segments(points)){
      const dx=b[0]-a[0],t=(x-a[0])/dx;
      if(t<0||t>1)continue;
      const delta=z-(a[1]+t*(b[1]-a[1]));
      if(-delta*dx/length>width/2)sides++;
      break;
    }
  }
  return sides===2;
}
export function planPairedBoulevard(street,reserved=[]){
  const {west,east,fields,junctions}=pairedBoulevardPlans[street];
  const lanes=[[],[]],breaks=new Set([west,east]);
  for(const road of citySurfaceRoads){
    const [,width,name,points]=road,tags=roadEvidenceFor(road);
    if(name!==street||tags.oneway!=='yes'||tags.bridge==='yes')continue;
    for(const {start:a,end:b,length} of segments(points)){
      if(Math.max(a[0],b[0])<=west||Math.min(a[0],b[0])>=east)continue;
      const dx=b[0]-a[0];
      lanes[dx>0?1:0].push({lo:Math.min(a[0],b[0]),hi:Math.max(a[0],b[0]),
        z:x=>a[1]+(x-a[0])*(b[1]-a[1])/dx,half:width*.5*length/Math.abs(dx)});
      for(const x of [a[0],b[0]])if(x>west&&x<east)breaks.add(x);
    }
  }
  const grid=makeGrid(64);
  for(const ring of [...reserved,...southLandmarkSites.map(s=>s.boundary),...schoolSites.map(s=>s.boundary),...mapData.areas.map(a=>a[1]),
    ...regionalOpenGround.map(g=>g.ring),...southCityOpenGround.map(g=>g.ring)]){
    if(!ring?.length)continue;
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    if(Math.max(...zs)<1430||Math.min(...zs)>2460)continue;
    grid.add(ring,Math.min(...xs)-15,Math.min(...zs)-15,Math.max(...xs)+15,Math.max(...zs)+15);
  }
  const access=createRoadClearance([
    ...regionalClearanceRoads.filter(r=>r[2]!==street).map(([type,w,name,path])=>
      ['service',w+(['primary','secondary','tertiary','trunk'].includes(type)?12:3),name,path]),
    ...southCityAlleys.map(a=>['service',a.width+2,'支路',a.points]),
  ]);
  const blocked=(x,z,ring)=>grid.at(x,z).some(r=>clearancePolygonsOverlap(ring,r))||
    !access.clear(ring)||schoolSiteIntersects(ring);
  const pieces=[],limits=[...breaks].sort((a,b)=>a-b);
  const lastTree=[-Infinity,-Infinity];
  for(let i=1;i<limits.length;i++){
    const lo=limits[i-1],hi=limits[i],mid=(lo+hi)*.5;
    const [n,s]=lanes.map(lines=>lines.find(l=>l.lo<=mid&&l.hi>=mid));
    if(!n||!s)continue;
    // Interpolate the same inset across adjacent bends to avoid cracks.
    const section=x=>lanes.map((lines,k)=>{
      const half=Math.max(...lines.filter(l=>l.lo<=x&&l.hi>=x).map(l=>l.half));
      return {z:(k?s:n).z(x),half};
    });
    const start=section(lo),end=section(hi);
    const count=Math.ceil((hi-lo)/4),step=(hi-lo)/count;
    const profile=(x,k,sign,extra=0)=>{
      const fraction=(x-lo)/(hi-lo),a=start[k],b=end[k];
      return a.z+(b.z-a.z)*fraction+sign*(a.half+(b.half-a.half)*fraction+extra);
    };
    for(let j=0;j<count;j++){
      const a=lo+j*step,b=lo+(j+1)*step,x=(a+b)/2;
      if(junctions.some(([cx,r])=>Math.abs(x-cx)<r+step/2))continue;
      const add=(kind,sign,z0,z1,w0,w1)=>{
        const z=(z0+z1)/2+sign*(w0+w1)/4;
        const ring=[[a,z0],[b,z1],[b,z1+sign*w1],[a,z0+sign*w0]];
        if(blocked(x,z,ring))return;
        const piece={kind,sign,a,b,z0,z1,w0,w1,ring,angle:-Math.atan2(z1-z0,step)};
        pieces.push(piece);
        if(kind==='median')return;
        const k=sign===1?1:0,tz=(z0+z1)/2+sign*3.75;
        const seed=Math.abs(Math.round(x*17+tz*5));
        // No shrub wall across shop doors. Pave occasional walk-through bays.
        piece.crossing=Math.floor((x+2120+k*19)/4)%11===0;
        if(piece.crossing||step<2||x-lastTree[k]<9.6+1.3*Math.sin(seed))return true;
        const crown=(w0<=5?3.2:4.35)+.58*Math.cos(seed);
        if(blocked(x,tz,clearanceRect(x,tz,crown+1,crown+1)))return true;
        piece.tree={x,z:tz,crown,height:6.15+.84*Math.sin(seed*7),base:.23,seed};
        lastTree[k]=x;
        return true;
      };
      const z0=profile(a,0,1),z1=profile(b,0,1);
      const w0=profile(a,1,-1)-z0,w1=profile(b,1,-1)-z1;
      if(Math.min(w0,w1)>.65)add('median',1,z0,z1,w0,w1);
      if(fields.some(([l,h])=>x>l&&x<h))continue;
      for(const k of [0,1]){
        const sign=k?1:-1;
        const p=profile(a,k,sign),q=profile(b,k,sign);
        // A separate, mapped service lane runs behind the north verge.
        // Keep it intact, terminating the wide pavement at the access road.
        if(!add('edge',sign,p,q,8,8)&&street==='双林大道'&&!k&&x>-1230&&x< -840)add('edge',sign,p,q,5,5);
      }
    }
  }
  return pieces;
}

// Join adjacent, collinear slices into actual walk lines. End a route at
// a driveway, a bend, or a missing pavement instead of crossing a planting bed.
export function boulevardWalkLines(street,pieces,sidewalks){
  const routes=[],{west,east}=pairedBoulevardPlans[street];
  for(const side of [-1,1]){
    let run;
    for(const {a,b,z0,z1,w0,kind,sign} of pieces){
      if(kind!=='edge'||sign!==side||w0<8)continue;
      const start=[a,z0+sign*6.45],end=[b,z1+sign*6.45];
      const slope=(z1-z0)/(b-a);
      if(run&&Math.hypot(run[1][0]-a,run[1][1]-start[1])<.01&&
        Math.abs((run[1][1]-run[0][1])/(run[1][0]-run[0][0])-slope)<.001)run[1]=end;
      else{run=[start,end];routes.push(run);}
    }
  }
  for(const p of sidewalks){
    if(p.road!==street||p.side!==1||p.x<west||p.x>east)continue;
    const dx=Math.cos(p.angle)*p.w/2,dz=-Math.sin(p.angle)*p.w/2;
    routes.push([[p.x-dx,p.z-dz],[p.x+dx,p.z+dz]]);
  }
  return routes.filter(([a,b])=>Math.hypot(a[0]-b[0],a[1]-b[1])>=5);
}

export function addPairedBoulevard(scene,street,reserved,sidewalks=[]){
  const root=new T.Group();root.name=street+' · 林荫慢行道与中央绿带';scene.add(root);
  const ground=()=>0,chunkSize=320,trees=createTreeBatch(root,{ground,park:true,leafDensity:12,chunkSize});
  const plants=createUrbanBatch(root,{chunkSize}),planting=[];
  const buffers=new Map(),materials=new Map();
  const metres={median:0,north:0,south:0};
  const pieces=planPairedBoulevard(street,reserved),{west,east}=pairedBoulevardPlans[street];
  root.walkway={street,west,east,lines:boulevardWalkLines(street,pieces,sidewalks)};
  for(const {kind,sign,a,b,z0,z1,w0,w1,angle,tree,crossing} of pieces){
    const x=(a+b)/2,z=(z0+z1)/2,len=Math.hypot(b-a,z1-z0),seed=Math.floor(x*7+24000);
    metres[kind==='median'?'median':sign>0?'south':'north']+=len;
    function strip(surface,left,right,h,end=h){
      const key=surface+':'+Math.floor(x/512);
      if(!buffers.has(key))buffers.set(key,{surface,pos:[],uv:[],idx:[]});
      const {pos,uv,idx}=buffers.get(key),base=pos.length/3;
      const v=(offset,width)=>offset<0?width+offset:offset;
      const l0=v(left,w0),l1=v(left,w1),r0=v(right,w0),r1=v(right,w1);
      pos.push(a,h,z0+sign*l0,b,h,z1+sign*l1,b,end,z1+sign*r1,a,end,z0+sign*r0);
      uv.push(a,l0,b,l1,b,r1,a,r0);
      for(const i of sign>0?[0,2,1,0,3,2]:[0,1,2,0,2,3])idx.push(base+i);
    }
    function curb(u,v,low){
      strip('road-kerb',u,u,low,.255);
      strip('road-kerb',u,v,.255);
    }
    if(kind==='median'){
      curb(0,.17,.095);
      strip('turf',.17,-.17,.225);
      strip('road-kerb',-.17,-.001,.255);
      strip('road-kerb',-.001,-.001,.255,.095);
    }else{
      strip('paint',0,.12,.127);
      strip('road-cycle',.12,2.42,.124);
      curb(2.42,2.62,.124);
      strip(crossing?'road-pavers':'turf',2.62,4.93,crossing?.25:.225);
      if(w0>5){
        strip('road-kerb',4.93,5.1,.255);
        strip('road-pavers',5.1,7.84,.25);
        strip('road-kerb',7.84,8,.255);
      }else strip('road-kerb',4.93,5,.255);
      strip('road-kerb',w0,w0,.255,0);
      if(crossing)continue;
      if(tree){trees.tree(tree,tree.seed);planting.push(tree);}
    }
    const width=kind==='edge'?2.31:Math.min(w0,w1)-.34;
    const rows=Math.min(3,Math.max(1,Math.floor(width/1.4)));
    // Alternate low clipped hedge blocks with taller, loose clusters.
    if(kind==='median'&&width>2.6&&Math.sin(x*.075)>.42){
      const tall=.79+.52*Math.sin(x*.075)+.14*Math.cos(x);
      plants.part('foliage','#395b3e',x,.21+tall*.43,z+(w0+w1)/4,
        Math.min(2.3,len*.88),tall,1.68,angle);
    }
    const n=Math.ceil(len/1.25);
    for(let k=0;k<n;k++)for(let r=0;r<rows;r++){
      const t=(k+.5)/n,noise=Math.sin(seed+k*7+r*5),q0=kind==='edge'?2.62:.17;
      const depth=kind==='edge'?width:w0+(w1-w0)*t-.34;
      const u=q0+depth*((r+.5)/rows+.055*noise);
      const px=a+(b-a)*t,pz=z0+(z1-z0)*t+sign*u;
      if(tree&&Math.hypot(tree.x-px,tree.z-pz)<.55)continue;
      const height=(kind==='median'?.62:.48)+.17*noise+.15*Math.cos(x*.15)+.12*Math.sin((px+r*6)*.34);
      const tint=['#587443','#71874c','#4f693d','#7f904f'][(seed+k+3*r)%4];
      plants.part('foliage',tint,px,.22+height*.4,pz,len/n*1.31,height,Math.min(2.65,width/rows*.91),angle);
    }
  }
  for(const {surface,pos,uv,idx} of buffers.values()){
    if(!materials.has(surface))materials.set(surface,
      surface==='paint'||surface==='turf'?new T.MeshStandardMaterial({color:surface==='paint'?'#d3cfb9':'#718247',roughness:1}):
        createStreetSurfaceMaterial(surface,{roadAligned:true}));
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);g.computeVertexNormals();
    const mesh=new T.Mesh(g,materials.get(surface));mesh.name=street+' · '+surface;
    mesh.receiveShadow=true;root.add(mesh);
  }
  const shrubs=plants.finish();
  shrubs.name=street+' · 灌木带';
  for(const mesh of shrubs.children)mesh.castShadow=false;
  root.updateTrees=createTreeDistanceLOD(root,trees.finish(),planting,ground,chunkSize,p=>p.seed);
  root.userData={trees:planting.length,metres,estimated:true};
  return root;
}
