import * as T from 'three';
import {setWindowNight} from './building-lighting.js';
import {stationSite,stationWorld} from './gucheng-station-data.js';
import {addStationFacade} from './gucheng-station-facade.js';
import {addGuchengStationForecourt} from './gucheng-station-forecourt.js';
import {createRailStationRoof,railStation} from './shuncheng.js';
import {createLandmarkManager} from './landmarks/LandmarkManager.js';
import {landmarkRecords} from './landmarks/data.js';
import {mapData} from './map-data.js';
import {addPingyaoSchool} from './pingyao-school.js';
import {pingyaoSchoolSurvey,schoolBoundary} from './pingyao-school-data.js';
import {addSecondSchool,secondSchoolSurvey} from './second-school.js';
import {addPingyaoThirdSchool} from './pingyao-third-school.js';
import {thirdSchoolSurvey} from './west-sites-data.js';
import {schoolSites} from './school-sites-data.js';
import {addSchoolSite} from './school-sites.js';
import {addWestRoadSurface,westGroundHeight} from './west-terrain.js';
import {addWestGreenery} from './west-greenery.js';
import {addYingxunGreenery} from './yingxun-greenery.js';
import {addShunchengIsland,shunchengIsland} from './shuncheng-island.js';
import {addGuanyunFactoryGate,guanyunGateApron} from './guanyun-factory-gate.js';
import {addNorthGateHotel,northGateHotelSite} from './north-gate-hotel.js';
import {yingxunParkBoundary} from './yingxun-park-data.js';
import {createPavementSampler} from './street-character.js';
import {campusCommerceShops,campusCommerceInfill} from './campus-commerce-data.js';
import {addCampusCommerce} from './campus-commerce.js';

// Only these authored scenes bypass the tile mesh conversion. The build
// excludes the same layers but still indexes their original footprints.
const campuses=[
  [{...pingyaoSchoolSurvey,boundary:schoolBoundary},addPingyaoSchool],
  [secondSchoolSurvey,addSecondSchool],[thirdSchoolSurvey,addPingyaoThirdSchool],
  ...schoolSites.map(site=>[site,scene=>addSchoolSite(scene,site)])
];
function bounds(points){
  const box=new T.Box2().setFromPoints(points.map(([x,z])=>new T.Vector2(x,z)));
  return (x,z)=>Math.hypot(Math.max(box.min.x-x,x-box.max.x,0),Math.max(box.min.y-z,z-box.max.y,0));
}
const shops=new Map();
for(const shop of campusCommerceShops){
  if(!shops.has(shop.school))shops.set(shop.school,[]);
  shops.get(shop.school).push(shop);
}
// A street-wide batch would submit every leaf even when the camera is
// looking away. Keep exactly the same per-instance transforms and colours.
function groupTreesByBlock(greenery){
  const batches=[];
  greenery.traverse(o=>{if(o.isInstancedMesh&&o.count>300)batches.push(o);});
  for(const source of batches){
    const cells=new Map(),data=source.instanceMatrix.array;
    for(let i=0;i<source.count;i++){
      const key=Math.floor(data[i*16+12]/96);
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(i);
    }
    if(cells.size<2)continue;
    for(const indices of cells.values()){
      const mesh=new T.InstancedMesh(source.geometry,source.material,indices.length);
      mesh.name=source.name;mesh.userData=source.userData;
      mesh.position.copy(source.position);mesh.quaternion.copy(source.quaternion);mesh.scale.copy(source.scale);
      mesh.castShadow=source.castShadow;mesh.receiveShadow=source.receiveShadow;
      const matrix=new T.Matrix4(),color=new T.Color();
      indices.forEach((index,i)=>{
        source.getMatrixAt(index,matrix);mesh.setMatrixAt(i,matrix);
        if(source.instanceColor){source.getColorAt(index,color);mesh.setColorAt(i,color);}
      });
      mesh.computeBoundingSphere();
      source.parent.add(mesh);
    }
    source.removeFromParent();source.dispose();
  }
}
function loadSigns(scene,group){
  // Reuse the original atlas painter and UVs, including custom shop artwork.
  // Only the sign faces enter the scene. The tile already has the walls.
  const source=addCampusCommerce(new T.Group(),group,{signsOnly:true});
  const signs=new T.Group();
  for(const mesh of [...source.root.children]){
    if(mesh.name==='校园周边店铺 · 实名门头')signs.add(mesh);
  }
  scene.add(signs);
  // Unmounted geometry has never been sent to the GPU. Let it be collected.
  return signs;
}
function releaseSigns(signs){
  signs.removeFromParent();
  const materials=new Set();
  for(const mesh of signs.children){
    mesh.geometry.dispose();
    materials.add(mesh.material);
  }
  for(const material of materials){material.map.dispose();material.dispose();}
}
export function nearbyScenes(scene,ground){
  const schools=campuses.map(([site,create])=>({distance:bounds(site.boundary),create}));
  const streets=[...shops].map(([key,group])=>({group,
    points:group.concat(campusCommerceInfill.filter(p=>p.school===key))}));
  const west=new T.Group();
  const cityDistance=bounds(mapData.wall),parkDistance=bounds(yingxunParkBoundary);
  const courtyards=landmarkRecords.filter(r=>r.id!=='wall'&&r.id!=='tower')
    .map(r=>({id:r.id,distance:bounds(r.ring)}));
  // The gate uses two local light pools. The hotel has illuminated lobby
  // textures behind glass. Neither can be baked as a single emissive colour.
  const frontages=[
    {distance:bounds(guanyunGateApron),margin:65,create:addGuanyunFactoryGate},
    {distance:bounds([...northGateHotelSite.ring,...northGateHotelSite.apron]),margin:32,create:addNorthGateHotel}
  ];
  let night=false,heritage,stationRoof,highSpeedFront,park,island;
  function installScene(create){
    // Some builders add an empty root first. Publish the finished subtree
    // so seasonal materials are ready before the very first render.
    const staged=new T.Group(),model=create(staged);
    scene.add(...staged.children);
    return model;
  }
  function loadHeritage(id){
    if(!heritage){
      heritage=createLandmarkManager(scene);
      heritage.setNight(night);
    }
    return heritage.load(id).object;
  }
  let courtyardsReady=false;
  function updateHeritage(x,z,range,camera,reach){
    const inside=cityDistance(x,z)<range+45;
    for(const id of ['wall','tower']){
      if(inside)loadHeritage(id).visible=true;
      else if(heritage?.entries.has(id))heritage.entries.get(id).object.visible=false;
    }
    // The ground-triangle exporter discards vertical lanterns and window faces.
    // Restore the original models, including both temples outside the city.
    // Build the closest missing courtyard first, at most one per frame.
    // During boarding, prepare flight-range lamps behind the street fog.
    // Visible courtyards still take priority, including after a teleport.
    let next,closest=reach+100,missing=0;
    for(const site of courtyards){
      const d=site.distance(x,z),entry=heritage?.entries.get(site.id);
      if(entry){
        if(d>reach+300)heritage.unload(site.id);
        else entry.object.visible=d<range+100;
      }else if(d<reach+100){
        missing++;
        if(d<closest){next=site.id;closest=d;}
      }
    }
    if(next)loadHeritage(next).visible=closest<range+100;
    courtyardsReady=missing<=1;
    if(camera)heritage?.update(camera);
  }
  function lightFront(){
    highSpeedFront.facade.setNight(night);
    setWindowNight(highSpeedFront.root,night);
  }
  function lightSchool(model){
    model.setNight(night);
    setWindowNight(model.root,night);
  }
  function lightSigns(signs){
    for(const mesh of signs.children)mesh.material.emissiveIntensity=night?.65:0;
  }
  function setNight(value){
    if(night===value)return;
    night=value;
    lastX=Infinity;
    heritage?.setNight(value);
    park?.setNight(value);
    island?.setNight(value);
    for(const {root} of frontages)if(root)setWindowNight(root,value);
    if(stationRoof)setWindowNight(stationRoof,value);
    if(highSpeedFront)lightFront();
    for(const site of schools)if(site.model)lightSchool(site.model);
    for(const street of streets)if(street.signs)lightSigns(street.signs);
  }
  let westernRoad=false,current,lastX=Infinity,lastZ=Infinity,lastRange;
  function update(position,now,range,camera,reach=range){
    const {x,z}=position;
    // The parked camera at export time would freeze the west grove at its
    // far LOD and omit the switched-off fountain lights. Use the original
    // camera-dependent tree batches and the original nozzle controller.
    const nearPark=parkDistance(x,z)<range+32;
    if(nearPark&&!park){
      park=installScene(addYingxunGreenery);
      park.setNight(night);
    }
    if(park){
      park.visible=nearPark;
      if(nearPark)park.update(camera??{position:{x,y:position.y??2,z}},now);
    }
    // The roundabout's radial lamp falloff uses the original circular UVs.
    // Keep it with its planting beds and mast, even on a first visit at night.
    const [cx,cz]=shunchengIsland.center;
    const nearIsland=Math.hypot(x-cx,z-cz)<range+shunchengIsland.asphalt+12;
    if(nearIsland&&!island){
      island=installScene(addShunchengIsland);
      island.setNight(night);
    }
    if(island)island.root.visible=nearIsland;
    for(const site of frontages){
      const visible=site.distance(x,z)<range+site.margin;
      if(visible&&!site.root){
        site.root=installScene(site.create);
        setWindowNight(site.root,night);
      }
      if(site.root)site.root.visible=visible;
    }
    // Preserve all three separate characters instead of exporting the first
    // canvas draw as a single rectangular shop sign.
    const stationVisible=Math.hypot(x-railStation.x,z-railStation.z)<range+32;
    if(stationVisible&&!stationRoof){
      stationRoof=createRailStationRoof();
      stationRoof.position.set(railStation.x,westGroundHeight(railStation.x,railStation.z),railStation.z);
      stationRoof.rotation.y=railStation.angle;scene.add(stationRoof);setWindowNight(stationRoof,night);
    }
    if(stationRoof)stationRoof.visible=stationVisible;
    // Keep the actual lettering, planting texture and lamp geometry. The
    // preview draws the original forecourt without rebuilding city collisions.
    const nearFront=Math.hypot(x-stationSite.center[0],z-stationSite.center[1])<range+110;
    if(nearFront&&!highSpeedFront){
      const root=new T.Group(),facade=addStationFacade(root,stationWorld,stationSite.angle);
      addGuchengStationForecourt(root,[]);
      highSpeedFront={root,facade};scene.add(root);lightFront();
    }
    if(highSpeedFront)highSpeedFront.root.visible=nearFront;
    updateHeritage(x,z,range,camera,reach);
    current=null;
    for(const site of schools){
      const d=site.distance(x,z);
      if(d>range+300&&site.model){
        site.model.dispose();site.model=site.floor=null;
      }
      if(d<range+100&&!site.model){
        site.model=installScene(site.create);
        if(night)lightSchool(site.model);
        site.floor=createPavementSampler(site.model.root,ground);
      }
      if(!site.model)continue;
      site.model.root.visible=d<range+100;
      if(d<20)current=site;
      if(camera&&site.model.root.visible)site.model.update(camera,now);
    }
    const nearWest=x> -2160-range&&x< -1000+range&&z> -110-range&&z<460+range;
    if(nearWest&&!westernRoad){
      addWestRoadSurface(west);groupTreesByBlock(addWestGreenery(west));
      scene.add(west);westernRoad=true;
    }
    west.visible=nearWest;
    if(lastRange===range&&Math.hypot(x-lastX,z-lastZ)<4)return;
    lastX=x;lastZ=z;lastRange=range;
    for(const street of streets){
      // At night load the original illuminated sign atlas before the
      // street enters the fog range. Keep the daytime label budget.
      const reach=night?range+(street.signs?240:100):street.signs?300:115;
      const close=street.points.some(p=>(x-p.x)**2+(z-p.z)**2<reach**2);
      if(close&&!street.signs){
        street.signs=loadSigns(scene,street.group);
        lightSigns(street.signs);
      }
      else if(!close&&street.signs){releaseSigns(street.signs);street.signs=null;}
      if(street.signs)for(const mesh of street.signs.children){
        const {center,radius}=mesh.geometry.boundingSphere;
        mesh.visible=night||Math.hypot(x-center.x,z-center.z)<radius+115;
      }
    }
  }
  const floorAt=(x,z)=>current&&current.distance(x,z)<12?current.floor:null;
  const pavement=(x,z,y)=>floorAt(x,z)?.(x,z,y)??ground(x,z);
  for(const key of ['blocked','stepHeight'])pavement[key]=(x,z,y)=>floorAt(x,z)?.[key](x,z,y);
  // Native scenes bypass the tile meshes. Reuse school floor probes and
  // release each other local surface cache along with its original model.
  const probes=new WeakMap();
  pavement.blocksStep=(start,x,z,y)=>{
    const hit=root=>{
      if(!root?.visible)return false;
      if(!probes.has(root))probes.set(root,createPavementSampler(root,ground));
      return probes.get(root).blocksStep(start,x,z,y);
    };
    if(floorAt(x,z)?.blocksStep(start,x,z,y))return true;
    for(const site of frontages)if(site.distance(x,z)<site.margin&&hit(site.root))return true;
    if(parkDistance(x,z)<32&&hit(park))return true;
    if(island&&Math.hypot(x-shunchengIsland.center[0],z-shunchengIsland.center[1])<shunchengIsland.asphalt+12&&hit(island.root))return true;
    if(highSpeedFront&&Math.hypot(x-stationSite.center[0],z-stationSite.center[1])<160&&hit(highSpeedFront.root))return true;
    if(heritage){
      if(cityDistance(x,z)<45&&(hit(heritage.entries.get('wall')?.object)||hit(heritage.entries.get('tower')?.object)))return true;
      for(const site of courtyards)if(site.distance(x,z)<24&&hit(heritage.entries.get(site.id)?.object))return true;
    }
    return false;
  };
  pavement.occluded=(x,y,z)=>floorAt(x,z)?.occluded(x,y,z);
  pavement.support=(x,z,y)=>floorAt(x,z)?.support(x,z,y);
  pavement.supportEdges=(x,z,y)=>floorAt(x,z)?.carEdges(x,z,y);
  return {update,pavement,setNight,get courtyardsReady(){return courtyardsReady;},get mastLights(){
    const sources=highSpeedFront?.root.visible?[...highSpeedFront.facade.mastLights]:[];
    for(const {model} of schools)if(model?.root.visible&&model.streetLights?.length)sources.push(...model.streetLights);
    return sources;
  }};
}
