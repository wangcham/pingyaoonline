import {mapData} from './map-data.js';
import {cityExtensionData} from './city-extension-data.js';
// Keep the original geometry and tuned roads authoritative. New roads are
// surface roads only; bridges/tunnels need an elevation model before rendering.
const extensionRoadKeys=new Set(mapData.roads.map(r=>JSON.stringify(r[3])));
export const cityExtensionRoads=cityExtensionData.roads.filter((r,i)=>{
 const m=cityExtensionData.roadMetadata[i];
 return !extensionRoadKeys.has(JSON.stringify(r[3]))&&(!m.bridge||m.bridge==='no')&&(!m.tunnel||m.tunnel==='no')&&(!m.layer||Number(m.layer)===0);
});
// Paired overhead images resolve both streets bordering this block of Licun.
// Keep common junctions coincident and taper the corrections at its ends.
const licunJunctions=new Map([
 ['-3824,-1528.4',[-3827.85,-1527.79]],
 ['-3809.3,-1443.8',[-3814.29,-1442.97]],
 ['-3863.3,-1521.7',[-3859.63,-1522.32]],
 ['-3849.5,-1436.7',[-3846.43,-1437.14]],
]);
function traceLicunLane(road){
 const points=road[3];
 if(!points.some(p=>licunJunctions.has(p.join(','))))return road;
 const traced=[];
 for(const [i,p] of points.entries()){
   if(i>0&&p[0]===-3809.3&&points[i-1][0]===-3780.5)traced.push([-3805.01,-1421.24]);
   if(i>0&&p[0]===-3849.5&&points[i-1][0]===-3826)traced.push([-3846.15,-1414.82]);
   if(i>0&&p[0]===-3906.8&&points[i-1][0]===-3863.3)traced.push([-3874.44,-1613.83],[-3882.6,-1643.93]);
   traced.push(licunJunctions.get(p.join(','))??p);
 }
 const result=[...road.slice(0,3),traced];
 result.osmPoints=points;
 return result;
}
export const citySurfaceRoads=[...mapData.roads,...cityExtensionRoads.map(traceLicunLane)];
// Allow walking through Ninggu in the west as well as the outlying temples.
export const cityExperienceBounds=[-11800,-9600,8500,6500];
