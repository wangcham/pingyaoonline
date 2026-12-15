import * as T from 'three';

// Regular slot listed by the scenic area at https://www.pygc.com/single/13
export const yingxunStart=20*60;
export const yingxunEnd=yingxunStart+18;
export const lanternShowStop={name:'迎薰门 · 古城灯光秀',keywords:'城墙 光影秀 南门 广场 夜游',
 address:'迎薰门外广场 · 常规场 20:00–20:18 · 原创光影画面',eye:[-38,3.6,723],target:[-65,8.6,646]};
export function showAtYingxun(m){return m>=yingxunStart&&m<yingxunEnd;}

// Project on the existing brickwork, including the curved outer gate. The
// opening is never covered with a screen. The player clock can stand still.
export function createYingxunShow(wall){
 const beams=new T.Group();beams.name='迎薰门 · 扇形光束';wall.parent.add(beams);beams.visible=false;
 const cone=new T.ConeGeometry(2.7,56,12,1,true);cone.translate(0,-28,0);cone.rotateZ(Math.PI);
 const mist=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:'varying vec2 beamUV;void main(){beamUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 beamUV;void main(){gl_FragColor=vec4(.92,.84,.26,.085*beamUV.y*beamUV.y);}'
 });
 for(const side of [-1,1])for(let k=0;k<7;k++){
  const beam=new T.Mesh(cone,mist);beam.position.set(-65+side*15,11,639-side*4);
  beam.rotation.x=-.15;beam.raycast=()=>{};beams.add(beam);
 }
 const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=256;
 const g=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
 const enabled={value:0},materials=new Set();
 wall.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material))if(m.isMeshStandardMaterial)materials.add(m);});
 for(const material of materials){
  const compile=material.onBeforeCompile,cache=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>cache+'-yingxun-v2';
  material.onBeforeCompile=function(shader,renderer){
   compile.call(this,shader,renderer);
   // Some brick variants delegate to the aged-wall material first.
   if(shader.uniforms.showEnabled)return;
   shader.uniforms.showEnabled=enabled;shader.uniforms.showImage={value:map};
   shader.vertexShader='varying vec3 showWall;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    vec4 showPoint=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      showPoint=instanceMatrix*showPoint;
    #endif
    showWall=(modelMatrix*showPoint).xyz;`);
   shader.fragmentShader='varying vec3 showWall; uniform float showEnabled; uniform sampler2D showImage;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    if(showEnabled>.5 && showWall.z>590. && showWall.z<680.){
     vec2 showUV=vec2(.5+dot(showWall.xz-vec2(-64.,650.),vec2(.965,-.262))/150.,showWall.y/25.);
     if(showUV.x>0. && showUV.x<1. && showUV.y>0. && showUV.y<1.)
      totalEmissiveRadiance+=texture2D(showImage,showUV).rgb*(.55+diffuseColor.rgb)
       *smoothstep(0.,.085,min(showUV.x,1.-showUV.x));
     if(showWall.y>10. && abs(showWall.x+68.)<17.)
      totalEmissiveRadiance+=vec3(1.,.57,.12)*(.13+diffuseColor.r)*(.65+.35*cos(showWall.y*3.));
    }`);
  };
 }
 let start=null,last=-Infinity,minute=null,lastPhase=0;
 return (now,minutes,pos,wallMs=null)=>{
  // In live mode, a visitor who arrives halfway through sees the same part
  // of the projection as one who was here at 20:00. Scrubbing selects a
  // minute in the show, then lets the projection animate at that time.
  if(minute!==minutes||now<last){
   start=now;minute=minutes;last=-Infinity;
  }
  const t=(minutes-yingxunStart)*60+(wallMs==null?now-start:wallMs%60000)/1000;
  enabled.value=Number(showAtYingxun(minutes)&&Math.hypot(pos.x+64,pos.z-650)<520&&pos.z>630);
  beams.visible=!!enabled.value;
  if(beams.visible)beams.children.forEach((beam,i)=>{beam.rotation.z=(i<7?1:-1)*(.12+i%7*.135+.09*Math.sin(t*.56+i*.1));});
  if(!enabled.value){last=-Infinity;return 0;}
  if(now-last<66)return lastPhase;
  last=now;
  const phase=lastPhase=Math.floor(t/10)%4;
  const [sky,ink,title]=[['#a45a1a','#fff4b0','古城灯火'],['#122453','#8ce6ff','汾水流长'],
    ['#183e55','#ffda88','汇通天下'],['#822028','#ffe2a5','平遥']][phase];
  g.fillStyle=sky;g.fillRect(0,0,1536,256);
  g.strokeStyle=ink;g.fillStyle=ink;
  for(let i=0;i<16;i++){
   g.globalAlpha=.15+.32*i/16;g.lineWidth=2;
   g.beginPath();
   for(let x=0;x<=1536;x+=8){
    const y=215+i*3+19*Math.sin(x*.012-t+i*.085)+7*Math.sin(x*.04+t*.8);
    if(x)g.lineTo(x,y);else g.moveTo(x,y);
   }
   g.stroke();
  }
  for(let i=0;i<62;i++){
   const x=(i*593+48*Math.sin(t*.55+i))%1536,y=255-((t*(6+i%8)+i*71)%260);
   g.globalAlpha=.4+.35*Math.sin(i+t);
   g.beginPath();g.arc(x,y,phase%2?6:2,0,Math.PI*2);g.fill();
   if(phase%2)g.fillRect(x-1,y+5,2,9);
  }
  // Keep the two seals clear of the projecting gatehouse, even from
  // the rear of the square. The title sits below the bright parapet.
  g.globalAlpha=Math.min(1,Math.sin((t%10)*Math.PI/10)*3);
  for(const x of [315,1221]){
   g.lineWidth=3;
   for(const r of [33,38]){g.beginPath();g.arc(x,184,r,0,2*Math.PI);g.stroke();}
   g.textAlign='center';g.font='bold 41px KaiTi,serif';g.fillText(title[x<768?0:title.length-1],x,197);
  }
  g.font='bold 45px KaiTi,serif';g.fillText(title,768,193);
  g.globalAlpha=1;map.needsUpdate=true;
  return phase;
 };
}
