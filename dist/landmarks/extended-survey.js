import {geographicToLocal} from './coordinates.js';

// Hand-traced from public Esri imagery, 2026-11-29; imagery capture date unknown.
// Pixel traces and Amap anchors are recorded in data/heritage-satellite-traces.json.
export const additionalHeritageSurvey=[{"name":"平遥城隍庙","poi":"B016200SCO","wgs84":[112.18239178366777,37.20230406169721],"position":[79.07000920689677,188.79185186637528],"bbox":[12487906.729329413,4467163.003992801,12488266.729329413,4467523.003992801],"tileOrigin":[212759,101848],"zoom":18,"id":"chenghuang","pixels":[[334,272],[459,247],[503,546],[394,569]],"w":50,"d":137,"angle":0.18,"context":[]},{"name":"清虚观","poi":"B016200SZ6","wgs84":[112.18437328760744,37.20598054188373],"position":[254.76007891369198,-220.4739224970686],"bbox":[12488127.309338981,4467676.840766962,12488487.309338981,4468036.840766962],"tileOrigin":[212761,101845],"zoom":18,"id":"qingxu","pixels":[[156,98],[306,76],[346,317],[193,345]],"w":58,"d":110,"angle":0.16,"context":[]},{"name":"双林寺","poi":"B016200M7A","wgs84":[112.1249210103332,37.170778447679254],"position":[-5016.576772556322,3698.223204345516],"bbox":[12481509.112106312,4462757.909092315,12481869.112106312,4463117.909092315],"tileOrigin":[212717,101877],"zoom":18,"id":"shuanglin","pixels":[[392,195],[559,180],[624,461],[441,492]],"w":80,"d":137,"angle":0.19,"context":[["grass",[[145,0],[267,0],[298,382],[210,394]]],["grass",[[352,130],[553,109],[580,180],[387,198]]],["grass",[[576,193],[612,189],[657,467],[627,476]]],["grass",[[414,626],[629,603],[645,640],[427,675]]],["field",[[24,25],[140,8],[202,394],[30,404]]],["sand",[[435,494],[627,476],[644,603],[461,626]]]]},{"name":"镇国寺","poi":"B016200M9Q","wgs84":[112.27034045484486,37.28538992782103],"position":[7877.039955337585,-9060.326765036905],"bbox":[12497697.130620793,4478781.470842165,12498057.130620793,4479141.470842165],"tileOrigin":[212823,101772],"zoom":18,"id":"zhenguo","pixels":[[446,232],[592,219],[617,397],[471,411]],"w":66,"d":86,"angle":0.13,"context":[["grass",[[315,284],[444,273],[463,415],[328,430]]],["grass",[[326,499],[476,484],[480,573],[330,588]]],["grass",[[502,425],[615,414],[631,556],[514,570]]],["paving",[[322,435],[477,424],[482,494],[325,507]]],["paving",[[478,408],[614,398],[618,427],[481,441]]],["field",[[310,15],[574,7],[592,214],[318,263]]]]}].map(site=>{
 const n=2**site.zoom;
 const project=([px,py])=>{
  const u=(site.tileOrigin[0]+px/256)/n,v=(site.tileOrigin[1]+py/256)/n;
  return geographicToLocal([u*360-180,Math.atan(Math.sinh(Math.PI*(1-2*v)))*180/Math.PI]);
 };
 const ring=site.pixels.map(project);
 const context=site.context.map(([kind,pixels])=>({kind,ring:pixels.map(project)}));
 const center=ring.reduce((a,p)=>[a[0]+p[0]/ring.length,a[1]+p[1]/ring.length],[0,0]);
 // Join the mapped street forecourt (OSM way 712045883) to the existing
 // hand-traced rear compound. Its original coordinate frame remains fixed.
 if(site.id==='chenghuang'){
  site.originalStreetRing=ring.slice();
  site.entryExtension=[[112.71,249.69],[115.1,260.7],[83.5,267.7],[80.37,256.52]];
  ring.splice(3,0,...site.entryExtension);
 }
 // Fit the Qingxu model west of a mapped lane; retain the traced parcel.
 if(site.id==='qingxu'){center[0]-=4*Math.cos(site.angle);center[1]+=4*Math.sin(site.angle);site.w=48;}
 return {...site,ring,center,context,outside:site.id==='shuanglin'||site.id==='zhenguo'};
});
