import * as T from 'three';
import {westGroundHeight} from './west-terrain.js';

// Blunt tips digitised on the two north-up Esri images in the survey record.
// Both mapped three-lane carriageways and their original link centrelines stay in place.
const wenjingTips=[[-3851.7,3776],[-3832.3,3836],[-3730.3,4209.7],[-3709,4281.3]];
const wenjingAxis=[102,373.7],wenjingLength=Math.hypot(...wenjingAxis);
const wenjingTangent=wenjingAxis.map(v=>v/wenjingLength);
function alongWenjing(p,d){return p.map((v,i)=>v+d*wenjingTangent[i]);}
const wenjingExtent=[alongWenjing(wenjingTips[0],-45),...wenjingTips,alongWenjing(wenjingTips[3],55)];
const wenjingRuns=wenjingExtent.slice(1).map((b,i)=>{
 const a=wenjingExtent[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
 return {a,b,dx:dx/len,dz:dz/len,len};
});

export function wenjingOwnsCentre(x,z,pad=0){
 if(x< -3880-pad||x> -3680+pad||z<3730-pad||z>4337+pad)return false;
 return wenjingRuns.some(({a,dx,dz,len})=>{
  const px=x-a[0],pz=z-a[1],along=px*dx+pz*dz;
  return along>=-pad&&along<=len+pad&&Math.abs(px*dz-pz*dx)<=10.5+pad;
 });
}

export function wenjingMedianInfill(){
 // The lower rendering priority lets the existing road tessellator mask overlap
 // with the two roadways and the OSM links at identical pavement height.
 return wenjingExtent.slice(1).map((p,i)=>({
  a:wenjingExtent[i],b:p,width:21,surface:'road-asphalt',infill:true,markings:[],gaps:[],chainage:0
 }));
}

export function addWenjingMedian(scene){
 const positions=[],colors=[],color=new T.Color();
 // Relative green-channel brightness at 32 centreline samples of the continuous
 // middle bed. Keep tonal changes, without claiming individual tree locations.
 const observed=[113,107,72,75,67,108,80,83,63,65,83,72,105,73,79,73,90,62,77,90,54,86,54,86,76,74,81,78,100,73,65,93];
 const root=new T.Group();root.name='文景大道 · 两处中央开口与绿化分隔带';scene.add(root);
 function quad(a,b,c,d,ta,tb=ta,tc=ta,td=ta){
  for(const [p,tint] of [[a,ta],[c,tc],[b,tb],[a,ta],[d,td],[c,tc]]){
   color.set(tint);positions.push(...p);colors.push(color.r,color.g,color.b);
  }
 }
 function bed(a,b,capStart,capEnd,tones){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
  const half=3.55,edge=.19,cap=2.1,steps=Math.ceil(len/5);
  const stations=new Set([0,len]);
  for(let j=1;j<steps;j++)stations.add(j*len/steps);
  for(const offset of [0,.12,.4,.85,1.4,cap]){
   if(capStart)stations.add(offset);if(capEnd)stations.add(len-offset);
  }
  const rows=[...stations].sort((x,y)=>x-y).map(d=>{
   const t=d/len,near=Math.min(capStart?d:cap,capEnd?len-d:cap,cap);
   const scale=Math.sqrt(Math.max(0,1-(1-near/cap)**2)),outside=half*scale,inside=Math.max(0,outside-edge);
   const x=a[0]+dx*t,z=a[1]+dz*t;
   const surface=(side,h)=>{const px=x+side*nx,pz=z+side*nz;return [px,westGroundHeight(px,pz)+h,pz];};
   const sample=Math.max(0,Math.min(tones.length-1,t*tones.length-.5)),lo=Math.floor(sample);
   const level=tones[lo]+(tones[Math.min(tones.length-1,lo+1)]-tones[lo])*(sample-lo);
   const tints=[-1,0,1].map(s=>{
    const shade=.046*Math.sin(d*.12+s*1.7)+.029*Math.sin(d*.23-s*2.1);
    return new T.Color('#596d48').multiplyScalar(.86+(level-50)/200+shade*scale);
   });
   return {tints,
    points:[surface(-outside,.1075),surface(-outside,.295),surface(-inside,.295),surface(-inside,.268),
     surface(0,.268+scale*(.055+(115-level)*.002)),surface(inside,.268),surface(inside,.295),surface(outside,.295),surface(outside,.1075)]};
  });
  for(let i=1;i<rows.length;i++){
   const p=rows[i-1],q=rows[i];
   for(let j=0;j<p.points.length-1;j++){
    if(j===3||j===4){
     const k=j-3;
     quad(p.points[j],q.points[j],q.points[j+1],p.points[j+1],p.tints[k],q.tints[k],q.tints[k+1],p.tints[k+1]);
    }else quad(p.points[j],q.points[j],q.points[j+1],p.points[j+1],j===0||j===7?'#a79f87':'#c1b79c');
   }
  }
 }
 // Neighbouring beds continue beyond the image sample. Only their near ends are
 // rounded. The middle bed is continuous between its two photographed noses.
 bed(wenjingExtent[0],wenjingTips[0],false,true,[69,74,79,91,101]);
 bed(wenjingTips[1],wenjingTips[2],true,true,observed);
 bed(wenjingTips[3],wenjingExtent.at(-1),true,false,[94,74,69,78,71,65]);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.96}));
 mesh.name='文景大道 · 分隔带缘石及低矮植被';mesh.receiveShadow=true;root.add(mesh);
 root.userData.tips=wenjingTips;return root;
}
