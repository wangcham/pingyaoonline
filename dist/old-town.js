import * as T from 'three';
import {createOldTownLayout,townWorld} from './old-town-layout.js';
import {createUrbanBatch} from './urban-batch.js';
import {createPavingMaterial} from './paving.js';

export function addOldTownCourtyards(scene,plots=createOldTownLayout()){
  const a=createUrbanBatch(scene,{paving:createPavingMaterial('yard')}),lanternPositions=[];
  const bricks=['#b8a68b','#c4b697','#a6ae98','#c7bba3'],roofs=['#64716b','#737a6c','#7c796b'];
  for(const p of plots){
    const wall=bricks[p.variant%bricks.length],tile=roofs[p.variant%roofs.length],wood=['#98563b','#884339','#776044','#a16943'][p.variant%4];
    function box(color,x,y,z,w,h,d,rotation=0){const [px,pz]=townWorld(p.x+x,p.z+z);a.box(color,px,y,pz,w,h,d,p.angle+rotation);}
    function room(x,z,w,d,h,rotation=0,frontage=false){
      const [px,pz]=townWorld(p.x+x,p.z+z),angle=p.angle+rotation;
      a.box(wall,px,h/2+.2,pz,w,h,d,angle);
      a.part('roof',tile,px,h+.25,pz,w+.7,1.55,d+.8,angle);
      a.box('#626765',px,h+1.85,pz,w+.5,.16,.15,angle);
      for(const t of [-.3,0,.3]){
        const xx=x+w*t*Math.cos(rotation)+(d/2+.04)*Math.sin(rotation),zz=z-w*t*Math.sin(rotation)+(d/2+.04)*Math.cos(rotation);
        box(wood,xx,h*.46,zz,w*.18,h*.63,.12,rotation);
        if(t!==0){
          const [wx,wz]=townWorld(p.x+xx+.085*Math.sin(rotation),p.z+zz+.085*Math.cos(rotation));
          a.window('#b6b39a',wx,h*.62,wz,w*.14,h*.29,.035,angle);
        }
        box('#c6ac72',xx,h*.58,zz,w*.18,.07,.17,rotation);
      }
      if(frontage){
        const zz=z+d/2+.4;box(wood,x,h-.3,zz,w*.75,.55,.2);
        box('#bca16b',x,h-.3,zz+.11,w*.62,.055,.04);
        for(const side of [-1,1]){
          box('#477665',x+side*w*.32,h-.8,zz,w*.22,.32,.16);
          const [lx,lz]=townWorld(p.x+x+side*w*.3,p.z+zz+.12);
          a.part('lantern','#b3412c',lx,2.2,lz,.48,.65,.48);
          lanternPositions.push(new T.Vector3(lx,2.2,lz));
          box('#d1aa5e',x+side*w*.3,1.82,zz+.12,.04,.24,.04);
        }
        box('#665d4d',x,.18,zz,w+.2,.3,.65);
      }
    }
    const [x,z]=p.world;a.part('paving','#ffffff',x,.03,z,p.w,.06,p.d,p.angle);
    room(0,-p.d/2+3.4,p.w-1,6,4.4+p.variant*.13);
    for(const side of [-1,1])room(side*(p.w/2-2.4),0,p.d-14,4.1,3.8,side*Math.PI/2);
    const wing=(p.w-3.2)/2;
    for(const side of [-1,1])room(side*(1.6+wing/2),p.d/2-2.6,wing-1,4.2,3.7,0,true);
    // Boundary walls and an open entrance form a real void instead of a solid block.
    for(const side of [-1,1]){
      box(wall,side*p.w/2,1.25,0,.35,2.5,p.d);
      box('#505957',side*p.w/2,2.55,0,.5,.14,p.d);
      box(wall,side*(p.w/4+.8),1.25,p.d/2,(p.w-3.2)/2,2.5,.35);
    }
    box(wood,0,2.8,p.d/2,3.5,.3,.6);
    for(const side of [-1,1]){
      box('#924738',side*1.64,1.42,p.d/2+.04,.17,2.7,.3);
      box('#c3a36a',side*1.64,2.65,p.d/2+.21,.18,.12,.04);
    }
    // Plants stay inside the courtyard footprint; the gate remains open.
    const gardenX=p.w/2-5.1,gardenZ=2;
    box('#927354',gardenX,.25,gardenZ,1.15,.5,1.15);
    const [gx,gz]=townWorld(p.x+gardenX,p.z+gardenZ);
    a.part('foliage','#64854e',gx,1.08,gz,1.45,1.25,1.4);
    if(p.variant%2===0){box('#705139',gardenX,1.5,gardenZ,.15,2.5,.15);a.part('foliage','#789354',gx,2.75,gz,2.3,2.15,2.2);}
    if(p.variant%3===0){
      box('#777974',0,.24,0,2,.48,1.2);
      box('#605445',-p.w/2+4,.35,3,1.6,.7,.8);
    }
  }
  const group=a.finish();group.name='古城内部连续院落（布局示意）';group.userData.courtyardCount=plots.length;
  group.userData.approximate=true;return {group,plots,lanternPositions};
}
