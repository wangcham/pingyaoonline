import * as T from 'three';
import {createUrbanBatch} from './urban-batch.js';
import {createSurveySurfaces} from './survey-surfaces.js';
import {createTreeBatch} from './vegetation.js';
import {guchengStationSurvey,regionalRoadClear} from './regional-survey.js';
import {localToGeographic} from './landmarks/coordinates.js';
import {addGuchengStationDetails} from './gucheng-station-details.js';
import {addStationFacade} from './gucheng-station-facade.js';

export function addGuchengStation(scene){
 const p=guchengStationSurvey,root=new T.Group();root.name='平遥古城站';scene.add(root);
 const batch=createUrbanBatch(root),surfaces=createSurveySurfaces(root),trees=createTreeBatch(root,{leafDensity:12,park:true}),c=Math.cos(p.angle),s=Math.sin(p.angle);
 const roofLights=createUrbanBatch(root);
 const world=(u,v)=>[p.center[0]+u*c+v*s,p.center[1]-u*s+v*c];
 function box(color,u,y,v,w,h,d){const [x,z]=world(u,v);batch.box(color,x,y,z,w,h,d,p.angle);}
 // Raised forecourt and broad steps face the real circular square (northwest).
 box('#a5a194',0,1.9,0,118,3.8,41);
 box('#b9b5a7',0,3.82,-23.6,117,.22,7.2);
 box('#b9aa92',0,9.46,0,113,11.10,36.6);

 for(const u of [-31.5,31.5])box('#bead95',u,12.25,-9,15.1,16.62,21.8);
 const tileCanvas=document.createElement('canvas');tileCanvas.width=256;tileCanvas.height=128;
 const tileContext=tileCanvas.getContext('2d');
 tileContext.fillStyle='#9b9591';tileContext.fillRect(0,0,256,128);
 for(let x=0;x<256;x+=16){
  for(const [off,width,color] of [[0,2,'#6d6c6c'],[2,3,'#aaa5a2'],[5,2,'#c2bcb8'],[7,2,'#a6a19d'],[9,4,'#878481']]){
   tileContext.fillStyle=color;tileContext.fillRect(x+off,0,width,128);
  }
  for(let y=0;y<128;y+=24){
   const offset=y+(x%32?5:0);tileContext.fillStyle='#777371';tileContext.fillRect(x+1,offset,8,1.8);
   tileContext.fillStyle='#c1bcb5';tileContext.fillRect(x+2,offset+2,6,.9);
  }
 }
 const roofMap=new T.CanvasTexture(tileCanvas);roofMap.colorSpace=T.SRGBColorSpace;roofMap.wrapS=roofMap.wrapT=T.RepeatWrapping;roofMap.repeat.set(22,7);roofMap.anisotropy=4;
 const stationRoofMaterial=new T.MeshStandardMaterial({color:'#c6c4c3',map:roofMap,bumpMap:roofMap,bumpScale:.045,roughness:.94,side:T.DoubleSide});
 // Separate hipped tile roof mesh, not a rectangular cap.
 function roof(u,v,width,depth,y,rise){
  const x=width/2,z=depth/2,r=width*.36;
  const pts=[[-x,0,-z],[x,0,-z],[x,0,z],[-x,0,z],[-r,rise,0],[r,rise,0]],faces=[[0,5,1],[0,4,5],[1,5,2],[2,4,3],[2,5,4],[3,4,0]];
  const vertices=faces.flatMap(f=>f.flatMap(i=>pts[i])),g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(faces.flatMap(f=>f.flatMap(i=>[(pts[i][0]+x)/width,(pts[i][2]+z)/depth])),2));g.computeVertexNormals();
  const mesh=new T.Mesh(g,stationRoofMaterial),[wx,wz]=world(u,v);mesh.position.set(wx,y,wz);mesh.rotation.y=p.angle;mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
  // Separate the existing eave and ridge caps so the roof tiles stay dark.
  roofLights.box('#77675c',wx,y-.16,wz,width+.6,.3,depth+.6,p.angle);
  roofLights.box('#716961',wx,y+rise+.06,wz,width*.72,.18,.30,p.angle);
  const span=width*.72,count=Math.round(span/2.65),step=span/count;
  for(let i=0;i<count;i++)box('#a09990',u-span/2+step*(i+.5),y+rise+.18,v,step-.14,.15,.32);
 }
 roof(0,0,117,41,15.15,2.58);
 // Three projecting timber bands follow the eave of the central portico.
 box('#493e37',0,14.55,-16,62.9,.35,16.9);
 box('#604a3e',0,14.76,-16,64.3,.19,17.9);
 for(let u=-30;u<=30;u+=2.5)box('#776358',u,14.36,-21.33,.055,.055,5.4);
 roof(0,-16,65.5,19,15.00,4.68);
 const circle=Array.from({length:80},(_,i)=>[p.plaza[0]+Math.cos(i*Math.PI/40)*98,p.plaza[1]+Math.sin(i*Math.PI/40)*105]);surfaces.polygon(circle,'#b4afa3',.065,'paving');
 surfaces.finish();trees.finish();batch.finish();
 const caps=roofLights.finish().children[0];caps.name='古城站原檐口与脊线';
 caps.material.emissive.set('#ffca69');caps.material.emissiveIntensity=0;
 const facade=addStationFacade(root,world,p.angle),details=addGuchengStationDetails(root);
 root.userData.buildingRecord={name:'平遥古城站',x:p.center[0],z:p.center[1],w:p.width,d:p.depth,angle:p.angle,height:16.9,baseElevation:3.94,roofElevation:20.84,levels:2,buildingType:'station',heightClass:'public-hall',heightSource:'photo-and-satellite-estimate',confidence:.4,estimated:true,coordinate:localToGeographic(p.center),crs:'WGS84',footprintSource:p.footprintSource,appearanceSource:p.appearanceSource,note:p.note+' 按高台上约16.9米重建站房，最高屋面约高于下层广场20.84米，屋脊站名另计。基准为公开近正面照片推定。'};
 return {root,streetLights:[...details.streetLights,...facade.mastLights],setNight(night){caps.material.emissiveIntensity=night?1.55:0;facade.setNight(night);details.setNight(night);},update:details.update};
}
