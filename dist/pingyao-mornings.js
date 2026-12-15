import * as T from 'three';
import {campusCommerceShops} from './campus-commerce-data.js';
import {createUrbanBatch} from './urban-batch.js';
import {westRoadSurfaceHeight} from './west-terrain.js';

const noodleFront=campusCommerceShops.find(p=>p.id==='B0FFHIXR83');
export const pancakeStop={name:'河捞面 · 四块钱的烙饼',keywords:'二中 早餐 上学 景林江米油糕 对面 垃圾桶',
 address:'下西关街北侧 · 06:00 开摊，游戏中模拟至 09:00',
 eye:[noodleFront.x+1.6,1.84,noodleFront.z+8.4],target:[noodleFront.x-.75,1.55,noodleFront.z+1.75]};
export function pancakeTime(minutes){return minutes>=360&&minutes<540;}
function morningLabel(parent,text,x,y,z,width,height,bg,fg){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=176;
 const ctx=canvas.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,768,176);
 ctx.fillStyle=fg;ctx.font='bold '+Math.min(110,690/text.length)+'px "Microsoft YaHei",sans-serif';
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,384,89);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const item=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map}));
 item.name=text;item.scale.set(width,height,1);item.position.set(x,y,z);parent.add(item);return item;
}
export function createPancakeMorning(scene){
 const p=noodleFront,root=new T.Group(),cart=new T.Group();
 root.name='下西关街 · 河捞面门前';root.position.set(p.x,p.base,p.z);root.rotation.y=p.angle;
 scene.add(root);root.add(cart);cart.name='六点烙饼';root.visible=cart.visible=false;
 const ground=(u,v)=>westRoadSurfaceHeight(p.x+u*Math.cos(p.angle)+v*Math.sin(p.angle),
  p.z-u*Math.sin(p.angle)+v*Math.cos(p.angle))-p.base;
 // Photo B0FFHIXR83. Twin doors, recessed slots and poster light box under a tiled cap.
 const kerb=new T.Group();kerb.name='双投口分类垃圾桶与公益广告栏';
 const base=ground(-2.67,4.45);
 kerb.position.set(-2.67,base,4.45);root.add(kerb);
 const bin=createUrbanBatch(kerb),b=bin.box;
 b('#62615b',0,.055,0,1.1,.11,.52);b('#483634',0,1,0,.98,1.86,.39);
 for(const side of [-1,1]){
  const u=side*.228;
  b(side<0?'#763c32':'#a29f90',u,.435,.208,.427,.61,.034);
  b('#1f2626',u,.844,.213,.355,.145,.04);
  b('#b9b8aa',u,.928,.237,.38,.033,.105);
  b('#d1ccb6',u,.515,.232,.093,.09,.014);
  b('#806250',side*.49,1,0,.065,1.96,.43);
  b('#34393b',0,2.08,side*.144,1.2,.074,.365,0,side*.56);
  for(let i=-8;i<=8;i++)b('#545658',i*.067,2.113,side*.144,.027,.03,.38,0,side*.56);
 }
 b('#393e40',0,2.195,0,1.22,.09,.09);
 b('#b34c3d',0,1.447,.212,.86,.862,.027);
 morningLabel(kerb,'爱护古城',0,1.62,.23,.76,.24,'#b34c3d','#ffedcc');
 morningLabel(kerb,'垃圾分类  从我做起',0,1.37,.23,.79,.17,'#b34c3d','#f3e8ce');
 b('#b9c9c1',0,1.12,.232,.85,.155,.02);
 bin.part('stem','#8d8980',-.76,3.7,0,.19,7.4,.19);
 for(const y of [1.1,1.28,4.5])bin.part('stem','#494f50',-.76,y,0,.203,.046,.203);
 bin.finish();
 const paint=createUrbanBatch(root);
 for(const u of [-1.9,2.2]){
  paint.box('#ecebe3',u,ground(u,4.09)+.013,4.09,.072,.014,1.4);
 }
 for(const v of [3.39,4.79])paint.box('#ecebe3',.15,ground(.15,v)+.015,v,4.17,.014,.066);
 for(let k=0;k<6;k++)paint.box('#444c4b',-2.68+k*.1,ground(-2.4,4.96)+.018,4.96,.049,.015,.19);
 paint.finish();
 const food=createUrbanBatch(cart),box=food.box;
 const x=-.62,z=2.17;
 box('#537673',x,.49,z,1.58,.79,.65);box('#bbbdb1',x,.91,z,1.71,.084,.73);
 for(const side of [-1,1]){
  box('#344443',x+side*.74,.1,z,.094,.2,.53);
  box('#abb4af',x+side*.71,.52,z+.34,.025,.65,.016);
 }
 morningLabel(cart,'现烙油饼',x,.59,z+.347,1.27,.35,'#993c24','#ffe6a7');
 food.part('stem','#303030',x-.34,.989,z,.646,.087,.646);
 for(let i=0;i<5;i++){
  const u=i?x+.38:x-.34,y=i?.96+.036*i:1.047;
  food.part('stem',i%2?'#c98237':'#e4aa53',u,y,z,.456,.034,.456);
  for(let j=0;j<13;j++){
   const a=j*2.4,r=.048+j*.011;
   food.part('globe','#995321',u+Math.sin(a)*r,y+.019,z+Math.cos(a)*r,.047,.007,.029);
  }
 }
 food.finish();
 const steam=Array.from({length:5},()=>{const m=new T.Mesh(new T.SphereGeometry(1,7,5),
  new T.MeshBasicMaterial({color:0xfff7dc,transparent:true,depthWrite:false}));cart.add(m);return m;});
 let time=0;
 return (dt,eye,minutes,entered)=>{
  const was=cart.visible;
  root.visible=entered&&eye.distanceTo(root.position)<105;
  cart.visible=root.visible&&pancakeTime(minutes);
  if(!cart.visible){time=0;return was;}
  time=(time+dt)%15;
  steam.forEach((m,i)=>{
   const t=(time*.68+i/5)%1;
   m.position.set(x-.34+Math.sin(i+t*4)*.07,1.12+.54*t,z);
   m.scale.setScalar(.035+t*.09);m.material.opacity=.135*Math.sin(Math.PI*t);
  });
  return !was;
 };
}
