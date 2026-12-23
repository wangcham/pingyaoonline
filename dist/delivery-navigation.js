import {citySurfaceRoads} from './city-extension.js';
import {roadEvidenceFor} from './road-evidence.js';

const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const key=p=>p.x+','+p.z;
const edges=[],nodes=new Map(),routes=new Map();
// Only join shared road vertices. Opposite carriageways have distinct vertices.
function junction([x,z]){
  const id=x+','+z;
  if(!nodes.has(id))nodes.set(id,{x,z,incoming:[]});
  return nodes.get(id);
}
function link(a,b,name,circle){
  const edge={a,b,name,circle,length:distance(a,b)};
  if(edge.length){edges.push(edge);b.incoming.push(edge);}
}
for(const road of citySurfaceRoads){
  const [type,,name,points]=road;
  if(!/^(primary|secondary|tertiary|trunk)(_link)?$/.test(type))continue;
  const tags=roadEvidenceFor(road);
  const circle=tags?.junction==='roundabout'||(!name&&points.length>3&&String(points[0])===String(points.at(-1)));
  const street=circle?'环岛':name||'连接路';
  for(let i=1;i<points.length;i++){
    const a=junction(points[i-1]),b=junction(points[i]);
    if(tags?.oneway!=='-1')link(a,b,street,circle);
    if(!circle&&tags?.oneway!=='yes')link(b,a,street,circle);
  }
}

// Each destination has a small reverse shortest-path table. Moving the
// vehicle only requires matching a road, even after taking a wrong turn.
function directions(goal){
  const id=key(goal);
  if(routes.has(id))return routes.get(id);
  const end=nodes.get(id);
  if(!end)throw Error('配送点不在路网中 '+id);
  const queue=[end],table=new Map([[end,{length:0}]]);
  for(let i=0;i<queue.length;i++){
    const b=queue[i];
    for(const edge of b.incoming){
      const length=edge.length+table.get(b).length;
      if(length>=(table.get(edge.a)?.length??Infinity))continue;
      table.set(edge.a,{edge,length});queue.push(edge.a);
    }
  }
  routes.set(id,table);
  return table;
}
function match(p,roads,table){
  let best;
  for(const edge of roads){
    const {a,b,length}=edge;
    const next=table.get(b);
    if(!next)continue;
    const dx=b.x-a.x,dz=b.z-a.z;
    const f=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(length*length)));
    const point={x:a.x+f*dx,z:a.z+f*dz};
    const offset=distance(p,point),remaining=offset+length*(1-f)+next.length;
    if(!best||offset<best.offset-1||(offset<=best.offset+1&&remaining<best.remaining))
      best={point,edge,offset,remaining};
  }
  return best;
}
function instruction(path,angle,offset){
  const [first]=path;
  if(offset>20)return '返回'+first.name;
  const dx=first.b.x-first.a.x,dz=first.b.z-first.a.z;
  if((-dx*Math.sin(angle)-dz*Math.cos(angle))<-.6*first.length)return '请掉头 · '+first.name;
  let meters=0;
  for(let i=0;i<path.length-1;i++){
    const edge=path[i],next=path[i+1];
    meters+=edge.length;
    if(edge.name===next.name)continue;
    const prefix=meters<12?'现在':Math.round(meters)+' 米后';
    if(next.circle){
      const exit=path.slice(i+1).find(e=>!e.circle);
      return prefix+'进入环岛'+(exit?'往'+exit.name:'');
    }
    if(edge.circle)return prefix+'驶出至'+next.name;
    const cross=((edge.b.x-edge.a.x)*(next.b.z-next.a.z)-(edge.b.z-edge.a.z)*(next.b.x-next.a.x))/(edge.length*next.length);
    return prefix+(cross>.4?'右转':cross<-.4?'左转':'直行')+'进入'+next.name;
  }
  return '沿'+first.name+'前往收货点';
}
export function deliveryRoute(p,goal,angle=NaN,airborne=false){
  const direct=distance(p,goal);
  if(airborne||direct<15){
    const delta=Math.atan2(p.x-goal.x,p.z-goal.z)-angle;
    const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
    return {points:[p,goal],remaining:direct,cue:direct<15?'即将到达收货点':
      (Math.abs(turn)>.12?(turn>0?'向左转 ':'向右转 ')+Math.round(Math.abs(turn)*180/Math.PI)+'°':'直飞收货点')};
  }
  let table,roads;
  if(goal.nearby){
    // Shop entrances lie between road vertices.
    roads=[];table=new Map([[goal,{length:0}]]);
    let b=goal;
    for(const a of goal.via){
      const edge={a,b,name:a===goal.via.at(-1)?'下西关街':'顺城北路',length:distance(a,b)};
      roads.push(edge);table.set(a,{edge,length:edge.length+table.get(b).length});b=a;
    }
  }else{
    table=directions(goal);roads=edges;
  }
  const {point,edge,offset,remaining}=match(p,roads,table);
  const path=[{...edge,a:point,length:distance(point,edge.b)}];
  for(let next=table.get(edge.b).edge;next;next=table.get(next.b).edge)path.push(next);
  if(path.length>1&&path[0].length<1)path.shift();
  const points=[p];
  if(offset>1)points.push(point);
  for(const {b} of path)points.push({x:b.x,z:b.z});
  return {points,remaining,cue:instruction(path,angle,offset),offRoad:offset>20};
}

export function drawDeliveryLine(ctx,points,offRoad){
  if(points.length<2)return;
  ctx.save();
  ctx.translate(ctx.canvas.width/2,ctx.canvas.height/2);
  ctx.lineJoin=ctx.lineCap='round';
  if(offRoad){
    ctx.setLineDash([6,7]);ctx.beginPath();ctx.moveTo(...points[0]);ctx.lineTo(...points[1]);
    ctx.lineWidth=5;ctx.strokeStyle='#315a71';ctx.stroke();ctx.setLineDash([]);
  }
  ctx.beginPath();
  for(let i=offRoad?1:0;i<points.length;i++)ctx.lineTo(...points[i]);
  ctx.lineWidth=13;ctx.strokeStyle='#fff';ctx.stroke();
  ctx.lineWidth=8;ctx.strokeStyle='#006ad8';ctx.stroke();ctx.restore();
}
