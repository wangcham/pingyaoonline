import * as T from 'three';
import {appendAvatarDetail,femaleGeometry} from './avatar-shape.js';

// Simulated monthly afternoons for previews and disconnected clients, in °C.
// Interpolate around mid-month so nobody changes coats at a calendar boundary.
const afternoons=[2,6,13,20,26,30,31,29,24,17,9,3];
export function clothingTemperature({season,minutes,mode,temperature,wind=0,time}){
  if(mode==='snow')return Math.min(2,temperature??2);
  if(!Number.isFinite(temperature)){
    const month={winter:0,spring:3,summer:6,autumn:9}[season]??3;
    let high=afternoons[month];
    if(Number.isFinite(time)){
      const date=new Date(time+28800000);
      const m=date.getUTCMonth(),d=date.getUTCDate(),year=date.getUTCFullYear();
      const start=d<15?m-1:m,days=new Date(Date.UTC(year,start+1,0)).getUTCDate();
      high=T.MathUtils.lerp(afternoons[(start+12)%12],afternoons[(start+1)%12],(d-15+(d<15?days:0))/days);
    }
    const hour=minutes/60;
    const phase=hour<5?(hour+9)/14:hour<15?(15-hour)/10:(hour-15)/14;
    temperature=high-5.5*(1-Math.cos(Math.PI*phase));
    if(mode==='cloudy')temperature-=1;
  }
  const damp=mode==='storm'?4:mode==='rain'?2:0;
  return temperature-damp-Math.min(4,Math.max(0,wind-12)/8);
}

// Stitch a narrow zip down the existing front facets. Use the same spine
// weights and the same draw call as the coat, even during a school fade.
function addZip(geometry,front,tint){
  const rows=Array.from(front.values()).sort((a,b)=>a.y-b.y);
  if(rows.length<2)return;
  const points=[],triangles=[];
  for(const {y,z,index} of rows){
    const i=points.length,bone=geometry.attributes.skinIndex.getX(index);
    for(const x of [-.007,.007])points.push({xyz:[x,y,z+.002],normal:[0,0,1],bone,tint});
    if(i)triangles.push(i-2,i-1,i,i-1,i+1,i);
  }
  appendAvatarDetail(geometry,points,triangles);
}

const streetTemperatures=new WeakMap(),garments=new WeakMap();
export function setPedestrianClimate(scene,report){
  const value=clothingTemperature(report);
  streetTemperatures.set(scene,value);
  return value;
}

// The authored figure has separate shoulder-to-elbow and elbow-to-hand
// surfaces. Extend the sleeve on the former, retaining all joint weights.
function garment(base,bones,layer){
  if(layer==='short')return base;
  let variants=garments.get(base);
  if(!variants)garments.set(base,variants=new Map());
  if(variants.has(layer))return variants.get(layer);
  const {position,color,skinIndex}=base.attributes;
  if(!skinIndex||!color)return base;
  const result=new T.BufferGeometry(),p=position.clone(),c=color.clone();
  result.setIndex(base.index);
  for(const [key,attr] of Object.entries(base.attributes))result.setAttribute(key,attr);
  result.setAttribute('position',p);
  result.setAttribute('color',c);
  const coat=layer==='coat',jacket=layer==='jacket';
  const thickness=coat?1.24:jacket?1.12:1.035;
  const front=new Map();
  const sleeve=new T.Color(),scarf=new T.Color();
  // Match each uniform's sleeve panel instead of sampling the skin colour.
  for(let i=0;i<p.count;i++){
    if(bones[skinIndex.getX(i)]?.name==='ShoulderL'&&skinIndex.getX(i)===skinIndex.getY(i)){
      sleeve.fromBufferAttribute(color,i);
      break;
    }
  }
  scarf.set(sleeve.r>sleeve.b?0x364961:0xb96443);
  for(let i=0;i<p.count;i++){
    const joint=bones[skinIndex.getX(i)]?.name,next=bones[skinIndex.getY(i)]?.name;
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    if(joint==='ShoulderL'||joint==='ShoulderR'){
      const axis=joint==='ShoulderL'?-.195:.195;
      const lower=joint!==next;
      const width=lower&&y<=1.13?(coat?1.72:jacket?1.49:1.24):thickness;
      p.setXYZ(i,axis+(x-axis)*width,y,z*width);
      if(lower){
        const cuff=y<.87?.56:1;
        c.setXYZ(i,sleeve.r*cuff,sleeve.g*cuff,sleeve.b*cuff);
      }
    }else if(joint==='Spine'&&next==='Spine'){
      const hem=y<.95;
      const width=hem?(coat?1.25:jacket?1.17:1.06):1+(thickness-1)*.52;
      const height=hem?y-(coat?.082:jacket?.036:0):y;
      const depth=z*(hem?width:thickness);
      p.setXYZ(i,x*width,height,depth);
      if((coat||jacket)&&depth>(front.get(height)?.z??0))front.set(height,{y:height,z:depth,index:i});
      if(hem||coat&&y>1.35)c.setXYZ(i,c.getX(i)*.62,c.getY(i)*.62,c.getZ(i)*.62);
    }else if((coat||jacket)&&joint==='Hips'){
      p.setXYZ(i,x*.93,y,z*.9);
    }else if((coat||jacket)&&(joint==='HipL'||joint==='HipR')&&y>.9){
      // Tuck the upper trouser rings inside the longer hem.
      p.setXYZ(i,x*.91,y,z*.77);
    }else if(coat&&joint==='Spine'&&next==='Head'){
      // A folded scarf follows the original blended neck joint.
      const fold=y>1.46?.76:1;
      p.setXYZ(i,x*2.18*fold,y-.012,z*2.22*fold+.009);
      c.setXYZ(i,scarf.r*fold,scarf.g*fold,scarf.b*fold);
    }
  }
  if(front.size)addZip(result,front,new T.Color(sleeve.getHSL({}).l>.35?0x353941:0xd0c8b3));
  variants.set(layer,result);
  return result;
}

export function pedestrianClothing(root,skin){
  let base,displayed,lastLayer,lastGender;
  return ()=>{
    let scene=root;
    while(scene.parent)scene=scene.parent;
    const temperature=streetTemperatures.get(scene);
    if(temperature===undefined&&!displayed)return;
    const role=root.userData.role;
    const elder=role==='老人'||role==='散步老人';
    // Stable differences between people, including after recycling a rig.
    const original=skin.geometry===displayed?base:skin.geometry;
    const comfort=(temperature??30)+(original.userData.warmth??0)-(elder?2:0);
    const layer=comfort<6?'coat':comfort<15?'jacket':comfort<23?'long':'short';
    const gender=root.userData.gender;
    if(base===original&&lastLayer===layer&&lastGender===gender)return;
    base=original;
    lastLayer=layer;
    lastGender=gender;
    const dressed=garment(base,skin.skeleton.bones,layer);
    skin.geometry=displayed=gender===2?femaleGeometry(dressed):dressed;
    root.userData.clothing=layer;
  };
}
