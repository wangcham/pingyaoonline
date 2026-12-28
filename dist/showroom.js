import * as T from 'three';
import {vehicles,vehicleById,categories,paints} from './fleet.js';
import {createHelicopter} from './helicopter.js';
import {createElectricBicycle} from './electric-bicycle.js';
import {roadModel} from './road-models.js';

export function makeVehicle(id,index=0){
  const color=paints[index]?.[1]??undefined;
  if(id==='helicopter')return createHelicopter(color);
  if(vehicleById.get(id).category==='汽车')return roadModel(id,color);
  const original={trike:0x23658a,bicycle:0xad4933,touring:0x176775,mountain:0xe48129};
  return createElectricBicycle({cargo:id==='trike',pedal:vehicleById.get(id).category==='自行车',
    mountain:id==='mountain',touring:id==='touring',paint:color??original[id]??0x81c0ac});
}

// The preview has its own camera. Changing the swatch never repaints a shared street model.
function display(canvas){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-3,3,1.5,-1.5,.01,100);
  const light=new T.DirectionalLight(0xfff2da,2.35),rim=new T.DirectionalLight(0xdcf1ff,1.5);
  light.position.set(4,7,-5);rim.position.set(-4,3,4);
  scene.add(light,rim,new T.HemisphereLight(0xf9ffff,0xd6e2dd,1.75));
  const center=new T.Vector3(),bounds=new T.Box3(),p=new T.Vector3();
  const points=[];
  let renderer,root,key,heading=.88,drag;
  function clear(){
    if(!root)return;
    root.removeFromParent();
    const resources=new Set();
    root.traverse(m=>{
      if(!m.isMesh)return;
      resources.add(m.geometry);resources.add(m.material);
      if(m.material.map)resources.add(m.material.map);
    });
    for(const item of resources)item.dispose();
    root=key=null;points.length=0;
  }
  function draw(){
    if(!root)return;
    camera.position.set(Math.sin(heading)*14,4.1,-Math.cos(heading)*14).add(center);
    camera.lookAt(center);camera.updateMatrixWorld();
    // Fit the projected visible vertices, including the rotor, at every angle.
    const m=camera.matrixWorldInverse.elements;
    let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
    for(let i=0;i<points.length;i+=3){
      const x=points[i],y=points[i+1],z=points[i+2];
      const u=x*m[0]+y*m[4]+z*m[8]+m[12],v=x*m[1]+y*m[5]+z*m[9]+m[13];
      left=Math.min(left,u);right=Math.max(right,u);bottom=Math.min(bottom,v);top=Math.max(top,v);
    }
    const aspect=780/338,half=Math.max((right-left)/aspect,top-bottom)*.57;
    camera.left=(left+right)/2-half*aspect;camera.right=(left+right)/2+half*aspect;
    camera.top=(bottom+top)/2+half;camera.bottom=(bottom+top)/2-half;
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX;};
  canvas.onpointermove=e=>{
    if(!canvas.hasPointerCapture(e.pointerId))return;
    heading+=(e.clientX-drag)*.014;drag=e.clientX;draw();
  };
  return {clear,show(id,paint){
    if(key===id+':'+paint)return;
    if(!renderer){
      renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
      renderer.setSize(780,338,false);
    }
    clear();key=id+':'+paint;
    root=makeVehicle(id,paint).root;scene.add(root);
    root.updateMatrixWorld(true);bounds.makeEmpty();
    root.traverseVisible(mesh=>{
      if(!mesh.isMesh||mesh.geometry.type==='PlaneGeometry')return;
      const pos=mesh.geometry.attributes.position;
      for(let i=0;i<pos.count;i++){
        p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
        points.push(p.x,p.y,p.z);bounds.expandByPoint(p);
      }
    });
    bounds.getCenter(center);draw();
  },dispose(){
    clear();renderer?.dispose();canvas.onpointerdown=canvas.onpointermove=null;
  }};
}

export function showroom({el,send}){
  const canvas=el('vehicle-preview'),preview=display(canvas);
  const note=el('vehicle-result'),apply=el('vehicle-apply'),list=el('vehicles');
  let selected,paint,confirm=false,wallet;
  function choice(label,pressed,fn){
    const b=document.createElement('button');
    b.textContent=label;b.setAttribute('aria-pressed',String(pressed));b.onclick=fn;return b;
  }
  const price=v=>wallet.vehicles.includes(v.id)?(v.id===wallet.active?'使用中':'已拥有'):v.price/10000+' 万';
  function select(v){
    selected=v;paint=wallet.paints?.[v.id]??0;confirm=false;note.textContent='';render();
  }
  function render(){
    const {id,name,category,seats,speed}=selected;
    el('vehicle-tabs').replaceChildren(...categories.map(c=>choice(c,c===category,()=>{
      select(vehicles.find(v=>v.category===c&&v.id===wallet.active)??vehicles.find(v=>v.category===c));
    })));
    list.replaceChildren(...vehicles.filter(v=>v.category===category).map(v=>{
      const b=choice(v.name,id===v.id,()=>select(v));
      const sub=document.createElement('small');sub.textContent=price(v);b.append(sub);return b;
    }));
    const owned=wallet.vehicles.includes(id),changed=paint!==(wallet.paints?.[id]??0);
    const short=selected.price-wallet.coins;
    el('vehicle-summary').textContent=name+' · '+(seats+1)+' 座 · '+Math.round(speed*3.6)+' km/h · '+paints[paint][0];
    el('paint-list').replaceChildren(...paints.map(([label,color],i)=>{
      const b=choice(i?'':'原',paint===i,()=>{paint=i;confirm=false;note.textContent='';render();});
      b.title=label;b.setAttribute('aria-label',label);
      if(i)b.style.backgroundColor='#'+color.toString(16).padStart(6,'0');
      return b;
    }));
    apply.textContent=owned?changed?'免费改色并换乘':wallet.active===id?'使用中':'换乘':
      short>0?'还差 '+short.toLocaleString('zh-CN')+' 金币':confirm?'确认购买':'购买 · '+price(selected)+'金币';
    apply.disabled=owned?wallet.active===id&&!changed:short>0;
    apply.onclick=()=>{
      if(!owned&&!confirm){
        confirm=true;note.textContent='花 '+selected.price.toLocaleString('zh-CN')+' 金币购买'+paints[paint][0]+name+'？';
        render();return;
      }
      confirm=false;apply.disabled=true;send({vehicleChoice:[id,paint,!owned]});
    };
    preview.show(id,paint);
  }
  return {show(next){wallet=next;select(vehicleById.get(next.active));},
    refresh(next){wallet=next;render();},
    clear(){preview.clear();confirm=false;},
    dispose(){
      preview.dispose();apply.onclick=null;
      for(const key of ['vehicles','vehicle-tabs','paint-list'])el(key).replaceChildren();
    }};
}
