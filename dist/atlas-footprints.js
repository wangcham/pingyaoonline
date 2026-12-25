import * as T from 'three';
import {atlasFootprintRows} from './atlas-footprints-data.js';
import {westGroundHeight} from './west-terrain.js';
import {geographicToLocal} from './landmarks/coordinates.js';

// © OpenStreetMap contributors, ODbL. The OSM footprint and its separate
// GBA estimated height are attributed independently of the ours2 layer.
export const yuhuangTempleBuilding=['玉皇庙',3.6790504455566406,
  [[112.1380268,37.2180377],[112.1383595,37.21808],[112.1384019,37.2177643],[112.1380763,37.2177277]].map(p=>geographicToLocal(p)),
  {id:'osm-way-1305155978',name:'玉皇庙',buildingType:'place_of_worship',
    footprintSource:'https://www.openstreetmap.org/way/1305155978',footprintLicense:'ODbL',footprintEstimated:false,
    heightSource:'GBA.LoD1',heightLicense:'CC BY-NC 4.0',heightSourceUrl:'https://doi.org/10.14459/2025mp1782307',estimated:true}];

export const atlasSource={
  dataset:'GlobalBuildingAtlas GBA.Polygon / GBA.LoD1',
  authors:'Xiao Xiang Zhu, Sining Chen, Fahong Zhang, Yilei Shi, Yuanyuan Wang (2025)',
  doi:'https://doi.org/10.14459/2025mp1782307',
  distribution:'https://source.coop/tge-labs/globalbuildingatlas-lod1',
  tile:'e110_n40_e115_n35.parquet', source:'ours2',
  license:'CC BY-NC 4.0',licenseUrl:'https://creativecommons.org/licenses/by-nc/4.0/',
  note:'仅使用研究团队从卫星影像提取的多边形及其遥感估测高度。模型按本地米制投影构建，平屋顶表示 LoD1 体量。'
};

function unpackAtlasRing(flat){
  const points=[];
  for(let i=0;i<flat.length;i+=2)points.push(new T.Vector2(flat[i]/10,flat[i+1]/10));
  return points;
}

export const atlasReviewStops=[
  {name:'东城外缘 · 遥感建筑轮廓',eye:[2860,92,820],target:[2710,4,605]},
  {name:'西南街坊 · 遥感建筑轮廓',eye:[-3540,100,2830],target:[-3720,5,2660]},
  {name:'古城站南侧 · 遥感建筑轮廓',eye:[-2600,100,6215],target:[-2740,5,6385]}
].map(p=>({...p,address:'GlobalBuildingAtlas · 卫星识别轮廓与估测高度，屋顶为简化体量。',keywords:'街道验收 建筑轮廓 遥感'}));
atlasReviewStops.push({name:'玉皇庙 · 建筑轮廓',eye:[-3800,24,-1490],target:[-3838,2,-1548],
  address:'里村玉皇庙 · 三处屋面和院地按两套俯视影像定位。原地块遥感估高 3.68 米，单体高度和立面待测。',keywords:'街道验收 建筑轮廓 里村 玉皇庙'});

// One indexed mesh per spatial tile. Concave roofs and courtyards use the
// original polygon rings; there is no rectangular proxy or individual draw.
// Source identifiers can repeat. Pin each reviewed contour to both its
// local row and its remote id, and keep the original selection unchanged.
// Exclude the small returns on paths, bare ground and field margins where
// independent overhead imagery does not corroborate the inferred roof.
const reviewedGaps=new Map([[528,'7438'],[4619,'10457'],[6361,'17072'],[6639,'19924']]);
export function addReviewedGaps(scene){
  return drawFootprints(scene,(index,id,visible)=>!visible&&reviewedGaps.get(index)===id,'遥感补建 · 2026-12-24');
}
export function addAtlasFootprints(scene,replacedSourceIds=new Set()){
  return drawFootprints(scene,(_,id,visible)=>visible&&!replacedSourceIds.has(id),'全城遥感建筑轮廓');
}
function drawFootprints(scene,include,name){
  const root=new T.Group(),tiles=new Map(),records=[];
  const wallColor=new T.Color(),roofColor=new T.Color();
  const walls=['#b7ad9e','#bdb7aa','#c3baac','#aea99b'];
  const roofs=['#8a8981','#959288','#94928b','#8a8c85'];
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.94});
  function vertex(tile,x,y,z,nx,ny,nz,color){
    tile.positions.push(x,y,z);tile.normals.push(nx,ny,nz);tile.colors.push(color.r,color.g,color.b);
  }
  for(const [index,[sourceId,heightDm,visible,packed]] of atlasFootprintRows.entries()){
    if(!include(index,sourceId,visible))continue;
    // The outer boundary is CCW in XZ; holes run in the opposite direction.
    const contours=packed.map((flat,i)=>{
      const ring=unpackAtlasRing(flat);
      if(T.ShapeUtils.isClockWise(ring)===(i===0))ring.reverse();
      return ring;
    });
    const [outer,...inner]=contours,triangles=T.ShapeUtils.triangulateShape(outer,inner);
    const xs=outer.map(p=>p.x),zs=outer.map(p=>p.y);
    const x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2;
    const base=Math.max(...outer.map(p=>westGroundHeight(p.x,p.y))),height=heightDm/10,top=base+height;
    const key=Math.floor(x/800)+','+Math.floor(z/800);
    if(!tiles.has(key))tiles.set(key,{positions:[],normals:[],colors:[],indices:[]});
    const tile=tiles.get(key),first=tile.positions.length/3;
    wallColor.set(walls[index%walls.length]);roofColor.set(roofs[index%roofs.length]);
    for(const ring of contours)for(const p of ring)vertex(tile,p.x,top,p.y,0,1,0,roofColor);
    for(const [a,b,c] of triangles)tile.indices.push(first+a,first+c,first+b);
    for(const ring of contours)for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length],dx=b.x-a.x,dz=b.y-a.y,len=Math.hypot(dx,dz);
      if(len===0)continue;
      const start=tile.positions.length/3,nx=dz/len,nz=-dx/len;
      vertex(tile,a.x,westGroundHeight(a.x,a.y)-.05,a.y,nx,0,nz,wallColor);
      vertex(tile,a.x,top,a.y,nx,0,nz,wallColor);
      vertex(tile,b.x,top,b.y,nx,0,nz,wallColor);
      vertex(tile,b.x,westGroundHeight(b.x,b.y)-.05,b.y,nx,0,nz,wallColor);
      tile.indices.push(start,start+1,start+2,start,start+2,start+3);
    }
    records.push({id:'atlas-'+index,sourceId,name:'遥感建筑轮廓',x,z,w:Math.max(...xs)-Math.min(...xs),d:Math.max(...zs)-Math.min(...zs),ring:outer.map(p=>[p.x,p.y]),holes:inner.map(r=>r.map(p=>[p.x,p.y])),height,
      estimated:true,footprintEstimated:true,footprintSource:atlasSource.doi,heightSource:'GBA.LoD1',buildingType:'unknown'});
  }
  for(const [key,tile] of tiles){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(tile.positions,3));
    geometry.setAttribute('normal',new T.Float32BufferAttribute(tile.normals,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(tile.colors,3));
    geometry.setIndex(tile.indices);geometry.computeBoundingBox();geometry.computeBoundingSphere();
    const mesh=new T.Mesh(geometry,material);mesh.name='卫星建筑分块 '+key;
    mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
  }
  root.name=name;root.userData={heightRecords:records,survey:atlasSource};scene.add(root);
  return root;
}
