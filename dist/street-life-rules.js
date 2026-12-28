import {makeGrid} from './geography.js';
// Simulation schedules are approximations, not verified school timetables.
// Beijing minute, local pedestrian pool target, fraction of regular traffic.
export const streetPopulationCurve=[
  [0,3,.18],[260,3,.18],[350,8,.45],[415,13,.9],[445,14,1],[500,14,1],
  [570,10,.55],[655,10,.55],[715,18,.75],[775,18,.75],[840,10,.55],
  [950,10,.55],[1020,18,1],[1100,18,1],[1160,11,.6],[1240,10,.55],
  [1320,7,.4],[1400,3,.18],[1440,3,.18]
];
export function streetPopulation(minutes){
  const m=Number.isFinite(minutes)?(minutes%1440+1440)%1440:840,h=m/60;
  const i=streetPopulationCurve.findIndex(row=>row[0]>m);
  const [a,n,low]=streetPopulationCurve[i-1],[b,k,high]=streetPopulationCurve[i];
  const f=(m-a)/(b-a);
  const period=h<5||h>=23?'深夜':h<9?'早高峰':h>=11.5&&h<13.5?'午间':
    h>=16.5&&h<19?'晚高峰':h>=19?'夜间':'日间';
  return {walkers:Math.round(n+(k-n)*f),traffic:low+(high-low)*f,period};
}
export function pedestrianImpact(point,previous,current,heading,width=1.9,length=4.7){
  if(!current)return false;
  // Sweep the car centre; use its oriented rectangular footprint at the nearest
  // instant, so a car cannot skip a pedestrian between slow render frames.
  const a=previous&&Math.hypot(previous.x-current.x,previous.z-current.z)<30?previous:current,dx=current.x-a.x,dz=current.z-a.z;
  const t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.z-a.z)*dz)/(dx*dx+dz*dz||1)));
  const x=point.x-a.x-dx*t,z=point.z-a.z-dz*t;
  if(Math.abs(point.y-(a.y+(current.y-a.y)*t))>1.8)return false;
  return Math.abs(x*Math.cos(heading)-z*Math.sin(heading))<width/2+.28&&
    Math.abs(x*Math.sin(heading)+z*Math.cos(heading))<length/2+.28;
}
export function pedestrianFallPose(seconds){
  if(seconds<.35)return Math.PI*.48*Math.max(0,seconds)/.35;
  if(seconds<2.4)return Math.PI*.48;
  return Math.PI*.48*Math.max(0,1-(seconds-2.4)/1.4);
}
export function localMapPoint(x,z,origin,heading,scale,center=80){
  const dx=x-origin.x,dz=z-origin.z,c=Math.cos(heading),s=Math.sin(heading);
  return [center+(dx*c-dz*s)*scale,center+(dx*s+dz*c)*scale];
}

// The rotated 400 m driving view needs at most 283 m in each direction.
export function indexRadarRoads(roads){
  const grid=makeGrid(160),all=[];
  for(const [,width,name,points] of roads){
    const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
    const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...zs),bottom=Math.max(...zs);
    const road={width,name,points,left,right,top,bottom};
    all.push(road);
    grid.add(road,left-300,top-300,right+300,bottom+300);
  }
  return ({x,z},scale,draw)=>{
    const range=120/scale;
    let closest=Infinity,label='';
    // The online course overview can exceed the local grid's 300 m margin.
    for(const r of range>300?all:grid.at(x,z)){
      const {width,name,points,left,right,top,bottom}=r;
      if(right<x-range||left>x+range||bottom<z-range||top>z+range)continue;
      draw(points,'#8d9690',Math.max(1.2,width*scale),r);
      if(width>8)draw(points,'#c8c6b4',.6);
      if(!name||x<left-24||x>right+24||z<top-24||z>bottom+24)continue;
      for(let i=1;i<points.length;i++){
        const [a,b]=points[i-1],[c,d]=points[i],dx=c-a,dz=d-b;
        const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
        const dist=(x-a-dx*t)**2+(z-b-dz*t)**2;
        if(dist<closest&&dist<=(width/2+6)**2){closest=dist;label=name;}
      }
    }
    return label;
  };
}

// Buildings share the actor's projection. Index the bounds, not the centre,
// so a large roof stays on the radar as its centre scrolls off the canvas.
export function indexRadarBuildings(records){
  const grid=makeGrid(120),seen=new Set();
  for(const [ring] of records){
    if(!ring||ring.length<3||seen.has(ring))continue;
    seen.add(ring);
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    for(const [x,z] of ring){
      left=Math.min(left,x);right=Math.max(right,x);
      top=Math.min(top,z);bottom=Math.max(bottom,z);
    }
    if(!Number.isFinite(left+right+top+bottom)||right-left<1||bottom-top<1)continue;
    grid.add({ring,left,top,right,bottom},left,top,right,bottom);
  }
  return ({x,z},scale,draw)=>{
    const range=114/scale,visible=new Set();
    for(let i=Math.floor((x-range)/120);i<=Math.floor((x+range)/120);i++)
      for(let j=Math.floor((z-range)/120);j<=Math.floor((z+range)/120);j++)
        for(const b of grid.at(i*120,j*120)){
          if(visible.has(b)||b.right<x-range||b.left>x+range||b.bottom<z-range||b.top>z+range)continue;
          visible.add(b);draw(b.ring);
        }
  };
}
