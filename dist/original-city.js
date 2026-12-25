import * as T from 'three';
import {buildCity} from './model.js';
import {addCommunityCourts} from './community-courts.js';
import {createLandmarkManager} from './landmarks/LandmarkManager.js';
import {createStaticTreeLOD} from './vegetation.js';
import {createOpenLand} from './open-land.js';
import {streetRange,flightRange} from './tile-grid.js';
import {createDaySky,sceneClock} from './sky.js';
import {collectBuildingRecords} from './building-heights.js';
import {clearanceRect} from './road-clearance.js';
import {createAvatarClearance,createPavementSampler} from './street-character.js';
import {landscapeWalkingHeight} from './moat-terrain.js';
import {indexRadarBuildings} from './street-life-rules.js';

// Keep the original map separate from players and vehicles. Its geometry,
// textures and detail controllers come from the same modules as city.js.
export async function originalCity({renderer,camera,touch,onProgress}){
  const root=new T.Group();
  const city=await buildCity(root,{onProgress,fixedLighting:true});
  onProgress('正在加载街景…');
  await new Promise(resolve=>setTimeout(resolve,0));
  addCommunityCourts(root);
  const landmarks=createLandmarkManager(root);
  landmarks.loadAll();
  city.lighting?.bind(root);
  const trees=createStaticTreeLOD(root);
  const pavement=createPavementSampler(root,landscapeWalkingHeight);
  const openLand=createOpenLand(root,(x,z,size)=>pavement.invalidateRegion(x,z,size),city.lighting,flightRange);
  const buildings=collectBuildingRecords(root).map(({ring,footprint,x,z,w,d,angle=0,height,holes,holeHeights})=>{
    const outline=ring??footprint??([x,z,w,d].every(Number.isFinite)?clearanceRect(x,z,w,d,angle):null);
    return [outline,height,holes,holeHeights];
  });
  const blocked=createAvatarClearance(buildings,landscapeWalkingHeight);
  let roofs;
  const foliage=[];
  function mapFeatures(origin,scale,draw,trees){
    if(!roofs){
      roofs=indexRadarBuildings(buildings);
      for(const group of [city.arterials.root,city.guchengStation.root,city.wenjingRoadside]){
        group.traverse(mesh=>{
          if(mesh.isInstancedMesh&&mesh.userData.seasonFoliage)foliage.push(mesh);
        });
      }
    }
    for(const mesh of foliage){
      const bounds=mesh.boundingSphere;
      if(!bounds||Math.hypot(bounds.center.x-origin.x,bounds.center.z-origin.z)<=bounds.radius+114/scale)trees(mesh);
    }
    roofs(origin,scale,draw);
  }
  const clock=sceneClock(840),sky=createDaySky(),uniforms=sky.material.uniforms;
  uniforms.zenith.value.copy(clock.zenith);
  uniforms.horizon.value.copy(clock.horizon);
  uniforms.solarDirection.value.copy(clock.direction);
  uniforms.solarColor.value.copy(clock.sunColor);
  const ambient=new T.HemisphereLight('#d9ebff','#77715f',clock.ambient);
  ambient.color.lerp(clock.horizon,.28);
  const sun=new T.DirectionalLight(clock.sunColor,clock.sunIntensity);
  sun.castShadow=!touch;
  const size=Math.min(3072,renderer.capabilities.maxTextureSize);
  sun.shadow.mapSize.set(size,size);
  Object.assign(sun.shadow.camera,{left:-220,right:220,top:220,bottom:-220,near:1,far:1350});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.055;sun.shadow.bias=-.00002;sun.shadow.radius=1.8;
  root.add(sky,sun,sun.target,ambient);
  const right=new T.Vector3().crossVectors(T.Object3D.DEFAULT_UP,clock.direction).normalize();
  const up=new T.Vector3().crossVectors(clock.direction,right).normalize();
  let sx,sz,night,sunWasDark=false;
  function setClock(next){
    clock.direction.copy(next.direction);
    right.crossVectors(T.Object3D.DEFAULT_UP,clock.direction).normalize();
    up.crossVectors(clock.direction,right).normalize();
    sx=sz=undefined;
    if(night===next.night)return;
    night=next.night;
    city.setNight(night,landmarks);
  }
  function updateShadow(){
    const x=Math.round(camera.position.x/32)*32,z=Math.round(camera.position.z/32)*32;
    if(x===sx&&z===sz)return;
    sx=x;sz=z;
    const target=sun.target.position.set(x,landscapeWalkingHeight(x,z),z);
    const texel=440/size;
    for(const axis of [right,up]){
      const value=target.dot(axis);
      target.addScaledVector(axis,Math.round(value/texel)*texel-value);
    }
    sun.position.copy(target).addScaledVector(clock.direction,650);
    renderer.shadowMap.needsUpdate=true;
  }
  const roads=[...city.boulevards,city.wenjingRoadside];
  const sites=[city.streetLighting,city.qixiangBlock,city.oldTownStreets,city.yingxunPark,city.moatLandscape,
    city.ringCommerce,city.campusNeighbourhood,city.campusCommerce,city.guchengStation];
  function update(position,now,range=streetRange,view,streetNow=now){
    sky.position.copy(camera.position);
    sky.scale.setScalar(camera.far/17500);
    landmarks.update(camera);
    city.school.update(camera,now);
    for(const site of city.westSites)site.update(camera,now);
    for(const site of city.southLandmarks)site.update(camera);
    if(city.regionalCity.update(camera,now,pavement.invalidateObject)){
      renderer.shadowMap.needsUpdate=true;
    }
    if(trees(camera.position))renderer.shadowMap.needsUpdate=true;
    for(const street of roads){
      if(street.updateTrees(camera.position))renderer.shadowMap.needsUpdate=true;
    }
    for(const site of sites){
      if(site.update(camera,now))renderer.shadowMap.needsUpdate=true;
    }
    city.waterfront.update(now);
    city.arterials.update(streetNow/1000);
    openLand(camera.position,night,range);
    updateShadow();
    // The climate controller has already applied daylight and lightning.
    // Preserve the first shadow texture and only redraw when it can contribute.
    if(sun.intensity===0&&sun.shadow.map)renderer.shadowMap.needsUpdate=false;
    else if(sunWasDark)renderer.shadowMap.needsUpdate=true;
    sunWasDark=sun.intensity===0;
  }
  // Finish initial placement before the player checks spawn clearance.
  onProgress('正在检查道路和建筑，准备进入街区…');
  root.updateMatrixWorld(true);
  const prepareLand=(pos,range=streetRange)=>openLand.prepare(pos,night,range);
  return {root,lighting:city.lighting,blocked,mapFeatures,pavement,ground:landscapeWalkingHeight,update,horizon:clock.horizon,sky,sun,ambient,setClock,prepareLand};
}
