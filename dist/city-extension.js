import {mapData} from './map-data.js';
import {cityExtensionData} from './city-extension-data.js';
// Keep the original geometry and tuned roads authoritative. New roads are
// surface roads only; bridges/tunnels need an elevation model before rendering.
const extensionRoadKeys=new Set(mapData.roads.map(r=>JSON.stringify(r[3])));
export const cityExtensionRoads=cityExtensionData.roads.filter((r,i)=>{
 const m=cityExtensionData.roadMetadata[i];
 return !extensionRoadKeys.has(JSON.stringify(r[3]))&&(!m.bridge||m.bridge==='no')&&(!m.tunnel||m.tunnel==='no')&&(!m.layer||Number(m.layer)===0);
});
export const citySurfaceRoads=[...mapData.roads,...cityExtensionRoads];
// Allow walking through Ninggu in the west as well as the outlying temples.
export const cityExperienceBounds=[-11800,-9600,8500,6500];
