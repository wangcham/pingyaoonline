import * as T from 'three';
import {mapData} from './map-data.js';
import {citySurfaceRoads} from './city-extension.js';
import {segments,makeGrid} from './geography.js';
import {clearanceRect,clearancePolygonsOverlap,createRoadClearance} from './road-clearance.js';
import {atYufengAccess} from './west-road-layout.js';
import {nearShunchengJunction,stationStreetRings} from './shuncheng.js';
import {westGroundHeight} from './west-terrain.js';
import {createStreetSurfaceMaterial} from './street-surfaces.js';
import {createTreeBatch} from './vegetation.js';
import {createUrbanBatch} from './urban-batch.js';
import {addParkedScooters} from './street-scooters.js';

// Illustrative street furniture. The walk runs at 5.80 m from each centre
// line. Keep the inner 1.45 m of paving open and park parallel to the kerb.
export function planShunchengLife(reserved=[]){
  const plots=makeGrid(48),sites=[];
  for(const ring of [...reserved,...stationStreetRings]){
    if(!ring?.length)continue;
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    if(Math.min(...xs)>-880||Math.max(...xs)<-1800)continue;
    plots.add(ring,Math.min(...xs)-8,Math.min(...zs)-8,Math.max(...xs)+8,Math.max(...zs)+8);
  }
  const crossings=createRoadClearance(citySurfaceRoads.filter(r=>!['顺城北路','顺城南路'].includes(r[2])));
  for(const [way,points] of mapData.shunchengWays.entries()){
    const side=way===0||way===3?-1:1;
    const lines=segments(side<0?points:points.slice().reverse());
    let station=0;
    for(const {start:[x,z],end:[ex,ez],length} of lines){
      const dx=(ex-x)/length,dz=(ez-z)/length,angle=Math.atan2(dx,dz);
      // Stagger the two frontages. Lamp posts repeat at 48n + 2.1 m.
      const point=(s,u)=>[x+dx*s+dz*u*side,z+dz*s-dx*u*side];
      for(let slot=Math.floor(station/16);slot*16<station+length;slot++){
        const seed=slot*137+way*73;
        const s=slot*16+9.5+side*1.4+Math.sin(seed)*1.2-station;
        if(s<5||s>length-5)continue;
        const [px,pz]=point(s,7.08);
        if(nearShunchengJunction(pz,23)||atYufengAccess(px,pz)||Math.abs(pz-96)<48)continue;
        const envelope=clearanceRect(px,pz,1.55,9,angle);
        if(!crossings.clear(envelope))continue;
        const wear={way,seed,angle,side,point:(along,u)=>point(s+along,u)};
        sites.push(wear);
        if(plots.at(px,pz).some(r=>clearancePolygonsOverlap(envelope,r)))continue;
        const choice=seed%9;
        wear.kind=choice===0?'bin':choice===4||choice===7?'pole':
          choice===1||choice===5||choice===8&&pz<2200?'bikes':'bed';
        if(wear.kind==='bed'){
          // Reserve room beyond the planter for the canopy, including wind
          // sway. Keep low plants on narrow shopfronts and near existing trees.
          const crown=2.65+seed%11*.092;
          const [tx,tz]=wear.point(.42*Math.sin(seed),7.11);
          const canopy=clearanceRect(tx,tz,crown+1.2,crown+1.2,angle);
          const open=!plots.at(tx,tz).some(r=>clearancePolygonsOverlap(canopy,r));
          if(open&&seed%7<(pz>1250?5:3))wear.tree={
            x:tx,z:tz,base:.245,crown,height:4.75+seed%13*.072,
          };
        }
      }
      station+=length;
    }
  }
  return sites;
}

// Two uneven rings make the ragged bitumen seam part of the patch itself.
// All repairs and sediment share this flat mesh and the road's metre-scale grain.
function shunchengWearGeometry(){
  const edge=[[-.49,-.23],[-.4,-.4],[-.06,-.43],[.09,-.5],[.39,-.46],
    [.36,-.25],[.48,-.17],[.4,.03],[.5,.23],[.32,.44],[.07,.41],
    [-.18,.49],[-.43,.42],[-.38,.19],[-.5,.12],[-.42,-.07]];
  const pos=[0,0,0],tones=[1,1,1],indices=[],n=edge.length;
  for(const [i,[x,z]] of edge.entries()){
    const f=.82+.09*Math.sin(17*i),v=.9+.12*Math.cos(9*i);
    pos.push(x*f,0,z*f,x,0,z);
    tones.push(v,v,v,.56,.55,.53);
    const a=1+2*i,b=1+2*((i+1)%n);
    indices.push(0,b,a,a,b,b+1,a,b+1,a+1);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(tones,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  return geo;
}

// Local +Z points ahead. Stretch the wheels along the road so the frame
// remains legible at eye level. Leave two small chips in the painted rims.
function shunchengCycleStencil(){
  const positions=[],indices=[];
  function stroke(x,z,toX,toZ,width){
    const dx=toX-x,dz=toZ-z,r=width/(2*Math.hypot(dx,dz)),u=dz*r,v=-dx*r;
    const a=positions.length/3;
    positions.push(x-u,0,z-v,toX-u,0,toZ-v,toX+u,0,toZ+v,x+u,0,z+v);
    indices.push(a,a+1,a+2,a,a+2,a+3);
  }
  for(const x of [-.43,.43]){
    const rim=i=>[x+.262*Math.cos(i*Math.PI/10),-.79+.43*Math.sin(i*Math.PI/10)];
    for(let i=0;i<20;i++)if(i!==(x<0?12:3))stroke(...rim(i),...rim(i+1),.073);
  }
  // Rear triangle, top tube, fork, saddle and handlebars.
  for(const [x,z,a,b] of [[.43,-.79,.02,-.81],[.43,-.79,.16,-.2],
    [.02,-.81,.2,-.03],[.16,-.2,-.27,-.2],[.02,-.81,-.27,-.2],
    [-.43,-.79,-.19,.105],[.065,-.03,.32,-.03],[-.21,.105,-.4,.105]])
    stroke(x,z,a,b,.078);
  stroke(0,.39,0,1.31,.135);
  for(const dir of [-1,1])stroke(dir*.32,.83,0,1.36,.133);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  return geometry;
}

export function addShunchengLife(scene,reserved){
  const root=new T.Group();root.name='顺城路 · 街边生活';scene.add(root);
  const scar=shunchengWearGeometry();
  const batch=createUrbanBatch(root,{ground:westGroundHeight,chunkSize:320,
    shapes:{scar,lid:new T.CylinderGeometry(.5,.5,1,18)}});
  const paint=createUrbanBatch(root,{ground:westGroundHeight,chunkSize:1024,
    shapes:{bike:shunchengCycleStencil()}});
  const trees=createTreeBatch(root,{ground:westGroundHeight,park:true,leafDensity:16,chunkSize:512});
  let lastPole;
  const bikes=new Map(),counts={tree:0,spans:0,bikes:0,bed:0,bin:0,pole:0,drain:0,lid:0,repair:0,silt:0,mark:0};
  for(const {point,angle,way,side,kind,seed,tree} of planShunchengLife(reserved)){
    function part(shape,color,s,u,y,length,width,height,tilt=0){
      const [x,z]=point(s,u);
      batch.part(shape,color,x,y,z,width,height,length,angle+tilt);
    }
    const box=(...p)=>part('box',...p);
    // Follow the local road grade, including the 13 mm transverse drop to
    // the kerb. Thin marks should never become raised steps for a rider.
    function surfacePart(group,shape,color,s,u,length,width,lift,turn=0){
      const [x,z]=point(s,u),yaw=angle+turn;
      const height=(a,b)=>westGroundHeight(...point(a,b));
      const grade=(height(s+.5,u)-height(s-.5,u));
      const slope=side*(height(s,u+.5)-height(s,u-.5)-(u>4.56?.013/.22:0));
      const c=Math.cos(turn),sn=Math.sin(turn);
      const y=.121+lift-Math.max(0,u-4.56)*.013/.22;
      group.part(shape,color,x,y,z,width,1,length,yaw,
        -Math.atan(grade*c+slope*sn),Math.atan(slope*c-grade*sn));
    }
    const wear=(...p)=>surfacePart(batch,'scar',...p);
    if(seed%4===0){
      // Put paint beyond the repaired area. The east carriageway runs north.
      surfacePart(paint,'bike',seed%7<3?'#b7bbb2':'#d2d2be',3,3.505,1,1,.005,side>0?Math.PI:0);
      counts.mark++;
    }
    if(seed%2===0){
      counts.drain++;
      const rust=seed%7<2,bar=rust?'#806c56':'#77776b';
      box('#393d3b',0,4.55,.119,.87,.38,.018);
      for(let j=-4;j<=4;j++)box(bar,j*.086,4.55,.131,.032,.33,.008);
      for(const u of [4.38,4.72])box('#67675e',0,u,.131,.84,.022,.01);
      for(const j of [-1,1])box('#585c55',j*.406,4.55,.131,.033,.35,.009);
      if(seed%10!==0){
        counts.silt++;
        const dir=seed%4?1:-1;
        wear(rust?'#d0aa81':'#bdae93',dir*.84,4.655,.76,.17,.004);
        wear('#a29680',dir*1.43,4.706,.28+seed%6*.075,.105,.006);
        wear('#c9b697',dir*.58,4.46,.19,.09,.004,.22);
      }
    }
    if(seed%5===1){
      counts.lid++;
      for(const [size,y,tint] of [[.76,.122,'#373b39'],[.655,.127,'#60645e']])
        part('lid',tint,2,.94,y,size,size,.008);
      for(let j=-3;j<=3;j++)box('#89877a',2,.94+j*.075,.133,2*Math.sqrt(.081-(j*.075)**2),.015,.006);
    }
    if(seed%3===1){
      counts.repair++;
      // Vary the position separately from the drain spacing, otherwise every
      // cycle-lane patch ends up exactly two metres before a grate.
      const phase=seed%19,track=phase<8;
      const u=(track?(phase%2?3.22:3.81):(phase%2?-3.2:-.38))+.19*Math.sin(seed);
      const centre=-2+phase*.19;
      const length=1.05+seed%7*.23,width=.42+seed%5*.09;
      const tint=track?(seed%5?'#adbbba':'#b6c7c3'):(seed%5?'#d6d1c8':'#babbb8');
      wear(tint,centre,u,length,width,.004,(seed%4<2?Math.PI:0)+.09*Math.sin(seed*3));
      // A chipped end and a broken, offset crack continuing out of the cut.
      const end=centre+length*.43;
      wear('#9d9e98',end,u+.08,.33,width*.61,.006,.27);
      if(seed%4!==1){
        wear('#737572',end+.33,u+.09,.51,.036,.005,side*.27);
        wear('#878987',end+.72,u+.12,.35,.022,.005,-side*.38);
      }
    }
    if(!kind)continue;
    if(kind!=='bikes')counts[kind]++;
    if(kind==='bikes'){
      const n=2+seed%3;
      for(let i=0;i<n;i++){
        const [u,v]=point((i-(n-1)*.5)*2.09,7.09+.064*Math.sin(seed+i));
        const key=Math.floor(v/320);
        if(!bikes.has(key))bikes.set(key,[]);
        bikes.get(key).push({u,v,angle:angle+(seed%4?0:Math.PI)+.135*Math.cos(seed+i),side:'顺城路'});
        counts.bikes++;
      }
    }else if(kind==='bed'){
      const span=4.3+(seed%5)*.65,low=seed%13<5;
      const stone=seed%4?'#978f7d':'#a6a597',top=low?.365:.455;
      box(stone,0,7.11,(top+.235)/2,span,1.03,top-.235);
      box('#5e503d',0,7.11,top+.006,span-.17,.86,.024);
      // Separate coping stones leave fine dark joints, with the shorter
      // return pieces enclosing the soil at the ends.
      const blocks=Math.ceil(span/1.15),unit=span/blocks;
      for(const edge of [-1,1]){
        for(let i=0;i<blocks;i++)box((i+seed)%4?'#b4aa94':'#aaa694',
          (i-(blocks-1)/2)*unit,7.11+edge*.469,top+.026,unit-.017,.107,.055);
        box(stone,edge*(span/2-.045),7.11,top+.024,.09,.83,.051);
      }
      const trunk=.42*Math.sin(seed);
      if(tree){
        trees.tree(tree,seed);counts.tree++;
        // Timber props stay inside the planting strip. They remain visible
        // after the winter canopy drops, as do the forked branches.
        if(seed%3){
          for(const dir of [-1,1])
            box('#8e7657',trunk+dir*.48,7.11+side*.119,.96,.067,1.24,.067);
          box('#675643',trunk,7.11+side*.154,1.47,1.09,.085,.08);
          box('#5c5844',trunk,7.11,1.47,.34,.061,.35);
        }
      }
      const count=Math.floor(span/(low?.49:.72));
      for(let j=0;j<count;j++){
        const noise=Math.sin(seed+j*13.78),s=(j-(count-1)/2)*span/count+.07*noise;
        if(tree&&Math.abs(s-trunk)<.59)continue;
        const height=low?.29+.1*noise:.58+.14*noise;
        const u=7.11+.116*Math.cos(j*5.6+seed);
        const tint=(low?['#7f8a48','#9b985e','#71804a']:['#596d44','#6e8246','#455e41'])[(seed+j)%3];
        part('foliage',tint,s,u,top+height*.43,span/count*1.22,low?.59:.82,height,noise*.21);
        if(low&&j%2===0)box('#887452',s+.12,u-.14,top+.033,.155,.108,.056,noise);
      }
    }else if(kind==='bin'){
      for(const s of [-.255,.255]){
        box(s<0?'#40685d':'#566573',s,7.1,.73,.475,.51,.90);
        box('#252f31',s,7.1,.995,.35,.53,.16);
        box('#c3bda7',s,7.1,.77,.16,.54,.095);
      }
      box('#424b4b',0,7.1,1.22,1.1,.62,.1);
      box('#414844',0,7.1,.30,1.04,.54,.11);
    }else if(kind==='pole'){
      part('stem','#a19c8d',0,7.15,4.6,.29,.29,8.75);
      box('#535957',0,7.15,8.3,.10,1.53,.11);
      for(const u of [6.55,7.15,7.75])part('stem','#545f5e',0,u,8.46,.096,.096,.23);
      // Only bridge neighbouring poles along the same straight verge.
      // The quadratic sag reaches its maximum halfway between insulators.
      const [x,z]=point(0,7.15),base=westGroundHeight(x,z);
      if(lastPole?.way===way&&lastPole.angle===angle){
        const span=Math.hypot(x-lastPole.x,z-lastPole.z);
        if(span<78&&!nearShunchengJunction((z+lastPole.z)/2,span/2+2)){
          counts.spans++;
          for(const u of [6.55,7.15,7.75]){
            const y=t=>8.59+lastPole.base+(base-lastPole.base)*t-.055*span*t*(1-t);
            for(let j=0;j<8;j++){
              const [cx,cz]=point(span*((j+.5)/8-1),u);
              const a=y(j/8),b=y((j+1)/8);
              batch.box('#363b39',cx,(a+b)/2-westGroundHeight(cx,cz),cz,.032,.032,
                Math.hypot(span/8,b-a)+.01,angle,Math.atan2(a-b,span/8));
            }
          }
        }
      }
      lastPole={x,z,base,way,angle};
      for(let j=0;j<5;j++)part('stem',j%2?'#353838':'#c7a552',0,7.15,.48+j*.18,.309,.309,.18);
    }
  }
  for(const mesh of paint.finish().children){
    mesh.name='顺城路 · 骑行方向标记';mesh.castShadow=false;
    mesh.material.polygonOffset=true;mesh.material.polygonOffsetFactor=-1;mesh.material.polygonOffsetUnits=-1;
  }
  const planting=trees.finish();
  planting.name='顺城路 · 绿化带行道树';
  const pieces=batch.finish();
  const asphalt=createStreetSurfaceMaterial('road-asphalt');
  asphalt.vertexColors=true;
  asphalt.polygonOffset=true;asphalt.polygonOffsetFactor=-1;asphalt.polygonOffsetUnits=-1;
  let original;
  for(const mesh of pieces.children)if(mesh.geometry===scar){
    original=mesh.material;mesh.material=asphalt;
    mesh.castShadow=false;mesh.name='顺城路 · 沥青补缝与沟边积沙';
  }
  original?.dispose();
  for(const row of bikes.values())addParkedScooters(root,row,(x,z)=>westGroundHeight(x,z)+.245);
  root.userData.counts=counts;
  return root;
}
