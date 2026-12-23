import {assembly,gateRadius} from './race-course.js';
import {localMapPoint} from './street-life-rules.js';
import {stationSite} from './gucheng-station-data.js';

// Local view follows the camera. Overview stays north-up and fits both the
// course and the driver, including when they miss a turn.
export function raceView(w,h,p,yaw,points,overview){
  const walking=points[0]===assembly;
  const distance=Math.hypot(p.x-assembly.x,p.z-assembly.z);
  let origin=p,heading=yaw,scale=walking?h/Math.max(112,Math.min(300,distance*2.7)):h/320;
  if(overview){
    let left=p.x,right=p.x,top=p.z,bottom=p.z;
    for(const {x,z} of points){
      left=Math.min(left,x);right=Math.max(right,x);
      top=Math.min(top,z);bottom=Math.max(bottom,z);
    }
    origin={x:(left+right)/2,z:(top+bottom)/2};heading=0;
    scale=Math.min((w-76)/Math.max(340,right-left),(h-76)/Math.max(260,bottom-top));
  }
  const project=({x,z})=>localMapPoint(x,z,origin,heading,scale,0);
  return {origin,heading,scale,project};
}

export function drawRaceMap(canvas,drawStreets,p,yaw,points,next,others,overview){
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const {origin,heading,scale,project}=raceView(w,h,p,yaw,points,overview);
  const path=points.map(project);
  const [a,b]=path[0],[fx,fy]=path.at(-1);
  const captions=overview&&points.length>1?[
    ['起点',a+(a>w/2-62?-38:38),b],
    ['终点',fx+(fx<0?43:-43),fy],
  ]:[];
  const street=drawStreets(ctx,origin,heading,scale,path,captions);
  const goal=points[next],walking=goal===assembly;
  const [dx,dz]=localMapPoint(goal.x,goal.z,p,yaw,1,0);
  const turn=Math.atan2(dx,-dz);
  const ink='#103e39',gold='#ffce54';
  ctx.save();ctx.translate(w/2,h/2);ctx.lineJoin=ctx.lineCap='round';
  function stroke(color,width){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function circle(x,y,r,fill,outline,width=3){
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=fill;ctx.fill();
    if(outline)stroke(outline,width);
  }
  function label(text,x,y){
    ctx.font='bold 20px system-ui';ctx.textBaseline='middle';ctx.textAlign='center';
    ctx.strokeStyle='#fffff4';ctx.lineWidth=5;ctx.strokeText(text,x,y);
    ctx.fillStyle=ink;ctx.fillText(text,x,y);
  }
  const [u,v]=project(p),[x,y]=project(goal);
  if(!walking){
    const route=(from,to,color,width)=>{
      ctx.beginPath();
      for(let i=from;i<=to;i++)ctx.lineTo(...path[i]);
      stroke(color,width);
    };
    const size=overview?6:10;
    route(0,path.length-1,'#fffef6',size+6);
    route(0,next-1,'#78928a',size);
    route(next-1,path.length-1,'#00796e',size);
    if(!overview){
      for(let i=next+1;i<path.length-1;i++)circle(...path[i],4,'#fff','#00796e',2);
    }else{
      circle(a,b,7,ink,'white');
      for(const caption of captions)label(...caption);
    }
    ctx.save();ctx.translate(fx,fy);
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-30);stroke(ink,4);
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      ctx.fillStyle=(i+j)%2?'white':ink;ctx.fillRect(5*i,-30+5*j,5,5);
    }
    ctx.restore();
  }
  const radius=(walking?assembly.radius:gateRadius)*scale;
  const k=Math.min(1,(w/2-20)/Math.abs(x),(h/2-20)/Math.abs(y));
  if(k<1){
    // A clipped target is a direction marker, never a false checkpoint.
    ctx.save();ctx.translate(x*k,y*k);ctx.rotate(Math.atan2(x,-y));
    ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(12,9);ctx.lineTo(-12,9);ctx.closePath();
    ctx.fillStyle=gold;ctx.fill();stroke('#835414',3);ctx.restore();
  }else{
    const r=Math.max(overview?8:12,radius);
    circle(x,y,r,'#ffb60080','#835414',7);
    circle(x,y,r,'transparent',gold,4);
  }
  for(const q of others)circle(...project(q),9,'#326de3','#fff',3);
  ctx.save();ctx.translate(u,v);ctx.rotate(heading-yaw);
  ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(14,15);ctx.lineTo(0,9);ctx.lineTo(-14,15);ctx.closePath();
  ctx.fillStyle='#fff';ctx.fill();stroke(ink,5);ctx.restore();

  // Compass and a fixed-length world scale stay in screen space.
  ctx.translate(-w/2,-h/2);
  circle(31,31,23,ink);
  ctx.save();ctx.translate(31,31);ctx.rotate(heading);
  ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(8,9);ctx.lineTo(0,4);ctx.lineTo(-8,9);ctx.fill();ctx.restore();
  label('北',31,68);
  const meters=[1000,500,200,100,50,20,10,5].find(m=>m*scale<=82)??1;
  const end=w-15,start=end-meters*scale;
  ctx.beginPath();ctx.moveTo(start,h-20);ctx.lineTo(start,h-13);ctx.lineTo(end,h-13);ctx.lineTo(end,h-20);
  stroke('white',7);stroke(ink,3);label(meters+' m',Math.min(w-48,(start+end)/2),h-34);
  ctx.restore();
  const nearStation=Math.hypot(p.x-stationSite.plaza[0],p.z-stationSite.plaza[1])<138;
  return {turn,street:street||(nearStation?'站前环岛':'')};
}
