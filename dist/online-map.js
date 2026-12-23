import {citySurfaceRoads} from './city-extension.js';
import {cityExtensionData} from './city-extension-data.js';
import {mapData} from './map-data.js';
import {indexRadarRoads,localMapPoint} from './street-life-rules.js';
import {schoolSites} from './school-sites-data.js';
import {schoolBoundary} from './pingyao-school-data.js';
import {thirdSchoolSurvey} from './west-sites-data.js';
import {stationSite,stationGreenZones,stationParking,stationFieldZones} from './gucheng-station-data.js';
import {clearanceRect} from './road-clearance.js';
import {projectOnSegment,segments} from './geography.js';

const campuses=[{name:'平遥二中',boundary:mapData.campus},
  {name:'平遥中学',boundary:schoolBoundary},thirdSchoolSurvey,...schoolSites];
const station=clearanceRect(...stationSite.center,stationSite.width,stationSite.depth,stationSite.angle);
const places=[['平遥古城站',...stationSite.center],...campuses.map(({name,boundary})=>{
  const mean=i=>boundary.reduce((sum,p)=>sum+p[i],0)/boundary.length;
  return [name,mean(0),mean(1)];
})];

// Cache the static outlines in world metres. The canvas transform applies the
// same heading as localMapPoint, leaving text and player icons upright.
function path(points,closed=false){
  const shape=new Path2D();
  for(const [x,z] of points)shape.lineTo(x,z);
  if(closed)shape.closePath();
  return shape;
}
let layers;
function buildLayers(){
  const areas=[],lines=[];
  function area(ring,fill,stroke){
    areas.push({shape:path(ring,true),fill,stroke});
  }
  for(const [kind,ring] of mapData.areas)area(ring,kind==='water'?'#8ac8ce':'#aacfa2');
  for(const {boundary} of campuses)area(boundary,'#f8e6bc','#bb9862');
  for(const {ring} of stationFieldZones)area(ring,'#c9d69f');
  for(const {ring} of stationGreenZones)area(ring,'#98c69a');
  for(const {ring} of stationParking)area(ring,'#c6d2ce','#94a9a7');
  const plaza=new Path2D();
  plaza.ellipse(...stationSite.plaza,98,105,0,0,Math.PI*2);
  areas.push({shape:plaza,fill:'#e8dfc8',stroke:'#c9bfaa'});
  for(const radius of [27,55,89]){
    const band=new Path2D();
    band.arc(...stationSite.plaza,radius,0,Math.PI*2);
    lines.push([band,'#d4c7ae',.45]);
  }
  for(const [width,points] of mapData.water)lines.push([path(points),'#83bfc8',width]);
  for(const points of [...mapData.rail,...cityExtensionData.rail])lines.push([path(points),'#84978d',3,true]);
  lines.push([path(mapData.wall,true),'#ba9167',7]);
  return {areas,lines,stationRoof:path(station,true),nearby:indexRadarRoads(citySurfaceRoads)};
}

// The original arterial trees and streamed foliage batches store their
// instance centres in world space. Let the paths expire with their tiles.
const crowns=new WeakMap();
function treePath(mesh){
  if(crowns.has(mesh))return crowns.get(mesh);
  const m=mesh.instanceMatrix.array,shape=new Path2D();
  for(let i=0;i<mesh.count*16;i+=16){
    const r=Math.hypot(m[i],m[i+2])/2;
    if(r<1.25)continue;
    shape.moveTo(m[i+12]+r,m[i+14]);shape.arc(m[i+12],m[i+14],r,0,2*Math.PI);
  }
  crowns.set(mesh,shape);
  return shape;
}

export function createStreetMap(mapFeatures){
  return function drawStreets(ctx,origin,heading,scale,route=[],captions=[]){
    const {width:w,height:h}=ctx.canvas;
    const {areas,lines,stationRoof,nearby}=layers??=buildLayers();
    // Normalize to the original minimap index's 160 px square.
    const zoom=scale*160/Math.max(w,h),visible=[];
    const street=nearby(origin,zoom,(points,color,width,road)=>{
      if(!road)return; // The offline map's centre stripe is drawn separately.
      road.shape??=path(points);
      visible.push(road);
    });
    ctx.save();
    ctx.fillStyle='#dce7cf';ctx.fillRect(0,0,w,h);
    ctx.translate(w/2,h/2);ctx.rotate(heading);ctx.scale(scale,scale);ctx.translate(-origin.x,-origin.z);
    ctx.lineCap=ctx.lineJoin='round';
    for(const {shape,fill,stroke} of areas){
      ctx.fillStyle=fill;ctx.fill(shape);
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.6/scale;ctx.stroke(shape);}
    }
    for(const [shape,color,width,rail] of lines){
      ctx.lineWidth=Math.max(2/scale,width);ctx.strokeStyle=color;ctx.stroke(shape);
      if(rail){
        ctx.setLineDash([5/scale,6/scale]);ctx.lineWidth*=.55;ctx.strokeStyle='#fdfaf0';ctx.stroke(shape);ctx.setLineDash([]);
      }
    }
    if(scale>=.32){
      ctx.fillStyle='#b5bcb5';ctx.strokeStyle='#899892';ctx.lineWidth=1/scale;
      mapFeatures(origin,zoom,ring=>{
        ctx.beginPath();
        for(const [x,z] of ring)ctx.lineTo(x,z);
        ctx.closePath();ctx.fill();ctx.stroke();
      },mesh=>{
        const shape=treePath(mesh);
        ctx.save();ctx.fillStyle='#75ab70';ctx.strokeStyle='#679b67';ctx.lineWidth=1.5/scale;
        ctx.stroke(shape);ctx.fill(shape);ctx.restore();
      });
    }
    ctx.fillStyle='#8096a3';ctx.fill(stationRoof);
    for(const edge of [true,false]){
      ctx.strokeStyle=edge?'#a2b3a7':'#fffdf5';
      for(const {shape,width} of visible){
        ctx.lineWidth=Math.max(width,(width>=7?4:2)/scale)+(edge?2.4/scale:0);
        ctx.stroke(shape);
      }
    }
    ctx.setLineDash([5/scale,6/scale]);ctx.lineWidth=1.3/scale;ctx.strokeStyle='#c1b697';
    for(const {shape,width} of visible)if(width*scale>=8)ctx.stroke(shape);
    ctx.restore();
    ctx.save();ctx.font='bold 21px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.lineWidth=5;ctx.strokeStyle='#ffffef';ctx.fillStyle='#34534c';
    const occupied=captions.map(([name,u,v])=>[u,v,name.length*11]),course=segments(route);
    function label(name,u,v){
      const half=name.length*11;
      if(Math.abs(u)+half>w/2-6||Math.abs(v)>h/2-16||Math.abs(v)<24&&Math.abs(u)<half+18)return false;
      if(u-half<64-w/2&&v<92-h/2||u+half>w/2-112&&v>h/2-60)return false;
      if(occupied.some(([a,b,r])=>Math.abs(u-a)<half+r+10&&Math.abs(v-b)<32))return false;
      // Check the two ends as well as the centre of the horizontal label.
      if(course.some(line=>[u-half+10,u,u+half-10].some(x=>projectOnSegment([x,v],line).distance<24)))return false;
      occupied.push([u,v,half]);
      ctx.strokeText(name,w/2+u,h/2+v);ctx.fillText(name,w/2+u,h/2+v);
      return true;
    }
    for(const [name,x,z] of places){
      label(name,...localMapPoint(x,z,origin,heading,scale,0));
    }
    const named=new Set();
    for(const {name,points,width} of visible){
      if(!name||named.has(name)||width<5||name.length>8||occupied.length>=4+captions.length)continue;
      for(let i=1;i<points.length;i++){
        const [a,b]=localMapPoint(...points[i-1],origin,heading,scale,0);
        const [x,z]=localMapPoint(...points[i],origin,heading,scale,0);
        if(Math.hypot(x-a,z-b)<65)continue;
        const {t}=projectOnSegment([-w*.26,-h*.24],{start:[a,b],end:[x,z],length:Math.hypot(x-a,z-b)});
        const u=a+t*(x-a),v=b+t*(z-b),vertical=Math.abs(x-a)<Math.abs(z-b);
        const offset=vertical?name.length*11+22:0;
        if(label(name,u-offset,v-(vertical?0:26))||label(name,u+offset,v+(vertical?0:26))){
          named.add(name);break;
        }
      }
    }
    ctx.restore();
    return street;
  };
}
