import {pedestrianImpact,pedestrianFallPose} from './street-life-rules.js';
import * as T from 'three';
import {townJobs} from './local-business.js';
import {createPedestrianRig} from './street-character.js';

// Game pickup points. Keep the last queue west of the North Street junction.
export function createTourStations(scene,roads,asset,ground,pavement,business,cars,view){
  const road=roads.find(r=>r[2]==='西大街')[3];
  const wood=new T.MeshStandardMaterial({color:0x503626}),metal=new T.MeshStandardMaterial({color:0xbb955c});
  const cube=new T.BoxGeometry(),queue=new T.Group(),people=[];
  queue.name='西大街候车游客';queue.visible=false;scene.add(queue);
  const silk=new T.MeshStandardMaterial({color:0xc02620,emissive:0xff4217});
  const cord=new T.MeshStandardMaterial({color:0xaa201a});
  const tile=new T.MeshStandardMaterial({color:0x44494a,roughness:.93});
  const powder=new T.MeshStandardMaterial({color:0xe5ecf1,roughness:1});
  const globe=new T.SphereGeometry(1,14,10),loop=new T.TorusGeometry(.053,.009,5,14);
  const ridge=new T.CylinderGeometry(.023,.023,1,8).rotateZ(Math.PI/2);
  const stations=townJobs.slice(0,3).map(([name,x,z],index)=>{
    const j=road.findIndex(p=>p[0]===x&&p[1]===z);
    const [ax,az]=road[j-1],a=Math.atan2(az-z,x-ax),c=Math.cos(a),s=Math.sin(a);
    const along=index===2?-8:-3.6;
    const bx=x+along*c-3.36*s,bz=z-along*s-3.36*c;
    const root=new T.Group();root.name='观光小巴站 · '+name;root.rotation.y=a;
    root.position.set(bx,ground(bx,bz)+.11,bz);
    function part(y,w,h,d,material){
      const mesh=new T.Mesh(cube,material);mesh.position.y=y;mesh.scale.set(w,h,d);root.add(mesh);
    }
    part(.14,.28,.28,.28,metal);part(1.18,.095,2.2,.095,wood);
    part(1.91,1.07,.61,.085,wood);part(2.24,1.17,.055,.15,metal);
    // Grey tiled caps stay within the width of the existing waiting area.
    const snow=new T.Group(),festive=new T.Group();
    snow.name='站亭积雪';festive.name='候车点年饰';
    root.add(snow,festive);
    function detail(parent,shape,mat,x,y,z,w,h,d){
      const m=new T.Mesh(shape,mat);
      m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
    }
    for(const side of [-1,1]){
      const pitch=side*(.38+index*.055);
      detail(root,cube,tile,0,2.34,.134*side,1.51,.052,.32).rotation.x=pitch;
      detail(snow,cube,powder,0,2.379,.134*side,1.49,.04,.305).rotation.x=pitch;
      detail(root,cube,wood,side*.49,2.265,0,.115,.085,.51);
      const hanger=new T.Group();hanger.position.set(side*.691,2.29,0);
      hanger.name='站角灯笼';festive.add(hanger);
      detail(hanger,cube,cord,0,-.10,0,.011,.20,.011);
      detail(hanger,globe,silk,0,-.283,0,.118,.143,.118).name='灯笼绸面';
      for(const y of [-.155,-.411])detail(hanger,cube,metal,0,y,0,.124,.032,.124);
      for(const dx of [-.048,.048])for(const dy of [-.041,.041]){
        detail(hanger,loop,cord,dx,-.526+dy,0,1,1,1);
      }
      detail(hanger,cube,metal,0,-.526,0,.059,.059,.035).rotation.z=Math.PI/4;
      for(const dx of [-.02,0,.02])detail(hanger,cube,cord,dx,-.701,0,.014,.176,.014);
    }
    detail(root,ridge,tile,0,2.438,0,1.61,1.55,1.55);
    detail(snow,ridge,powder,0,2.467,0,1.59,1.45,1.46);
    festive.traverse(m=>m.userData.vehiclePart=true);
    snow.traverse(m=>m.userData.vehiclePart=true);
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#21463e';ctx.fillRect(0,0,512,256);
    ctx.strokeStyle='#d8b471';ctx.lineWidth=7;ctx.strokeRect(7,7,498,242);
    ctx.textAlign='center';ctx.fillStyle='#f4dca4';ctx.font='bold 55px serif';
    ctx.fillText('观光小巴  0'+(index+1),256,79);
    ctx.fillStyle='#fff8eb';ctx.font='bold 71px serif';ctx.fillText(name.split(' · ')[1],256,174);
    ctx.font='28px sans-serif';ctx.fillText('西大街  ·  候车处',256,226);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    const panel=new T.Mesh(new T.PlaneGeometry(1,.54),new T.MeshBasicMaterial({map,toneMapped:false}));
    panel.position.set(0,1.91,.047);root.add(panel);
    const back=panel.clone();back.position.z=-.047;back.rotation.y=Math.PI;root.add(back);
    scene.add(root);
    return {root,index,a,c,s,bx,bz,snow,festive,falls:Array(6).fill(-Infinity)};
  });
  let clock=0,previous=null;
  return (dt,eye,entered,wet=false,spring=false,night=false,snowing=false)=>{
    silk.emissiveIntensity=night?1.35:.04;
    clock+=dt;
    let near;
    for(const station of stations){
      const d=station.root.position.distanceTo(eye);
      station.root.visible=entered&&d<155;
      station.snow.visible=!!snowing;
      station.festive.visible=spring&&d<72;
      if(station.festive.visible)station.festive.children.forEach((hanger,i)=>{
        hanger.rotation.z=(wet?.085:.04)*Math.sin(clock*1.87+i*.62+station.index);
      });
      if(d<52&&entered)near=station;
    }
    queue.visible=!!(asset&&near&&near.index!==business.pickup);
    if(!queue.visible){previous=null;return;}
    const driving=cars?.driving&&cars.spec.id!=='helicopter';
    const {bx,bz,a,c,s}=near;
    for(let i=0;i<6;i++){
      if(!people[i]){
        const person=createPedestrianRig(asset,i,view);
        person.root.scale.setScalar(.87+i*.018);
        person.root.traverse(o=>{if(o.isMesh)o.userData.vehiclePart=true;});
        queue.add(person.root);people.push(person);
      }
      const person=people[i],u=1+i*.92,v=.25+.18*Math.sin(i*3.7);
      const x=bx+c*u+s*v,z=bz-s*u+c*v;
      const y=pavement.covers(x,z)?pavement(x,z):ground(x,z)+.12;
      person.root.position.set(x,y,z);person.root.rotation.y=a+(i%2?-.45:.48);
      const t=(clock+i*2.3)%11;
      // Track impacts per station, independently of the six recycled rigs.
      if(driving&&previous&&Math.abs(cars.speed)>1.8&&clock-near.falls[i]>=6.8&&
         pedestrianImpact(person.root.position,previous,cars.position,cars.heading,cars.spec.width,cars.spec.length)){
        near.falls[i]=clock;
      }
      const age=clock-near.falls[i];
      person.root.rotation.z=age<3.8?pedestrianFallPose(age):0;
      if(age<3.8){person.update(dt,0);continue;}
      person.update(dt,0,t<2.6?['watch','talk','look','nod'][i%4]:null,t/2.6);
    }
    previous=driving?cars.position.clone():null;
  };
}
