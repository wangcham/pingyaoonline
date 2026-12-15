import * as T from 'three';
import {mapData} from './map-data.js';
import {makeGrid,segments,pointInRing} from './geography.js';
import {isMoatCorridor} from './moat-data.js';
import {isGateApproach} from './gate-approaches.js';
import {regionalClearanceRoads,regionalOpenGround} from './regional-survey.js';
import {southCityOpenGround,southCityAlleys} from './south-city-survey.js';
import {schoolSiteIntersects} from './school-sites-data.js';
import {clearanceRect,clearancePolygonsOverlap,createRoadClearance} from './road-clearance.js';
import {createStreetSurfaceMaterial} from './street-surfaces.js';
import {createUrbanBatch} from './urban-batch.js';
import {createTreeBatch} from './vegetation.js';
import {addParkedScooters} from './street-scooters.js';

// Shopfront strips inferred from the built-up sections in street-roof-rows.
// Do not continue through the bridgeheads, roundabout, or fields south of Yiyuan.
const frontageSections={
  '上东关街':(x,z)=>x>519&&x<1016&&z>285,
  '下东关街':(x,z)=>x>401&&x<596,
  '城南路':(x,z,dx,dz)=>z>2090&&z<2990&&(dz<0||z<2450),
};

export function planFrontagePaving(reserved=[]){
  const grid=makeGrid(48),result=[];
  for(const ring of [...reserved,...mapData.areas.map(a=>a[1]),...mapData.buildings.map(b=>b[2]),
    ...southCityOpenGround.map(p=>p.ring),...regionalOpenGround.map(p=>p.ring)]){
    if(!ring?.length)continue;
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    if(Math.max(...xs)<-150||Math.min(...xs)>1060)continue;
    grid.add(ring,Math.min(...xs)-12,Math.min(...zs)-12,Math.max(...xs)+12,Math.max(...zs)+12);
  }
  const roads=createRoadClearance([
    ...regionalClearanceRoads.filter(r=>!frontageSections[r[2]]).map(([,w,n,path])=>['service',w+3,n,path]),
    ...southCityAlleys.map(p=>['service',p.width+2,'巷道',p.points]),
  ]);
  const clear=ring=>{
    const x=(ring[0][0]+ring[2][0])/2,z=(ring[0][1]+ring[2][1])/2;
    return !isMoatCorridor(x,z,6)&&!isGateApproach(x,z,6)&&roads.clear(ring)&&
      !schoolSiteIntersects(ring)&&!grid.at(x,z).some(r=>clearancePolygonsOverlap(ring,r));
  };
  for(const [,width,street,path] of regionalClearanceRoads){
    const allow=frontageSections[street];
    if(!allow)continue;
    const lines=segments(path),half=width/2;
    const normals=lines.map(({start:a,end:b,length:l})=>[(a[1]-b[1])/l,(b[0]-a[0])/l]);
    const joint=i=>{
      const a=normals[i-1]??normals[i],b=normals[i]??a;
      const f=1/Math.max(1,1+a[0]*b[0]+a[1]*b[1]);
      return [(a[0]+b[0])*f,(a[1]+b[1])*f];
    };
    for(const side of street==='城南路'?[1]:[-1,1]){
      let distance=0,last=-100,run=[];
      const finish=()=>{
        if(run.length>=2){
          run[0].first=true;run.at(-1).last=true;
          // Taper the apron, sharing the narrower cross-section at each
          // segment boundary. No open ends floating over the ground.
          for(const [index,p] of run.entries()){
            p.outerStart=Math.min(p.outer,run[index-1]?.outer??4.1);
            p.outerEnd=Math.min(p.outer,run[index+1]?.outer??4.1);
          }
          result.push(...run);
        }
        run=[];
      };
      for(const [i,{start:[x,z],length,end:[u,v]}] of lines.entries()){
        const dx=(u-x)/length,dz=(v-z)/length,angle=-Math.atan2(dz,dx);
        const n=Math.ceil(length/5.8),step=length/n,left=joint(i),right=joint(i+1);
        for(let j=0;j<n;j++){
          const s=(j+.5)*step,station=distance+s;
          const point=(along,offset)=>{
            const t=(s+along)/length,k=side*(half+offset);
            return [x+dx*(s+along)+k*(left[0]+t*(right[0]-left[0])),
              z+dz*(s+along)+k*(left[1]+t*(right[1]-left[1]))];
          };
          const ringTo=outer=>[point(-step/2,0),point(step/2,0),point(step/2,outer),point(-step/2,outer)];
          const ring=ringTo(4.1);
          if(!allow(x+s*dx,z+s*dz,dx,dz)||!clear(ring)){finish();continue;}
          const seed=Math.abs(Math.floor(station*7.91+side*97+x));
          const part={street,side,point,station,step,angle,ring,seed,outer:4.1};
          // Taper the outer concrete apron according to the actual setback.
          for(const depth of [11,8,6])if(clear(ringTo(depth))){part.outer=depth;break;}
          if(step>3&&station-last>9+seed%5&&j>0&&j<n-1){
            const [cx,cz]=point(0,3.34);
            if(clear(clearanceRect(cx,cz,step-.3,2.5,angle))){
              if(seed%8===1)part.kind='bin';
              else if(seed%3===0||!clear(clearanceRect(cx,cz,4.8,4.8,angle)))part.kind='parking';
              else part.kind='tree';
              last=station;
            }
          }
          if(seed%5===2&&step>2.4)part.drain=true;
          run.push(part);
        }
        distance+=length;
      }
      finish();
    }
  }
  return result;
}

// Chengnan is classified as a trunk road, so only the marked pedestrian
// strips produce walking routes. A driveway always ends the current walk.
export function chengnanWalkLines(parts){
  const lines=[];
  let current;
  for(const p of parts){
    if(p.street!=='城南路')continue;
    const a=p.point(-p.step/2,1.55),b=p.point(p.step/2,1.55);
    const dx=b[0]-a[0],dz=b[1]-a[1];
    if(!p.first&&current&&Math.hypot(current[1][0]-a[0],current[1][1]-a[1])<.01&&
       Math.abs((current[1][0]-current[0][0])*dz-(current[1][1]-current[0][1])*dx)<.001){
      current[1]=b;
    }else{
      current=[a,b];
      lines.push(current);
    }
  }
  return lines.filter(([a,b])=>Math.hypot(a[0]-b[0],a[1]-b[1])>=5);
}

// Approximate cultivated patches west of Chengnan, from the same imagery
// as the shop rows. Leave the sheds, fallow corners and dirt tracks open.
// Each row gives four corners clockwise from the north-west corner.
export function chengnanFieldPlots(reserved=[]){
  const plots=[
    [[-147,2567],[-62,2550],[-47,2668],[-132,2684]],
    [[-129,2692],[-43,2677],[-32,2756],[-117,2770]],
    [[-24,2554],[49,2536],[65,2584],[-14,2597]],
    [[-7,2686],[77,2670],[86,2726],[3,2739]],
    [[6,2751],[89,2737],[94,2764],[10,2778]],
    [[-117,2782],[-58,2770],[-51,2800],[-111,2810]],
    [[-100,2841],[-5,2827],[1,2888],[-91,2902]],
    [[13,2819],[79,2807],[83,2844],[19,2853]],
    [[33,2900],[92,2891],[99,2931],[40,2936]],
    [[-95,2988],[-28,2980],[-18,3071],[-80,3080]],
    [[-14,2976],[48,2976],[57,3031],[-7,3039]],
    [[51,2976],[141,2975],[148,3025],[63,3030]],
    [[67,3038],[149,3031],[152,3049],[69,3061]],
  ];
  const land=southCityOpenGround.filter(g=>g.kind==='field'||g.kind==='soil');
  const roads=createRoadClearance([...regionalClearanceRoads.map(([,w,n,path])=>['service',w+2,n,path]),
    ...southCityAlleys.map(p=>['service',p.width+2,'巷道',p.points])]);
  const nearby=reserved.filter(r=>r?.length&&!r.every(([x])=>x>161)&&!r.every(([x])=>x< -150)
    &&!r.every(([,z])=>z<2520)&&!r.every(([,z])=>z>3110));
  return plots.filter(r=>land.some(g=>r.every(p=>pointInRing(...p,g.ring)))&&roads.clear(r)
    &&!schoolSiteIntersects(r)&&!nearby.some(q=>clearancePolygonsOverlap(q,r)));
}

function addChengnanFields(root,reserved){
  const plots=chengnanFieldPlots(reserved);
  if(!plots.length)return;
  const positions=[],colors=[],indices=[],base=new T.Color('#9a8f77'),shade=new T.Color();
  const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  for(const [k,[nw,ne,se,sw]] of plots.entries()){
    const n=Math.ceil(Math.hypot(sw[0]-nw[0],sw[1]-nw[1])/1.32);
    const tint=new T.Color(['#778342','#888c4f','#657642','#938951'][k%4]);
    for(let j=0;j<=2*n;j++){
      const a=lerp(nw,sw,j/(2*n)),b=lerp(ne,se,j/(2*n));
      for(let i=0;i<=8;i++){
        const [x,z]=lerp(a,b,i/8),p=positions.length/3;
        const crest=j%2&&i&&i<8,variation=Math.sin(i*4+j*.13+k);
        positions.push(x,crest?.168+.028*variation:.088,z);
        shade.copy(tint).lerp(base,crest?.05:.26).multiplyScalar((crest?1:.84)+.068*variation);
        colors.push(shade.r/base.r,shade.g/base.g,shade.b/base.b);
        if(i&&j)indices.push(p-10,p-1,p,p-10,p,p-9);
      }
    }
  }
  const g=new T.BufferGeometry(),m=createStreetSurfaceMaterial('road-earth');
  m.vertexColors=true;
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();
  const mesh=new T.Mesh(g,m);mesh.name='城南路 · 西侧田垄';mesh.receiveShadow=true;
  mesh.userData.plots=plots.length;root.add(mesh);

  // A broken grass verge with a pair of unsealed wheel tracks. Its outer
  // edge sits under the older survey polygons. Stop at field entrances.
  const pos=[],rgb=[],idx=[];
  const verge=new T.Color('#7b8649'),straw=new T.Color('#afa266');
  for(const [start,end] of [[2568,2663],[2673,2725],[2741,2851],[2892,2941],[2984,3044]]){
    const offsets=[5.35,6.5,9,11.5,12,12.6,13.4,14,14.6,16,20,25,30,35,40,45];
    const centre=z=>z<2841.5?94.8+(z-2555.5)*51.1/286:145.9+(z-2841.5)*42.2/226.3;
    const strip=[[centre(start)-5,start],[centre(start)-45,start],[centre(end)-45,end],[centre(end)-5,end]];
    if(reserved.some(r=>r?.length&&clearancePolygonsOverlap(strip,r)))continue;
    for(let z=start;z<=end;z++){
      const fade=Math.min(1,(z-start)/4,(end-z)/4);
      for(const [j,d] of offsets.entries()){
        const x=centre(z)-d+(d>10&&d<16?.45*Math.sin(z*.1):0),p=pos.length/3;
        const noise=.5+.31*Math.sin(x*.54+z*.16)+.18*Math.cos(z*.52);
        const rut=d===12||d===14;
        pos.push(x,.019,z);
        shade.copy(verge).lerp(straw,noise).lerp(base,rut||!j?1:1-fade);
        rgb.push(shade.r/base.r,shade.g/base.g,shade.b/base.b);
        if(z>start&&j){
          const a=p-offsets.length;
          idx.push(a-1,a,p,a-1,p,p-1);
        }
      }
    }
  }
  if(pos.length){
    const ground=new T.BufferGeometry();
    ground.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    ground.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    ground.setIndex(idx);ground.computeVertexNormals();
    const edge=new T.Mesh(ground,m);edge.name='城南路 · 田边土道';edge.receiveShadow=true;root.add(edge);
  }
}

export function addFrontagePaving(scene,reserved){
  const root=new T.Group();root.name='东关街与城南路 · 店前步道';scene.add(root);
  const batch=createUrbanBatch(root,{chunkSize:320}),trees=createTreeBatch(root,{ground:()=>0,park:true,leafDensity:12,chunkSize:320});
  const buffers=new Map(),materials=new Map(),parking=new Map(),stats={};
  const parts=planFrontagePaving(reserved);
  addChengnanFields(root,reserved);
  root.walkway={street:'城南路',lines:chengnanWalkLines(parts)};
  for(const p of parts){
    const {street,point,station,step,angle,side,kind,seed,first,last}=p;
    const counts=stats[street]??={metres:0,trees:0,scooters:0,bins:0,drains:0};
    counts.metres+=step;
    const strip=(surface,lo,hi,y,h=y)=>{
      const key=street+surface;
      if(!buffers.has(key))buffers.set(key,{surface,street,pos:[],uv:[],idx:[]});
      const {pos,uv,idx}=buffers.get(key),base=pos.length/3;
      for(const [s,d,v] of [[-step/2,lo,y],[step/2,lo,y],[step/2,hi,h],[-step/2,hi,h]]){
        const edge=d==='outside';
        const distance=edge?(s<0?p.outerStart:p.outerEnd):d;
        const height=edge&&distance===4.1&&v>0?.23:v;
        const [x,z]=point(s,distance);
        const ramp=(first&&s<0)||(last&&s>0);
        pos.push(x,ramp?Math.min(.112,height):height,z);
        uv.push(station+s,distance);
      }
      for(const k of side>0?[0,2,1,0,3,2]:[0,1,2,0,2,3])idx.push(base+k);
    };
    strip('road-compacted',0,.36,.107,.093);
    strip('road-kerb',.36,.36,.093,.24);
    strip('road-kerb',.36,.55,.24);
    strip('road-pavers',.55,4.1,.23);
    if(p.outerStart>4.1||p.outerEnd>4.1)strip('road-concrete',4.1,'outside',.23,.155);
    strip('road-kerb','outside','outside',.155,-.13);
    const box=(color,s,d,y,w,h,depth)=>{
      const [x,z]=point(s,d);
      batch.box(color,x,y,z,w,h,depth,angle);
    };
    if(p.drain){
      counts.drains++;
      box('#3a3731',0,.184,.101,.83,.021,.30);
      for(let j=-5;j<=5;j++)box('#756c5b',j*.073,.184,.115,.032,.016,.26);
    }
    if(first||last)continue;
    if(!kind&&step>3&&seed%4===1){
      box('#807d70',0,2.85,.237,.77,.012,.54);
      box('#605e55',0,2.85,.246,.69,.01,.47);
      for(const s of [-.21,.21])box('#393b37',s,2.85,.254,.055,.011,.11);
    }
    if(!kind)continue;
    if(kind==='tree'){
      const [x,z]=point(0,3.34);
      box('#786d58',0,3.34,.245,2.35,.055,1.22);
      for(const k of [-1,1]){
        box('#a59984',0,3.34+k*.57,.29,2.36,.12,.10);
        box('#a59984',k*1.13,3.34,.29,.10,.12,1.08);
      }
      for(const k of [-1,1]){
        const [a,b]=point(k*.69,3.34);
        batch.part('foliage',k>0?'#688047':'#778a4d',a,.45,b,.89,.45,.83,angle);
      }
      trees.tree({x,z,base:.25,height:5.2+.16*(seed%9),crown:3.5+.2*(seed%4)},seed);
      counts.trees++;
    }else if(kind==='parking'){
      if(!parking.has(street))parking.set(street,[]);
      const count=step>4.45&&seed%4!==1?2:1;
      for(let j=0;j<count;j++){
        const [u,v]=point((j-(count-1)*.5)*2.06,3.34);
        parking.get(street).push({u,v,angle:angle+side*Math.PI/2+.13*Math.sin(seed+j)+(seed%5===0?Math.PI:0),side:street});
      }
      for(const d of [2.71,3.97])box('#d4cdb3',0,d,.235,count*2.05,.008,.046);
      counts.scooters+=count;
    }else{
      box('#504f45',0,3.34,.29,1.06,.12,.57);
      for(const k of [-1,1]){
        box(k>0?'#537873':'#616e7c',k*.244,3.34,.75,.46,.88,.50);
        box('#263334',k*.244,3.34,.99,.35,.13,.52);
      }
      box('#464a43',0,3.34,1.22,1.06,.09,.62);
      counts.bins++;
    }
  }
  for(const {surface,street,pos,idx,uv} of buffers.values()){
    if(!materials.has(surface))materials.set(surface,createStreetSurfaceMaterial(surface,{roadAligned:true}));
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    const mesh=new T.Mesh(g,materials.get(surface));mesh.receiveShadow=true;mesh.name=street+' · '+surface;root.add(mesh);
  }
  for(const row of parking.values())addParkedScooters(root,row,()=>.23);
  trees.finish();batch.finish();
  root.userData={stats,estimated:true};
  return root;
}
