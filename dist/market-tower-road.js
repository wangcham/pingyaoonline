import * as T from 'three';
import {landmarkRecords} from './landmarks/data.js';

const marketRoadSite=landmarkRecords.find(r=>r.id==='tower'),marketRoadC=Math.cos(marketRoadSite.rotation),marketRoadS=Math.sin(marketRoadSite.rotation);
function marketRoadUV([x,z]){
  x-=marketRoadSite.position[0];z-=marketRoadSite.position[1];
  return [x*marketRoadC-z*marketRoadS,x*marketRoadS+z*marketRoadC];
}
// Restrict the finish to the street visible south of the building in the
// 2025 ground photograph. All adjoining streets retain their own surfacing.
export function marketRoadSegments(name,start,end){
  if(name!=='南大街')return [[start,end,false]];
  const [u,a]=marketRoadUV(start),[v,b]=marketRoadUV(end);
  if(Math.min(Math.abs(u),Math.abs(v))>18||Math.abs(b-a)<.01||Math.max(a,b)<=4.8||Math.min(a,b)>=21.5)return [[start,end,false]];
  const cuts=[0,1,...[4.8,21.5].map(t=>(t-a)/(b-a)).filter(t=>t>0&&t<1)].sort((l,r)=>l-r);
  const at=t=>[start[0]+t*(end[0]-start[0]),start[1]+t*(end[1]-start[1])];
  return cuts.slice(1).map((t,i)=>{const mid=a+(b-a)*(t+cuts[i])/2;return [at(cuts[i]),at(t),mid>=4.8&&mid<=21.5];});
}

export function marketChiselledStone(){
  // A 2.24 × 1.52 metre tile. Narrow, irregular chisel marks run with the
  // street inside separately cut stone slabs; the slabs themselves are larger.
  const size=512,color=new Uint8Array(size*size*4),relief=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const row=y>>7,xx=(x+(row%2)*64)%size,col=xx>>7,grain=((x*37+y*19+x*y*31)%17)-8;
    const ground=151+((row*11+col*7)%19)-8,phase=x*2*Math.PI/4+
      .78*Math.sin(y*2*Math.PI/32+col)+.42*Math.sin((y+x)*2*Math.PI/16);
    const groove=(1+Math.cos(phase))*.5,edge=(y%128<2||xx%128<2)?1:0;
    const wear=.65+.35*Math.sin(2*Math.PI*(x+y)/64);
    const value=ground+grain*.60+wear*(8-24*groove)-edge*21,i=4*(y*size+x);
    color.set([value+5,value+3,value-5,255],i);
    const bump=181-51*groove-81*edge+grain;relief.set([bump,bump,bump,255],i);
  }
  function texture(data,srgb){
    const tex=new T.DataTexture(data,size,size,T.RGBAFormat);if(srgb)tex.colorSpace=T.SRGBColorSpace;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
    tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;return tex;
  }
  const mat=new T.MeshStandardMaterial({map:texture(color,true),bumpMap:texture(relief,false),bumpScale:.003,roughness:.92});
  mat.name='市楼南口 · 顺纹凿面石板';mat.userData.marketPaving='market-stone';return mat;
}

export function marketCoverMaterial(){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=320;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#89877c';ctx.fillRect(0,0,512,320);
  for(const [d,color] of [[3,'#585a54'],[11,'#ada99b'],[18,'#757770'],[25,'#9b9b8f']]){
    ctx.strokeStyle=color;ctx.lineWidth=4;ctx.strokeRect(d,d,512-2*d,320-2*d);
  }
  for(let y=40;y<279;y+=17)for(let x=43;x<471;x+=20){
    if(x>187&&x<324&&y>109&&y<207)continue;
    ctx.fillStyle='#73776f';ctx.fillRect(x,y,11,6);ctx.fillStyle='#b0ad9d';ctx.fillRect(x,y+6,11,2);
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const material=new T.MeshStandardMaterial({map:tex,roughness:.94});
  material.userData.marketPaving='market-cover';
  return material;
}
function marketUtilityCovers(root,bands){
  const material=marketCoverMaterial();
  const covers=[[-1.35,17.55,.84,.51],[.32,17.78,.89,.58],[1.15,16.31,.79,.50]];
  const positions=[],uvs=[];
  for(const [u,v,w,d] of covers){
    if(!bands.some(([a,b])=>v>=Math.min(a,b)&&v<=Math.max(a,b)))continue;
    for(const [a,b] of [[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]]){
      const x=u+(a-.5)*w,z=v+(b-.5)*d;
      positions.push(marketRoadSite.position[0]+x*marketRoadC+z*marketRoadS,.18,marketRoadSite.position[1]-x*marketRoadS+z*marketRoadC);
      uvs.push(a,b);
    }
  }
  if(!positions.length){material.map.dispose();material.dispose();return;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.computeVertexNormals();
  const mesh=new T.Mesh(g,material);mesh.name='市楼南口 · 三块嵌地矩形盖板';mesh.receiveShadow=true;root.add(mesh);
}

export function addMarketTowerPaving(root,runs){
  if(!runs.length)return;
  const positions=[],uvs=[],bands=[];
  for(const [a,b,w] of runs){
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/length,nz=(b[0]-a[0])/length;
    bands.push([marketRoadUV(a)[1],marketRoadUV(b)[1]]);
    for(const [p,s] of [[a,-1],[a,1],[b,1],[a,-1],[b,1],[b,-1]]){
      const x=p[0]+nx*s*w/2,z=p[1]+nz*s*w/2,[u,v]=marketRoadUV([x,z]);
      positions.push(x,.1765,z);uvs.push(u/2.24,v/1.52);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.computeVertexNormals();
  const mesh=new T.Mesh(g,marketChiselledStone());mesh.name='市楼南口 · 凿面铺装';mesh.receiveShadow=true;root.add(mesh);
  marketUtilityCovers(root,bands);
}
