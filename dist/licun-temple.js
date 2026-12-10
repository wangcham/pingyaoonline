import * as T from 'three';
import {licunOrigin,licunYaw,licunWorld} from './licun-layout.js';
import {westGroundHeight} from './west-terrain.js';
import {createTreeBatch} from './vegetation.js';

export const licunRoofs=[
  {name:'北侧横屋',u0:-18.3,u1:8.6,v0:-15.8,v1:-5.1,eave:3.4,rise:1.62,transverse:true},
  {name:'西侧纵屋',u0:-18.1,u1:-10.5,v0:-2.6,v1:10.2,eave:2.8,rise:1.05,transverse:false},
  {name:'东侧纵屋',u0:-.8,u1:8.25,v0:-2.9,v1:10.2,eave:2.8,rise:1.19,transverse:false},
];
// Roof envelopes of the adjoining yards visible in both 18-zoom mosaics.
// Their functions and street-facing openings are unknown.
export const licunVillageRoofs=[
  {name:'东邻院北屋西段',u0:22.7,u1:33.1,v0:-13.9,v1:-5.5,eave:2.92,rise:.82,transverse:true,light:true},
  {name:'东邻院北屋东段',u0:33.8,u1:51.4,v0:-13.9,v1:-4.5,eave:2.91,rise:1.18,transverse:true},
  {name:'巷南西院北屋',u0:10.2,u1:28.4,v0:29.05,v1:35.8,eave:2.95,rise:.88,transverse:true},
  {name:'巷南西院西屋',u0:10.6,u1:15.0,v0:38.6,v1:55.5,eave:2.55,rise:.56,transverse:false},
  {name:'巷南东院北屋',u0:30.2,u1:47.2,v0:29.5,v1:40.3,eave:3.06,rise:.63,transverse:true,light:true},
];

// The tile pitch and masonry course are illustrative. The source imagery
// resolves the footprints and ridge directions, but no street-level joinery.
function licunMaterial(kind,base) {
  const size=128,data=new Uint8Array(size*size*4);
  let seed=7131;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const grain=(seed/4294967296-.5)*12;
    const ridge=2*Math.PI*(x%16)/16;
    const row=Math.floor(y/8);
    let shade=grain;
    if(kind==='tile')shade+=11*Math.cos(ridge)+4*Math.cos(2*ridge)-((y+((x>>4)%2)*8)%32<2?13:0);
    if(kind==='wall')shade+=((x+16*(row%2))%32<2||y%8===0)?-14:2*Math.cos(row*3+x*.04);
    if(kind==='earth')shade+=1.4*Math.sin(x*Math.PI/32)*Math.cos(y*Math.PI/16);
    const i=4*(x+y*size);
    for(let k=0;k<3;k++)data[i+k]=Math.max(0,Math.min(255,base[k]+shade));
    data[i+3]=255;
  }
  const map=new T.DataTexture(data,size,size,T.RGBAFormat);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipMapLinearFilter;
  map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;
  return new T.MeshStandardMaterial({map,roughness:.95,side:T.DoubleSide});
}

// The eight roofs and wall shells use the same few finishes. Bake each
// material into one local mesh while keeping collision footprints per house.
function batchLicunBuildings(root) {
  const groups=[...root.children],batches=new Map();
  for(const hall of groups){
    hall.updateMatrix();
    for(const part of hall.children){
      const material=part.material;
      if(!batches.has(material))batches.set(material,{positions:[],normals:[],uv:[]});
      const batch=batches.get(material);
      part.updateMatrix();
      const matrix=new T.Matrix4().multiplyMatrices(hall.matrix,part.matrix);
      const g=part.geometry.toNonIndexed().applyMatrix4(matrix);
      batch.positions.push(...g.attributes.position.array);
      batch.normals.push(...g.attributes.normal.array);
      batch.uv.push(...g.attributes.uv.array);
      part.geometry.dispose();g.dispose();
    }
    root.remove(hall);
  }
  for(const [material,{positions,normals,uv}] of batches){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const mesh=new T.Mesh(g,material);mesh.name='里村院落屋面与外墙';
    mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
  }
}

export function addLicunTemple(scene) {
  const root=new T.Group();
  root.name='里村玉皇庙';
  root.rotation.y=licunYaw;
  root.position.set(licunOrigin[0],westGroundHeight(...licunOrigin),licunOrigin[1]);
  const records=[],roofMaterial=licunMaterial('tile',[103,105,100]);
  const paleRoof=licunMaterial('earth',[184,177,158]);
  const wallMaterial=licunMaterial('wall',[156,151,139]);
  const ridgeMaterial=new T.MeshStandardMaterial({color:'#666861',roughness:.95});
  const geom=(points,texCoords,indices)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
    g.setAttribute('uv',new T.Float32BufferAttribute(texCoords.flat(),2));
    g.setIndex(indices);g.computeVertexNormals();return g;
  };
  for(const r of [...licunRoofs,...licunVillageRoofs]) {
    const u=(r.u0+r.u1)/2,v=(r.v0+r.v1)/2;
    const length=r.transverse?r.u1-r.u0:r.v1-r.v0,depth=r.transverse?r.v1-r.v0:r.u1-r.u0;
    const hall=new T.Group();hall.name=r.name;hall.position.set(u,0,v);
    hall.rotation.y=r.transverse?0:Math.PI/2;root.add(hall);
    const x=length/2,z=depth/2,e=r.eave,h=e+r.rise;
    const span=Math.hypot(z,r.rise);
    // Separate slope vertices allow the ridge to break the lighting normals.
    const slopes=[],uv=[],faces=[];
    for(const side of [-1,1]) {
      const i=slopes.length;
      slopes.push([-x,e,side*z],[x,e,side*z],[x,h,0],[-x,h,0]);
      uv.push([0,0],[length/1.6,0],[length/1.6,span/1.6],[0,span/1.6]);
      faces.push(...(side===1?[i,i+1,i+2,i,i+2,i+3]:[i,i+2,i+1,i,i+3,i+2]));
    }
    const roof=new T.Mesh(geom(slopes,uv,faces),r.light?paleRoof:roofMaterial);
    roof.name='双坡瓦面';roof.castShadow=roof.receiveShadow=true;hall.add(roof);
    const bx=x-.33,bz=z-.42,tip=e+r.rise*.42/z-.10;
    const body=new T.BoxGeometry(2*bx,tip,2*bz);
    // BoxGeometry assigns four UV vertices to each of its six faces.
    const coords=body.attributes.uv;
    for(let i=0;i<coords.count;i++){
      const face=Math.floor(i/4);
      coords.setXY(i,coords.getX(i)*(face<2?2*bz:2*bx)/1.6,
        coords.getY(i)*(face===2||face===3?2*bz:tip)/1.6);
    }
    const walls=new T.Mesh(body,wallMaterial);walls.name='外墙';walls.position.y=tip/2;
    walls.castShadow=walls.receiveShadow=true;hall.add(walls);
    for(const s of [-1,1]){
      const gable=new T.Mesh(geom([[s*bx,tip,-bz],[s*bx,h-.09,0],[s*bx,tip,bz]],
        [[0,0],[bz/1.6,(h-.09-tip)/1.6],[2*bz/1.6,0]],s>0?[0,1,2]:[0,2,1]),wallMaterial);
      gable.castShadow=gable.receiveShadow=true;hall.add(gable);
    }
    const crest=new T.Mesh(new T.CylinderGeometry(.11,.11,length,8),ridgeMaterial);
    crest.name='屋脊';crest.rotation.z=Math.PI/2;crest.position.y=h+.035;
    crest.castShadow=true;hall.add(crest);
    const [xw,zw]=licunWorld(u,v),us=r.transverse?bx:bz,vs=r.transverse?bz:bx;
    const footprint=[[u-us,v-vs],[u+us,v-vs],[u+us,v+vs],[u-us,v+vs]].map(p=>licunWorld(...p));
    const isTemple=licunRoofs.includes(r);
    records.push({name:(isTemple?root.name:'里村')+' · '+r.name,x:xw,z:zw,footprint,height:h+.14,
      buildingType:isTemple?'place_of_worship':'unknown',estimated:true,footprintEstimated:true,
      footprintSource:'高德及 Esri 18 级影像屋檐判读',heightSource:'层高及屋脊均为目估'});
  }
  batchLicunBuildings(root);
  function patch(name,outline,y,material) {
    const ring=outline.map(([u,v])=>[u,y,v]);
    const plane=new T.Mesh(geom(ring,ring.map(([u,,v])=>[u/2.4,v/2.4]),[0,2,1,0,3,2]),material);
    plane.name=name;plane.receiveShadow=true;root.add(plane);
  }
  const strip=(name,u0,v0,u1,v1,y,material)=>patch(name,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],y,material);
  strip('两纵屋之间的院地',-18.35,-15.8,8.55,10.7,.045,licunMaterial('earth',[155,149,134]));
  strip('南端浅色区域',-18.2,10.7,7.6,19.35,.047,licunMaterial('earth',[183,178,160]));
  strip('东侧植被地块',8.7,-14.4,20.4,19.7,.042,licunMaterial('earth',[112,125,89]));
  const yard=licunMaterial('earth',[165,151,129]),leaves=licunMaterial('earth',[113,127,91]);
  strip('东邻院地',21.5,-14.0,51.5,19.1,.041,yard);
  strip('巷南两院院地',10.35,29.0,47.3,57.2,.041,yard);
  strip('庙北林带',-16.8,-56.5,43.4,-33.2,.042,leaves);
  strip('路口南侧植被',-17.4,31,2.7,56.4,.041,leaves);
  const shoulder=licunMaterial('earth',[163,157,140]);
  strip('干线路肩',-34.9,-64,-17.9,74,.037,shoulder);
  strip('东西向巷口路缘',-26,19.4,51,28.55,.039,shoulder);
  strip('南北向支巷路缘',2.7,23.2,10.2,58,.038,shoulder);
  // The 17-zoom image shows the western field boundary and the southern
  // yard. The 18-zoom images resolve the field strips and roadside tree belt.
  const fieldTones=[[114,130,84],[126,138,90],[119,133,83],[131,143,94]];
  const fieldEdges=[[-72,-69.5],[-32.6,-35.5],[-13.8,-16.6],[12.8,10.1],[80.4,77.4]];
  for(let i=0;i<fieldTones.length;i++){
    const [an,bn]=fieldEdges[i],[as,bs]=fieldEdges[i+1];
    patch('呼北线路西田地',[[-179,an],[-48.3,bn],[-48.3,bs],[-179,as]],.038,licunMaterial('earth',fieldTones[i]));
  }
  strip('路西树带北段',-48.3,-68,-31.5,49.3,.040,leaves);
  strip('路西树带南段',-48.3,55.5,-31.6,77.3,.040,leaves);
  // Crown centres approximate groups of vegetation. World coordinates keep
  // the season system's tree data in the same space as other districts.
  const trees=createTreeBatch(scene,{leafDensity:12,ground:westGroundHeight});
  const crowns=[[-15,-42,5.3],[-6,-45,5.8],[2,-43,6.8],[12,-46,6.3],[20,-48,5.3],
    [28,-43,5.6],[37,-45,6.5],[-14,35.3,4.6],[-12.6,46.8,5.2],[-3.4,38,4.1],
    [-39,-62,6.9],[-36.9,-53.5,6.4],[-42,-48,7.7],[-36.5,-42,5.9],[-39,-33,7.6],
    [-37.2,-23,6.7],[-41.6,-17,7.3],[-36.7,-9.4,6.6],[-39,-1.5,8],[-36.4,9,7.2],
    [-41.8,16.4,6.5],[-37,24.7,7.5],[-39.3,33.4,6.8],[-36.8,43.0,7.3],[-42.4,46.8,5.8],
    [-41.3,60.3,6.6],[-36.5,66.9,7.4],[-39.2,72.8,6.3]];
  for(const [u,v,height] of crowns){
    const [x,z]=licunWorld(u,v);trees.tree({x,z,height,crown:height*.87,base:0});
  }
  trees.finish().name='里村路口与庙北林带';
  root.userData.heightRecords=records;scene.add(root);return root;
}
