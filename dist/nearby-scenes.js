import * as T from 'three';
import {addPingyaoSchool} from './pingyao-school.js';
import {pingyaoSchoolSurvey,schoolBoundary} from './pingyao-school-data.js';
import {addSecondSchool,secondSchoolSurvey} from './second-school.js';
import {addPingyaoThirdSchool} from './pingyao-third-school.js';
import {thirdSchoolSurvey} from './west-sites-data.js';
import {schoolSites} from './school-sites-data.js';
import {addSchoolSite} from './school-sites.js';
import {addWestRoadSurface} from './west-terrain.js';
import {addWestGreenery} from './west-greenery.js';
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
  const source=addCampusCommerce(new T.Group(),group);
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
  let westernRoad=false,current,lastX=Infinity,lastZ=Infinity;
  function update(position,now,range,camera){
    const {x,z}=position;
    current=null;
    for(const site of schools){
      const d=site.distance(x,z);
      if(d>range+300&&site.model){
        site.model.dispose();site.model=site.floor=null;
      }
      if(d<range+100&&!site.model){
        site.model=site.create(scene);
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
    if(Math.hypot(x-lastX,z-lastZ)<4)return;
    lastX=x;lastZ=z;
    for(const street of streets){
      const reach=street.signs?300:115;
      const close=street.points.some(p=>(x-p.x)**2+(z-p.z)**2<reach**2);
      if(close&&!street.signs)street.signs=loadSigns(scene,street.group);
      else if(!close&&street.signs){releaseSigns(street.signs);street.signs=null;}
      if(street.signs)for(const mesh of street.signs.children){
        const {center,radius}=mesh.geometry.boundingSphere;
        mesh.visible=Math.hypot(x-center.x,z-center.z)<radius+115;
      }
    }
  }
  const floorAt=(x,z)=>current&&current.distance(x,z)<12?current.floor:null;
  const pavement=(x,z,y)=>floorAt(x,z)?.(x,z,y)??ground(x,z);
  for(const key of ['blocked','stepHeight'])pavement[key]=(x,z,y)=>floorAt(x,z)?.[key](x,z,y);
  pavement.occluded=(x,y,z)=>floorAt(x,z)?.occluded(x,y,z);
  return {update,pavement};
}
