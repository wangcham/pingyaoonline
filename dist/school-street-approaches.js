import {schoolToWorld} from './pingyao-school-data.js';
import {schoolGatePoint,schoolSites,schoolWorld} from './school-sites-data.js';
import {schoolSurfaceScale,schoolTexture} from './school-appearance.js';
import {createSurveySurfaces} from './survey-surfaces.js';
import {westGroundHeight} from './west-terrain.js';

// Corners meet the ends of the rendered school paving and the landward edge
// of the existing street sidewalk. They are model connections, not surveyed kerbs.
const vocationalApproachSite=schoolSites.find(site=>site.id==='vocational');
const vocationalApproachPoint=(side,outward)=>schoolWorld(vocationalApproachSite,...schoolGatePoint(vocationalApproachSite,side,outward));
const vocationalApproachCorners=[
 [-4.8,7],[4.8,7],[4.8,25.49],[-4.8,25.72],
];
export const schoolStreetApproachRings=[
 [[208,580],[216,580],[218,609.921],[210,608.642]].map(([u,v])=>schoolToWorld(u,v)),
 vocationalApproachCorners.map(([side,outward])=>vocationalApproachPoint(side,outward)),
];

export function addSchoolStreetApproaches(root){
 const entrances=['平遥中学南门至平南路','职中正门至艺苑街'];
 const controllers=schoolStreetApproachRings.map((ring,i)=>{
  const [startLeft,startRight,endRight,endLeft]=ring;
  if(i===1){
   // Continue the asphalt apron to the existing sidewalk. The shared band is
   // below the apron and the sidewalk by a few millimetres to avoid flicker.
   const lip=vocationalApproachSite.gateProfile.forecourt[3]-.25;
   const lipLeft=vocationalApproachPoint(-4.8,lip),lipRight=vocationalApproachPoint(4.8,lip);
   const apronHeight=.300,sidewalkHeight=.220;
   const ground=(x,z)=>{
    const dx=x-lipLeft[0],dz=z-lipLeft[1],angle=vocationalApproachSite.angle+vocationalApproachSite.facing;
    const outward=dx*Math.sin(angle)+dz*Math.cos(angle);
    const transition=Math.min(1,Math.max(0,outward/3.6));
    return westGroundHeight(x,z)+apronHeight+(sidewalkHeight-apronHeight)*transition;
   };
   const surfaces=createSurveySurfaces(root,{ground,textureFactory:schoolTexture,tileScale:schoolSurfaceScale});
   surfaces.polygon([startLeft,startRight,lipRight,lipLeft],'#535b61',0,'asphalt');
   surfaces.polygon([lipLeft,lipRight,endRight,endLeft],'#535b61',0,'asphalt');
   const controller=surfaces.finish();
   controller.meshes[0].name=entrances[i]+'接街铺装';
   return controller;
  }
  const start=startLeft.map((v,j)=>(v+startRight[j])/2);
  const end=endLeft.map((v,j)=>(v+endRight[j])/2);
  const dx=end[0]-start[0], dz=end[1]-start[1], lengthSq=dx*dx+dz*dz;
  const campusHeight=.19,sidewalkHeight=.225;
  const surfaces=createSurveySurfaces(root,{ground(x,z){
   const t=Math.min(1,Math.max(0,((x-start[0])*dx+(z-start[1])*dz)/lengthSq));
   return westGroundHeight(x,z)+campusHeight+(sidewalkHeight-campusHeight)*t;
  }});
  surfaces.polygon(ring,'#bdb7a6',0,'paving');
  const controller=surfaces.finish();
  controller.meshes[0].name=entrances[i]+'接街铺装';
  return controller;
 });
 return {dispose(){for(const controller of controllers)controller.dispose();}};
}
