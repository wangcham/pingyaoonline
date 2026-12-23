import * as T from 'three';
import {segments} from './geography.js';
import {roadEvidenceFor} from './road-evidence.js';

const unmotorizedRoadTypes=new Set(['steps','path','footway','pedestrian','cycleway']);

// Only shared mapped nodes identify junctions. Projected crossings can be at
// different levels. A split between two OSM ways is not itself a junction.
export function cityRoadMarkingGaps(roads){
  const nodes=new Map();
  function arm(p,q,width){
    const key=p.join(',');
    if(!nodes.has(key))nodes.set(key,new Map());
    const arms=nodes.get(key),id=q.join(',');
    arms.set(id,Math.max(arms.get(id)??0,width));
  }
  for(const [type,width,,points] of roads){
    if(unmotorizedRoadTypes.has(type))continue;
    for(const {start,end} of segments(points)){
      arm(start,end,width);
      arm(end,start,width);
    }
  }
  return roads.map(road=>{
    const points=road[3];
    let distance=0;
    const gaps=[];
    // The New East Gate photograph shows an unmarked floor through the arch.
    // This outward OSM way starts at the mapped mouth, inside the rendered wall.
    if(roadEvidenceFor(road).id===792886911)gaps.push([0,8]);
    for(let i=0;i<points.length;i++){
      const p=points[i];
      if(i)distance+=Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1]);
      const arms=nodes.get(p.join(','));
      if(!arms||arms.size<3)continue;
      const setback=Math.max(...arms.values())/2+1;
      gaps.push([distance-setback,distance+setback]);
    }
    // A cut can span multiple short segments or overlap the next cut.
    gaps.sort((a,b)=>a[0]-b[0]);
    const merged=[];
    for(const gap of gaps){
      const previous=merged.at(-1);
      if(previous&&previous[1]>=gap[0])previous[1]=Math.max(previous[1],gap[1]);
      else merged.push(gap);
    }
    return merged;
  });
}

export function cityRoadMarkings(type,width,inside,tags={}){
  if(inside||unmotorizedRoadTypes.has(type)||tags.junction==='roundabout'||tags.junction==='circular'||tags.lane_markings==='no')return [];
  if(['unpaved','gravel','fine_gravel','ground','compacted','dirt','sand','cobblestone','sett','paving_stones'].includes(tags.surface))return [];
  const lanes=Number(tags.lanes);
  if(['yes','true','1','-1'].includes(tags.oneway)||type==='motorway'&&tags.oneway!=='no'){
    // Map lane counts describe a whole one-way carriageway. Lane spacing
    // remains estimated from its model width unless OSM supplies a width.
    if(!Number.isInteger(lanes)||lanes<2||lanes>12||width/lanes<2)return [];
    return Array.from({length:lanes-1},(_,i)=>({offset:width*((i+1)/lanes-.5),kind:'lane-paint'}));
  }
  if(tags.oneway&&!['no','0','false'].includes(tags.oneway))return [];
  if(lanes===1||width<6||!['primary','secondary','tertiary','trunk'].includes(type))return [];
  return [{offset:0,kind:'center-paint'}];
}

// The pattern is an estimated depiction of paint. Its phase is measured along
// the complete way so inserting another survey vertex doesn't restart a dash.
export function cityRoadPaintIntervals(start,end,gaps){
  const marks=[],period=9,on=3;
  let gapIndex=0;
  for(let base=Math.floor(start/period)*period;base<end;base+=period){
    let a=Math.max(base,start);
    const b=Math.min(base+on,end);
    while(gapIndex<gaps.length&&gaps[gapIndex][1]<=a)gapIndex++;
    for(let i=gapIndex;i<gaps.length&&gaps[i][0]<b;i++){
      if(gaps[i][0]>a)marks.push([a,gaps[i][0]]);
      a=Math.max(a,gaps[i][1]);
    }
    if(b-a>.001)marks.push([a,b]);
  }
  return marks;
}

export function buildCityRoadSurfaces(scene,runs,{ground,materialFor}){
  const root=new T.Group();
  root.name='全城道路铺装';
  const nodes=new Map(),batches=new Map(),materials=new Map();
  function appendPolygon(key,vertices){
    // The avatar's walkable-surface sampler checks mesh bounds. Local batches
    // keep the driver's next pavement query from scanning an entire city.
    const chunk=key+':'+Math.floor(vertices[0][0]/1536)+','+Math.floor(vertices[0][2]/1536);
    if(!batches.has(chunk))batches.set(chunk,{key,positions:[],uv:[],indices:[]});
    const b=batches.get(chunk);
    // Intersections calculated in doubles can be a fraction of a millimetre
    // apart. Cull faces that collapse at the GPU's actual coordinate precision.
    const rounded=vertices.map(p=>p.map(Math.fround)),indices=[];
    function vertex(i){
      if(indices[i]===undefined){
        const [x,y,z]=rounded[i];
        indices[i]=b.positions.length/3;
        b.positions.push(x,y,z);b.uv.push(x,z);
      }
      return indices[i];
    }
    const a=rounded[0];
    for(let i=1;i<rounded.length-1;i++){
      const c=rounded[i],d=rounded[i+1];
      const area=(c[2]-a[2])*(d[0]-a[0])-(c[0]-a[0])*(d[2]-a[2]);
      if(Math.abs(area)<1e-8)continue;
      b.indices.push(vertex(0),vertex(area>0?i:i+1),vertex(area>0?i+1:i));
    }
  }
  // Cut lower-priority road faces out of competing road footprints. Elevation
  // offsets alone still shimmer on flat, coincident surfaces at grazing angles.
  // Cell lists avoid visiting faraway streets, including for long OSM ways.
  const cells=new Map(),cutters=new Map();
  const ordered=[...runs].sort((a,b)=>Number(!!a.infill)-Number(!!b.infill)||(b.layer??0)-(a.layer??0)||Number(!!a.walk)-Number(!!b.walk)||
    b.width-a.width||Number(!!b.tagged)-Number(!!a.tagged)||a.surface.localeCompare(b.surface));
  const surfaceY=.1075;
  for(const run of runs){
    const {a,b}=run,dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    if(length<.001)continue;
    endArm(a,dx/length,dz/length,run,surfaceY,true);
    endArm(b,-dx/length,-dz/length,run,surfaceY,false);
  }
  // At a pedestrian crossing a footway arm can lie between the two motor
  // arms, so an outer fan alone cannot assign that wedge to the carriageway.
  // Give the two adjoining ends the same cross-section. The drawn road and
  // the mask cutting its neighbours must both use this exact boundary.
  const endShears=new Map();
  for(const {arms} of nodes.values()){
    const motor=arms.filter(a=>!a.run.walk);
    if(motor.length!==2)continue;
    const [a,b]=motor;
    if(a.half!==b.half||a.run.layer!==b.run.layer)continue;
    const dot=a.dx*b.dx+a.dz*b.dz;
    // At shallow two-arm bends, separate square ends and a tiny fan can
    // round differently at city-scale coordinates and leave a hairline gap.
    if(arms.length===2&&(dot>-.96||a.key!==b.key))continue;
    if(dot>-.5)continue; // Sharp bends keep their bounded round joins.
    const shear=(b.dz*a.dx-b.dx*a.dz)/(1-dot);
    if(Math.abs(shear)*a.half>Math.min(a.length,b.length)*.4)continue;
    for(const [arm,k] of [[a,shear],[b,-shear]]){
      if(!endShears.has(arm.run))endShears.set(arm.run,[0,0]);
      endShears.get(arm.run)[arm.start?0:1]=k;
      arm.miter=true;
    }
  }
  for(const run of ordered){
    const {a,b,width}=run,length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(length<.001)continue;
    const tx=(b[0]-a[0])/length,tz=(b[1]-a[1])/length;
    const [startShear,endShear]=endShears.get(run)??[0,0];
    const startNX=tx+startShear*tz,startNZ=tz-startShear*tx;
    const endNX=tx+endShear*tz,endNZ=tz-endShear*tx;
    const half=width/2,hx=half*Math.max(Math.abs(-tz+startShear*tx),Math.abs(-tz+endShear*tx)),
      hz=half*Math.max(Math.abs(tx+startShear*tz),Math.abs(tx+endShear*tz));
    const minX=Math.min(a[0],b[0])-hx,minZ=Math.min(a[1],b[1])-hz;
    const maxX=Math.max(a[0],b[0])+hx,maxZ=Math.max(a[1],b[1])+hz;
    const mask={run,minX,minZ,maxX,maxZ,planes:[
      [startNX,startNZ,-a[0]*startNX-a[1]*startNZ],[-endNX,-endNZ,b[0]*endNX+b[1]*endNZ],
      [-tz,tx,half+a[0]*tz-a[1]*tx],[tz,-tx,half-a[0]*tz+a[1]*tx],
    ]};
    const candidates=new Set();
    // Include the outer bend fan in this query, although a mask itself is just
    // its carriageway rectangle.
    for(let x=Math.floor((minX-half)/96);x<=Math.floor((maxX+half)/96);x++){
      for(let z=Math.floor((minZ-half)/96);z<=Math.floor((maxZ+half)/96);z++){
        const cell=x+','+z;
        if(!cells.has(cell))cells.set(cell,[]);
        const items=cells.get(cell);
        for(const m of items){
          if(!run.infill&&m.run.surface===run.surface&&m.run.width===width&&m.run.layer===run.layer)continue;
          if(m.maxX<minX-half||m.minX>maxX+half||m.maxZ<minZ-half||m.minZ>maxZ+half)continue;
          candidates.add(m);
        }
        items.push(mask);
      }
    }
    cutters.set(run,[...candidates]);
  }
  function difference(poly,mask){
    // Split a convex polygon into the disjoint pieces outside a convex mask.
    // If any separating plane misses, the original face can be kept intact.
    const signed=(p,[nx,nz,c])=>p[0]*nx+p[2]*nz+c;
    if(mask.planes.some(plane=>poly.every(p=>signed(p,plane)<=1e-7)))return [poly];
    let inside=poly;
    const pieces=[];
    for(const plane of mask.planes){
      const next=[],outside=[];
      let prev=inside.at(-1),pd=signed(prev,plane);
      for(const p of inside){
        const d=signed(p,plane);
        if(pd*d<0){
          const t=pd/(pd-d),edge=prev.map((v,i)=>v+(p[i]-v)*t);
          next.push(edge);outside.push(edge);
        }
        if(d>=0)next.push(p);
        if(d<=0)outside.push(p);
        prev=p;pd=d;
      }
      if(outside.length>=3)pieces.push(outside);
      if(next.length<3)return [poly];
      inside=next;
    }
    return pieces;
  }
  function polygon(key,vertices,run){
    const masks=cutters.get(run);
    if(!masks?.length)return appendPolygon(key,vertices);
    let pieces=[vertices];
    for(const mask of masks){
      if(mask.run.surface===key&&!run.infill)continue;
      pieces=pieces.flatMap(p=>difference(p,mask));
      if(!pieces.length)return;
    }
    for(const p of pieces)appendPolygon(key,p);
  }
  function endArm(p,dx,dz,run,y,start){
    // Gate clipping can reconstruct a source endpoint by interpolation.
    const key=p[0].toFixed(4)+','+p[1].toFixed(4);
    if(!nodes.has(key))nodes.set(key,{p,arms:[]});
    nodes.get(key).arms.push({angle:Math.atan2(dz,dx),half:run.width/2,key:run.surface,y,run,dx,dz,start,
      length:Math.hypot(run.b[0]-run.a[0],run.b[1]-run.a[1])});
  }
  for(const run of runs){
    const {a,b,width,surface,chainage,markings,gaps}=run;
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(length<.001)continue;
    const dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
    // Dedicated street models start with Shuncheng's surface at .121 m.
    // Leave clearance below it for both the base road and its paint.
    const y=surfaceY;
    const [startShear,endShear]=endShears.get(run)??[0,0];
    const inRelief=Math.max(a[0],b[0])>-2160&&Math.min(a[0],b[0])<-1180&&Math.max(a[1],b[1])>-95&&Math.min(a[1],b[1])<285;
    const steps=inRelief?Math.ceil(length/7):1;
    const point=(s,lift,offset)=>{
      const along=s+offset*(startShear+(endShear-startShear)*s/length);
      const x=a[0]+dx*along-dz*offset,z=a[1]+dz*along+dx*offset;
      return [x,ground(x,z)+lift,z];
    };
    for(let i=0;i<steps;i++){
      const start=i*length/steps,end=(i+1)*length/steps;
      const p=point(start,y,-width/2),q=point(start,y,width/2),r=point(end,y,width/2),s=point(end,y,-width/2);
      polygon(surface,[p,q,r,s],run);
      if(!markings.length&&!run.arterial&&!run.crossings)continue;
      // Put the paint directly on the triangles under it, even on cambered or
      // sloping terrain. A second independent height query can bury markings.
      const painted=(along,offset)=>{
        const t=(along-start)/(end-start),u=offset/width+.5;
        const vertex=p.map((v,j)=>u>=t?v+u*(q[j]-v)+t*(r[j]-q[j]):v+t*(s[j]-v)+u*(r[j]-s[j]));
        vertex[1]+=.009;
        return vertex;
      };
      function stripe(lo,hi,left,right,kind='lane-paint'){
        lo=Math.max(start,lo);hi=Math.min(end,hi);
        if(hi-lo<.001)return;
        polygon(kind,[painted(lo,left),painted(lo,right),painted(hi,right),painted(hi,left)],run);
      }
      if(markings.length)for(const [from,to] of cityRoadPaintIntervals(chainage+start,chainage+end,gaps)){
        for(const {kind,offset} of markings)stripe(from-chainage,to-chainage,offset-.075,offset+.075,kind);
      }
      if(run.arterial){
        // Continuous edge lines share the actual sheared road triangles.
        let cursor=start;
        for(const [a,b] of [...gaps,[chainage+end,chainage+end]]){
          if(b<=chainage+cursor)continue;
          for(const side of [-1,1]){
            const offset=side*(width/2-.28);
            stripe(cursor,a-chainage,offset-.08,offset+.08);
          }
          cursor=Math.max(cursor,b-chainage);
          if(cursor>=end)break;
        }
      }
      for(const {center,dir,incoming,one} of run.crossings??[]){
        const count=Math.floor((width-.5)/.8),step=(width-.5)/count;
        for(let k=0;k<count;k++){
          const t=(k+.5-count/2)*step;
          stripe(center-1.55,center+1.55,t-.22,t+.22);
        }
        const stop=center+dir*2.38;
        if(incoming)stripe(stop-.18,stop+.18,one||dir>0?-width/2+.27:.1,one||dir<0?width/2-.27:-.1);
      }
    }
  }

  // Square-ended strips already cover the inside of a bend. Fill only the
  // exposed outer sector. This works between separate ways and around loops
  // and keeps very sharp bends inside the original half-width envelope.
  let joins=0;
  for(const {p:[x,z],arms} of nodes.values()){
    if(arms.length<2)continue;
    arms.sort((a,b)=>a.angle-b.angle);
    for(let i=0;i<arms.length;i++){
      const a=arms[i],b=arms[(i+1)%arms.length];
      if(a.miter&&b.miter)continue;
      const sweep=b.angle-a.angle+(i===arms.length-1?2*Math.PI:0)-Math.PI;
      if(sweep<.001||sweep>Math.PI-.0001)continue;
      const steps=Math.ceil(sweep/(Math.PI/8)),key=a.half>=b.half?a.key:b.key;
      const center=[x,ground(x,z)+(a.y+b.y)/2,z];
      const arc=t=>{
        const angle=a.angle+Math.PI/2+sweep*t,radius=a.half+(b.half-a.half)*t;
        const px=x+radius*Math.cos(angle),pz=z+radius*Math.sin(angle);
        return [px,ground(px,pz)+a.y+(b.y-a.y)*t,pz];
      };
      let prev=arc(0);
      for(let s=1;s<=steps;s++){const next=arc(s/steps);polygon(key,[center,prev,next],a.half>=b.half?a.run:b.run);prev=next;}
      joins++;
    }
  }
  for(const b of batches.values()){
    if(!b.indices.length)continue;
    const {key}=b;
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(b.positions,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
    geometry.setIndex(b.indices);
    geometry.computeVertexNormals();
    const paint=key==='center-paint'||key==='lane-paint';
    if(!materials.has(key))materials.set(key,paint?new T.MeshStandardMaterial({color:key==='center-paint'?'#e6b842':'#f6f4e9',roughness:.88}):materialFor(key));
    const material=materials.get(key);
    const mesh=new T.Mesh(geometry,material);
    mesh.name=paint?(key==='center-paint'?'道路中心标线':'单向道路分道线'):material.name||key;
    mesh.userData.roadSurface=key;
    mesh.receiveShadow=true;
    root.add(mesh);
  }
  root.userData.renderedRuns=runs.length;
  root.userData.bendJoins=joins;
  scene.add(root);
  return root;
}
