import * as T from 'three';

// A shared source per paving type. Callers still own their texture handles and
// can unload a landmark without invalidating the pavement on the next street.
const pavingSources=new Map();

function makePavingSource(yard){
 const width=yard?512:1024,height=512,span=width/8,course=span/2;
 const albedo=new Uint8ClampedArray(width*height*4),relief=new Uint8ClampedArray(albedo.length);
 let seed=yard?71227:9217;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const unit=n=>Math.min(1,Math.max(0,n));
 const mix=(a,b,t)=>a+(b-a)*t;
 // All noise fields wrap at the texture edges, including the stone grain and
 // the soft, much larger patches of dust sampled separately in the shader.
 function noise(sx,sy){
  const cols=width/sx,rows=height/sy,grid=Float32Array.from({length:cols*rows},()=>random()*2-1);
  return (x,y)=>{
   const a=x/sx,b=y/sy,i=a|0,j=b|0,ix=(i+1)%cols,r=j*cols,t=(j+1)%rows*cols;
   const u=a-i,v=b-j;
   return mix(mix(grid[r+i],grid[r+ix],u),mix(grid[t+i],grid[t+ix],u),v);
  };
 }
 const wash=noise(64,64),cloud=noise(16,16),grain=noise(8,2),chip=noise(4,4);
 // Each course closes exactly, even where a staggered slab straddles x = 0.
 for(let row=0;row<height/course;row++){
  const shift=(row%2*.5+random()*.12)*span;
  const ends=Array.from({length:8},(_,i)=>Math.round(i*span+shift+(random()-.5)*span*(yard?.06:.29)));
  ends.push(ends[0]+width);
  for(let col=0;col<8;col++){
   const start=ends[col],length=ends[col+1]-start;
   const tint=(random()-.5)*(yard?25:23),warmth=(random()-.5)*(yard?13:10);
   const wear=random(),crack=random()<.13,breakAt=length*(.18+.64*random()),slope=random()-.5;
   for(let j=0;j<course;j++)for(let i=0;i<length;i++){
    const x=(start+i+width)%width,y=row*course+j,k=(y*width+x)*4;
    const m=wash(x,y),clouds=cloud(x,y),g=grain(x,y),c=chip(x,y),dust=random()-.5;
    const dx=Math.min(i+.5,length-i-.5),dy=Math.min(j+.5,course-j-.5);
    const corner=Math.max(0,4.5-dx-dy)*.54;
    const chips=Math.max(0,c-.28)*(yard?3:5);
    const edge=Math.min(dx,dy)-corner-chips+c*.29+dust*.57+g*.4;
    const joint=unit(edge-(yard?.33:.55)),bevel=unit((edge-.72)/(yard?1.8:2.9));
    const polish=unit((edge-1)/8)*(.55+.45*wear);
    const fissure=crack?unit(1.07-Math.abs(i-breakAt-j*slope-3*clouds-c))*unit(1.1-j/course*1.85):0;
    const pit=dust<-.48?(-.48-dust)*940:0;
    const mottling=m*7+clouds*7+g*(yard?5:8)+c*4+dust*(yard?18:14);
    const face=(yard?147:168)+tint+mottling+polish*6+(1-bevel)*7-fissure*59-pit;
    const mortar=(yard?93:103)+clouds*10+c*8+dust*24;
    const value=mix(mortar,face,joint),patina=warmth*joint+(1-joint)*5;
    albedo[k]=value+(yard?-5:1)+patina;
    albedo[k+1]=value+(yard?1:0)+patina*.34;
    albedo[k+2]=value+(yard?2:-4)-patina*.66;
    albedo[k+3]=255;
    // Red stores height, green stores roughness. Worn faces catch a little
    // more grazing light than the granular lime and grit recessed in the joints.
    relief[k]=40+joint*(69+bevel*109)+g*6+c*4+dust*11-fissure*68-pit;
    relief[k+1]=249-polish*(yard?35:61)+clouds*8+dust*10;
    relief[k+2]=128+m*118+clouds*10;
    relief[k+3]=255;
   }
  }
 }
 function texture(pixels,colorSpace){
  const tex=new T.DataTexture(new Uint8Array(pixels.buffer),width,height);
  tex.colorSpace=colorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
  tex.anisotropy=4;tex.needsUpdate=true;
  return tex;
 }
 return {color:texture(albedo,T.SRGBColorSpace),surface:texture(relief,T.NoColorSpace)};
}

export function createPavingMaterial(kind='street'){
 const yard=kind==='yard';
 if(!pavingSources.has(yard))pavingSources.set(yard,makePavingSource(yard));
 const source=pavingSources.get(yard),map=source.color.clone(),bumpMap=source.surface.clone();
 const material=new T.MeshStandardMaterial({
  map,bumpMap,roughnessMap:bumpMap,bumpScale:yard?.005:.008,roughness:1,side:T.DoubleSide,
 });
 material.name=yard?'院落错缝青砖':'街巷磨面青石板';
 // The main east-west streets run about 11° north of east. Use one continuous
 // grid so the joints line up over adjoining road segments, courts and plazas.
 // A street slab averages 80 × 40 cm. The yard bricks are 32 × 16 cm.
 const metres=yard?[2.56,2.56]:[6.4,3.2];
 material.userData.pavingMetres=metres;
 material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    vec4 pavingPoint=vec4(transformed,1.0);
    #ifdef USE_INSTANCING
      pavingPoint=instanceMatrix*pavingPoint;
    #endif
    vec2 pavingXZ=(modelMatrix*pavingPoint).xz;
    vec2 pavingUV=mat2(.981627,.190809,-.190809,.981627)*pavingXZ/vec2(${metres.join(',')});
    #ifdef USE_MAP
      vMapUv=pavingUV;
    #endif
    #ifdef USE_BUMPMAP
      vBumpMapUv=pavingUV;
    #endif
    #ifdef USE_ROUGHNESSMAP
      vRoughnessMapUv=pavingUV;
    #endif`);
  // Rotate the broad dust wash independently so repetitions don't stand out
  // on a long straight street. No time-dependent noise or additional sampler.
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    #if defined(USE_MAP) && defined(USE_BUMPMAP)
      float pavementDust=texture2D(bumpMap,mat2(.237,.113,-.071,.184)*vMapUv).b-.5;
      diffuseColor.rgb*=vec3(1.)+pavementDust*vec3(.27,.23,.17);
    #endif`);
 };
 material.customProgramCacheKey=()=>yard?'pingyao-yard-brick-v2':'pingyao-street-slab-v2';
 return material;
}
