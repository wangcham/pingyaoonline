import * as T from 'three';

export const sceneSeasons={spring:'春季',summer:'夏季',autumn:'秋季',winter:'冬季'};

// The field's summer colour is authored in the terrain texture or baked
// into mobile tiles. Tint only its marked grass, never the soil or paving.
// Yingxun's textured turf starts olive (#768060). Meadow multipliers
// meant for the much greener #609451 would turn the dry lawn brick red.
const parkTint={spring:[1.03,1.19,.91],summer:[1,1,1],autumn:[1.72,1.19,.76],winter:[2.04,1.34,1.1]};
const grassTint={spring:[1.23,1.08,.86],summer:[1,1,1],autumn:[2.05,.91,.74],winter:[2.48,.79,.98]};

// Simulated growing season, sampled once per Beijing date. Use a fixed
// leap year for the colour stops so March stays aligned in every year.
function plantingPhase(season,day){
 if(day===null){
  const fall=season==='autumn';
  return {from:season,to:season,mix:0,cover:season==='winter'?0:1,gold:+fall,
   green:season==='spring'?1.7:season==='summer'?1:0,breeze:season==='spring'?1:fall?.65:0,
   falling:fall?12:0,settled:fall?12:0};
 }
 const date=new Date(day*86400000);
 const at=(m,d)=>Date.UTC(2000,m-1,d)/86400000;
 const today=at(date.getUTCMonth()+1,date.getUTCDate());
 const ramp=(m,d,endMonth,endDay)=>T.MathUtils.smoothstep(today,at(m,d),at(endMonth,endDay));
 const grass=ramp(3,5,4,22),summer=ramp(4,22,6,8),dry=ramp(9,8,10,25),winter=ramp(10,25,11,30);
 const [from,to,mix]=today<at(4,22)?['winter','spring',grass]:
  today<at(6,8)?['spring','summer',summer]:today<at(10,25)?['summer','autumn',dry]:['autumn','winter',winter];
 const bud=ramp(3,22,5,3),gold=ramp(9,15,10,30),bare=ramp(10,12,11,28);
 return {from,to,mix,cover:bud*(1-bare),gold,green:(1.7-.7*summer)*bud*(1-gold),
  breeze:bud*(1-bare)*(1-summer+.65*dry),
  falling:Math.round(12*ramp(9,25,10,28)*(1-bare)),
  settled:Math.round(12*ramp(10,3,11,8)*(1-ramp(11,14,12,1)))};
}

// Applied to explicitly marked foliage only. Buildings, lanterns and trunks
// never inherit leaf colours or wind, even when they share a base material.
export function createCitySeasons(scene,renderer,camera,{streamed=false}={}){
 const cover={value:1},clock={value:0},wind={value:0},autumn={value:0},freshness={value:1};
 const known=new WeakSet(),sourceRoots=new Map(),materials=new WeakMap();
 const grid=new Map(),cellSize=48,point=new T.Vector3(),lastCamera=new T.Vector3(Infinity,0,Infinity);
 let season='summer',lastFrame=null,nextRefresh=0,dirty=true,sourceCount=0;
 let activeDay=null,phase=plantingPhase(season,activeDay);
 function leafWind(shader,renderer,withColour=false){
  // Stable patches of green and gold follow the planting across LODs.
  const patch=withColour?`autumnPatch=.5+.25*sin(dot(seasonalWorld.xz,vec2(.091,.14)))
       +.25*sin(dot(seasonalWorld.xz,vec2(-.19,.067)));`:'';
  Object.assign(shader.uniforms,{seasonClock:clock,seasonWind:wind,seasonCover:cover});
  shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
   uniform float seasonClock,seasonWind;
   varying vec3 leafSite;
   ${withColour?'varying float autumnPatch;':''}`)
   .replace('#include <project_vertex>',`
   vec4 seasonalPoint=vec4(transformed,1.0);
   #ifdef USE_INSTANCING
    seasonalPoint=instanceMatrix*seasonalPoint;
   #endif
   vec3 seasonalWorld=(modelMatrix*seasonalPoint).xyz;
   leafSite=seasonalWorld;
   ${patch}
   float phase=dot(seasonalWorld.xz,vec2(.71,.43));
   float gust=.35+.65*pow(.5+.5*sin(seasonClock*.37+phase*.045),2.0);
   float flutter=sin(seasonClock*1.36+phase)+.32*sin(seasonClock*2.13+phase*1.73);
   vec3 breeze=vec3(flutter,.12*sin(seasonClock*1.7+phase),.54*sin(seasonClock*1.09+phase*.83));
   // Convert centimetres of world-space sway back through the scaled instance.
   vec3 scaleFix=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));
   #ifdef USE_INSTANCING
    scaleFix*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   #endif
   transformed+=breeze*(.065*gust*seasonWind)/max(scaleFix,vec3(.001));
   #include <project_vertex>`);
  // Thin coherent patches, anchored before wind deformation. The depth
  // pass uses the very same mask so bare branches cast no leafy shadow.
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
   uniform float seasonCover;
   varying vec3 leafSite;`)
   .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    if(seasonCover<1.0){
     float cluster=.5+.22*sin(dot(leafSite,vec3(1.71,2.38,-1.16)))
       +.17*sin(dot(leafSite,vec3(-4.7,3.4,5.9)))+.11*sin(dot(leafSite,vec3(13.4,-14.6,11.8)));
     if(cluster>seasonCover)discard;
    }`);
 }
 function install(mesh){
  if(known.has(mesh))return false;known.add(mesh);
  const original=mesh.material;
  if(!materials.has(original)){
   const material=original.clone(),compile=original.onBeforeCompile,key=original.customProgramCacheKey();
   material.onBeforeCompile=(shader,r)=>{
    compile.call(material,shader,r);leafWind(shader,r,true);shader.uniforms.seasonAutumn=autumn;shader.uniforms.seasonFreshness=freshness;
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float seasonAutumn,seasonFreshness; varying float autumnPatch;')
     .replace('#include <color_fragment>',`#include <color_fragment>
      float leafTone=clamp(sqrt(max(0.0,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))))*1.8,.18,.95);
      vec3 fallColor=mix(vec3(.32,.068,.012),vec3(.86,.48,.075),leafTone);
      diffuseColor.rgb*=mix(vec3(1.0),vec3(.98,1.13,.96),seasonFreshness);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.56,.085)*leafTone,max(0.,seasonFreshness-1.)*.5);
      diffuseColor.rgb=mix(diffuseColor.rgb,fallColor,seasonAutumn*smoothstep(.18,.59,autumnPatch));`);
   };
   material.customProgramCacheKey=()=>key+':seasonal-foliage';
   const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
   depth.onBeforeCompile=leafWind;depth.customProgramCacheKey=()=> 'seasonal-foliage-depth';
   materials.set(original,{material,depth});
  }
  const {material,depth}=materials.get(original);
  mesh.material=material;mesh.customDepthMaterial=depth;
  material.visible=depth.visible=cover.value>0;
  return true;
 }
 const meadowState=new WeakMap(),pavingSeen=new WeakSet();
 // Preserve cropped rows and the original green variation. The field tint
 // is separate from turf and does not reclassify a plot as bare soil.
 const fieldTint={spring:[1.19,1.04,.96],summer:[1,1,1],autumn:[1.92,.98,.76],winter:[1.71,.86,1.1]};
 function blend(palette){
  const {from,to,mix}=phase;
  if(mix===0)return palette[from];
  if(mix===1)return palette[to];
  return palette[from].map((v,i)=>T.MathUtils.lerp(v,palette[to][i],mix));
 }
 let fieldColour=fieldTint.summer,grassColour=grassTint.summer,parkColour=parkTint.summer;
 function tintField(material){
  const data=material?.userData;
  const palette=data?.surveyField?fieldColour:data?.tileMeadow?grassColour:(data?.moatTurf||data?.tileParkTurf||data?.regionalTurf)?parkColour:null;
  if(!palette)return;
  // Use an absolute multiplier for the shared material so a tile cloned
  // during winter cannot compound its texture or vertex colour tint.
  if(meadowState.get(material)===palette)return;
  material.color.setRGB(...palette);
  meadowState.set(material,palette);
 }
 function tintMeadow(mesh){
  const {meadowClumps,meadowFaces,parkTurf}=mesh.userData;
  if(!meadowClumps&&!meadowFaces&&!parkTurf&&!mesh.userData.seasonTurf&&!mesh.material?.userData?.meadow)return;
  let state=meadowState.get(mesh);
  const tint=parkTurf?parkColour:grassColour;
  if(state?.tint===tint)return;
  if(parkTurf){
   if(!state)meadowState.set(mesh,state={original:mesh.material.color.clone()});
   mesh.material.color.copy(state.original).multiply(new T.Color(...tint));
  }else{
   const attr=meadowClumps?mesh.instanceColor:mesh.geometry.attributes.color;
   if(!attr)return;
   if(!state){
    // Retain only the instance colours. The terrain uses white for grass,
    // while the mobile exporter writes the same base RGB for each face.
    state={original:meadowClumps?attr.array.slice():meadowFaces?attr.array.slice(meadowFaces[0]*9,meadowFaces[0]*9+3):[1,1,1],tint:grassTint.summer};
    meadowState.set(mesh,state);
   }
   if(state.tint===tint)return;
   const a=attr.array,base=state.original;
   if(meadowFaces){
    for(const face of meadowFaces)for(let i=0;i<9;i++)a[face*9+i]=Math.round(base[i%3]*tint[i%3]);
   }else if(meadowClumps){
    for(let i=0;i<a.length;i++)a[i]=base[i]*tint[i%3];
   }else{
    const prev=state.tint;
    for(let i=0;i<a.length;i+=3){
     if(a[i]!==Math.fround(prev[0])||a[i+1]!==Math.fround(prev[1])||a[i+2]!==Math.fround(prev[2]))continue;
     a[i]=tint[0];a[i+1]=tint[1];a[i+2]=tint[2];
    }
   }
   attr.needsUpdate=true;
  }
  state.tint=tint;
 }
 function registerSources(root,trees){
  if(!trees.length)return;
  const active=sourceRoots.get(root);
  if(active){active.present=true;return;}
  const cells=new Map();
  sourceRoots.set(root,{present:true,cells});
  root.updateWorldMatrix(true,false);
  for(const tree of trees){
   point.set(tree.x,tree.y??0,tree.z).applyMatrix4(root.matrixWorld);
   const p={x:point.x,y:point.y,z:point.z,height:tree.height,crown:tree.crown};
   const key=`${Math.floor(p.x/cellSize)}:${Math.floor(p.z/cellSize)}`;
   if(!grid.has(key))grid.set(key,new Set());
   if(!cells.has(key))cells.set(key,[]);
   grid.get(key).add(p);cells.get(key).push(p);sourceCount++;
  }
  dirty=true;
 }
 let pendingChange=false;
 // On a treeless street, new paving also needs the active snow or rain coat.
 function surface(mat){
  tintField(mat);
  const data=mat?.userData;
  if((data?.marketPaving||data?.pavingMetres||data?.streetFinish||data?.tileSnow)&&!pavingSeen.has(mat)){
   pavingSeen.add(mat);pendingChange=true;
  }
 }
 function prepare(o){
  // Ground blocks and newly installed district details are added to
  // permanent containers, not directly to the map. Three's childadded
  // event does not bubble. Only watch the containers that stream them.
  if(o.userData.seasonStream)o.addEventListener('childadded',prepareBlock);
  if(!o.isMesh)return;
  tintMeadow(o);
  if(Array.isArray(o.material))o.material.forEach(surface);
  else surface(o.material);
  if(o.userData.seasonFoliage)pendingChange=install(o)||pendingChange;
 }
 // Completed tiles and live landmark groups can arrive between the clock
 // update and render. Apply the active foliage and ground colours immediately.
 function syncFoliage(mesh){
  if(known.has(mesh))mesh.material.visible=mesh.customDepthMaterial.visible=cover.value>0;
 }
 // A prebuilt parcel can miss a season change while its full tile is active.
 function prepareBlock({child}){child.traverse(o=>{prepare(o);syncFoliage(o);});}
 scene.addEventListener('childadded',event=>{
  if(streamed||event.child.userData.seasonStream)prepareBlock(event);
 });
 function refresh(){
  for(const entry of sourceRoots.values())entry.present=false;
  scene.traverse(o=>{
   prepare(o);
   const trees=o.userData.treePositions??o.userData.seasonTrees;
   if(trees)registerSources(o,trees);
  });
  // Streamed tiles can be removed and recreated on the return trip. Clear
  // their anchors before sampling the new frame, even for a stationary eye.
  for(const [root,entry] of sourceRoots)if(!entry.present){
   for(const [key,points] of entry.cells){
    const cell=grid.get(key);
    for(const p of points)cell.delete(p);
    if(!cell.size)grid.delete(key);
    sourceCount-=points.length;
   }
   sourceRoots.delete(root);dirty=true;
  }
  const changed=pendingChange;
  pendingChange=false;
  return changed;
 }
 const count=1536,geometry=new T.BufferGeometry();
 const anchors=new Float32Array(count*3),seeds=new Float32Array(count*4);
 geometry.setAttribute('position',new T.BufferAttribute(anchors,3).setUsage(T.DynamicDrawUsage));
 geometry.setAttribute('leafSeed',new T.BufferAttribute(seeds,4).setUsage(T.DynamicDrawUsage));geometry.setDrawRange(0,0);
 const leafMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,
  uniforms:{seasonClock:clock,viewportHeight:{value:720},night:{value:0}},
  vertexShader:`
   attribute vec4 leafSeed;
   uniform float seasonClock,viewportHeight;
   varying float leafAngle,leafAlpha,leafTint,leafFold;
   #include <common>
   #include <logdepthbuf_pars_vertex>
   void main(){
    float seed=leafSeed.x,phase=fract(seed+seasonClock*(.065+seed*.025));
    bool resting=leafSeed.w>.5;
    float angle=seed*137.5,radius=sqrt(fract(seed*37.1))*leafSeed.z;
    vec3 p=position+vec3(cos(angle)*radius,.025,sin(angle)*radius);
    if(!resting){
     p.y+=(1.0-phase)*leafSeed.y;
     p.x+=sin(phase*6.283+seed*51.0)*.45;
     p.z+=sin(phase*9.42+seed*73.0)*.32;
    }
    leafAngle=seed*83.0+(resting?0.0:seasonClock*(.7+seed*.9)+sin(phase*9.0+seed)*.7);
    leafFold=resting?.66:(.48+.52*abs(sin(seasonClock*1.3+seed*71.0)));
    vec4 mv=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;
    #include <logdepthbuf_vertex>
    float distance=max(1.0,-mv.z);
    gl_PointSize=clamp((.16+seed*.10)*viewportHeight*projectionMatrix[1][1]*.5/distance,1.0,22.0);
    leafAlpha=(1.0-smoothstep(25.0,46.0,distance))*smoothstep(.6,1.8,distance);
    if(!resting)leafAlpha*=smoothstep(0.0,.06,phase)*(1.0-smoothstep(.92,1.0,phase));
    leafTint=seed;
   }`,
  fragmentShader:`
   uniform float night;
   varying float leafAngle,leafAlpha,leafTint,leafFold;
   #include <logdepthbuf_pars_fragment>
   void main(){
    vec2 p=gl_PointCoord-.5;
    p=mat2(cos(leafAngle),-sin(leafAngle),sin(leafAngle),cos(leafAngle))*p;
    p.x/=leafFold;
    float shape=abs(p.x)*1.7+pow(abs(p.y)*2.2,1.35);
    float alpha=(1.0-smoothstep(.72,.87,shape))*leafAlpha;
    if(alpha<.02)discard;
    vec3 tint=mix(vec3(.38,.10,.018),vec3(.95,.57,.12),leafTint);
    tint*=1.0-.22*(1.0-smoothstep(.005,.025,abs(p.x)));
    gl_FragColor=vec4(tint*mix(1.0,.32,night),alpha);
    #include <logdepthbuf_fragment>
    #include <colorspace_fragment>
   }`});
 const leaves=new T.Points(geometry,leafMaterial);leaves.name='绿化附近的秋季落叶';leaves.frustumCulled=false;leaves.visible=false;scene.add(leaves);
 function placeLeaves(){
  const {x,z}=camera.position,cx=Math.floor(x/cellSize),cz=Math.floor(z/cellSize),near=[];
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(const p of grid.get(`${cx+dx}:${cz+dz}`)??[]){
   const distance=Math.hypot(x-p.x,z-p.z);if(distance<48)near.push({p,distance});
  }
  near.sort((a,b)=>a.distance-b.distance);let n=0;
  const sources=near.slice(0,64).map(v=>v.p);
  for(const p of sources)for(let k=0;k<24;k++){
   if(k<12?k>=phase.falling:k-12>=phase.settled)continue;
   const h=Math.sin(p.x*12.9898+p.z*78.233+k*37.17)*43758.5453,seed=h-Math.floor(h);
   anchors.set([p.x,p.y+.03,p.z],n*3);
   seeds.set([seed,p.height*.8,Math.min(3,p.crown*.48),k>=12?1:0],n*4);n++;
  }
  geometry.attributes.position.needsUpdate=true;geometry.attributes.leafSeed.needsUpdate=true;geometry.setDrawRange(0,n);
  leaves.userData.sources=sources;lastCamera.copy(camera.position);dirty=false;
 }
 refresh();
 return {leaves,get season(){return season;},get sourceCount(){return sourceCount;},refresh,
  setSeason(value,time){
   if(!Object.hasOwn(sceneSeasons,value))value='summer';
   const day=Number.isFinite(time)?Math.floor((time+28800000)/86400000):null;
   if(day!==null&&day===activeDay&&value===season)return;
   season=value;activeDay=day;
   phase=plantingPhase(season,day);
   wind.value=phase.breeze;autumn.value=phase.gold;freshness.value=phase.green;cover.value=phase.cover;
   fieldColour=blend(fieldTint);grassColour=blend(grassTint);parkColour=blend(parkTint);
   refresh();scene.traverse(syncFoliage);
   leaves.visible=phase.falling+phase.settled>0;if(!leaves.visible)geometry.setDrawRange(0,0);dirty=true;
   renderer.shadowMap.needsUpdate=true;
  },
  update(now,night=false){
   if(lastFrame!==null)clock.value+=Math.min(.05,Math.max(0,(now-lastFrame)/1000));lastFrame=now;
   let changed=false;if(now>=nextRefresh){nextRefresh=now+1000;changed=refresh();}
   if(leaves.visible&&(dirty||Math.hypot(camera.position.x-lastCamera.x,camera.position.z-lastCamera.z)>8))placeLeaves();
   leafMaterial.uniforms.viewportHeight.value=renderer.domElement.height||720;leafMaterial.uniforms.night.value=Number(night);
   // Wind and shadow use the same deformation, refreshed sparingly to avoid
   // rendering the whole city's shadow pass for every tiny leaf flutter.
   if(wind.value&&camera.position.y<120&&now-(leaves.userData.lastShadow??-Infinity)>250){renderer.shadowMap.needsUpdate=true;leaves.userData.lastShadow=now;}
   return changed;
  }
 };
}
