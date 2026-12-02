import * as T from 'three';
import {campusCommerceShops,campusCommerceInfill} from './campus-commerce-data.js';
import {createUrbanBatch} from './urban-batch.js';
import {createCommerceMaterials} from './local-commerce-materials.js';
import {stableDetailVisibility} from './render-stability.js';

export const campusCommerceStops=campusCommerceShops.map(p=>({id:'campus-shop-'+p.id,name:p.name,keywords:`${p.schoolName} 校门 对面 附近 店铺 商铺 ${p.shortName} ${p.road}`,address:`${p.address} · 门面位置与外观含近似`,eye:[p.x+Math.sin(p.angle)*14,3,p.z+Math.cos(p.angle)*14],target:[p.x,2.2,p.z]}));
// Both the generic retail layer and progressive courtyard details use these
// reservations. Retain the existing Jinglin / Gutao hand-authored storefronts.
export function campusCommerceFaceReserved(p){return [...campusCommerceShops,...campusCommerceInfill].some(q=>Math.hypot(p.x-q.x,p.z-q.z)<(p.w+q.w)/2+1.4);}

export function addCampusCommerce(scene,named=campusCommerceShops){
 const infill=campusCommerceInfill.filter(p=>named.some(q=>q.school===p.school)),shops=[...named,...infill];
 const root=new T.Group();root.name='校园周边实名商铺';scene.add(root);
 const solid=createUrbanBatch(root,{chunkSize:120}),skin=createCommerceMaterials(root,{chunkSize:120}),labels=new Map(),atlases=[],signMaterials=[],heightRecords=[],details=[];
 // Shared atlases retain readable Chinese names without 100 canvas textures.
 for(let start=0;start<shops.length;start+=32){
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=2048;const ctx=canvas.getContext('2d');
  shops.slice(start,start+32).forEach((p,j)=>{
   const x=j%2*1024,y=Math.floor(j/2)*128;
   ctx.fillStyle=p.tone;ctx.fillRect(x,y,1024,128);ctx.strokeStyle=p.ink;ctx.lineWidth=2;ctx.strokeRect(x+12,y+8,1000,112);
   ctx.fillStyle=p.ink;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`bold ${p.shortName.length>12?56:68}px "PingFang SC","Microsoft YaHei",sans-serif`;ctx.fillText(p.shortName,x+512,y+49,972);
   ctx.font='20px "PingFang SC",sans-serif';ctx.fillText(p.subtitle,x+512,y+103,960);
  });
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;atlases.push(texture);
  signMaterials.push(new T.MeshStandardMaterial({map:texture,emissiveMap:texture,emissive:'#ffe4b9',emissiveIntensity:0,roughness:.72}));
 }
 for(const [index,p] of shops.entries()){
  const c=Math.cos(p.angle),s=Math.sin(p.angle),at=(u,y,v)=>[p.x+u*c+v*s,p.base+y,p.z-u*s+v*c];
  const box=(color,u,y,v,w,h,d)=>solid.box(color,...at(u,y,v),w,h,d,p.angle),tex=(kind,color,u,y,v,w,h,d)=>skin.box(kind,color,...at(u,y,v),w,h,d,p.angle),round=(color,u,y,v,w,h,d)=>solid.part('stem',color,...at(u,y,v),w,h,d,p.angle),ball=(color,u,y,v,w,h,d)=>solid.part('globe',color,...at(u,y,v),w,h,d,p.angle);
  const w=p.w,frame=p.school==='experimental'?'#87744f':'#bab8aa',front=.39,door=w*.29,dw=Math.min(1.35,w*.25),display=-w*.19,displayW=w*.46;
  if(p.newBuilding){
   const d=p.depth,levels=p.levels,h=3.8+(levels-1)*3.05,wall=p.school==='pingyao'?['#caa17e','#c0b7a4','#b4826f'][index%3]:p.school==='experimental'?'#b38b72':['#c5b9a4','#b5a997','#c2b8aa'][index%3];
   tex('plaster',wall,0,h/2,-d/2,w,h,d);box('#8b8778',0,.14,-d/2,w,.28,d);
   tex('roof','#899085',0,h+.06,-d/2,w,.12,d);
   for(const v of [-.08,-d+.08])box('#d0c8b7',0,h+.28,v,w,.42,.16);
   for(const side of [-1,1])box('#b9b09d',side*(w/2-.08),h+.28,-d/2,.16,.42,d);
   for(let level=1;level<levels;level++){
    const y=3.8+(level-1)*3.05+1.46;box('#ddd3bc',0,y-1.38,.04,w,.19,.18);
    for(const u of [-w*.28,0,w*.28]){
     box('#e0ddcc',u,y,.08,w*.225,1.62,.17);tex('glass','#607b80',u,y,.18,w*.20,1.43,.055);
     box('#c9cebf',u,y,.23,.045,1.43,.055);box('#c9cebf',u,y+.26,.23,w*.20,.04,.055);box('#a09f8f',u,y-.85,.19,w*.25,.09,.35);
     // Back windows keep aerial and reverse views complete.
     box('#d5cebc',u,y,-d-.055,w*.22,1.6,.13);tex('glass','#637777',u,y,-d-.13,w*.19,1.4,.045);
    }
    if(level===1){box('#c6c6b8',-w*.34,y-1.02,.39,.82,.49,.5);round('#717b79',-w*.34,y-1.02,.665,.32,.04,.32);for(let j=0;j<4;j++)box('#8c9286',-w*.34+.28,y-1.19+j*.1,.66,.17,.025,.035);}
   }
   const center=at(0,0,-d/2);heightRecords.push({id:'campus-retail-'+p.id,name:p.name+' · 沿街铺房',x:center[0],z:center[2],w,d,angle:p.angle,ring:p.ring,base:p.base,height:h,floors:levels,levels,buildingType:'commercial',estimated:true,footprintEstimated:true,heightSource:'photo-context-approximation',confidence:.25});
   box('#747b72',w*.46,h/2,.15,.07,h,.08);box('#7d8476',w*.46,.2,.24,.14,.18,.25);
  }
  // A complete facade sits in front of the existing shell. Reserved apron is
  // 1.25–1.4 m deep; every fixture stays inside it and away from the clear door.
  tex(p.school==='experimental'?'brick':'stone','#bbb5a5',0,1.9,.12,w,3.8,.23);
  box('#d3cbb9',0,.10,.48,w,.16,.86);tex('paving','#c7c1ad',0,.035,.78,w,.045,1.15);
  box('#353e3a',display,1.43,.27,displayW+.14,2.39,.2);tex('glass','#596f70',display,1.43,front,displayW,2.25,.045);
  box('#45473e',door,1.39,.28,dw+.22,2.57,.2);tex('glass','#718381',door,1.39,.40,dw,2.36,.05);
  for(const u of [door-dw/2,door,door+dw/2])box(frame,u,1.39,.46,.05,2.45,.07);
  for(const u of [door-.12,door+.12])box('#e2d3b5',u,1.23,.53,.035,.4,.065);
  for(const y of [.27,2.60])box(frame,display,y,.45,displayW+.13,.07,.09);
  for(const u of [display-displayW/2,display+displayW/2])box(frame,u,1.43,.45,.06,2.35,.08);
  box(frame,display,2.16,.46,displayW,.05,.08);box('#e1d6bf',door,2.80,.42,dw+.2,.09,.12);
  // Door stickers and transom slats add a human scale without invented prices.
  for(const side of [-1,1])box('#8f3935',door+side*(dw/2+.09),1.35,.48,.085,1.8,.025);
  box(p.tone,door,1.81,.435,dw*.7,.14,.015);
  for(let u=-w/2+.18;u<w/2;u+=.28)box('#93998e',u,2.77,.29,.12,.21,.12);
  box('#aea38d',0,3.28,.28,w,.97,.28);box(p.tone,0,3.28,.435,w-.10,.87,.05);
  const atlas=Math.floor(index/32),j=index%32,key=atlas+':'+Math.floor(p.x/120)+':'+Math.floor(p.z/120);if(!labels.has(key))labels.set(key,{atlas,p:[],uv:[]});const label=labels.get(key);
  const pts=[at(-w/2+.08,2.87,.467),at(w/2-.08,2.87,.467),at(w/2-.08,3.69,.467),at(-w/2+.08,3.69,.467)],u=j%2/2,v=Math.floor(j/2)/16,uv=[[u,1-v-1/16],[u+.5,1-v-1/16],[u+.5,1-v],[u,1-v]];
  for(const k of [0,1,2,0,2,3]){label.p.push(...pts[k]);label.uv.push(...uv[k]);}
  box('#776e5d',0,3.79,.47,w,.1,.66);tex('lamp','#f5d8a1',0,3.73,.60,w*.76,.045,.07);
  for(const u of [-w*.37,w*.37]){box('#686b60',u,3.58,.62,.06,.29,.38);tex('lamp','#e8d7ad',u,3.52,.79,.21,.06,.14);}
  if(['food','bakery','drinks'].includes(p.role)){
   const aw=displayW+.3;box(p.tone,display,2.69,.84,aw,.08,.82);box(p.tone,display,2.55,1.22,aw,.23,.06);
   for(let u=display-aw/2+.15;u<display+aw/2;u+=.36)box('#d8c9ae',u,2.735,.84,.11,.013,.80);
  }
  // All goods are shallow window displays. The scene makes no claim about
  // exact inventories or a surveyed, enterable restaurant interior.
  const shelf=(y)=>{box('#927e59',display,y,.61,displayW*.94,.06,.34);};
  let goods=0;
  if(['stationery','grocer','specialty','print','context'].includes(p.role)){
   for(let row=0;row<3;row++){
    const y=.61+row*.47;shelf(y);
    for(let j=0;j<8;j++){
     const u=display+(j-3.5)*displayW/9,tint=['#c69350','#68948a','#b46d67','#c4bd7d','#8b91a8'][j%5];
     if(p.role==='specialty'){round('#795437',u,y+.21,.64,.13,.34,.13);round('#d0bc82',u,y+.41,.64,.065,.08,.065);box('#dbcfa6',u,y+.24,.72,.11,.14,.015);}
     else if(p.role==='stationery'||p.role==='print'){box(tint,u,y+.19,.64,displayW/12,.33,.20);box('#e6ddc5',u,y+.19,.755,displayW/18,.02,.015);}
     else{box(tint,u,y+.17,.66,displayW/12,.27,.21);box('#e5d7b6',u,y+.18,.775,displayW/17,.11,.012);}
     goods++;
    }
   }
   if(p.role==='print'){box('#535d5d',display,.42,.95,.85,.64,.38);box('#d1cfc2',display,.76,.95,.89,.07,.42);box('#ded9c9',display,.82,.92,.55,.05,.29);}
  }else if(p.role==='optics'){
   for(let row=0;row<3;row++){const y=.71+row*.42;shelf(y);for(let j=0;j<4;j++){const u=display+(j-1.5)*displayW/4.6;for(const side of [-1,1]){box('#d2bf82',u+side*.073,y+.14,.66,.12,.065,.035);tex('glass','#9aada6',u+side*.073,y+.14,.683,.095,.04,.01);}box('#d2bf82',u,y+.14,.69,.04,.018,.02);goods++;}}
  }else if(p.role==='drinks'){
   box('#a79a7a',display,.64,.70,displayW,.96,.53);box('#e0d9c3',display,1.16,.72,displayW+.08,.08,.58);
   box('#455954',display-displayW*.32,1.54,.61,.44,.64,.34);tex('glass','#a2b7a4',display-displayW*.32,1.61,.795,.28,.34,.02);
   for(let j=0;j<6;j++){const u=display+(j-1.5)*displayW/9;round(j%2?'#d4c8a4':'#caa67e',u,1.36,.74,.14,.29,.14);round('#e8e2ce',u,1.52,.74,.17,.025,.17);box('#8f7959',u,1.63,.74,.014,.22,.014);goods++;}
  }else{
   box('#9b876a',display,.57,.68,displayW,.84,.52);box('#dad1b7',display,1.04,.70,displayW+.06,.07,.57);
   for(let row=0;row<2;row++){const y=1.12+row*.39;shelf(y);for(let j=0;j<5;j++){const u=display+(j-2)*displayW/6;if(p.role==='bakery')ball('#cc9c57',u,y+.12,.69,.25,.15,.21);else{round('#ddd4b9',u,y+.05,.69,.31,.10,.31);ball('#ba935d',u,y+.12,.69,.20,.07,.20);}goods++;}}
   box(frame,display,1.5,.98,displayW,.035,.045);for(const u of [display-displayW/2,display+displayW/2])box(frame,u,1.32,.98,.035,.60,.045);
  }
  // Menu board is next to the window; a clear door strip remains 1.1 m wide.
  const board=-w*.43;box('#5b5849',board,.84,1.03,.48,1.14,.08);box('#323e36',board,.88,1.08,.39,.91,.02);
  for(let j=0;j<5;j++)box('#d5c7a4',board,1.17-j*.14,1.095,.26,.018,.008);
  box('#888d7e',w*.46,2.0,.31,.25,.38,.17);box('#58615b',w*.46,2.0,.41,.17,.24,.025);
  details.push({id:p.id,role:p.role,goods,doorWidth:dw,doorCenter:at(door,0,0),apron:p.apron,facadePhotoReviewed:p.facadePhotoReviewed});
 }
 for(const b of labels.values()){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.computeVertexNormals();g.computeBoundingSphere();const mesh=new T.Mesh(g,signMaterials[b.atlas]);mesh.name='校园周边店铺 · 实名门头';root.add(mesh);}
 solid.finish();const materials=skin.finish(),meshes=[];root.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingSphere();meshes.push(o);}});
 root.userData={shops:named,infill,details:details.filter(p=>!p.id.startsWith('context-')),heightRecords,people:0,estimated:true,photoReviewed:shops.filter(p=>p.facadePhotoReviewed).length};
 const center=new T.Vector3();let disposed=false;
 return {root,setNight(v){materials.setNight(v);for(const m of signMaterials)m.emissiveIntensity=v?.65:0;},update(camera){let changed=false;for(const m of meshes){const sphere=m.isInstancedMesh?m.boundingSphere:m.geometry.boundingSphere;center.copy(sphere.center).applyMatrix4(m.matrixWorld);const show=stableDetailVisibility(m.visible,camera.position.distanceTo(center)-sphere.radius,350,430);if(show!==m.visible){m.visible=show;changed=true;}}return changed;},dispose(){if(disposed)return;disposed=true;const gs=new Set(),ms=new Set(),ts=new Set(atlases);root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){ms.add(m);for(const value of Object.values(m))if(value?.isTexture)ts.add(value);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());root.removeFromParent();}};
}
