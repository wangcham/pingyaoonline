// Public OSM passage endpoints in the local metre projection.
export const gongjiGatePath=[[-544.4,-628.6],[-546.7,-643.8],[-546.9,-645.9],[-548.2,-653.4],[-554,-677.1],[-555.1,-681.7]];
// The ridge follows the main wall. The bore follows the mapped passage
// endpoints, crossing the wall slightly obliquely.
export const gongjiWallAngle=Math.atan2(10.4,32.7);
function gongjiPassage(name,city,court,half,opening,spring,tower){
 const dx=city[0]-court[0],dz=city[1]-court[1],passageAngle=Math.atan2(dx,dz);
 return {name,x:(city[0]+court[0])/2,z:(city[1]+court[1])/2,angle:tower?gongjiWallAngle:passageAngle,
  passageAngle,half,opening,spring,depth:Math.hypot(dx,dz)/2,tower,deckY:10.70};
}
export const gongjiInner=gongjiPassage('拱极门',gongjiGatePath[2],gongjiGatePath[3],9.4,3.65,2.76,true);
export const gongjiOuter=gongjiPassage('北门瓮城外门',gongjiGatePath[4],gongjiGatePath[5],7.3,3.4,2.48,false);
export const gongjiPassages=[gongjiInner,gongjiOuter];

