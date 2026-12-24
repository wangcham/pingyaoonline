import test from 'node:test';
import assert from 'node:assert/strict';
import {addFringeDetail,planFringeDetail,createFringeBoundary} from '../dist/fringe-detail.js';
import {regionalReserved,regionalRoadClear,regionalInRoof,regionalClearanceRoads,regionalOpenGround,regionalDetailClear,
  regionalFrameContains,regionalSurfaceOwner,regionalAlleys} from '../dist/regional-survey.js';
import {drawSurveyedAlleys,surveyAprons,surveySidewalkPlan,surveyTrackLayers,surveyTreePlan,resolveSurveyBuildingRecord} from '../dist/west-link-district.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {clearanceRect,clearancePolygonsOverlap} from '../dist/road-clearance.js';
import {mapData} from '../dist/map-data.js';
import {createRingQuery,segments,projectOnSegment,pointInRing} from '../dist/geography.js';
import {regionalParkCover,regionalRiverCover} from '../dist/regional-districts.js';
import {isSchoolSite,schoolSites,schoolWorld} from '../dist/school-sites-data.js';
import {addSchoolSite} from '../dist/school-sites.js';
import {isPingyaoSchoolParcel} from '../dist/pingyao-school-data.js';
import {distantTile} from '../scripts/distant-tiles.mjs';
import {applyFinishes} from '../dist/tile-finishes.js';
import {BufferGeometry,Float32BufferAttribute,MeshLambertMaterial,Group,Scene,Vector3} from 'three';
import {splitVillageMeadow} from '../scripts/village-meadow.mjs';
import {exportSouthAlleys,exportSouthPlots,exportVillageDetail,exportVillageFacades,exportVillagePaving,exportVillageSidewalks,
  exportVillageTracks,exportVillageTrees,packVillageWindows,mobileWalls,villagePartFootprint,villageRoadFace} from '../scripts/village-detail.mjs';
import {createRegionalLayout} from '../dist/regional-survey.js';
import {windowLightLevel} from '../dist/building-lighting.js';
import {buildLandTile,landPatch} from '../dist/open-land.js';

test('fringe planting keeps buildings, schools, carriageways and ponds free',()=>{
  const ponds=mapData.areas.filter(([kind])=>kind==='water').map(([,ring])=>createRingQuery(ring));
  const paths=regionalClearanceRoads.slice(citySurfaceRoads.length).flatMap(([,w,name,path])=>
    segments(path).map(line=>({line,w,name})));
  const parks=mapData.areas.filter(([kind])=>kind==='park').map(([,ring])=>createRingQuery(ring));
  const plots=planFringeDetail();
  const [width,path]=mapData.water.find(([w,p])=>w===7&&p.length>100);
  const channel=segments(path);
  const crops=regionalOpenGround.filter(g=>g.kind==='field').map(g=>createRingQuery(g.ring));
  const fieldTypes=['poplar','trellis','sheaves'];
  const fields=regionalOpenGround.filter(g=>g.kind==='field'&&g.frame==='north-villages');
  for(const kind of [...fieldTypes,'jujube'])assert.ok(plots.some(p=>p.kind===kind),kind);
  assert.ok(plots.some(p=>p.kind==='shade'));
  for(const area of ['桥东','惠济河','城东公园绿地','north-villages','north-gate','northeast','east-gate','southeast']){
    assert.ok(plots.some(p=>p.area===area),area);
  }
  for(const {x,z,r,area,kind,angle} of plots){
    if((kind==='willow'||kind==='reed')&&crops.some(q=>q.contains(x,z,r))){
      const nearest=Math.min(...channel.map(line=>projectOnSegment([x,z],line).distance));
      assert.ok(nearest-width/2<=8,'leave the farm interior free of river planting');
    }
    if(kind==='jujube')assert.ok(regionalDetailClear(clearanceRect(x,z,6.6,5,angle)));
    if(area==='north-villages'&&fieldTypes.includes(kind)){
      const field=fields.find(g=>pointInRing(x,z,g.ring));
      assert.ok(field);
      const distance=Math.min(...segments([...field.ring,field.ring[0]]).map(e=>projectOnSegment([x,z],e).distance));
      assert.ok(distance>=r+1&&distance<18,'keep field interiors clear');
    }
    assert.equal(isSchoolSite(x,z,r+3)||isPingyaoSchoolParcel(x,z,r+3),false);
    assert.ok(regionalRoadClear(x,z,r));
    assert.ok(!regionalReserved(x,z,r)&&!regionalInRoof(x,z,r));
    assert.ok(!ponds.some(q=>q.contains(x,z,r)));
    if(area==='城东公园绿地')assert.ok(parks.some(q=>q.contains(x,z)));
    const blocked=paths.find(({line,w})=>projectOnSegment([x,z],line).distance<r+w/2+1);
    assert.ok(!blocked,blocked?.name+' '+[x,z]);
  }
  const {x,z}=plots[0],block=clearanceRect(x,z,23,17,1.2);
  const bounds=createRingQuery(block);
  assert.ok(!planFringeDetail([block]).some(p=>bounds.contains(p.x,p.z,p.r)));
});

test('fringe planting avoids existing orchards and buildings outside the Gutao Second campus',t=>{
  const document=globalThis.document;
  t.after(()=>{if(document===undefined)delete globalThis.document;else globalThis.document=document;});
  const ctx=new Proxy({measureText:()=>({width:100})},{get:(obj,key)=>obj[key]??(()=>{})});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  const scene=new Scene(),site=schoolSites.find(s=>s.id==='gutao-second');
  const school=addSchoolSite(scene,site);
  t.after(()=>school.dispose());
  const features=school.root.userData.schoolDetails.gutaoSecond;
  const exclusions=features.map(({ring})=>createRingQuery(ring.map(p=>schoolWorld(site,...p))));
  assert.ok(features.filter(f=>f.kind==='field-strip').length>=50);
  assert.ok(exclusions.some(q=>q.contains(1540.845,-1194.502)));
  const {plots}=addFringeDetail(scene);
  assert.ok(plots.some(p=>p.area==='northeast'));
  const conflict=plots.find(p=>exclusions.some(q=>q.contains(p.x,p.z,p.r)));
  assert.equal(conflict,undefined);
});

test('park water preserves geometry and depth priority in near and distant tiles',()=>{
  const face=(color,w)=>[color,0,25,0,w,25,0,0,25,w];
  const near={ground:[...face(0x729555,100),...face(0x5f9294,8000),...face(0x829468,8500)],
    parts:[],finishes:{parkPond:[1]}};
  const far=distantTile(near);
  assert.deepEqual(far.finishes.parkPond,[0]);
  assert.deepEqual(far.ground,near.ground.slice(10));
  for(const {ground,finishes} of [near,far]){
    const geo=new BufferGeometry();
    const values=ground.filter((_,i)=>i%10!==0);
    geo.setAttribute('position',new Float32BufferAttribute(values,3));
    const lawn=new MeshLambertMaterial();
    const [water,other]=applyFinishes(geo,lawn,finishes);
    assert.ok(water.polygonOffset&&water.polygonOffsetUnits<0);
    assert.equal(other,lawn);assert.equal(lawn.polygonOffset,false);
    assert.deepEqual([...geo.attributes.position.array],values);
    geo.dispose();lawn.dispose();
  }
});

test('oversized village ground retains its area, height and winding and streams near the player',()=>{
  const inside=createFringeBoundary(),point=([x,z])=>new Vector3(x,-.13,z);
  const area=(a,b,c)=>(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z);
  for(const [source,probe] of [
    [[[-15000,-15000],[-15000,-960],[15000,-960]],[-1092,-2125]],
    [[[-15000,-960],[-1408,1184],[-1408,-960]],[-1756,-944]],
    [[[768,-960],[768,1184],[15000,1184]],[1765,519]],
    [[[768,-960],[15000,1184],[15000,-960]],[2340,-828]]
  ]){
    const [a,b,c]=source.map(point),cx=(a.x+b.x+c.x)/3,cz=(a.z+b.z+c.z)/3;
    let hits=0,sum=0,bridgeHits=0;
    const used=splitVillageMeadow(a,b,c,inside,(x,z,p,q,r)=>{
      const ring=[p,q,r].map(v=>[v.x,v.z]);
      assert.ok(area(p,q,r)>0&&[p,q,r].every(v=>v.y===a.y));
      sum+=area(p,q,r);
      if(pointInRing(...probe,ring)){
        assert.ok(Math.hypot(x-probe[0],z-probe[1])<56);
        hits++;
      }
      if(pointInRing(1105,-183,ring)){
        assert.ok(Math.hypot(x-1105,z+183)<56);
        bridgeHits++;
      }
      if(x===cx&&z===cz)return;
      assert.ok(ring.every(([u,v])=>inside(u,v)&&!isSchoolSite(u,v,10)&&!isPingyaoSchoolParcel(u,v,10)));
      assert.ok(!pointInRing(1926,57,ring));
    });
    assert.ok(used);
    assert.equal(hits,1);
    assert.equal(bridgeHits,pointInRing(1105,-183,source)?1:0);
    assert.ok(Math.abs(sum-area(a,b,c))<.0001);
  }
  const skip=()=>assert.fail('unexpected change to a small or sloped face');
  assert.ok(!splitVillageMeadow(point([0,0]),point([0,128]),point([128,128]),inside,skip));
  assert.ok(!splitVillageMeadow(point([768,-960]),point([768,1184]),new Vector3(15000,2,1184),inside,skip));
});

test('only unobstructed village sports grounds stream with their original track and infield',()=>{
  const config={openGround:regionalOpenGround},inside=createFringeBoundary();
  const area=regionalOpenGround.find(a=>a.id==='regional-open-14');
  const layers=surveyTrackLayers(area),captured=[];
  const ids=exportVillageTracks([{config,proxy:true},{config,proxy:null}],[],inside,
    {polygon:(...a)=>captured.push(a)});
  assert.deepEqual(ids,[area.id]);
  assert.deepEqual(captured,layers);
  assert.deepEqual(layers.map(([ring,tint,y])=>[ring.length,tint,y]),
    [[4,'#728b73',.045],[64,'#a0715c',.06],[64,'#68806a',.075]]);
  // The original ellipse overhangs the estimated site outline on the west.
  // A collision there still disqualifies all three surfaces.
  const [x,z]=layers[1][0].find(([u,v])=>!pointInRing(u,v,area.ring));
  const blocked=exportVillageTracks([{config,proxy:true}],[[clearanceRect(x,z,.5,.5),3]],inside,
    {polygon:()=>assert.fail('overlapping track')});
  assert.deepEqual(blocked,[]);
  const ground=[0x609451,0,0,0,5,0,2,0,0,5,0xa0715c,0,60,0,500,60,0,0,60,300];
  const far=distantTile({ground,parts:[],finishes:{'village-track':[1]}});
  assert.deepEqual(far.ground,ground.slice(10));
  assert.deepEqual(far.finishes['village-track'],[0]);
});

test('distant alley ends preserve the source asphalt after surrounding trim is culled',()=>{
  const trim=[0x609451,0,0,0,5,0,2,0,0,5];
  const end=[0x94968b,0,170,0,3500,170,0,0,170,210];
  const face=[0x94968b,0,170,0,3500,170,0,0,170,1490];
  const far=distantTile({ground:[...trim,...end,...trim,...face],parts:[],finishes:{'survey-alley':[1,3]}});
  assert.deepEqual(far.ground,[...end,...face]);
  assert.deepEqual(far.finishes['survey-alley'],[0,1]);
});

test('a diagonal strip blocks only its actual footprint, not the village crossing hundreds of metres away',()=>{
  const part=[0,0x7b7065,-886600,0,1116300,0,90,0,-3132,0,-2488,-536100,80,-1632550];
  const ring=villagePartFootprint(part,0);
  assert.ok(pointInRing(-536.1,-1632.55,ring));
  assert.ok(!pointInRing(-853.684,-1638.807,ring));
  const road=citySurfaceRoads.find(([,w,,path])=>w===5.5&&path.some(([x,z])=>x===-860.6&&z===-1633.1)&&
    path.some(([x,z])=>x===-809.5&&z===-1644.6));
  assert.ok(road);
  const config={roads:[road],isOccupied:()=>false,reserved:regionalReserved,
    contains:(x,z)=>regionalSurfaceOwner(x,z)==='north-villages'&&regionalFrameContains('north-villages',x,z)};
  const {roads,draw}=surveySidewalkPlan(config),original=[];
  for(const item of roads){
    const {line:{start:a,end:b,length}}=item;
    for(const _ of draw(item,(b[0]-a[0])/length,(b[1]-a[1])/length,
      {strip:(...p)=>original.push(p)},()=>true)){}
  }
  const crossing=([a,b])=>Math.hypot((a[0]+b[0])/2+853.684,(a[1]+b[1])/2+1638.807)<.01;
  const source=original.find(crossing);
  assert.ok(source);
  assert.deepEqual(source.slice(2),[1.8,'#b5b09e',.145,'paving']);
  function select(walls,parts=part,ground=[]){
    const selected=[];
    exportVillageSidewalks([{config,proxy:true},{config,proxy:null}],walls,createFringeBoundary(),
      {strip:(...p)=>selected.push(p)},[{parts,ground}]);
    return selected.filter(crossing);
  }
  assert.deepEqual(select([]),[source]);
  assert.deepEqual(select([[clearanceRect(-853.684,-1638.807,.2,.2),3]]),[]);
  assert.deepEqual(select([],[...part.slice(0,11),-853684,80,-1638807]),[]);
  assert.deepEqual(select([],[],[0,-853684,110,-1638807,-853000,110,-1638807,-853684,110,-1638000]),[]);
});

test('south-seam sidewalks follow both original road edges and cannot cover existing surfaces',()=>{
  const frame='south-seam',inside=createFringeBoundary();
  const roads=citySurfaceRoads.filter(([,w,,path])=>w===5.5&&path[0][0]===598.8&&path[0][1]===1650.2&&
    path.at(-1)[0]===483.8&&path.at(-1)[1]===862);
  assert.equal(roads.length,1);
  const config={roads,isOccupied:regionalInRoof,reserved:regionalReserved,
    contains:(x,z,pad=0)=>regionalSurfaceOwner(x,z)===frame&&regionalFrameContains(frame,x,z,pad)};
  const edges=[[513.04,1048.848],[505.008,1049.894]];
  function capture(walls=[],ground=[],boundary=inside){
    const counts=[0,0];
    exportVillageSidewalks([{config,proxy:true},{config,proxy:null}],walls,boundary,{strip(a,b,...style){
      assert.deepEqual(style,[1.8,'#b5b09e',.145,'paving']);
      assert.ok(Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])-3)<1e-6);
      edges.forEach(([x,z],i)=>{
        if(Math.hypot((a[0]+b[0])/2-x,(a[1]+b[1])/2-z)<.001)counts[i]++;
      });
    }},[{parts:[],ground}]);
    return counts;
  }
  assert.deepEqual(capture(),[1,1]);
  assert.deepEqual(capture([[clearanceRect(...edges[0],.2,.2),3]]),[0,1]);
  assert.deepEqual(capture([],[0,505000,110,1049800,505100,110,1049800,505000,110,1050000]),[1,0]);
  assert.deepEqual(capture([],[],(x,z)=>inside(x,z)&&x<513.5),[0,1]);
});

test('the north park walk crosses only its mapped turf, never paving, water or walls',()=>{
  const roads=citySurfaceRoads.filter(([,w,,path])=>w===5&&path.some(([x,z])=>x===289.6&&z===-1160.7));
  const config={roads,isOccupied:regionalInRoof,reserved:regionalReserved,
    contains:(x,z,p=0)=>regionalSurfaceOwner(x,z)==='north-gate'&&regionalFrameContains('north-gate',x,z,p)};
  const x=299.54768699055074,z=-1142.9381441415028;
  const face=(color,y)=>[color,295000,y,-1146000,305000,y,-1146000,300000,y,-1137000];
  const ground=[...face(0x829468,25),...face(0x788768,45)];
  const tags={'park-turf':[0],'regional-green':[1]};
  function select(extra=[],finishes=tags,walls=[]){
    const selected=[];
    exportVillageSidewalks([{config,proxy:true}],walls,createFringeBoundary(),{strip(a,b,...args){
      if(Math.hypot((a[0]+b[0])/2-x,(a[1]+b[1])/2-z)<.001)selected.push(args);
    }},[{ground:[...ground,...extra],parts:[],finishes}]);
    return selected;
  }
  assert.deepEqual(select(),[[1.8,'#b5b09e',.145,'paving']]);
  assert.deepEqual(select([],{'park-turf':[0]}),[]);
  assert.deepEqual(select(face(0x788768,45)),[]);
  assert.deepEqual(select(face(0x829468,100),{...tags,'park-turf':[0,2]}),[]);
  assert.deepEqual(select(face(0x406888,25)),[]);
  assert.deepEqual(select([],tags,[[clearanceRect(x,z,.2,.2),3]]),[]);
});

test('sidewalks respect surviving alley meshes without reserving the discarded part of a survey line',()=>{
  const roads=citySurfaceRoads.filter(([,w,,path])=>path.some(([x,z])=>
    w===5.5&&x===-1036.9&&z===-1834.1||w===7&&x===-876.9&&z===-1713.1));
  const config={roads,isOccupied:regionalInRoof,reserved:regionalReserved,
    contains:(x,z)=>regionalSurfaceOwner(x,z)==='north-villages'&&regionalFrameContains('north-villages',x,z)};
  const testPoints=[[-986.253,-1615.863],[-994.175,-1614.175],[-858.022,-1644.488]];
  const alley=regionalAlleys.find(a=>a.id==='regional-lane-8');
  assert.ok(segments(alley.points).some(s=>projectOnSegment(testPoints[0],s).distance<alley.width/2));
  function selected(ground,inside=createFringeBoundary()){
    const positions=[];
    exportVillageSidewalks([{config,proxy:true}],[],inside,{strip(a,b){
      positions.push([(a[0]+b[0])/2,(a[1]+b[1])/2]);
    }},[{parts:[],ground}]);
    return testPoints.map(([x,z])=>positions.filter(([u,v])=>Math.hypot(x-u,z-v)<.01).length);
  }
  assert.deepEqual(selected([]),[1,1,1]);
  const paving=[0x94968b,-986253,170,-1615863,-985753,170,-1615863,-986253,170,-1615363];
  assert.deepEqual(selected(paving),[0,1,1]);
  assert.deepEqual(selected([],()=>false),[0,0,0]);
});

test('a long village lane keeps its finish across the near/far seam without changing protected areas',()=>{
  const lane=[0x606669,-1034203,108,-1834636,-1039597,108,-1833563,-990790,108,-1604527];
  const school=[0x606669,1926000,108,57000,1929000,108,57000,1926000,108,61000];
  const tiny=[0,0,0,0,50,0,0,0,0,10];
  const tile={ground:[...tiny,...lane,...school],parts:[],finishes:{'road-lane':[0,1,2]}};
  const inside=createFringeBoundary();
  const far=distantTile(tile,(g,i)=>villageRoadFace(g,i,inside));
  assert.deepEqual(far.ground,[...lane,...school]);
  assert.deepEqual(far.finishes['road-lane'],[0]);
  assert.deepEqual(distantTile(tile).finishes,undefined);
});

for(const [id,expected] of [
  ['regional-north-villages-416-part1',{yards:2,aprons:18}],
  ['regional-east-gate-56',{yards:0,aprons:68}]
])test(id+' uses original surveyed aprons, excluding walls and completed districts',()=>{
  const inside=createFringeBoundary();
  const p=createRegionalLayout().roofs.find(r=>r.id===id),frame=p.renderFrame;
  const config={
    layout:()=>({roofs:[p]}),useRaster:false,courtyardWalls:true,isOccupied:regionalInRoof,
    contains:(x,z)=>regionalFrameContains(frame,x,z)&&regionalSurfaceOwner(x,z)===frame,
    reserved:regionalReserved,roadClear:regionalRoadClear,detailClear:regionalDetailClear,
    openGround:regionalOpenGround.filter(a=>a.frame===frame)
  };
  const pieces=[...surveyAprons(p,resolveSurveyBuildingRecord(p,false),config)];
  function capture(walls,allowed=inside){
    const faces=[];
    const stats=exportVillagePaving([{config,proxy:true},{config,proxy:null}],[p],walls,allowed,
      {polygon:(...args)=>faces.push(args)});
    return {faces,stats};
  }
  const {faces,stats}=capture([]);
  assert.deepEqual(stats,expected);
  assert.deepEqual(faces,pieces.map(({corners,tint,height})=>[corners,tint,height,'paving']));
  const {wx,wz}=pieces[0];
  const protectedArea=capture([[clearanceRect(wx,wz,1,1),3]]);
  assert.ok(protectedArea.faces.length<faces.length);
  assert.ok(protectedArea.faces.every(([ring])=>!pointInRing(wx,wz,ring)));
  assert.equal(capture([],()=>false).faces.length,0);
});

test('surveyed village facades restore the source room lights without adding walls or duplicating completed districts',()=>{
  const scene=new Group(),inside=createFringeBoundary(),config={layout:createRegionalLayout,useRaster:false};
  const {roofs,windows}=exportVillageFacades(scene,[{config,proxy:true},{config,proxy:null}],inside);
  assert.equal(mobileWalls(scene).length,0);
  assert.ok(roofs.length&&windows.length);
  assert.equal(roofs.length,new Set(roofs.map(p=>p.id)).size);
  for(const p of roofs)assert.ok(p.ring.every(([x,z])=>inside(x,z)&&!regionalReserved(x,z,32)));
  const block={};
  packVillageWindows(windows,()=>block);
  assert.equal(block.panes.length,windows.length*7);
  for(const [i,{x,y,z,angle}] of windows.entries()){
    assert.ok(inside(x,z)&&!isSchoolSite(x,z,30)&&!isPingyaoSchoolParcel(x,z,30));
    assert.equal(block.panes[i*7+6],Math.round(windowLightLevel(x,y,z)*100));
    assert.ok(Math.abs(block.panes[i*7+5]/1e6-angle)<1e-6);
  }
  assert.ok(windows.some(p=>Math.hypot(p.x+1074.498,p.z+2104.724)<.001));
  const south=roofs.filter(p=>p.renderFrame==='south-seam');
  assert.ok(south.some(p=>p.id==='regional-east-gate-56'));
  assert.ok(south.every(p=>['lowrise','residential'].includes(p.kind)));
  assert.ok(windows.some(p=>Math.hypot(p.x-911.783,p.y-4.816,p.z-499.408)<.001));
});

test('mobile village courts and groves match original sites, retain clear lanes and never create walls',()=>{
  const scene=new Group(),{courts:points,groves,fieldTrees,bankTrees}=exportVillageDetail(scene),inside=createFringeBoundary();
  assert.ok(bankTrees?.some(([x,z])=>x===1116&&z===-180),'bridge tree in adjacent survey frame');
  const water=segments(mapData.water.find(([width,path])=>width===7&&path.length>100)[1]);
  for(const [x,z] of bankTrees){
    const p=landPatch((x-12)/24,(z-12)/24);
    assert.ok(p.kind==='grove'&&p.urban&&!p.clear);
    const distance=Math.min(...water.map(l=>projectOnSegment([x,z],l).distance));
    assert.ok(distance>=8&&distance<=32);
    assert.ok(inside(x,z)&&!regionalReserved(x,z,40)&&regionalRoadClear(x,z,16));
    assert.ok(regionalDetailClear(clearanceRect(x,z,5,5)));
  }
  const single=[...bankTrees,...fieldTrees];
  assert.equal(new Set(single.map(p=>p.join(','))).size,single.length);
  const fields=regionalOpenGround.filter(g=>g.kind==='field').map(g=>createRingQuery(g.ring));
  assert.ok(fieldTrees.some(([x,z])=>x===804&&z===-804),'north gate field tree');
  assert.equal(new Set(fieldTrees.map(p=>p.join(','))).size,fieldTrees.length);
  for(const [x,z] of fieldTrees){
    const p=landPatch((x-12)/24,(z-12)/24);
    assert.ok(p.kind==='grove'&&p.urban&&!p.clear);
    assert.ok(fields.some(q=>q.contains(x,z,14)));
    assert.ok(regionalDetailClear(clearanceRect(x,z,5,5)));
    assert.ok(regionalRoadClear(x,z,16)&&inside(x,z)&&!regionalReserved(x,z,40));
  }
  assert.ok(groves.some(([x,z])=>x===1764&&z===516));
  assert.equal(new Set(groves.map(p=>p.join(','))).size,groves.length);
  for(const [x,z] of groves){
    const plot=landPatch((x-12)/24,(z-12)/24),ring=clearanceRect(x,z,23,23);
    assert.ok(plot.clear&&plot.kind==='grove');
    assert.ok(!regionalReserved(x,z,40)&&ring.every(([u,v])=>inside(u,v)));
    assert.ok(regionalRoadClear(x,z,16)&&regionalDetailClear(ring));
  }
  assert.ok(points.some(([x,z])=>x===-1116&&z===-2172));
  assert.deepEqual(new Set(points.map(([x,z])=>regionalSurfaceOwner(x,z))),
    new Set(['north-villages','north-gate','northeast','east-gate','southeast','west-rail']));
  const west=createRingQuery(regionalOpenGround.find(g=>g.id==='regional-open-1').ring);
  for(const [x,z] of [...points,...groves]){
    if(regionalSurfaceOwner(x,z)!=='west-rail')continue;
    assert.ok(clearanceRect(x,z,23,23).every(([u,v])=>west.contains(u,v,100)));
  }
  assert.equal(new Set(points.map(p=>p.join(','))).size,points.length);
  for(const [x,z] of points){
    assert.ok(!regionalReserved(x,z,40));
    assert.equal(landPatch((x-12)/24,(z-12)/24).kind,'court');
    const ring=clearanceRect(x,z,23,23);
    assert.ok(ring.every(([a,b])=>inside(a,b)&&!regionalReserved(a,b,4)));
    assert.ok(regionalRoadClear(x,z,16)&&regionalDetailClear(ring));
  }
  let bases=0;
  scene.traverse(m=>{
    assert.ok(!m.userData.buildingRecord&&!m.userData.heightRecords);
    if(!m.isInstancedMesh)return;
    const values=m.instanceMatrix.array;
    for(let i=0;i<values.length;i+=16){
      if(values[i]===21&&values[i+10]===21)bases++;
    }
  });
  assert.equal(bases,points.length);
  // Compare every trunk, crown and shrub here with the unfiltered district.
  // Skipping adjacent homes must leave the original transforms and tints intact.
  function treeParts(root,x,z){
    const parts=[];
    root.traverse(m=>{
      if(!m.isInstancedMesh||m.userData.meadowClumps)return;
      for(let n=0;n<m.count;n++){
        const a=m.instanceMatrix.array.subarray(16*n,16*n+16);
        if(Math.abs(a[12]-x)>11||Math.abs(a[14]-z)>11)continue;
        parts.push([m.geometry.type,...a,...m.instanceColor.array.subarray(3*n,3*n+3)]);
      }
    });
    return parts.sort();
  }
  const original=buildLandTile(Math.floor(1764/192),Math.floor(516/192));
  const trees=treeParts(original,1764,516);
  assert.ok(trees.length>=3);
  assert.deepEqual(treeParts(scene,1764,516),trees);
  const source=buildLandTile(Math.floor(804/192),Math.floor(-804/192));
  const woody=parts=>parts.filter(p=>p[14]>1);
  const edge=woody(treeParts(source,804,-804));
  assert.equal(edge.length,3);
  assert.deepEqual(woody(treeParts(scene,804,-804)),edge);
  const bank=buildLandTile(Math.floor(1116/192),Math.floor(-180/192));
  assert.deepEqual(woody(treeParts(scene,1116,-180)),woody(treeParts(bank,1116,-180)));
  const sourceGrass=grassAt(bank,1116,-180),mobileGrass=grassAt(scene,1116,-180);
  assert.ok(mobileGrass.size>0,'bridge bank grass missing');
  for(const clump of mobileGrass)assert.ok(sourceGrass.has(clump),'location or colour changed');
});

function grassAt(root,x,z){
  const found=new Set();
  root.traverse(m=>{
    if(!m.userData.meadowClumps)return;
    for(let i=0;i<m.count;i++){
      const matrix=m.instanceMatrix.array.subarray(i*16,i*16+16);
      if(Math.abs(matrix[12]-x)>11||Math.abs(matrix[14]-z)>11)continue;
      const key=[...matrix,...m.instanceColor.array.subarray(i*3,i*3+3)].join(',');
      assert.ok(!found.has(key));
      found.add(key);
    }
  });
  return found;
}

test('southern groves retain the original blade colours and transforms only inside accepted cells',()=>{
  const scene=new Group(),inside=createFringeBoundary();
  exportSouthPlots(scene,[],inside,[]);
  for(const [x,z] of [[780,756],[348,1020]]){
    const source=buildLandTile(Math.floor(x/192),Math.floor(z/192));
    const expected=grassAt(source,x,z);
    assert.equal(expected.size,64);
    assert.deepEqual(grassAt(scene,x,z),expected);
  }
  const blocked=new Group();
  exportSouthPlots(blocked,[[clearanceRect(790,766,.5,.5),4]],inside,[]);
  assert.equal(grassAt(blocked,780,756).size,0);
  assert.equal(grassAt(blocked,348,1020).size,64);
  assert.equal(grassAt(scene,972,708).size,0);
});

test('mobile courts skip later buildings even when only one corner intersects',()=>{
  const scene=new Group();
  scene.userData.heightRecords=[
    {x:-1104,z:-2160,w:6,d:5,angle:.63,height:6},
    {ring:clearanceRect(1764,492,5,5),height:12},
    {footprint:clearanceRect(156,-1116,25,4),height:9},
    {footprint:clearanceRect(1764,516,4,4),height:3},
    {footprint:clearanceRect(806,-804,.5,.5),height:4},
    {footprint:clearanceRect(1118,-180,.5,.5),height:4}
  ];
  const {courts,groves,fieldTrees,bankTrees}=exportVillageDetail(scene);
  assert.ok(!bankTrees.some(([x,z])=>x===1116&&z===-180));
  assert.ok(!fieldTrees.some(([x,z])=>x===804&&z===-804));
  const points=new Set(courts.map(p=>p.join(',')));
  assert.ok(!groves.some(([x,z])=>x===1764&&z===516));
  assert.ok(!points.has('-1116,-2172'));
  assert.ok(!points.has('1764,492'));
  assert.ok(!points.has('156,-1116'));
  assert.ok(points.has('1620,1956'));
});

test('southern courts and groves reuse intact source cells outside occupied land, without homes or walls',()=>{
  const inside=createFringeBoundary();
  function capture(tile={},walls=[],boundary=inside){
    const scene=new Group();
    const result=exportSouthPlots(scene,walls,boundary,[{parts:[],ground:[],...tile}]);
    assert.equal(mobileWalls(scene).length,0);
    return result;
  }
  const plots=capture(),has=(list,u,v)=>list.some(([x,z])=>x===u&&z===v);
  assert.ok(has(plots.court,972,708)&&has(plots.grove,780,756));
  for(const [kind,list] of Object.entries(plots))for(const [x,z] of list){
    const original=landPatch(Math.floor(x/24),Math.floor(z/24));
    assert.ok(original.clear&&original.kind===kind&&inside(x,z)&&!regionalReserved(x,z,40));
  }
  const ground=[0,920000,145,698000,1020000,145,698000,1000000,145,698500];
  const changed=capture({ground,trees:[790000,160,766000,6800,4600]},[[clearanceRect(338,1034,.5,.5),4]]);
  assert.ok(!has(changed.court,972,708)&&!has(changed.court,348,1044)&&!has(changed.grove,780,756));
  assert.ok(has(changed.grove,348,1020));
  assert.deepEqual(capture({},[],()=>false),{court:[],grove:[]});
});

test('southern roadside trees follow the original rows and leave existing street furniture and walks clear',()=>{
  const frame='south-seam',inside=createFringeBoundary();
  const config={roads:citySurfaceRoads,treeSpacing:55,treeSeparation:22,
    contains:(x,z,pad=0)=>regionalFrameContains(frame,x,z,pad)&&regionalSurfaceOwner(x,z)===frame,
    reserved:regionalReserved,roadClear:regionalRoadClear,isOccupied:regionalInRoof,
    openGround:regionalOpenGround.filter(a=>a.frame===frame),alleys:regionalAlleys};
  function capture(tile={},walls=[],allowed=inside){
    const scene=new Group();
    const positions=exportVillageTrees(scene,[{config,proxy:true},{config,proxy:null}],
      walls,allowed,[{parts:[],ground:[],...tile}]).userData.treePositions;
    assert.equal(mobileWalls(scene).length,0);
    return positions.map(t=>[Math.round(t.x*1000),Math.round(t.z*1000)].join(','));
  }
  const east='996909,760946',west='339959,1291878';
  const positions=capture();
  assert.ok(positions.includes(east)&&positions.includes(west));
  assert.equal(positions.length,new Set(positions).size);
  const ground=[0xb5b09e,996000,145,760000,998000,145,760000,997000,145,762000];
  const clear=capture({ground,trees:[340000,160,1291900,6800,4600]});
  assert.ok(!clear.includes(east)&&!clear.includes(west));
  assert.ok(!capture({},[[clearanceRect(998.4,760.95,.8,.8),4]]).includes(east));
  assert.equal(capture({},[],()=>false).length,0);
});

test('village trees preserve the original sample order and skip existing trees, walls and paving',()=>{
  const frame='north-villages',inside=createFringeBoundary();
  const config={roads:citySurfaceRoads,treeSpacing:55,treeSeparation:22,
    contains:(x,z,pad=0)=>regionalFrameContains(frame,x,z,pad)&&regionalSurfaceOwner(x,z)===frame,
    reserved:regionalReserved,roadClear:regionalRoadClear,isOccupied:regionalInRoof,
    openGround:regionalOpenGround.filter(a=>a.frame===frame),alleys:regionalAlleys};
  const steps=drawSurveyedAlleys(config,{strip(){}});
  let r;do{r=steps.next();}while(!r.done);
  const plan=surveyTreePlan(config,r.value);
  for(const item of surveySidewalkPlan(config).roads){
    const {line:{start:a,end:b,length}}=item;
    plan.row(item,(b[0]-a[0])/length,(b[1]-a[1])/length);
  }
  const original=[...plan.visible()];
  assert.equal(original.length,97);
  const [{x,z},index]=original.find(([p])=>Math.hypot(p.x+855.195,p.z+1649.146)<.01);
  assert.equal(index,12);
  const capture=(walls=[],tile={})=>exportVillageTrees(new Group(),[{config,proxy:true},{config,proxy:null}],
    walls,inside,[{ground:[],parts:[],...tile}]).userData.treePositions;
  const positions=capture();
  const atCrossing=list=>list.filter(t=>t.x===x&&t.z===z);
  assert.deepEqual(atCrossing(positions),[{x,z,y:.16,height:6.8,crown:4.6}]);
  for(const tree of positions){
    assert.ok(inside(tree.x,tree.z)&&!regionalReserved(tree.x,tree.z,40));
    assert.ok(original.some(([p])=>p.x===tree.x&&p.z===tree.z&&p.height===tree.height));
  }
  assert.equal(atCrossing(capture([[clearanceRect(x+2,z,.4,.4),4]])).length,0);
  assert.equal(atCrossing(capture([],{trees:[-855195,160,-1649146,6800,4600]})).length,0);
  assert.equal(atCrossing(capture([],{ground:[0,-856000,145,-1649000,-855000,145,-1649000,-855000,145,-1650000]})).length,0);
  // A triangle or a long beam can reach the tree from another spatial cell.
  const slab=[0,-907000,145,-1649500,-812000,145,-1649500,-812000,145,-1648000];
  const beam=[0,0,56000,0,0,0,300,0,0,0,800,-830000,4100,-1649000];
  const sign=['北门','','',-871000,4900,-1648000,-851000,4900,-1648000,
    -871000,3300,-1648000,-851000,3300,-1648000];
  assert.equal(atCrossing(capture([],{ground:slab})).length,0);
  assert.equal(atCrossing(capture([],{parts:beam})).length,0);
  assert.equal(atCrossing(capture([],{signs:[sign]})).length,0);
  beam[12]=11000;
  assert.equal(atCrossing(capture([],{parts:beam})).length,1);
});

test('north park trees reuse the dry original planting without touching ponds, walls or paving',()=>{
  const frame='north-gate',inside=createFringeBoundary();
  const config={roads:citySurfaceRoads,treeSpacing:55,treeSeparation:22,
    contains:(x,z,pad=0)=>regionalFrameContains(frame,x,z,pad)&&regionalSurfaceOwner(x,z)===frame,
    reserved:regionalReserved,roadClear:regionalRoadClear,isOccupied:regionalInRoof,
    openGround:regionalOpenGround.filter(a=>a.frame===frame),alleys:regionalAlleys};
  const steps=drawSurveyedAlleys(config,{strip(){}});
  let r;do{r=steps.next();}while(!r.done);
  const plan=surveyTreePlan(config,r.value);
  for(const item of surveySidewalkPlan(config).roads){
    const {line:{start:a,end:b,length}}=item;
    plan.row(item,(b[0]-a[0])/length,(b[1]-a[1])/length);
  }
  const original=[...plan.visible()],{x,z}=original.find(([,i])=>i===225)[0];
  assert.ok(Math.hypot(x-331.15,z+1148.788)<.001);
  const park=mapData.areas.find(([k,r])=>k==='park'&&pointInRing(x,z,r))[1];
  const turf=[0x829468,327000,25,-1152000,336000,25,-1152000,331000,25,-1144000];
  const tile={ground:turf,parts:[],finishes:{'park-turf':[0]}};
  const capture=(override={},walls=[])=>exportVillageTrees(new Group(),[{config,proxy:true}],walls,inside,
    [{...tile,...override}]).userData.treePositions.filter(t=>pointInRing(t.x,t.z,park));
  const exists=list=>list.some(t=>x===t.x&&z===t.z);
  const positions=capture();
  assert.ok(exists(positions));
  for(const t of positions){
    const ring=clearanceRect(t.x,t.z,t.crown+1,t.crown+1);
    assert.ok(original.some(([p])=>t.x===p.x&&t.z===p.z&&t.height===p.height&&t.crown===p.crown));
    assert.ok(ring.every(([u,v])=>pointInRing(u,v,park)&&inside(u,v)));
    assert.ok(!mapData.areas.some(([,q])=>q!==park&&clearancePolygonsOverlap(q,ring)));
  }
  assert.ok(!exists(capture({finishes:{}})));
  assert.ok(!exists(capture({ground:[...turf,0xb5b09e,...turf.slice(1).map(n=>n===25?145:n)]})));
  assert.ok(!exists(capture({trees:[331150,80,-1148788,6100,5500]})));
  assert.ok(!exists(capture({},[[clearanceRect(x+2,z,.4,.4),3]])));
});

test('south seam restores nine original lanes, skipping completed groups, new walls and the map boundary',()=>{
  const frame='south-seam',inside=createFringeBoundary();
  const config={
    contains:(x,z)=>regionalFrameContains(frame,x,z)&&regionalSurfaceOwner(x,z)===frame,
    reserved:regionalReserved,roadClear:regionalRoadClear,isOccupied:regionalInRoof,
    openGround:regionalOpenGround.filter(a=>a.frame===frame),alleys:regionalAlleys
  };
  const alleys=regionalAlleys.filter(a=>a.frame===frame);
  assert.equal(alleys.length,9);
  const original=[];
  for(const _ of drawSurveyedAlleys({...config,alleys},{strip:(...s)=>original.push(s)})){}
  function capture(walls,boundary=inside){
    const parts=[];
    const metres=exportSouthAlleys([{config,proxy:true},{config,proxy:null}],walls,boundary,{strip:(...s)=>parts.push(s)});
    return {parts,metres};
  }
  const {parts,metres}=capture([]);
  assert.deepEqual(parts,original);
  assert.equal(parts.length,1662);
  assert.equal(Math.round(metres),2488);
  const wall=clearanceRect(529.47,1048.78,2,2);
  const clear=capture([[wall,3]]);
  assert.ok(clear.metres>0&&clear.metres<metres);
  assert.ok(clear.parts.every(([a,b])=>!pointInRing((a[0]+b[0])/2,(a[1]+b[1])/2,wall)));
  assert.equal(capture([],()=>false).metres,0);
});

test('north village tiles reuse the exact original alley segments inside the national road',()=>{
  const frame='north-villages',inside=createFringeBoundary();
  const config={
    contains:(x,z)=>regionalFrameContains(frame,x,z)&&regionalSurfaceOwner(x,z)===frame,
    reserved:regionalReserved,roadClear:regionalRoadClear,isOccupied:regionalInRoof,
    openGround:regionalOpenGround.filter(a=>a.frame===frame),
    alleys:regionalAlleys.filter(a=>a.frame===frame)
  };
  function capture(boundary){
    const parts=[];
    const steps=drawSurveyedAlleys(config,{strip:(...p)=>parts.push(p)},config.isOccupied,boundary);
    while(!steps.next().done){}
    return parts;
  }
  const original=capture(null),mobile=capture(inside);
  const inScope=original.filter(([a,b,width])=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],k=width/(2*Math.hypot(dx,dz));
    return [a,b].every(([x,z])=>inside(x-k*dz,z+k*dx)&&inside(x+k*dz,z-k*dx));
  });
  assert.ok(mobile.length<original.length);
  assert.deepEqual(mobile,inScope);
  assert.ok(mobile.some(([[x,z],,w])=>Math.hypot(x+1097.14,z+2127.24)<.02&&w===4));
});

test('small Huiji bank triangles survive the distance cutoff without retaining adjacent trim',()=>{
  const face=size=>[0x719452,0,45,0,size,45,0,0,45,size];
  const tile={parts:[],ground:[...face(10),...face(300),...face(2400)],finishes:{'survey-field':[1,2]}};
  const far=distantTile(tile);
  assert.deepEqual(far.ground,tile.ground.slice(10));
  assert.deepEqual(far.finishes['survey-field'],[0,1]);
});

test('Huiji field mask preserves both banks right up to the original water boxes',()=>{
  const clipped=regionalOpenGround.map(regionalRiverCover).filter(g=>g.cover);
  assert.deepEqual(clipped.map(g=>g.id),['regional-open-16']);
  const [{ring,cover}]=clipped,pieces=cover.map(createRingQuery);
  const [width,path]=mapData.water.find(([w,p])=>w===7&&p.length>100);
  const lines=segments(path).filter(l=>l.end[0]>1400&&l.end[0]<2700&&l.end[1]>400);
  const {bounds:[l,t,r,b]}=createRingQuery(ring);
  const onWater=(x,z)=>lines.some(({start:[u,v],end:[a,c],length})=>{
    const along=((x-u)*(a-u)+(z-v)*(c-v))/length;
    const across=((x-u)*(c-v)-(z-v)*(a-u))/length;
    return along>=0&&along<=length&&Math.abs(across)<=width/2;
  });
  let cleared=0;
  for(let z=t+.38;z<b;z+=1.7)for(let x=l+.43;x<r;x+=1.9){
    const field=pointInRing(x,z,ring),water=onWater(x,z);
    if(field&&water)cleared++;
    assert.equal(pieces.some(p=>p.contains(x,z)),field&&!water,'field at '+[x,z]);
  }
  assert.ok(cleared>1000);
});

test('the estimated north-gate lawn leaves all four park ponds visible after streaming',()=>{
  const clipped=regionalOpenGround.map(regionalParkCover).filter(g=>g.cover);
  assert.equal(clipped.length,1);
  const [{ring,cover}]=clipped;
  const ponds=mapData.areas.filter(([kind])=>kind==='water').map(([,p])=>createRingQuery(p));
  const {bounds:[left,top,right,bottom]}=createRingQuery(ring);
  const pieces=cover.map(createRingQuery);
  const lakes=new Set();
  for(let z=top+.457;z<bottom;z+=2.5)for(let x=left+.816;x<right;x+=2.5){
    const lake=ponds.find(p=>p.contains(x,z)),inside=pointInRing(x,z,ring);
    if(inside&&lake)lakes.add(lake);
    assert.equal(pieces.some(q=>q.contains(x,z)),inside&&!lake,[x,z].join(','));
  }
  assert.equal(lakes.size,4);
});
