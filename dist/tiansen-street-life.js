import * as T from 'three';
import {createModernSite} from './modern-site.js';
import {addXinhuaFront} from './xinhua-front.js';
import {addTiansenEastShop} from './tiansen-east.js';
import {resolveBuildingHeight} from './building-heights.js';
import {clearanceRect,clearancePolygonsOverlap} from './road-clearance.js';
import {schoolClearance} from './school-sites-data.js';
import {siteToWorld,tiansenSurvey} from './west-sites-data.js';
import {tiansenRetailFronts,tiansenShopDoor,xinhuaBookstoreSurvey} from './tiansen-life-data.js';

function tiansenPlanter(s,u,v,w=.7,d=.7,flowers=false){
 const y=s.ground(u,v)+.28;s.box('#867c66',u,y+.24,v,w,.48,d);s.box('#4f633d',u,y+.5,v,w*.89,.08,d*.89);
 for(let k=0;k<7;k++){
  const a=k*2.4,r=.33*Math.sqrt((k+1)/7),x=u+Math.cos(a)*r*w,z=v+Math.sin(a)*r*d;
  s.part('stem','#4f6b3d',x,y+.68,z,.04,.36,.04);
  s.part('globe',flowers?['#b65366','#d5b39d','#d4be61'][k%3]:'#547648',x,y+.85,z,.23,.25,.23);
 }
}

export function addTiansenStreetLife(s,masses,entrance,treePositions){
 const eu=entrance[0],base=masses[0].base,parking=s.root.userData.streetParking;
 const footprints=masses.map(b=>clearanceRect(b.u,b.v,b.w,b.d,0,.45)),trees=treePositions.map(p=>clearanceRect(...p,2.7,2.7));
 const doors=tiansenRetailFronts.map(p=>clearanceRect(eu+4.05,tiansenShopDoor(p),7.5,2.8)),furniture=[];
 const forbidden=[...footprints,parking.entrancePass,parking.stairsPass,...parking.placements.map(p=>p.ring),...trees,...doors];
 const safe=ring=>schoolClearance.clear(ring.map(p=>siteToWorld(tiansenSurvey,...p)))&&![...forbidden,...furniture.map(p=>p.ring)].some(r=>clearancePolygonsOverlap(r,ring));
 function reserve(u,v,w,d,kind){const ring=clearanceRect(u,v,w,d);if(!safe(ring))return false;furniture.push({u,v,w,d,kind,ring});return true;}
 // The florist projects into the apron. Reserve its tables and planters
 // independently so no prop blocks the doors or the steps.
 for(const p of tiansenRetailFronts)addTiansenEastShop(s,p,eu,base,reserve);
 for(const v of [-27,-17]){
  const u=eu+2.25;if(!reserve(u,v,2.2,2.1,'cafe'))continue;const y=s.ground(u,v)+.28;
  s.part('stem','#575c4c',u,y+.40,v,.10,.80,.10);s.part('stem','#ae9671',u,y+.82,v,1,.07,1);
  for(const side of [-1,1]){s.box('#536458',u,y+.49,v+side*.75,.48,.10,.48);s.box('#536458',u,y+.85,v+side*.94,.48,.65,.07);for(const dx of [-.18,.18])for(const dz of [-.16,.16])s.box('#424c45',u+dx,y+.23,v+side*.75+dz,.035,.46,.035);
  }
  s.part('stem','#eee0bd',u+.15,y+.93,v,.10,.18,.10);
 }
 for(const v of [42,64]){
  const u=eu+2.1;if(!reserve(u,v,1.4,2.7,'bench'))continue;const y=s.ground(u,v)+.28;
  for(let j=0;j<4;j++)s.box('#997959',u-.28+j*.18,y+.48,v,.14,.1,2.35);
  for(const z of [-.9,.9])s.box('#4d5950',u,y+.24,v+z,.6,.48,.10);
  s.box('#997959',u-.37,y+.78,v,.1,.6,2.35);
 }
 // A-boards stay near the shop wall, leaving the through-walk strip clear.
 for(const [v,text,color]of [[-29.8,'COFFEE','#345347'],[14.94,'点餐 · 取餐','#594c38']]){
  if(!reserve(eu+1.3,v,.8,.65,'board'))continue;const y=s.ground(eu+1.3,v);
  s.box('#866b4d',eu+1.3,y+.83,v,.14,1.1,.68);s.sign(text,eu+1.39,y+.95,v,.6,.62,Math.PI/2,color,'#e9dfc4');
 }
 s.root.userData.streetLife={people:[],furniture,doors,footprints,trees,estimated:true,fronts:tiansenRetailFronts};
}

export function addTiansenBookstore(scene){
 const survey=xinhuaBookstoreSurvey,s=createModernSite(scene,survey,{leafDensity:15}),ring=survey.boundary.map(s.local),base=Math.max(...ring.map(p=>s.ground(...p)))+.25,h=11.3;
 const shape=new T.Shape(ring.map(([u,v])=>new T.Vector2(u,-v))),geometry=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false});geometry.rotateX(-Math.PI/2);geometry.translate(0,base,0);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle='#c5c4b9';ctx.fillRect(0,0,128,128);ctx.strokeStyle='#9c9e96';ctx.lineWidth=1;for(let n=0;n<=128;n+=32){ctx.beginPath();ctx.moveTo(n,0);ctx.lineTo(n,128);ctx.moveTo(0,n);ctx.lineTo(128,n);ctx.stroke();}
 const tile=new T.CanvasTexture(canvas);tile.colorSpace=T.SRGBColorSpace;tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.repeat.set(.7,.7);
 const wall=new T.Mesh(geometry,new T.MeshStandardMaterial({color:'#e0ddce',map:tile,roughness:.86}));wall.castShadow=wall.receiveShadow=true;s.root.add(wall);
 const roof=new T.ShapeGeometry(shape);roof.rotateX(-Math.PI/2);roof.translate(0,base+h+.03,0);s.root.add(new T.Mesh(roof,new T.MeshStandardMaterial({color:'#7b827d',roughness:.9})));
 s.root.userData.heightRecords.push({...resolveBuildingHeight({x:survey.origin[0],z:survey.origin[1],w:64.4,d:40,levels:3,height:h,buildingType:'commercial',source:'place-photos-estimated'}),id:survey.id,name:survey.name,x:survey.origin[0],z:survey.origin[1],w:64.4,d:40,angle:0,footprint:survey.boundary,coordinate:survey.coordinate,crs:survey.crs,footprintSource:survey.source,estimated:true,approximate:true,confidence:.5});
 const faces=ring.map((a,i)=>{const b=ring[(i+1)%ring.length],length=Math.hypot(b[0]-a[0],b[1]-a[1]);return {u:(a[0]+b[0])/2,v:(a[1]+b[1])/2,length,nx:(b[1]-a[1])/length,nz:-(b[0]-a[0])/length};});
 const entryFace=faces[3],entry=[entryFace.u+entryFace.nx*.5,entryFace.v+entryFace.nz*.5],entryAngle=Math.atan2(entryFace.nx,entryFace.nz),entryPass=clearanceRect(entry[0]+entryFace.nx*2,entry[1]+entryFace.nz*2,3.5,5,entryAngle);
 const furniture=[];
 const safe=r=>schoolClearance.clear(r.map(p=>siteToWorld(survey,...p)))&&!clearancePolygonsOverlap(r,ring)&&!clearancePolygonsOverlap(r,entryPass)&&!furniture.some(p=>clearancePolygonsOverlap(r,p.ring));
 for(const [i,f]of faces.entries()){
  const angle=Math.atan2(f.nx,f.nz),point=(x,out)=>[f.u+x*f.nz+out*f.nx,f.v-x*f.nx+out*f.nz];
  const at=(fn,color,x,y,w,hh,d,out=.12)=>{const [u,v]=point(x,out);fn(color,u,base+y,v,w,hh,d,angle);};
  at(s.box,'#e2dfcf',0,h+.15,f.length+.05,.3,.46,.02);at(s.box,'#b2b3a8',0,5.55,f.length,.18,.23);
  if(i>5)continue;
  at(s.box,'#892f3e',0,4.3,f.length+.06,1.95,.36,.21);at(s.box,'#ddd6c4',0,3.23,f.length,.18,.44,.25);
  // Upper tiled stories have narrow dark window bays and small AC units.
  const bays=Math.max(1,Math.round(f.length/4.7)),spacing=f.length/bays;
  for(let k=0;k<bays;k++){
   const x=-f.length/2+(k+.5)*spacing,ww=Math.min(2.35,spacing*.65);
   for(const y of [6.55,9.25]){at(s.box,'#e8e3d4',x,y,ww+.16,1.95,.15);at(s.glass,'#405255',x,y,ww,1.8,.10,.22);at(s.box,'#a7b1ae',x,y,.05,1.8,.07,.28);}
   if(k%3===1){at(s.box,'#bbbdb3',x+1.35,5.86,.72,.52,.39,.38);at(s.box,'#6f7c77',x+1.35,5.86,.42,.36,.05,.60);}
   at(s.box,'#354b4e',x,1.65,spacing-.42,2.9,.10,.22);
   for(const edge of [-1,1])at(s.box,'#c3c6b9',x+edge*(spacing-.42)/2,1.64,.06,2.95,.08,.29);
   if(i!==3){
    for(const y of [.65,1.35,2.05]){at(s.box,'#917858',x,y,spacing-.7,.08,.09,.30);for(let b=0;b<9;b++)at(s.box,['#b66152','#c6b98c','#719292','#e0ccb0','#7d6b8b'][b%5],x-(spacing-.9)/2+(b+.5)*(spacing-.9)/9,y+.23,(spacing-.9)/11,.38+(b%3)*.04,.07,.32);}
   }
  }
  if(i===3){
   for(const edge of [-1,1]){at(s.box,'#a13d35',edge*1.75,1.65,.27,2.9,.10,.35);at(s.box,'#aeb3ac',edge*1.53,1.5,.25,2.7,.16,.36);for(let k=0;k<4;k++)at(s.box,'#737e76',edge*(1.45+k*.05),1.5,.018,2.65,.04,.46);}
   at(s.box,'#30464b',0,1.69,2.93,2.708,.101,.292);
   at(s.box,'#cdd0bd',0,1.6,.06,2.85,.10,.38);
   for(const k of [-1,1]){
    at(s.box,'#c6c2b2',k*2.855,1.635,2.151,2.993,.133,.321);
    for(let j=0;j<5;j++)at(s.box,'#a9a699',k*2.855,.723+j*.533,2.145,.015,.019,.394);
    at(s.box,'#bdad83',k*.128,1.585,.041,.836,.059,.422);
    for(const y of [1.261,1.911])at(s.box,'#a9966a',k*.128,y,.041,.045,.119,.384);
   }
  }
 }
 for(const [u,v]of [[-17.2,-23.98],[-7.99,-25.64],[32.821,-18.477],[48.24,4.937],[49.627,13.215],[37.95,14.8],[-13.48,17.561]]){
  const r=clearanceRect(u,v,1.3,1.1);if(!safe(r))continue;furniture.push({u,v,kind:'planter',ring:r});
  s.box('#9c9d93',u,.234,v,1.3,.124,1.1);
  s.box('#635843',u,.304,v,1.14,.031,.957);
  for(const k of [-1,1])for(let j=-3;j<=3;j++)s.box('#5c625a',u+.39*k,.334,v+j*.126,.344,.034,.071);
  if(v>4){
   s.part('stem','#70513f',u,2.1,v,.249,3.672,.249);
   for(let k=-1;k<=1;k++)s.part('foliage',k?'#527144':'#617c4c',u+.725*k,k?3.93:4.86,v+.353*k,2.162,2.583,2.456);
  }else s.trees.tree({x:u,z:v,height:6.8,crown:3.4,base:.314});
 }
 const front=addXinhuaFront(s,faces,ring,base,h,furniture,safe);
 // Flexible bollards leave the central approach open.
 for(const side of [-1,1]){
  const u=entry[0]+entryFace.nx*2.7+side*2.5*entryFace.nz,v=entry[1]+entryFace.nz*2.7-side*2.5*entryFace.nx;
  const r=clearanceRect(u,v,.35,.35);if(!safe(r))continue;
  furniture.push({kind:'post',u,v,ring:r});const y=s.ground(u,v)+.214;s.part('stem','#b45b35',u,y+.62,v,.14,1.1,.14);s.part('stem','#d6bf77',u,y+.94,v,.16,.12,.16);
 }
 s.lamp(47.26,-6.751,5.3);
 const controller=s.finish();
 s.root.userData.streetLife={people:[],furniture,apron:front.apron,stalls:front.stalls,entryPass,footprint:ring,entry,entryAngle,estimated:true};
 let disposed=false;
 return {...controller,setNight(night){controller.setNight(night);front.setNight(night);},dispose(){if(disposed)return;disposed=true;controller.dispose();tile.dispose();}};
}
