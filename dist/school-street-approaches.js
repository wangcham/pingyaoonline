import {schoolToWorld} from './pingyao-school-data.js';
import {schoolSites,schoolWorld} from './school-sites-data.js';
import {createSurveySurfaces} from './survey-surfaces.js';
import {westGroundHeight} from './west-terrain.js';

// Corners meet the ends of the rendered school paving and the landward edge
// of the existing street sidewalk. They are model connections, not surveyed kerbs.
const vocationalApproachSite=schoolSites.find(site=>site.id==='vocational');
const [vocationalGateU,vocationalGateV]=vocationalApproachSite.gate;
const vocationalApproachCorners=[
 [-4.8,6.423],[4.8,6.423],[4.8,11.788],[-4.8,12.024],
];
export const schoolStreetApproachRings=[
 [[208,580],[216,580],[218,609.921],[210,608.642]].map(([u,v])=>schoolToWorld(u,v)),
 vocationalApproachCorners.map(([u,outward])=>schoolWorld(vocationalApproachSite,vocationalGateU-u,vocationalGateV-outward)),
];

export function addSchoolStreetApproaches(root){
 const entrances=['平遥中学南门至平南路','职中正门至艺苑街'];
 const controllers=schoolStreetApproachRings.map((ring,i)=>{
  const [startLeft,startRight,endRight,endLeft]=ring;
  const start=startLeft.map((v,j)=>(v+startRight[j])/2);
  const end=endLeft.map((v,j)=>(v+endRight[j])/2);
  const dx=end[0]-start[0], dz=end[1]-start[1], lengthSq=dx*dx+dz*dz;
  const campusHeight=i===0?.19:.17,sidewalkHeight=.225;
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
