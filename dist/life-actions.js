// Durations in seconds. Held poses end on input, mounting or disconnect.
export const durations=Object.freeze({
  '':0,crouch:0,sit:0,lean:0,phone:0,call:0,
  wave:2.4,stretch:3.8,point:3,photo:3.2,watch:3.1,look:4,jump:.65,dance:8,talk:4
});
export function validAction(value){
  if(!Array.isArray(value)||value.length!==4&&value.length!==5)return false;
  const [name,umbrella,height,back,floor]=value;
  if(value.length===5&&(name!=='sit'||!Number.isInteger(floor)||Math.abs(floor)>65))return false;
  if(typeof name!=='string'||!Object.hasOwn(durations,name)||typeof umbrella!=='boolean'||
     !Number.isInteger(height)||!Number.isInteger(back))return false;
  if(name==='sit')return height>=26&&height<=65&&back>=10&&back<=65;
  if(name==='lean')return height===0&&back>=0&&back<=35;
  return height===0&&back===0;
}
export function activeAction(state,age){
  if(state[0]==='fall')return age<2.1?state:['',false,0,0];
  return durations[state[0]]&&age>=durations[state[0]]?['',state[1],0,0]:state;
}

// The room and every observer use the same formation, even if they join
// halfway through a walk. Distances are to people, not to a path midpoint.
export function sceneCount(kind){
  return kind==='dance'||kind==='tour'||kind==='chess'?3:2;
}
export function scenePosition(e,now,index){
  if(e.kind==='chess'){
    return {x:e.x+(index===0?-.9:index===1?.9:0),z:e.z-(index===2?1.45:0)};
  }
  const along=e.length>4
    ?(Math.max(0,now-e.start)/(e.end-e.start)-.5)*(e.length-3)+1.2-index*1.2
    :(index-(sceneCount(e.kind)-1)/2)*1.55;
  return {x:e.x+along*e.dx,z:e.z+along*e.dz};
}
export function nearbyActor(e,now,x,z){
  if(!e||now<e.start||now>=e.end)return;
  let best,limit=12**2;
  // The bystander greets visitors while the two chess players stay seated.
  for(let i=e.kind==='chess'?2:0;i<sceneCount(e.kind);i++){
    const actor=scenePosition(e,now,i);
    const d=(actor.x-x)**2+(actor.z-z)**2;
    if(d<limit){limit=d;best=actor;best.index=i;}
  }
  return best;
}

// Reuse the existing horizontal slice of opaque geometry. Long batched
// walls have no camera box and their upper surfaces can be metres overhead.
function leanOnEdge(edges,x,z,small){
  if(!edges?.length)return;
  let distance=.56,dx,dz;
  for(const {ax,az,bx,bz} of edges){
    const u=bx-ax,v=bz-az;
    const t=Math.max(0,Math.min(1,((x-ax)*u+(z-az)*v)/(u*u+v*v)));
    const a=x-ax-t*u,b=z-az-t*v;
    if(a*a+b*b>=distance*distance)continue;
    distance=Math.hypot(a,b);
    if(distance<.21)return;
    dx=a/distance;dz=b/distance;
  }
  if(distance>.55)return;
  // Both shoulders need support, including across adjacent triangles.
  for(const side of [-.19,.19]){
    const px=x-dx*distance+dz*side,pz=z-dz*distance-dx*side;
    if(!edges.some(({ax,az,bx,bz})=>{
      const u=bx-ax,v=bz-az;
      const t=Math.max(0,Math.min(1,((px-ax)*u+(pz-az)*v)/(u*u+v*v)));
      return (px-ax-u*t)**2+(pz-az-v*t)**2<.025**2;
    }))return;
  }
  return {yaw:Math.atan2(dx,dz),height:0,back:Math.max(0,Math.round((distance-(small?.33:.25))*100))};
}

// Probe the cached original surfaces once on request. Do not move the collider
// onto furniture. Hips translate back while feet stay on the approach side.
export function findSupport(root,pavement,blocked,kind,small=false){
  const {x,y,z}=root.position,base=pavement(x,z,y);
  if(kind==='lean'){
    const edge=leanOnEdge((pavement.supportEdges??pavement.carEdges)?.(x,z,base),x,z,small);
    if(edge)return edge;
  }
  const target=root.rotation.y;
  const obstacle=kind==='lean'?(pavement.supportBlocked??blocked):blocked;
  let best;
  for(let i=0;i<24;i++){
    const yaw=target+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/12;
    const dx=-Math.sin(yaw),dz=-Math.cos(yaw);
    const point=(d,s=0)=>[x+d*dx+s*dz,z+d*dz-s*dx];
    const top=(d,s=0)=>{
      const [u,v]=point(d,s);
      return (pavement.support?.(u,v,base)??pavement(u,v,base))-base;
    };
    const solid=(d,s=0)=>{
      const [u,v]=point(d,s);
      return obstacle(u,base+.93,v)||(kind==='sit'&&pavement.occluded?.(u,base+.93,v))||top(d,s)>.78;
    };
    for(let k=2;k<=11;k++){
      const d=k*.05;
      if(kind==='lean'){
        if(!solid(d))continue;
        if(d<.21||!solid(d+.05,-.19)||!solid(d+.05,.19))break;
        const back=Math.max(0,Math.round((d-(small?.33:.25))*100));
        if(!best||back<best.back)best={yaw,height:0,back};
        break;
      }
      const h=top(d);
      if(h<.26)continue;
      if(h>.65||d>(small?.35:.5)||solid(d+.11))break;
      // Reject narrow rails, posts and incomplete steps. Allow slatted seats.
      const flat=(depth,side)=>[0,.025,-.025].some(delta=>Math.abs(top(depth+delta,side)-h)<.035);
      if(![-.22,0,.22].every(s=>flat(d+.05,s)&&flat(d+.19,s)&&!solid(d+.12,s)))break;
      if(top(-.16)>.1||solid(-.28))break;
      const back=Math.round((d+.12)*100);
      if(!best||back<best.back)best={yaw,height:Math.round(h*100),back};
      break;
    }
  }
  return best;
}
