import * as T from 'three';
import {mapData} from './map-data.js';
import {createUrbanBatch} from './urban-batch.js';

// Street-level evidence, not survey points. The user supplied the four-coin
// design and the Wu Temple vicinity. West, North and Zhaobi South are named in
// https://www.ctnews.com.cn/paper/att/202005/26/26b53dd0-5fc2-421e-8f70-62ad036504fb.pdf
// West traffic limit: https://mt.sohu.com/20170830/n509040879.shtml
// North distance: https://gs.ctrip.com/html5/you/travels/365/3942161.html
// Start at a mapped junction, then step along the street to clear its mouth.
// Local +Z points to the approaching pedestrian.
export const walkingGateSites=[
  ['书院街','武庙东侧',-600.1,-1,8],
  ['西大街','沙巷口',-763.4,1,8],
  ['北大街','西大街口以北',-445.8,1,50],
  ['照壁南街','衙门街口',-440.9,-1,11],
].map(([street,label,anchor,step,offset])=>{
  const [,width,,points]=mapData.roads.find(r=>r[2]===street);
  const i=points.findIndex(p=>p[0]===anchor),[x,z]=points[i],[ex,ez]=points[i+step];
  const angle=Math.atan2(x-ex,z-ez),s=Math.sin(angle),c=Math.cos(angle);
  const world=(u,v)=>[x+c*u+s*(v-offset),z-s*u+c*(v-offset)];
  const [cx,cz]=world(0,0),half=width/2;
  return {street,label,x:cx,z:cz,s,c,angle,half,hinge:half-1.44,world,estimated:true};
});
export const walkingGateStops=walkingGateSites.map(({street,label,world})=>{
  const [x,z]=world(0,6.6),[tx,tz]=world(0,0);
  return {name:street+' · '+label+'步行街区护栏',keywords:'步行街区 步行街 栅栏 围栏 隔离栏 路障 拦车 护栏 '+label,
    address:'按街景参考近似放置 · 两侧留有人行通道',eye:[x,1.65,z],target:[tx,1.12,tz]};
});

function walkingGateMedallion(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');
  ctx.translate(256,256);
  ctx.fillStyle='#482e29';ctx.beginPath();
  ctx.moveTo(-57,-223);ctx.lineTo(57,-223);
  ctx.quadraticCurveTo(57,-57,223,-57);ctx.lineTo(223,57);
  ctx.quadraticCurveTo(57,57,57,223);ctx.lineTo(-57,223);
  ctx.quadraticCurveTo(-57,57,-223,57);ctx.lineTo(-223,-57);
  ctx.quadraticCurveTo(-57,-57,-57,-223);ctx.closePath();
  ctx.fill();
  ctx.clearRect(-46,-46,92,92);
  ctx.strokeStyle='#a97939';ctx.lineWidth=6;ctx.strokeRect(-48,-48,96,96);
  ctx.strokeStyle='#cb983e';ctx.lineWidth=38;ctx.beginPath();ctx.arc(0,0,231,0,Math.PI*2);ctx.stroke();
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 94px "STKaiti","KaiTi","Songti SC",serif';
  for(const [ch,x,y] of [['步',0,-133],['行',0,138],['街',-135,0],['区',135,0]]){
    ctx.fillStyle='#211917';ctx.fillText(ch,x+3,y+3);
    ctx.fillStyle='#ebc178';ctx.fillText(ch,x,y);
  }
  // Break up the painted edges without filling the four openings.
  ctx.globalCompositeOperation='source-atop';
  for(let i=0;i<1800;i++){
    ctx.fillStyle=i%2?'rgba(242,209,136,.15)':'rgba(44,26,18,.19)';
    ctx.fillRect(Math.sin(i*44.7)*250,Math.cos(i*8.3)*250,1+i%6,1+i%4);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map,alphaTest:.45,roughness:.73,metalness:.24});
}

export function addWalkingStreetGates(scene){
  const root=new T.Group();root.name='古城 · 步行街区护栏';scene.add(root);
  const metal='#594742',edge='#77635a',base='#453d39';
  const coin=walkingGateMedallion(),face=new T.PlaneGeometry(1,1);
  const shapes={tube:new T.CylinderGeometry(.5,.5,1,12),rim:new T.TorusGeometry(.466,.032,8,40)};
  const gates=walkingGateSites.map(site=>{
    const {x,z,angle,street,hinge,half}=site;
    const frame=new T.Group();frame.name=street+' · 步行街区';frame.position.set(x,.177,z);
    frame.rotation.y=angle;root.add(frame);
    const fixed=createUrbanBatch(frame,{shapes});
    const leaves=[];
    for(const side of [-1,1]){
      const post=side*hinge,outer=side*(half-.25);
      fixed.part('tube',metal,post,.545,0,.177,1.09,.177);
      fixed.part('tube',edge,post,1.095,0,.196,.04,.196);
      fixed.part('tube',base,post,.045,0,.237,.09,.237);
      for(const y of [.205,.924])fixed.part('tube','#98754b',post,y,0,.195,.077,.195);
      // Short return rails leave an unobstructed walk between rail and pivot.
      for(const v of [-.67,0,.67])fixed.part('tube',edge,outer,.497,v,.056,.994,.056);
      for(const y of [.084,.98])fixed.part('tube',metal,outer,y,0,.053,1.41,.053,0,Math.PI/2);
      const leaf=new T.Group();leaf.position.x=post;frame.add(leaf);leaves.push(leaf);
      const band=createUrbanBatch(leaf,{shapes}),span=hinge-.16;
      for(const y of [.174,.955])band.part('tube',metal,-post/2,y,0,.048,hinge-.036,.048,0,0,Math.PI/2);
      for(const u of [.128,hinge-.044])band.part('tube',metal,-side*u,.565,0,.046,.792,.046);
      band.box(edge,-side*(hinge-.09),.984,0,.177,.055,.061);
      band.box(base,-side*(hinge-.19),.114,0,.037,.111,.064);
      band.part('tube',base,-side*(hinge-.19),.055,0,.11,.037,.11,0,0,Math.PI/2);
      const diameter=Math.min(.80,span*.48);
      for(const f of [.25,.75]){
        const u=-side*(.128+f*span);
        band.part('rim','#ba8836',u,.565,0,diameter,diameter,diameter);
        for(const dir of [-1,1]){
          const disc=new T.Mesh(face,coin);disc.position.set(u,.565,dir*.014);
          disc.rotation.y=dir<0?Math.PI:0;disc.scale.setScalar(diameter);leaf.add(disc);
        }
      }
      band.finish();
    }
    fixed.finish();
    // Moving leaves have analytical collision below. Do not bake a closed
    // gate into the static pavement when a player first enters this block.
    frame.traverse(o=>{if(o.isMesh)o.userData.vehiclePart=true;});
    return {...site,frame,leaves,open:0};
  });
  const westGate=gates.find(g=>g.street==='西大街');
  function update(eye,cars,dt,shuttleActive=false){
    for(const g of gates)g.frame.visible=Math.hypot(eye.x-g.x,eye.z-g.z)<260;
    // The three-stop challenge also accepts a sedan after the first pickup.
    const g=westGate,p=cars.position;
    const shuttle=cars.spec?.id==='cart'||(shuttleActive&&cars.spec?.id==='sedan');
    const near=shuttle&&p&&Math.hypot(p.x-g.x,p.z-g.z)<(cars.driving?17:4);
    const next=T.MathUtils.clamp(g.open+(near?1:-1)*dt*1.35,0,1);
    if(g.open===next)return;
    g.open=next;
    const turn=T.MathUtils.smoothstep(next,0,1)*Math.PI/2;
    g.leaves[0].rotation.y=turn;g.leaves[1].rotation.y=-turn;
  }
  function blocked(x,y,z,vehicle){
    if(y>1.4||y<-.2)return false;
    for(const g of gates){
      const dx=x-g.x,dz=z-g.z;
      if(Math.abs(dx)>5||Math.abs(dz)>5)continue;
      const u=Math.abs(dx*g.c-dz*g.s),v=dx*g.s+dz*g.c;
      if(Math.abs(u-g.half+.25)<.10&&Math.abs(v)<.75)return true;
      if(Math.abs(u-g.hinge)<.15&&Math.abs(v)<.17)return true;
      if(g===westGate&&vehicle==='cart')continue;
      const turn=g.leaves[0].rotation.y,cs=Math.cos(turn),sn=Math.sin(turn);
      const across=g.hinge-u;
      if(across*cs-v*sn>=-.06&&Math.abs(across*sn+v*cs)<.15&&across*cs-v*sn<=g.hinge+.04)return true;
    }
    return false;
  }
  return {root,update,blocked};
}
