import * as T from 'three';
import {townJobs,shopPrice} from './local-business.js';
import {westRoadSurfaceHeight} from './west-terrain.js';

function purchaseSign(price){
  const canvas=document.createElement('canvas');
  const label=shopPrice(price),width=340+label.length*42;
  canvas.width=width;canvas.height=192;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#ffdc8d';
  ctx.beginPath();ctx.roundRect(4,4,width-8,148,42);ctx.fill();
  ctx.beginPath();ctx.moveTo(width/2-37,150);ctx.lineTo(width/2+37,150);ctx.lineTo(width/2,190);ctx.fill();
  ctx.fillStyle='#103e33';
  ctx.beginPath();ctx.roundRect(12,12,width-24,132,35);ctx.fill();
  ctx.fillStyle='#ffdc8d';
  ctx.fillRect(51,74,68,40);
  ctx.fillStyle='#103e33';ctx.fillRect(74,85,22,29);
  for(let i=0;i<5;i++){
    ctx.fillStyle=i%2?'#ffc15b':'#fff0c2';
    ctx.beginPath();ctx.moveTo(50+i*14,43);ctx.lineTo(64+i*14,43);
    ctx.arc(49+i*18,67,9,0,Math.PI);ctx.fill();
  }
  ctx.textBaseline='middle';ctx.font='bold 68px sans-serif';
  ctx.fillStyle='#fff6db';ctx.fillText('购买',151,83);
  ctx.fillStyle='#ffdc8d';ctx.fillText(label,306,83,width-326);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const sprite=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,toneMapped:false}));
  sprite.raycast=()=>{};
  return sprite;
}

export function createShopPurchases(scene,business){
  const {heightRecords,commerceDetails}=scene.getObjectByName('下西关街连续商铺').userData;
  const radius=1.15,shops=[];
  for(const [index,[name,,,kind,price]] of townJobs.entries()){
    if(kind!=='店')continue;
    // The delivery stop stays in the road. Project the actual door onto the sidewalk.
    const building=heightRecords.find(b=>b.name===name);
    const {doorOffset}=commerceDetails.find(detail=>detail.name===name);
    const c=Math.cos(building.angle),s=Math.sin(building.angle),front=building.d/2+3;
    const x=building.x+c*doorOffset+s*front,z=building.z-s*doorOffset+c*front;
    const root=new T.Group(),sign=purchaseSign(price);
    root.name='购买圈 · '+name;root.visible=false;
    root.position.set(x,westRoadSurfaceHeight(x,z),z);
    scene.add(root);root.add(sign);
    function ring(inner,outer,color,opacity){
      const geometry=new T.RingGeometry(inner,outer,80).rotateX(-Math.PI/2);
      const points=geometry.attributes.position;
      for(let i=0;i<points.count;i++){
        points.setY(i,westRoadSurfaceHeight(x+points.getX(i),z+points.getZ(i))-root.position.y+.045);
      }
      const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,toneMapped:false}));
      mesh.raycast=()=>{};root.add(mesh);
      return mesh.material;
    }
    const fill=ring(0,radius-.16,0xffbb32,.23);
    ring(radius-.16,radius-.125,0xfff4ae,1);
    ring(radius-.075,radius,0xffce4d,1);
    shops.push({root,index,sign,fill});
  }
  function offerAt(pos){
    if(!pos||business.job)return;
    return shops.find(({root:{position:p},index})=>!business.state.owned.includes(index)&&
      Math.abs(pos.y-p.y)<2.5&&Math.hypot(pos.x-p.x,pos.z-p.z)<=radius)?.index;
  }
  function update(eye,entered,offer,now){
    for(const {root,index,sign,fill} of shops){
      const distance=root.position.distanceTo(eye);
      root.visible=entered&&!business.job&&!business.state.owned.includes(index)&&distance<65;
      if(!root.visible)continue;
      fill.opacity=offer===index?.48:.24+.06*Math.sin(now*.003);
      sign.visible=offer!==index&&distance>1.9;
      const height=T.MathUtils.clamp(distance*.08,.35,1.4);
      sign.scale.set(height*sign.material.map.image.width/192,height,1);
      sign.position.y=1.65+.05*Math.sin(now*.003);
    }
  }
  // Face the purchase circle on arrival, including stores with an off-centre door.
  function approach(index){
    const shop=shops.find(s=>s.index===index);
    if(!shop||business.state.owned.includes(index))return;
    const {x,z}=shop.root.position;
    return {eye:[x,1.85,z-5.6],target:[x,1.7,z]};
  }
  return {offerAt,update,approach};
}
