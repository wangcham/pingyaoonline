import * as T from 'three';
import {makeGrid,projectOnSegment,segments} from './geography.js';
import {createPedestrianRig} from './street-character.js';

function pedestrianRoutes(roads){
  const grid=makeGrid(64);
  const streets=new Set(['primary','secondary','tertiary','residential','living_street','unclassified','service']);
  for(const [type,width,name,points] of roads){
    const walking=['footway','pedestrian','path'].includes(type);
    if((!walking&&!streets.has(type))||name==='顺城路 × 上西关街')continue;
    const divided=name==='顺城北路'||name==='顺城南路';
    const sides=walking||divided?[1]:[-1,1];
    // 下西关街 has a custom cross section with paving from 4.91 to 7.4 m.
    let offset=walking?width*.22:width/2+.85;
    if(name==='下西关街')offset=6.1;
    if(divided)offset=5.8;
    for(const line of segments(points)){
      const {start:[x,z],end:[ex,ez],length}=line;
      if(length<5)continue;
      const dx=(ex-x)/length,dz=(ez-z)/length;
      const margin=offset+42;
      grid.add({line,dx,dz,offset,sides},Math.min(x,ex)-margin,Math.min(z,ez)-margin,
        Math.max(x,ex)+margin,Math.max(z,ez)+margin);
    }
  }
  return grid;
}

// A single depth-tested billboard keeps speech attached to its speaker even
// in fullscreen and prevents labels from showing through the city walls.
function createSpeechBubble(camera,world){
  const canvas=document.createElement('canvas');
  // Reuse a fixed-size GPU texture for up to three rows of 12 characters.
  const widthLimit=240,heightLimit=98;
  canvas.width=widthLimit*3;
  canvas.height=heightLimit*3;
  const ctx=canvas.getContext('2d');
  ctx.scale(3,3);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.minFilter=T.LinearFilter;
  map.generateMipmaps=false;
  const sprite=new T.Sprite(new T.SpriteMaterial({
    map,transparent:true,depthWrite:false,toneMapped:false,fog:false,sizeAttenuation:false,
  }));
  sprite.name='路人对话';
  sprite.raycast=()=>{}; // Speech is visual only, never a pick or collision target.
  sprite.center.set(.5,0);
  sprite.visible=false;
  function layout(phrase){
    const letters=Array.from(phrase);
    const rows=Math.ceil(letters.length/12);
    const columns=Math.ceil(letters.length/rows);
    const lines=[];
    for(let i=0;i<letters.length;i+=columns)lines.push(letters.slice(i,i+columns).join(''));
    const width=columns*17+36,height=lines.length*23+29;
    return {lines,width,height};
  }
  function write({lines,width,height}){
    ctx.clearRect(0,0,widthLimit,heightLimit);
    ctx.save();
    ctx.translate((widthLimit-width)/2,heightLimit-height);
    ctx.fillStyle='#fffaf0';
    ctx.strokeStyle='#503e32';
    ctx.lineWidth=1.6;
    ctx.beginPath();
    ctx.roundRect(2,2,width-4,height-14,13);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(width/2-7,height-13);
    ctx.lineTo(width/2,height-3);
    ctx.lineTo(width/2+7,height-13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle='#30261f';
    ctx.font='600 17px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    lines.forEach((line,i)=>ctx.fillText(line,width/2,20.5+i*23,width-24));
    ctx.restore();
    map.needsUpdate=true;
  }
  function resize(){
    const scale=2/(camera.projectionMatrix.elements[5]*Math.max(1,world.clientHeight));
    sprite.scale.set(widthLimit*scale,heightLimit*scale,1);
  }
  return {sprite,layout,write,resize};
}

export function createPedestrians({scene,camera,world,roads,asset,ground,pavement,blocked,cars,player,phrases}){
  if(!asset)return {update(){}};
  const routes=pedestrianRoutes(roads);
  const group=new T.Group();
  group.name='街道路人';
  scene.add(group);
  const walkers=[];
  const {sprite,layout,write,resize}=createSpeechBubble(camera,world);
  group.add(sprite);
  const eye=camera.position,center=new T.Vector3(Infinity,0,Infinity);
  const projected=new T.Vector3();
  let speaker,lastPhrase,bubbleSize,remaining=0,delay=.6,replenish=0;
  let greetingDelay=0;
  const breaks=['watch','look','stretch'];
  const onFootLimit=6,drivingLimit=3;
  let wasDriving=false;

  function hide(walker){
    walker.root.visible=false;
    if(speaker===walker){speaker=null;sprite.visible=false;}
  }

  // Off-screen placement and walking must not recenter the car's detailed
  // pavement cache. Feet return to the precise surface as it comes into range.
  function hasPavement(x,z){
    return !cars.driving||pavement.covers(x,z);
  }

  function occupied(x,z,except,gap){
    return walkers.some(other=>other!==except&&other.root.visible&&
      Math.hypot(other.root.position.x-x,other.root.position.z-z)<gap);
  }
  function clear(x,z,y){
    if(y< -1||blocked(x,y+1,z)||cars.contains(x,y+.9,z))return false;
    if(hasPavement(x,z)&&pavement.blocked(x,z,y))return false;
    return !player.visible||Math.hypot(player.position.x-x,player.position.z-z)>.9;
  }
  function populate(origin,slots,initial){
    const candidates=[];
    const driving=cars.driving;
    const minimum=driving?25:initial?3:21;
    const maximum=driving?40:31;
    const forwardX=-Math.sin(cars.heading),forwardZ=-Math.cos(cars.heading);
    const travel=Math.sign(cars.speed);
    if(initial&&!driving)camera.updateMatrixWorld();
    for(const route of routes.at(origin.x,origin.z)){
      const {line,dx,dz,offset,sides}=route;
      const {t,distance}=projectOnSegment([origin.x,origin.z],line);
      if(distance>maximum+offset)continue;
      const nearest=t*line.length;
      for(const side of sides){
        const across=side*offset;
        const startX=line.start[0]-dz*across,startZ=line.start[1]+dx*across;
        for(let step=-4;step<=4;step++){
          const jitter=step===0?0:Math.random()*3-1.5;
          const along=T.MathUtils.clamp(nearest+step*9+side*4.5+jitter,1.5,line.length-1.5);
          const x=startX+along*dx,z=startZ+along*dz;
          const range=Math.hypot(x-origin.x,z-origin.z);
          if(range<minimum||range>maximum)continue;
          const ahead=(x-origin.x)*forwardX+(z-origin.z)*forwardZ;
          if(driving&&Math.abs(cars.speed)>2&&ahead*travel<0)continue;
          let priority=range;
          if(initial&&!driving){
            projected.set(x,origin.y,z).applyMatrix4(camera.matrixWorldInverse);
            if(projected.z>=-camera.near||Math.abs(projected.x/projected.z)*camera.projectionMatrix.elements[0]>.85)priority+=maximum;
          }
          candidates.push({route,along,x,z,priority});
        }
      }
    }
    candidates.sort((a,b)=>a.priority-b.priority);
    for(const {route,along,x,z} of candidates){
      if(occupied(x,z,null,driving?7:4))continue;
      const y=ground(x,z);
      if(!clear(x,z,y))continue;
      let walker=walkers.find(w=>!w.root.visible);
      if(!walker){
        walker=createPedestrianRig(asset);
        walkers.push(walker);
        group.add(walker.root);
      }
      const towardsCamera=(eye.x-x)*route.dx+(eye.z-z)*route.dz;
      const direction=initial?(Math.random()<.5?-1:1):Math.sign(towardsCamera)||1;
      Object.assign(walker,{route,along,direction,speed:1.05+Math.random()*.55,pause:0,
        action:null,nextBreak:2+Math.random()*12,socialDelay:0,elapsed:0});
      walker.precise=hasPavement(x,z);
      walker.surfaceY=walker.precise?pavement(x,z):y;
      walker.root.position.set(x,walker.surfaceY,z);
      walker.root.rotation.y=Math.atan2(route.dx*direction,route.dz*direction);
      walker.root.visible=true;
      if(--slots===0)break;
    }
    center.copy(origin);
  }
  function startAction(w,name,duration,face){
    const p=w.root.position;
    const yaw=face?Math.atan2(face.x-p.x,face.z-p.z):w.root.rotation.y;
    w.action={name,duration,yaw,elapsed:0};
    w.nextBreak=9+Math.random()*13;
    w.socialDelay=duration+5;
    w.pause=0;
  }
  function turnTowards(w,yaw,dt){
    const diff=yaw-w.root.rotation.y;
    w.root.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-10*dt));
  }
  function meet(w){
    const p=w.root.position;
    const other=walkers.find(v=>v!==w&&v.root.visible&&v.route===w.route&&
      !v.action&&v.socialDelay<=0&&v.direction!==w.direction&&
      (v.along-w.along)*w.direction>0&&p.distanceToSquared(v.root.position)<1.65**2);
    if(!other)return;
    const duration=3.1+Math.random();
    startAction(w,'talk',duration,other.root.position);
    startAction(other,'nod',duration,p);
    // Leave the conversation in opposite directions along the same pavement.
    w.direction*=-1;
    other.direction*=-1;
  }
  function walk(w,dt){
    const p=w.root.position;
    const {dx,dz,line}=w.route;
    w.socialDelay-=dt;
    w.nextBreak-=dt;
    if(!w.action&&w.socialDelay<=0&&w.pause<=0)meet(w);
    if(!w.action&&w.nextBreak<=0){
      if(cars.driving&&greetingDelay<=0&&p.distanceToSquared(cars.position)<12**2){
        startAction(w,'wave',2.8,cars.position);
        greetingDelay=12;
      }else{
        const name=breaks[Math.floor(Math.random()*breaks.length)];
        startAction(w,name,name==='watch'?2.3:3.2);
      }
    }
    if(w.action){
      const action=w.action;
      action.elapsed+=dt;
      const progress=Math.min(1,action.elapsed/action.duration);
      const yaw=progress<.84?action.yaw:Math.atan2(dx*w.direction,dz*w.direction);
      turnTowards(w,yaw,dt);
      w.update(dt,0,action.name,progress);
      if(progress===1)w.action=null;
      return;
    }
    if(w.pause>0){
      w.pause-=dt;
      w.update(dt,0);
      return;
    }
    const step=w.direction*w.speed*dt;
    const x=p.x+dx*step,z=p.z+dz*step;
    const precise=hasPavement(x,z);
    const y=precise?pavement(x,z,w.surfaceY):ground(x,z);
    // A walker may have taken its last step outside the cache. Blend the
    // base-height correction for that transition without treating it as a curb.
    if(w.along+step<.6||w.along+step>line.length-.6||(w.precise&&precise&&Math.abs(y-w.surfaceY)>.32)||
       !clear(x,z,y)||occupied(x,z,w,.85)){
      w.direction*=-1;
      w.pause=.6+Math.random()*1.4;
      w.update(dt,0);
      return;
    }
    turnTowards(w,Math.atan2(dx*w.direction,dz*w.direction),dt);
    w.along+=step;
    w.precise=precise;
    w.surfaceY=y;
    p.set(x,cars.driving?T.MathUtils.damp(p.y,y,18,dt):y,z);
    w.update(dt,w.speed);
  }
  function visibleSpeaker(w,size){
    if(!w.root.visible)return false;
    projected.copy(w.root.position);
    projected.y+=w.height+.16;
    if(projected.distanceToSquared(eye)>24*24)return false;
    projected.applyMatrix4(camera.matrixWorldInverse);
    if(projected.z>=-camera.near)return false;
    projected.applyMatrix4(camera.projectionMatrix);
    const fitsWidth=(1-Math.abs(projected.x))*world.clientWidth>(size?.width??0)+8;
    const fitsHeight=(1-projected.y)*world.clientHeight>2*(size?.height??0)+8;
    return fitsWidth&&fitsHeight&&projected.y>-.75;
  }
  function dialogueContext(w){
    if(w.action)return 'chat';
    const p=w.root.position;
    if(cars.driving&&p.distanceToSquared(cars.position)<16**2){
      const dx=p.x-cars.position.x,dz=p.z-cars.position.z;
      const sin=Math.sin(cars.heading),cos=Math.cos(cars.heading);
      const closingSpeed=cars.speed*(-dx*sin-dz*cos)/Math.max(1,Math.hypot(dx,dz));
      if(closingSpeed>8&&Math.abs(dx*cos-dz*sin)<5)return 'traffic';
      if(Math.random()<.3)return 'car';
    }
    return greetingDelay<=0?'greeting':'chat';
  }
  function speak(dt){
    const lines=phrases();
    if(speaker||delay<=dt)camera.updateMatrixWorld();
    if(speaker){
      remaining-=dt;
      if(remaining<=0||!visibleSpeaker(speaker,bubbleSize)||!lines.length){
        sprite.visible=false;
        speaker=null;
        delay=.5+Math.random()*1.5;
      }
    }
    if(!speaker){
      delay-=dt;
      if(delay>0||!lines.length)return;
      const choices=walkers.filter(w=>(!w.action||
        (w.action.name==='talk'&&w.action.duration-w.action.elapsed>1.6))&&visibleSpeaker(w));
      let context;
      while(choices.length){
        const chatting=choices.findIndex(w=>w.action);
        const index=chatting>=0?chatting:Math.floor(Math.random()*choices.length);
        const [w]=choices.splice(index,1);
        context=dialogueContext(w);
        let pool=phrases(context);
        if(!pool.length&&context!=='chat'){context='chat';pool=phrases(context);}
        if(!pool.length&&!w.action){context='greeting';pool=phrases(context);}
        if(!pool.length)continue;
        const options=pool.filter(line=>line!==lastPhrase);
        const phrase=options[Math.floor(Math.random()*options.length)]??pool[0];
        const size=layout(phrase);
        if(!visibleSpeaker(w,size))continue;
        speaker=w;
        bubbleSize=size;
        lastPhrase=phrase;
        break;
      }
      if(!speaker){delay=.35;return;}
      write(bubbleSize);
      remaining=3.5+Math.random()*1.5;
      if(speaker.action){
        remaining=Math.min(remaining,speaker.action.duration-speaker.action.elapsed+.7);
      }else{
        const greet=context==='greeting';
        const listener=cars.driving?cars.position:player.visible?player.position:eye;
        startAction(speaker,greet?'wave':'talk',remaining,listener);
        if(greet)greetingDelay=12;
      }
      sprite.visible=true;
    }
    sprite.position.copy(speaker.root.position);
    sprite.position.y+=speaker.height+.16;
    resize();
    sprite.material.opacity=Math.min(1,remaining*4);
  }
  function update(dt,active){
    group.visible=active&&eye.y-ground(eye.x,eye.z)<32;
    if(!group.visible){
      speaker=null;
      sprite.visible=false;
      delay=.6;
      greetingDelay=0;
      return;
    }
    const driving=cars.driving;
    const origin=driving?cars.position:eye;
    const limit=driving?drivingLimit:onFootLimit;
    if(!driving)pavement.prepare(origin.x,origin.z,36);
    let count=0;
    for(const w of walkers){
      if(!w.root.visible)continue;
      const p=w.root.position;
      if(Math.hypot(p.x-origin.x,p.z-origin.z)>(driving?51:34)||cars.contains(p.x,p.y+.9,p.z)){
        hide(w);
      }else{
        count++;
      }
    }
    // Keep the closest people already on the street when getting in the car.
    if(driving&&!wasDriving&&count>limit){
      const closest=walkers.filter(w=>w.root.visible).sort((a,b)=>
        a.root.position.distanceToSquared(origin)-b.root.position.distanceToSquared(origin));
      closest.slice(limit).forEach(hide);
      count=limit;
    }
    if(driving!==wasDriving)replenish=0;
    wasDriving=driving;
    replenish-=dt;
    greetingDelay-=dt;
    if(count<limit&&replenish<=0){
      const initial=center.distanceToSquared(origin)>55**2||!walkers.length;
      populate(origin,driving?1:initial?limit-count:Math.min(2,limit-count),initial);
      replenish=driving?.8:1.8;
    }
    for(const w of walkers){
      if(!w.root.visible)continue;
      w.elapsed+=dt;
      const distant=w.root.position.distanceToSquared(eye)>18**2;
      if(driving&&distant&&w.elapsed<1/15)continue;
      walk(w,w.elapsed);
      w.elapsed=0;
    }
    speak(dt);
  }
  return {update};
}
