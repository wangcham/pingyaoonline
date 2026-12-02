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
   const style=p.facade?.signStyle;
   ctx.fillStyle=p.tone;ctx.fillRect(x,y,1024,128);
   if(p.facade?.signTrim){ctx.strokeStyle=p.facade.signTrim;ctx.lineWidth=9;ctx.strokeRect(x+5,y+5,1014,118);}
   if(p.facade?.secondarySign){
    for(let row=7;row<128;row+=9){ctx.fillStyle='#642d3559';ctx.fillRect(x,y+row,1024,2);}
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 82px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillStyle=p.ink;ctx.fillText(p.shortName,x+264,y+50,490);
    ctx.fillStyle=p.facade.secondaryInk;ctx.fillText(p.facade.secondarySign,x+766,y+54,490);
    ctx.font='24px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillStyle=p.ink;ctx.fillText(p.facade.signFinePrint,x+259,y+105,474);
    return;
   }
   if(style==='split'){ctx.fillStyle=p.ink;ctx.globalAlpha=.2;ctx.fillRect(x+680,y,344,128);ctx.globalAlpha=1;}
   if(style==='badge'){ctx.fillStyle=p.ink;ctx.fillRect(x+180,y+19,664,90);}
   if(!style||style==='box'||style==='lightbox'){ctx.strokeStyle=p.ink;ctx.lineWidth=style==='box'?7:2;ctx.strokeRect(x+12,y+8,1000,112);}
   ctx.fillStyle=style==='badge'?p.tone:p.ink;ctx.textAlign='center';ctx.textBaseline='middle';
   const letters=p.shortName.length,size=Math.min(84,letters>14?52:letters>10?66:84);
   ctx.font=`${style==='channel'?'700':'bold'} ${size}px "PingFang SC","Microsoft YaHei",sans-serif`;
   if(style==='channel'){ctx.shadowColor='#252b2870';ctx.shadowOffsetX=3;ctx.shadowOffsetY=4;ctx.shadowBlur=1;}
   ctx.fillText(p.shortName,x+512,y+(p.subtitle?49:68),972);
   ctx.shadowColor='transparent';ctx.shadowOffsetX=ctx.shadowOffsetY=ctx.shadowBlur=0;
   if(p.subtitle){ctx.font='20px "PingFang SC",sans-serif';ctx.fillText(p.subtitle,x+512,y+103,960);}
  });
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;atlases.push(texture);
  signMaterials.push(new T.MeshStandardMaterial({map:texture,emissiveMap:texture,emissive:'#ffe4b9',emissiveIntensity:0,roughness:.72}));
 }
 let nextNeutralTone=named.filter(p=>!p.replacedNeutralBays).length;
 for(const [index,p] of shops.entries()){
  let toneIndex=index;
  if(p.contextOnly){
   nextNeutralTone+=p.precedingMergedBays??0;
   toneIndex=nextNeutralTone++;
  }
  const c=Math.cos(p.angle),s=Math.sin(p.angle),at=(u,y,v)=>[p.x+u*c+v*s,p.base+y,p.z-u*s+v*c];
  const box=(color,u,y,v,w,h,d)=>solid.box(color,...at(u,y,v),w,h,d,p.angle),tex=(kind,color,u,y,v,w,h,d)=>skin.box(kind,color,...at(u,y,v),w,h,d,p.angle),round=(color,u,y,v,w,h,d)=>solid.part('stem',color,...at(u,y,v),w,h,d,p.angle),ball=(color,u,y,v,w,h,d)=>solid.part('globe',color,...at(u,y,v),w,h,d,p.angle);
  const f=p.facade??{},w=p.w,frame=f.frame??(p.school==='experimental'?'#87744f':'#bab8aa'),front=.39;
  const door=f.door==='center'?0:f.door==='left'?-w*.29:w*.29,dw=f.doorFraction?w*f.doorFraction:Math.min(1.5,w*.25),display=f.door==='left'?w*.19:f.door==='center'?-w*.33:-w*.19,displayW=f.door==='center'?w*.27:w*.46;
  if(p.newBuilding){
   const d=p.depth,levels=p.levels,h=3.8+(levels-1)*3.05,wall=f.upperWall??(p.school==='pingyao'?['#caa17e','#c0b7a4','#b4826f'][toneIndex%3]:p.school==='experimental'?'#b38b72':['#c5b9a4','#b5a997','#c2b8aa'][toneIndex%3]);
   tex('plaster',wall,0,h/2,-d/2,w,h,d);box('#8b8778',0,.14,-d/2,w,.28,d);
   tex('roof','#899085',0,h+.06,-d/2,w,.12,d);
   for(const v of [-.08,-d+.08])box('#d0c8b7',0,h+.28,v,w,.42,.16);
   for(const side of [-1,1])box('#b9b09d',side*(w/2-.08),h+.28,-d/2,.16,.42,d);
   for(let level=1;level<levels;level++){
    const y=3.8+(level-1)*3.05+1.46;box(f.upperWall??'#ddd3bc',0,y-1.38,.04,w,.19,.18);
    for(const u of [-w*.28,0,w*.28]){
     box(f.upperFrame??'#e0ddcc',u,y,.08,w*.225,1.62,.17);tex('glass','#607b80',u,y,.18,w*.20,1.43,.055);
     box(f.upperFrame??'#c9cebf',u,y,.23,.045,1.43,.055);box(f.upperFrame??'#c9cebf',u,y+.26,.23,w*.20,.04,.055);box(f.upperFrame??'#a09f8f',u,y-.85,.19,w*.25,.09,.35);
     // Back windows keep aerial and reverse views complete.
     box('#d5cebc',u,y,-d-.055,w*.22,1.6,.13);tex('glass','#637777',u,y,-d-.13,w*.19,1.4,.045);
    }
    if(level===1&&f.upperAC!==false){box('#c6c6b8',-w*.34,y-1.02,.39,.82,.49,.5);round('#717b79',-w*.34,y-1.02,.665,.32,.04,.32);for(let j=0;j<4;j++)box('#8c9286',-w*.34+.28,y-1.19+j*.1,.66,.17,.025,.035);}
   }
   const center=at(0,0,-d/2);heightRecords.push({id:'campus-retail-'+p.id,name:p.name+' · 沿街铺房',x:center[0],z:center[2],w,d,angle:p.angle,ring:p.ring,base:p.base,height:h,floors:levels,levels,buildingType:'commercial',estimated:true,footprintEstimated:true,heightSource:'photo-context-approximation',confidence:.25});
   box('#747b72',w*.46,h/2,.15,.07,h,.08);box('#7d8476',w*.46,.2,.24,.14,.18,.25);
  }
  // A complete facade sits in front of the existing shell. Reserved apron is
  // 1.25–1.4 m deep; every fixture stays inside it and away from the clear door.
  tex(p.school==='experimental'?'brick':'stone',f.wall??'#bbb5a5',0,1.9,.12,w,3.8,.23);
  box('#d3cbb9',0,.10,.48,w,.16,.86);tex('paving','#c7c1ad',0,.035,.78,w,.045,1.15);
  box('#353e3a',display,1.43,.27,displayW+.14,2.39,.2);tex('glass','#596f70',display,1.43,front,displayW,2.25,.045);
  box('#45473e',door,1.39,.28,dw+.22,2.57,.2);tex('glass','#718381',door,1.39,.40,dw,2.36,.05);
  if(f.door==='center'){
   box('#454b46',w*.33,1.43,.29,displayW+.12,2.39,.16);tex('glass','#6a7d7b',w*.33,1.43,.40,displayW,2.25,.045);
   for(const u of [w*.33-displayW/2,w*.33+displayW/2])box(frame,u,1.43,.46,.055,2.35,.07);
   box(frame,w*.33,2.16,.46,displayW,.05,.08);
  }
  for(const u of [door-dw/2,door,door+dw/2])box(frame,u,1.39,.46,.05,2.45,.07);
  for(const u of [door-.12,door+.12])box('#e2d3b5',u,1.23,.53,.035,.4,.065);
  for(const y of [.27,2.60])box(frame,display,y,.45,displayW+.13,.07,.09);
  for(const u of [display-displayW/2,display+displayW/2])box(frame,u,1.43,.45,.06,2.35,.08);
  box(frame,display,2.16,.46,displayW,.05,.08);box('#e1d6bf',door,2.80,.42,dw+.2,.09,.12);
  // Door stickers and transom slats add a human scale without invented prices.
  for(const side of [-1,1])box('#8f3935',door+side*(dw/2+.09),1.35,.48,.085,1.8,.025);
  box(p.tone,door,1.81,.435,dw*.7,.14,.015);
  if(f.entryScreen){
   for(let j=0;j<15;j++)box(j%2?f.entryScreen:'#666a60',door+(j-7)*dw/15,1.24,.55,dw/15-.012,2.12,.035);
   box('#a09989',door,2.36,.55,dw+.08,.075,.10);
   for(const side of [-1,1]){
    const u=door+side*w*.145;
    box('#ae454c',u,1.41,.44,.26,2.03,.05);
    for(let j=0;j<7;j++){box('#e9d0a8',u,2.17-j*.25,.476,.095,.075,.012);box('#e9d0a8',u,2.17-j*.25,.48,.035,.14,.012);}
   }
  }
  for(let u=-w/2+.18;u<w/2;u+=.28)box('#93998e',u,2.77,.29,.12,.21,.12);
  box('#aea38d',0,3.28,.28,w,.97,.28);box(p.tone,0,3.28,.435,w-.10,.87,.05);
  if(f.signStyle==='box')for(const u of [-w/2+.09,w/2-.09])box(p.tone,u,1.71,.39,.18,3.32,.44);
  if(f.signStyle==='lightbox'){box(p.tone,0,3.28,.28,w,.96,.28);for(const y of [2.83,3.73])tex('lamp',p.ink,0,y,.49,w-.06,.035,.04);}
  const atlas=Math.floor(index/32),j=index%32,key=atlas+':'+Math.floor(p.x/120)+':'+Math.floor(p.z/120);if(!labels.has(key))labels.set(key,{atlas,p:[],uv:[]});const label=labels.get(key);
  const pts=[at(-w/2+.08,2.87,.467),at(w/2-.08,2.87,.467),at(w/2-.08,3.69,.467),at(-w/2+.08,3.69,.467)],u=j%2/2,v=Math.floor(j/2)/16,uv=[[u,1-v-1/16],[u+.5,1-v-1/16],[u+.5,1-v],[u,1-v]];
  for(const k of [0,1,2,0,2,3]){label.p.push(...pts[k]);label.uv.push(...uv[k]);}
  box('#776e5d',0,3.79,.47,w,.1,.66);tex('lamp','#f5d8a1',0,3.73,.60,w*.76,.045,.07);
  for(const u of [-w*.37,w*.37]){box('#686b60',u,3.58,.62,.06,.29,.38);tex('lamp','#e8d7ad',u,3.52,.79,.21,.06,.14);}
  if(f.awning!==false&&['food','bakery','drinks'].includes(p.role)){
   const aw=displayW+.3;box(p.tone,display,2.69,.84,aw,.08,.82);box(p.tone,display,2.55,1.22,aw,.23,.06);
   for(let u=display-aw/2+.15;u<display+aw/2;u+=.36)box('#d8c9ae',u,2.735,.84,.11,.013,.80);
  }
  // All goods are shallow window displays. The scene makes no claim about
  // exact inventories or a surveyed, enterable restaurant interior.
  const shelf=(y)=>{box('#927e59',display,y,.61,displayW*.94,.06,.34);};
  let goods=0;
  if(f.windowPoster==='olive-illustration'){
   box('#a3a163',display,1.42,.49,displayW-.14,2.10,.026);
   box('#788150',display,2.35,.51,displayW-.22,.11,.012);
   ball('#737450',display-.03,1.57,.52,displayW*.66,1.2,.030);
   ball('#cdba86',display-.11,1.56,.55,displayW*.54,.92,.035);
   ball('#786147',display-.06,1.69,.57,displayW*.71,.21,.025);
   box('#8d644b',display-.14,.68,.53,displayW*.58,.12,.018);
   goods=1;
  }else if(['stationery','grocer','specialty','print','context'].includes(p.role)){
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
  }else if(p.role==='salon'){
   // Mirrors, service chair and product shelf, all shallow behind the glazing.
   box('#525854',display,1.35,.61,displayW*.78,1.35,.06);tex('glass','#b5c1b8',display,1.42,.655,displayW*.65,1.12,.025);
   box('#9d8d76',display,.73,.72,displayW,.08,.32);box('#4c4b49',display,.53,.89,.48,.24,.42);box('#4c4b49',display,.85,.80,.48,.5,.12);round('#adb1a4',display,.29,.88,.09,.39,.09);
   for(let j=0;j<4;j++)round(j%2?'#bda58c':'#8faaa1',display+(j-1.5)*.19,.9,.72,.09,.25,.09);goods=6;
  }else if(p.role==='phone'){
   box('#deded4',display,.65,.68,displayW,.95,.43);tex('glass','#a7c2c0',display,1.15,.72,displayW,.07,.45);
   for(let j=0;j<5;j++){const u=display+(j-2)*displayW/6;box('#404f52',u,1.34,.72,.15,.27,.04);box('#82aeb1',u,1.35,.747,.12,.20,.008);goods++;}
  }else if(p.role==='florist'||p.role==='fresh'){
   for(let row=0;row<2;row++)for(let j=0;j<5;j++){
    const u=display+(j-2)*displayW/6,y=.45+row*.63;box('#92764e',u,y,.72,displayW/6.5,.24,.38);
    for(let k=0;k<3;k++){const x=u+(k-1)*.075;round('#739363',x,y+.24,.73,.035,.32,.035);ball(p.role==='florist'?['#c97489','#dabfb0','#dfad70'][j%3]:['#a2ae60','#c97f4a','#a75d50'][j%3],x,y+.41,.73,.13,.12,.15);}goods+=3;
   }
  }else if(['hardware','textile','laundry','courier'].includes(p.role)){
   for(let row=0;row<3;row++){const y=.53+row*.48;shelf(y);for(let j=0;j<5;j++){
    const u=display+(j-2)*displayW/6,color=['#bba27b','#889c95','#bda6a0','#d2cbb5'][j%4];
    if(p.role==='hardware'){round('#c0c8bb',u,y+.19,.69,.12,.36,.12);box('#6c8279',u,y+.15,.76,.13,.16,.055);}
    else if(p.role==='textile'||p.role==='laundry'){box(color,u,y+.18,.66,displayW/7,.31,.14);box('#e3dcc8',u,y+.35,.67,displayW/7+.02,.025,.18);}
    else{box('#b79b73',u,y+.17,.66,displayW/7,.28,.25);box('#e2d9c0',u,y+.19,.795,.10,.10,.01);}goods++;
   }}
  }else if(p.role==='service'){
   box('#9b9788',display,.63,.68,displayW,1.0,.48);box('#ddd9cb',display,1.16,.70,displayW+.06,.07,.52);goods=1;
  }else{
   box('#9b876a',display,.57,.68,displayW,.84,.52);box('#dad1b7',display,1.04,.70,displayW+.06,.07,.57);
   for(let row=0;row<2;row++){const y=1.12+row*.39;shelf(y);for(let j=0;j<5;j++){const u=display+(j-2)*displayW/6;if(p.role==='bakery')ball('#cc9c57',u,y+.12,.69,.25,.15,.21);else{round('#ddd4b9',u,y+.05,.69,.31,.10,.31);ball('#ba935d',u,y+.12,.69,.20,.07,.20);}goods++;}}
   box(frame,display,1.5,.98,displayW,.035,.045);for(const u of [display-displayW/2,display+displayW/2])box(frame,u,1.32,.98,.035,.60,.045);
  }
  // Photo-observed shutters and insulated curtains cover only the display bay;
  // the entrance remains clear. They are not an assertion of opening hours.
  if(f.front?.startsWith('roller')){
   const color=f.front==='roller-blue'?'#527993':'#96988d';
   for(let y=.35;y<2.6;y+=.105)box(color,display,y,.84,displayW,.085,.065);
   box('#626b67',display,.31,.87,displayW,.07,.09);goods++;
  }else if(f.front?.startsWith('curtain')){
   const color=f.front==='curtain-red'?'#a95245':f.front==='curtain-blue'?'#4d7195':'#798668';
   for(let j=0;j<8;j++)box(color,display+(j-3.5)*displayW/8,1.45,.83,displayW/8-.012,2.23,.10+(j%2)*.04);
   tex('glass','#6e7b72',display,1.68,.92,displayW*.30,.42,.015);goods++;
  }
  // Menu board is next to the window; a clear door strip remains 1.1 m wide.
  if(['food','bakery','drinks'].includes(p.role)){
  const board=-w*.43;box('#5b5849',board,.84,1.03,.48,1.14,.08);box('#323e36',board,.88,1.08,.39,.91,.02);
  for(let j=0;j<5;j++)box('#d5c7a4',board,1.17-j*.14,1.095,.26,.018,.008);
  }
  box('#888d7e',w*.46,2.0,.31,.25,.38,.17);box('#58615b',w*.46,2.0,.41,.17,.24,.025);
  details.push({id:p.id,role:p.role,goods,doorWidth:dw,doorCenter:at(door,0,0),apron:p.apron,facadePhotoReviewed:p.facadePhotoReviewed,signStyle:f.signStyle??'generic',front:f.front??'glass'});
 }
 for(const b of labels.values()){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.computeVertexNormals();g.computeBoundingSphere();const mesh=new T.Mesh(g,signMaterials[b.atlas]);mesh.name='校园周边店铺 · 实名门头';root.add(mesh);}
 solid.finish();const materials=skin.finish(),meshes=[];root.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingSphere();meshes.push(o);}});
 root.userData={shops:named,infill,details:details.filter(p=>!p.id.startsWith('context-')),heightRecords,people:0,estimated:true,photoReviewed:shops.filter(p=>p.facadePhotoReviewed).length};
 const center=new T.Vector3();let disposed=false;
 return {root,setNight(v){materials.setNight(v);for(const m of signMaterials)m.emissiveIntensity=v?.65:0;},update(camera){let changed=false;for(const m of meshes){const sphere=m.isInstancedMesh?m.boundingSphere:m.geometry.boundingSphere;center.copy(sphere.center).applyMatrix4(m.matrixWorld);const show=stableDetailVisibility(m.visible,camera.position.distanceTo(center)-sphere.radius,350,430);if(show!==m.visible){m.visible=show;changed=true;}}return changed;},dispose(){if(disposed)return;disposed=true;const gs=new Set(),ms=new Set(),ts=new Set(atlases);root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){ms.add(m);for(const value of Object.values(m))if(value?.isTexture)ts.add(value);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());root.removeFromParent();}};
}
