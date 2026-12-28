import * as T from 'three';
import {femaleGeometry} from './avatar-shape.js';
import {shirts,bottoms,original,validProfile} from './profiles.js';

// Assign panels on the unposed mesh so stripes and seams follow the skeleton.
// A single shader handles every outfit, with only four face meshes per model.
const variants=new WeakMap(),uniforms=new WeakMap();
function clothingMaterial(skin){
  if(uniforms.has(skin))return uniforms.get(skin);
  if(!skin.material.userData.playerSkin)skin.material=skin.material.clone();
  const material=skin.material;
  const settings={topColor:{value:new T.Color()},legColor:{value:new T.Color()},style:{value:new T.Vector3()}};
  uniforms.set(skin,settings);
  material.customProgramCacheKey=()=> 'street-tailor-1';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,settings);
    shader.vertexShader='attribute float panel; varying vec4 pattern;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\npattern=vec4(position,panel);');
    shader.fragmentShader='uniform vec3 topColor,legColor,style; varying vec4 pattern;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`
      #include <color_fragment>
      float x=abs(pattern.x), y=pattern.y;
      bool baby=style.z>.5;
      float waist=baby?.72:.935;
      float h=(y-waist)/(baby?.55:.46);
      vec3 trim=vec3(.98,.89,.70);
      float zone=pattern.w;
      bool arm=zone>3.5&&zone<4.5;
      bool top=zone>.5&&zone<1.5;
      bool legs=zone>1.5&&zone<2.5;
      if(baby&&top){
        legs=y<waist;
        top=y>=waist&&h<1.;
      }
      if(arm)top=!baby||(y>.94&&y<1.28);
      if(top&&style.x!=6.){
        vec3 paint=topColor;
        if(style.x==1.){
          if(h<.10||h>.93)paint*=.48;
          if(pattern.z>0.&&x<.012)paint=trim;
          if(!arm&&pattern.z>0.&&abs(x-.116)<.013&&h>.28&&h<.46)paint*=.4;
        }
        if(style.x==2.){
          if((h>.52&&h<.67)||(h>.72&&h<.76))paint=trim;
          if(h<.07)paint*=.55;
        }
        if(style.x==3.){
          if(arm)paint=trim;
          if(!arm&&pattern.z>0.&&length(vec2(pattern.x,y-waist-.26))<.076)paint=vec3(.8,.11,.02);
        }
        if(style.x==4.&&h>.1&&h<.87&&fract(h*5.)>.5)paint=trim;
        if(style.x==5.){
          if(arm||h<.09||h>.92)paint=vec3(.03,.19,.12);
          if(pattern.z>0.&&x<.012&&fract(h*5.)>.72)paint=vec3(.05,.11,.10);
        }
        if(style.x==7.){
          float width=baby?.32:.19;
          float ax=x/width;
          if(h<.07||(h>.95-.24*ax&&ax<.85))paint=trim;
          if(!arm&&pattern.z>0.){
            if(ax<.038&&fract(h*6.)>.75)paint=trim;
            float dy=abs(h-.77);
            if((ax<.38&&dy<.045+.22*ax)||length(vec2(ax,dy*2.))<.1)paint=vec3(.33,.018,.076);
          }
        }
        diffuseColor.rgb=paint;
      }
      if(legs&&style.y!=6.){
        vec3 paint=legColor;
        float t=y/waist;
        if(t>.94)paint*=.53;
        if(style.y==1.&&t<.19)paint=mix(paint,trim,.42);
        if(style.y==3.&&x>(baby?.20:.105)&&t>.51&&t<.76)paint*=t>.70?.54:1.38;
        if(style.y==4.&&x>(baby?.255:.143))paint=trim;
        if(style.y==2.||style.y==5.){
          if(t<.56)paint=baby?vec3(.87,.47,.045):vec3(.77,.50,.32);
          else if(t<.62)paint=style.y==2.?paint*.6:trim;
        }
        diffuseColor.rgb=paint;
      }
      if(zone>2.5&&zone<3.5&&style.y!=6.)diffuseColor.rgb=y<.032?legColor*.47:trim;
      if(zone>4.5){
        float edge=(waist-y)/(baby?.34:.37);
        diffuseColor.rgb=edge<.06?legColor*.46:edge>.86&&edge<.91?trim:legColor;
      }
    `);
  };
  return settings;
}

function faceGeometry(source,baby,face){
  if(!variants.has(source))variants.set(source,new Map());
  const cache=variants.get(source);
  if(cache.has(face))return cache.get(face);
  const g=new T.BufferGeometry();
  g.setIndex(source.index);
  for(const [name,attr] of Object.entries(source.attributes))g.setAttribute(name,attr);
  const p=source.attributes.position.clone(),{color:c,skinIndex}=source.attributes;
  const panel=new Float32Array(p.count);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    if(baby){
      const bone=skinIndex.getX(i);
      if(bone<=2)panel[i]=1;
      else if([9,10,18,19].includes(bone))panel[i]=2;
      else if(bone===11||bone===20)panel[i]=3;
      else panel[i]=4;
      const delta=source.morphAttributes.position[0];
      const eye=y>1.503&&y<1.63;
      if(face===1||(face===2&&eye&&x>0)||(face===3&&!eye&&y<1.515)){
        p.setXYZ(i,x+delta.getX(i),y+delta.getY(i),z+delta.getZ(i));
      }
      continue;
    }
    const blue=Math.round(c.getZ(i)*255);
    if(blue===212)panel[i]=[3,8].includes(skinIndex.getX(i))?4:1;
    if(blue===12)panel[i]=2;
    if(blue===220)panel[i]=3;
    if(c.getX(i)>.045||z<.052||Math.abs(x)>.056)continue;
    if(y>1.55&&y<1.58&&(face===1||(face===2&&x>0))){
      const offset=(Math.abs(x)-.039)/.009;
      p.setY(i,1.568+(y-1.566)*.26-.007*offset*offset);
    }
    if(y>=1.489&&y<=1.524){
      if(face===1)p.setY(i,y+(y-1.495-.028*(x/.047)**2)*1.6);
      if(face===3){
        const t=x/.047,side=y>1.495+.028*t*t?1:-1;
        p.setXYZ(i,.016*t,1.506+side*.015*Math.sqrt(Math.max(0,1-t*t)),.087);
      }
    }
  }
  g.setAttribute('position',p);g.setAttribute('panel',new T.BufferAttribute(panel,1));
  g.computeBoundingBox();g.computeBoundingSphere();
  cache.set(face,g);return g;
}
// The pleats use the same skeleton, material and fade as the avatar.
// A fitted waistband follows the pelvis and the hem blends both thighs.
const skirts=new Map();
function pleats(baby){
  if(skirts.has(baby))return skirts.get(baby);
  const g=new T.BufferGeometry(),vertices=[],joints=[],weights=[],indices=[];
  const n=64,waist=baby?.72:.935;
  for(const [level,t] of [0,.12,.32,1].entries()){
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n,x=Math.sin(a),z=Math.cos(a);
      const fold=t*.018*Math.cos(16*a);
      const w=(baby?.402:.177)+t*(baby?.11:.12)+fold;
      const d=(baby?.342:.11)+t*(baby?.09:.15)+fold;
      vertices.push(x*w,waist+.032-t*(baby?.372:.402),z*d+(baby?.015:0));
      const l=T.MathUtils.smoothstep(-x,-.38,.38),mix=t*.74;
      joints.push(0,baby?9:5,baby?18:10,0);
      weights.push(1-mix,mix*l,mix*(1-l),0);
      if(level){
        const u=level*n+i,v=level*n+(i+1)%n;
        indices.push(u-n,u,v,v,v-n,u-n);
      }
    }
  }
  g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(vertices.length).fill(1),3));
  g.setAttribute('panel',new T.Float32BufferAttribute(new Float32Array(joints.length/4).fill(5),1));
  g.computeVertexNormals();
  skirts.set(baby,g);
  return g;
}
export function costume(asset,root,outfit,face,bottom=0,kind=0,gender=0){
  if(!validProfile(outfit,face,bottom,kind,gender))throw new Error('角色选项无效');
  const source=asset.scene.getObjectByProperty('isSkinnedMesh',true).geometry;
  const skin=root.getObjectByProperty('isSkinnedMesh',true);
  const shape=faceGeometry(source,kind!==0,face);
  skin.geometry=gender===2?femaleGeometry(shape,kind!==0):shape;
  root.userData.gender=gender;
  const settings=clothingMaterial(skin);
  if(outfit!==original)settings.topColor.value.set(shirts[outfit][1]);
  if(bottom!==original)settings.legColor.value.set(bottoms[bottom][1]);
  settings.style.value.set(outfit,bottom,kind);
  let skirt=skin.getObjectByName('百褶裙');
  if(bottom===7&&!skirt){
    skirt=new T.SkinnedMesh(pleats(kind!==0),skin.material);
    skirt.name='百褶裙';skirt.bind(skin.skeleton,skin.bindMatrix);
    skin.add(skirt);
  }
  if(skirt)skirt.visible=bottom===7;
}
