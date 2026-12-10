import * as T from 'three';
import {createSurveySurfaces} from './survey-surfaces.js';
import {createTreeBatch,createTreeDistanceLOD} from './vegetation.js';
import {westGroundHeight} from './west-terrain.js';

// Cross-sections from two separately registered 18th-level orthophotos.
// u is across the road to the east, v runs south. All lengths are metres.
// Columns: station, west/east asphalt edge, west/east outer paving edge.
const sections=[
 [-102,-20.25,16.25,-34.8,32],
 [-68,-20.5,16,-34.5,30.5],
 [-12,-19.75,16.5,-33.25,31],
 [70,-18.5,17.25,-32,31.5],
 [121,-19,17.25,-32.75,31.75],
 [185,-18.5,17.5,-32.5,32],
 [265,-18.5,17.5,-32,32],
 [350,-17.75,18.5,-31,32.25],
 [392,-17.75,18.5,-31.25,32.5],
 [451,-18.25,18.5,-31.75,32.25],
 [505,-18.5,18.25,-32.75,31.5]
];
const distance=Math.hypot(102,373.7),sn=102/distance,cs=373.7/distance;
export function wenjingFrontPoint(u,v){return [-3832.3+u*cs+v*sn,3836-u*sn+v*cs];}
export function wenjingFrontLocal(x,z){return [(x+3832.3)*cs-(z-3836)*sn,(x+3832.3)*sn+(z-3836)*cs];}
export function wenjingFrontSection(v){
 const i=sections.findIndex(q=>q[0]>=v);
 if(i===0)return sections[0];
 if(i<0)return sections.at(-1);
 const a=sections[i-1],b=sections[i],t=(v-a[0])/(b[0]-a[0]);
 return a.map((n,j)=>n+(b[j]-n)*t);
}
export function wenjingFrontReserved(x,z,pad=0){
 if(x< -3925-pad||x> -3620+pad||z<3710-pad||z>4355+pad)return false;
 const [u,v]=wenjingFrontLocal(x,z);
 return v>=-102-pad&&v<=505+pad&&u>=-37-pad&&u<=43+pad;
}
// Carry the existing network, turn gaps and dash phase through these surveys.
// A run is split only on this pair of ways, leaving both original link nodes in place.
export function wenjingLanePaint(id,run){
 if(id!==306205980&&id!==421602218)return [run];
 const [au,av]=wenjingFrontLocal(...run.a),[bu,bv]=wenjingFrontLocal(...run.b),along=bv-av;
 if(Math.max(av,bv)<=-102||Math.min(av,bv)>=505||Math.abs(along)<.0001)return [run];
 const cuts=[0,...sections.map(s=>(s[0]-av)/along).filter(t=>t>.00001&&t<.99999).sort((a,b)=>a-b),1];
 const length=Math.hypot(run.b[0]-run.a[0],run.b[1]-run.a[1]),at=t=>run.a.map((n,j)=>n+t*(run.b[j]-n));
 return cuts.slice(1).map((b,i)=>{
  const a=cuts[i],t=(a+b)/2,v=av+t*along;
  const section={...run,a:at(a),b:at(b),chainage:run.chainage+a*length};
  if(v< -102||v>505)return section;
  const limits=wenjingFrontSection(v),east=id===306205980,outer=limits[east?2:1];
  // The central island shifts slightly at the two ends, as in the survey of its tips.
  const median=v<0?Math.max(-1.85,v*.025):v>387?Math.min(.95,(v-387)*.009):0;
  const inner=median+(east?3.55:-3.55),centre=(outer+inner)/2,old=au+t*(bu-au);
  const separation=Math.min(4.05,(Math.abs(outer-inner)-1.0)/3);
  section.markings=[-.5,.5].map(j=>({kind:'lane-paint',offset:(centre+separation*j-old)*-Math.sign(along)}));
  return section;
 });
}
export function wenjingRoadsideInfill(){
 const runs=[];
 // The old asphalt and link ways win over infill in the road tessellator.
 for(let i=1;i<sections.length;i++){
  const a=sections[i-1],b=sections[i];
  for(const side of [-1,1]){
   const edge=side<0?1:2,u0=a[edge],u1=b[edge],inner=side*6;
   runs.push({a:wenjingFrontPoint((u0+inner)/2,a[0]),b:wenjingFrontPoint((u1+inner)/2,b[0]),
    width:Math.abs((u0+u1)/2-inner)+.12,surface:'road-asphalt',infill:true,markings:[],gaps:[],chainage:0});
  }
 }
 return runs;
}
// Crown centres visible in the leafy orthophoto. Gaps at both farm access
// points and individual missing or unresolved crowns are retained.
const crownRows=[
 [
  [-31.3,-97],[-30.4,-84.5],[-30.9,-77],[-31,-71.5],[-30.4,-64],[-30.3,-50],[-30.7,-43],
  [-31.1,-36],[-30,-29.5],[-30.9,-21.5],[-30.3,-16],[-30.7,-9.5],[-31.1,-1.5],[-30.5,4],
  [-29.4,11.5],[-29.8,18.5],[-29.2,26.5],[-29.1,31.5],[-30,39],[-29.9,46],[-28.8,53.5],
  [-28.7,59.5],[-29.6,67],[-29.5,74],[-29.6,80],[-30.2,87],[-29.7,94],[-27.8,100.5],
  [-28.9,107.5],[-30,115.5],[-29.9,129.5],[-29.4,136],[-30.3,141],[-29.8,149],[-28.7,155],
  [-30.2,161.5],[-30.1,169],[-29.6,176],[-29.5,182.5],[-30,190],[-29.5,197],[-28,203.5],
  [-28.5,211],[-28.5,217.5],[-29.5,224.5],[-29,230.5],[-29,238.5],[-30,244.5],[-29.5,251.5],
  [-30,257.5],[-28.4,278],[-29.3,286],[-29.2,293],[-29.7,299],[-28.6,306],[-28.6,315],
  [-28.5,320],[-28,327],[-26.4,334],[-28.3,341],[-28.3,349],[-28.8,354],[-27.8,361.5],
  [-28.2,368.5],[-28.2,374.5],[-29.2,381.5],[-28.8,389],[-29.3,395.5],[-26.3,402.5],[-28.4,409],
  [-27.4,416],[-27.5,422.5],[-29.1,430],[-29.1,436.5],[-28.7,443.5],[-29.2,450],[-27.8,458],
  [-28.8,463.5],[-28.3,470],[-27.9,477.5],[-27.9,484]
 ],[
  [26.2,-97],[27.2,-90],[25.6,-84],[26.6,-76.5],[25,-70],[25.6,-62.5],[25.6,-56.5],
  [26.2,-48.5],[26.2,-42],[25.3,-34.5],[25.3,-29.5],[25.9,-21],[26,-14],[26.5,-7.5],
  [26.6,0],[26.7,7],[26.7,13],[26.3,19.5],[26.9,27.5],[26.9,33.5],[27,41.5],
  [28,47.5],[27.6,55],[27.7,62],[27.2,90],[26.8,96.5],[26.8,103],[26.8,109.5],
  [26.8,118],[26.8,124],[27.3,131.5],[26.8,139],[27.3,144.5],[27.4,152],[26.9,159.5],
  [27.4,165],[27,172.5],[27,179],[27,186],[27.5,193],[27.5,200.5],[27,207],
  [27,214.5],[27,222],[27.5,227],[27,234.5],[26.5,240.5],[27,248.5],[27.5,255],
  [27.5,262],[27.6,269],[28.6,275.5],[28.7,282.5],[28.3,290],[27.4,297],[27.4,303],
  [28.6,312],[28.1,318],[28.2,324],[27.8,331],[27.4,337],[27.9,343.5],[28.5,351],
  [28,359],[28,365.5],[28.5,372],[28,379.5],[28,387],[28,393.5],[28,398.5],
  [28,406],[29.5,413.5],[29,419],[29.5,427],[28.5,435],[28,440.5],[28,447.5],
  [27.5,454.5],[28,460.5],[27.9,468],[27.9,474.5],[27.9,482],[27.3,494]
 ]
];
export function addWenjingRoadsides(parent){
 const root=new T.Group();root.name='文景大道 · 两侧铺面、田间接入口与行道树';parent.add(root);
 const surface=createSurveySurfaces(root,{ground:westGroundHeight,maxEdge:9});
 const chunkSize=150,planting=createTreeBatch(root,{ground:westGroundHeight,leafDensity:9,chunkSize});
 const trees=[];
 function plantTree(x,z,height,crown,seed){
  const p={x,z,height,crown,base:.12,seed};trees.push(p);planting.tree(p,seed);
 }
 function ribbon(a,b,l0,l1,r0,r1,color,y,kind){
  surface.polygon([wenjingFrontPoint(l0,a),wenjingFrontPoint(l1,b),wenjingFrontPoint(r1,b),wenjingFrontPoint(r0,a)],color,y,kind);
 }
 const stations=[...new Set([...sections.map(r=>r[0]),65,69,82,120,128,479,488])].sort((a,b)=>a-b);
 for(let i=1;i<stations.length;i++){
  const v0=stations[i-1],v1=stations[i],a=wenjingFrontSection(v0),b=wenjingFrontSection(v1);
  for(const side of [-1,1]){
   const e=side<0?1:2,o=side<0?3:4,x=a[e],xx=b[e];
   // The slim dark verge and the wider pale surface are distinct in both images.
   ribbon(v0,v1,x,xx,x+side*.23,xx+side*.23,'#aaa79d',.132,'paving');
   ribbon(v0,v1,x+side*.23,xx+side*.23,x+side*4.68,xx+side*4.68,'#787e5b',.115,'grass');
   ribbon(v0,v1,x+side*4.68,xx+side*4.68,a[o],b[o],'#bcb5a6',.113,'paving');
   ribbon(v0,v1,x-side*.20,xx-side*.20,x-side*.34,xx-side*.34,'#e3e1d4',.121,'edge');
   const access=side<0?(v0>=120&&v1<=128||v0>=479&&v1<=488):v0>=69&&v1<=82;
   if(!access){
    ribbon(v0,v1,a[o],b[o],a[o]+side*.29,b[o]+side*.29,'#aaa698',.125,'paving');
    if(side>0)ribbon(v0,v1,a[o]+.29,b[o]+.29,a[o]+9.1,b[o]+9.1,'#657451',.045,'grass');
   }
  }
 }
 for(const [row,centres] of crownRows.entries())for(const [i,[u,v]] of centres.entries()){
  const [x,z]=wenjingFrontPoint(u,v);
  // The physical trunk base is estimated from the crown centre. Both road
  // edges remain passable around its own paved cut-out.
  const height=4.05+.95*(.5+.5*Math.sin(i*3.17+row)),crown=3.55+.65*Math.sin(i*1.51+row);
  plantTree(x,z,height,crown,row*1000+i);
  surface.polygon([[-.57,-.62],[.57,-.62],[.57,.62],[-.57,.62]].map(([a,b])=>wenjingFrontPoint(u+a,v+b)),'#78694f',.126,'soil');
 }
 for(const side of [-1,1])for(let v=-99;v<505;v+=5.8){
  const a=wenjingFrontSection(v),u=a[side<0?1:2]+side*(2.45+.31*Math.sin(v*.113));
  const [x,z]=wenjingFrontPoint(u,v),height=1.5+.35*Math.sin(v*.21);
  planting.shrub(x,z,2.8+.38*Math.sin(v*.31),height,.12);
 }
 // Dense eastern shelter row, interrupted by the farm entrance. Crown
 // centres in this merged group are not resolved at individual-tree scale.
 for(let v=-100;v<=503;v+=5.5){
  if(v>=66&&v<=86.7)continue;
  const [x,z]=wenjingFrontPoint(wenjingFrontSection(v)[4]+4.65+.5*Math.sin(v*.29),v);
  const height=5.0+.85*Math.sin(v*.13);
  plantTree(x,z,height,6.25+.63*Math.sin(v*.21),4000+Math.round(v));
  planting.shrub(x+cs*.84,z-sn*.84,3.8,1.35,.09);
 }
 const result=surface.finish(),near=planting.finish();
 root.updateTrees=createTreeDistanceLOD(root,near,trees,westGroundHeight,chunkSize,p=>p.seed);
 root.updateTrees({x:0,y:5,z:0});
 for(const m of result.meshes)m.name='文景大道侧带 · '+m.name;
 root.userData.sectionCount=sections.length;root.userData.resolvedTreeCounts=crownRows.map(row=>row.length);
 return root;
}

