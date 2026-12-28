import * as T from 'three';
import {roadEvidenceFor} from './road-evidence.js';
import {stationApproach} from './station-crowd.js';
import {mapData} from './map-data.js';
import {surveyedPavingWidth} from './street-survey.js';
import {createRingQuery,makeGrid,projectOnSegment,segments} from './geography.js';
import {streetPopulation,pedestrianImpact,pedestrianFallPose} from './street-life-rules.js';
import {createPedestrianRig,createPedestrianView,pedestrianGeometry} from './street-character.js';
import {lifeOverlay} from './life-motion.js';
import {pedestrianDistrict,pedestrianDay,pedestrianProfile,pedestrianStyle,pedestrianTurnout} from './pedestrian-life.js';
import {lifeWeather} from './life-weather.js';
import {cityActivity} from './city-activity.js';
import {schoolBackpack} from './school-crowd.js';

export function residentBag(rig,role,index){
  const student=role==='学生';
  if(student)rig.pack=schoolBackpack(rig.root,index,rig.pack);
  if(rig.pack)rig.pack.visible=student;
}

export function prepareResident(rig,source,style,role){
  rig.overlay?.restore();
  rig.overlay?.apply(1,['',false,0,0],0);
  rig.fall=null;
  rig.root.userData.gender=style%2+1;
  if(rig.style!==style){
    rig.skin??=rig.root.getObjectByProperty('isSkinnedMesh',true);
    rig.skin.geometry=pedestrianGeometry(source,style%6);
    dressResident(rig,style);
    rig.style=style;
  }
  residentBag(rig,role,style);
}

export function poseResident(rig,elapsed,gesture,seconds,shade){
  const pose=gesture==='phone'||gesture==='dance'?gesture:'';
  if(!rig.overlay&&!pose&&!shade)return;
  rig.overlay??=lifeOverlay(rig.root);
  rig.overlay.apply(elapsed,[pose,shade,0,0],seconds);
}

export function pedestrianRoutes(roads,walkways=[]){
  // Use the rendered sidewalks on rebuilt boulevards, including the older
  // school paving. Generic centreline offsets would put walkers on hedges.
  const byName=new Map(walkways.filter(w=>Number.isFinite(w.west)).map(w=>[w.street,w]));
  const walks=walkways.flatMap(w=>w.lines.map(points=>['footway',0,'',points]));
  const grid=makeGrid(64),town=createRingQuery(mapData.wall);
  const streets=new Set(['primary','secondary','tertiary','residential','living_street','unclassified','service']);
  for(const road of [...roads,...walks]){
    const [type,width,name,points]=road;
    const walking=['footway','pedestrian','path'].includes(type);
    if((!walking&&!streets.has(type))||name==='顺城路 × 上西关街')continue;
    const divided=name==='顺城北路'||name==='顺城南路';
    const paired=['双林大道','曙光街','城南路','康宁路','学府东街','学府西街','柳根街'].includes(name)&&roadEvidenceFor(road).oneway==='yes';
    const sidewalkSides=walking||divided||paired?[1]:[-1,1];
    const walk=byName.get(name);
    // 下西关街 has a custom cross section with paving from 4.91 to 7.4 m.
    let sidewalk=walking?width*.22:width/2+.85;
    if(name==='下西关街')sidewalk=6.1;
    if(divided)sidewalk=5.8;
    if(name==='上东关街'||name==='下东关街')sidewalk=width/2+1.55;
    for(let line of segments(points)){
      if(walk){
        const [a,b]=[line.start,line.end],dx=b[0]-a[0];
        if(a[0]>=walk.west&&a[0]<=walk.east&&b[0]>=walk.west&&b[0]<=walk.east)continue;
        const clip=p=>{
          if(p[0]<walk.west||p[0]>walk.east||!dx)return p;
          const x=Math.min(a[0],b[0])<walk.west?walk.west:walk.east;
          return [x,a[1]+(x-a[0])*(b[1]-a[1])/dx];
        };
        line=segments([clip(a),clip(b)])[0];
        if(!line)continue;
      }
      const {start:[x,z],end:[ex,ez],length}=line;
      if(length<5)continue;
      const dx=(ex-x)/length,dz=(ez-z)/length;
      // The old town shares its stone lanes with pedestrians. Keep both
      // walking lines inside the paving, clear of stalls and shop thresholds.
      const inTown=town.contains(x,z)&&town.contains(ex,ez)&&town.contains((x+ex)/2,(z+ez)/2);
      const paved=inTown?surveyedPavingWidth(road):width;
      const offset=inTown?Math.max(0,paved/2-.85):sidewalk;
      const sides=inTown?(paved>=3?[-1,1]:[1]):sidewalkSides;
      const margin=offset+42;
      grid.add({line,dx,dz,offset,sides,inTown,name,kind:type,width},Math.min(x,ex)-margin,Math.min(z,ez)-margin,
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

// The same skeleton may switch roles after recycling. Reuse each prop and
// share the grey hair colours across all instances of the same outfit.
const elderWardrobe=new WeakMap();
export function dressResident(w,index){
  const root=w.root;
  if(w.shopping){
    w.shopping.bag.visible=index%5===1;
    w.carry=undefined;
  }
  if(index%5===0){
    root.userData.role='散步老人';
    const skin=root.getObjectByProperty('isSkinnedMesh',true);
    const source=skin.geometry;
    if(!elderWardrobe.has(source))elderWardrobe.set(source,[]);
    const outfits=elderWardrobe.get(source);
    if(outfits[index%2]){skin.geometry=outfits[index%2];return;}
    const g=new T.BufferGeometry();
    g.setIndex(source.index);
    for(const [key,attr] of Object.entries(source.attributes))g.setAttribute(key,attr);
    const p=source.attributes.position,c=source.attributes.color.clone();
    for(let i=0;i<p.count;i++){
      if(p.getY(i)>1.56&&(p.getY(i)>1.626||p.getZ(i)<.02)&&c.getX(i)<.07){
        const grey=index%2?.32:.49;
        c.setXYZ(i,grey,grey*.98,grey*.94);
      }
    }
    g.setAttribute('color',c);skin.geometry=g;outfits[index%2]=g;
  }else if(index%5===1){
    root.userData.role='购物居民';
    const color=index%2?0xb89058:0x568278;
    if(w.shopping){
      w.shopping.paper.color.setHex(color);
      w.carry=w.shopping.carry;
      return;
    }
    const hand=root.getObjectByName('ElbowL'),bag=new T.Group();
    bag.name='居民购物袋';root.add(bag);
    const cube=new T.BoxGeometry();
    const paper=new T.MeshStandardMaterial({color});
    const strap=new T.MeshStandardMaterial({color:0x594b36});
    function piece(y,z,width,height,depth,material){
      const m=new T.Mesh(cube,material);
      m.scale.set(width,height,depth);m.position.set(0,y,z);
      m.userData.vehiclePart=true;bag.add(m);
    }
    piece(-.25,0,.15,.28,.245,paper);
    piece(-.017,0,.016,.014,.146,strap);
    for(const side of [-1,1])piece(-.069,side*.069,.014,.115,.014,strap);
    w.carry=()=>{
      bag.visible=w.fall===null;
      if(!bag.visible)return;
      const grip=bag.position.set(0,-.25,0);
      for(let joint=hand;joint&&joint!==root;joint=joint.parent){
        joint.updateMatrix();grip.applyMatrix4(joint.matrix);
      }
      bag.rotation.x=.12*Math.sin(grip.z*5);
    };
    w.shopping={bag,paper,carry:w.carry};
  }else root.userData.role='街坊';
}

export function createPedestrians({scene,camera,world,view:sharedView,roads,walkways,asset,ground,pavement,blocked,cars,player,phrases,spacing=9,minutes=()=>840,weather=()=>'clear',wave=()=>false}){
  if(!asset)return {update(){}};
  const view=sharedView??createPedestrianView(camera);
  const routes=pedestrianRoutes(roads,walkways);
  const group=new T.Group();
  group.name='街道路人';
  scene.add(group);
  const walkers=[];
  const sourceGeometry=asset.scene.getObjectByProperty('isSkinnedMesh',true).geometry;
  const {sprite,layout,write,resize}=createSpeechBubble(camera,world);
  group.add(sprite);
  const eye=camera.position,lastOrigin=new T.Vector3(Infinity,0,Infinity);
  const projected=new T.Vector3();
  let speaker,lastPhrase,bubbleSize,remaining=0,delay=.6,replenish=0,departAfter=0;
  let greetingDelay=0;
  const breaks=['watch','look','stretch'];
  let previousCar=null;
  let previousPlayer,previousSpeed=0,horn=0,elapsed=0,day,climate,pace=1;
  let wasDriving=false,wasWaving=false,waveUntil=0,brakeUntil=0;

  function hide(walker){
    walker.active=false;
    walker.root.visible=false;
    if(speaker===walker){speaker=null;sprite.visible=false;}
  }

  // Off-screen placement and walking must not recenter the car's detailed
  // pavement cache. Feet return to the precise surface as it comes into range.
  function hasPavement(x,z){
    return pavement.covers(x,z);
  }

  function occupied(x,z,except,gap){
    return walkers.some(other=>other!==except&&other.active&&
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
    const minimum=driving?25:initial?3:26;
    const maximum=driving?40:36;
    const forwardX=-Math.sin(cars.heading),forwardZ=-Math.cos(cars.heading);
    const travel=Math.sign(cars.speed);
    for(const route of routes.at(origin.x,origin.z)){
      const {line,dx,dz,offset,sides,inTown}=route;
      const {t,distance}=projectOnSegment([origin.x,origin.z],line);
      if(distance>maximum+offset)continue;
      const nearest=t*line.length;
      for(const side of sides){
        const count=Math.ceil(36/spacing);
        for(let step=-count;step<=count;step++){
          // Stagger residents instead of spawning matched pairs across a lane.
          const jitter=inTown?(Math.random()-.5)*5:step===0?0:Math.random()*3-1.5;
          const along=T.MathUtils.clamp(nearest+step*spacing+side*spacing/2+jitter,1.5,line.length-1.5);
          const across=side*offset*(inTown?.74+Math.random()*.36:1);
          const x=line.start[0]+along*dx-dz*across,z=line.start[1]+along*dz+dx*across;
          const range=Math.hypot(x-origin.x,z-origin.z);
          if(range<minimum||range>maximum)continue;
          const ahead=(x-origin.x)*forwardX+(z-origin.z)*forwardZ;
          if(driving&&Math.abs(cars.speed)>2&&ahead*travel<0)continue;
          let priority=range;
          if(!driving||initial){
            projected.set(x,origin.y,z).applyMatrix4(camera.matrixWorldInverse);
            const aheadOfCamera=projected.z< -camera.near&&Math.abs(projected.x/projected.z)*camera.projectionMatrix.elements[0]<=.85;
            if(!aheadOfCamera){
              if(!initial)continue;
              priority+=inTown?10:maximum;
            }
          }
          candidates.push({route,along,x,z,priority});
        }
      }
    }
    candidates.sort((a,b)=>a.priority-b.priority);
    for(const {route,along,x,z} of candidates){
      if(occupied(x,z,null,driving?7:route.inTown?3:4))continue;
      const y=ground(x,z);
      if(!clear(x,z,y))continue;
      let walker=walkers.find(w=>!w.active);
      if(!walker){
        walker=createPedestrianRig(asset,0,view);
        walkers.push(walker);
        group.add(walker.root);
      }
      const towardsCamera=(eye.x-x)*route.dx+(eye.z-z)*route.dz;
      const direction=initial?(Math.random()<.5?-1:1):Math.sign(towardsCamera)||1;
      const zone=pedestrianDistrict(x,z,route);
      // Keep the established neighbourhood elder and shopper on local
      // daytime streets. All other slots follow the district timetable.
      const local=['west','street','school'].includes(zone)&&day.minute>=360&&day.minute<1260;
      let profile=local&&walkers[0]===walker?['老人','散步','stretch']:
        local&&walkers[1]===walker?['居民','购物','look']:null;
      for(let attempt=0;!profile&&attempt<6;attempt++){
        profile=pedestrianProfile(zone,Math.floor(Math.random()*1000));
        if(pedestrianTurnout(zone,profile,day,1)>Math.random())break;
        profile=null;
      }
      profile??=['居民','散步','look'];
      const [role,activity,gesture]=profile;
      Object.assign(walker.root.userData,{zone,residentRole:role,activity,reaction:null});
      prepareResident(walker,sourceGeometry,pedestrianStyle(profile,Math.floor(Math.random()*65536)),role);
      Object.assign(walker,{route,along,direction,speed:.65+Math.random()*1.15,pause:0,
        action:null,nextBreak:2+Math.random()*12,socialDelay:0,elapsed:0,gesture,reactAfter:0,
        nearby:false,alertAfter:0,period:profile[3],
        across:(z-route.line.start[1])*route.dx-(x-route.line.start[0])*route.dz});
      if(walker.root.userData.role==='散步老人'){
        walker.speed=.65+Math.random()*.25;
        walker.nextBreak=2+Math.random()*4;
      }else if(walker.carry)walker.speed=1.03+Math.random()*.33;
      if(activity==='夜跑')walker.speed=2.3+Math.random()*.45;
      else if(role==='老人')walker.speed=.78+Math.random()*.16;
      walker.precise=hasPavement(x,z);
      walker.surfaceY=walker.precise?pavement(x,z):y;
      walker.root.position.set(x,walker.surfaceY,z);
      walker.root.rotation.y=Math.atan2(route.dx*direction,route.dz*direction);
      walker.root.rotation.z=0;
      walker.fall=null;walker.immunity=0;
      walker.root.scale.setScalar((role==='学生'?.85:.91)+Math.random()*.15);
      walker.active=true;
      walker.root.visible=false;
      if(--slots===0)break;
    }
  }
  function startAction(w,name,duration,face,reaction=null){
    const p=w.root.position;
    const yaw=face?Math.atan2(face.x-p.x,face.z-p.z):w.root.rotation.y;
    w.action={name,duration,yaw,elapsed:0};
    w.root.userData.reaction=reaction;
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
    const other=walkers.find(v=>v!==w&&v.active&&v.fall===null&&v.route===w.route&&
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
        const name=Math.random()<.72?w.gesture:breaks[Math.floor(Math.random()*breaks.length)];
        startAction(w,name,name==='dance'?9:name==='watch'?2.3:3.2);
      }
    }
    if(w.action){
      const action=w.action;
      action.elapsed+=dt;
      const progress=Math.min(1,action.elapsed/action.duration);
      const yaw=progress<.84?action.yaw:Math.atan2(dx*w.direction,dz*w.direction);
      turnTowards(w,yaw,dt);
      w.update(dt,0,action.name,progress);
      if(progress===1){w.action=null;w.root.userData.reaction=null;}
      return;
    }
    if(w.pause>0){
      w.pause-=dt;
      w.update(dt,0);
      return;
    }
    const step=w.direction*w.speed*pace*dt;
    const lateral=(p.z-line.start[1])*dx-(p.x-line.start[0])*dz;
    let shift=T.MathUtils.clamp(w.across-lateral,-dt*.55,dt*.55);
    const safe=(x,z)=>clear(x,z,w.surfaceY)&&!occupied(x,z,w,.82);
    const ahead=w.direction*1.1;
    if(!safe(p.x+dx*ahead,p.z+dz*ahead)){
      for(const s of [.74,-.74]){
        const side=w.across+s-lateral;
        if(safe(p.x+dx*ahead-dz*side,p.z+dz*ahead+dx*side)){
          shift=T.MathUtils.clamp(side,-dt*.92,dt*.92);break;
        }
      }
    }
    const x=p.x+dx*step-dz*shift,z=p.z+dz*step+dx*shift;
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
    w.update(dt,w.speed*pace);
  }
  function visibleSpeaker(w,size){
    if(!w.root.visible||w.fall!==null)return false;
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
  function update(dt,active,streetActivity){
    group.visible=active&&eye.y-ground(eye.x,eye.z)<32;
    if(!group.visible){
      speaker=null;
      sprite.visible=false;
      delay=.6;
      greetingDelay=0;
      previousCar=null;
      previousPlayer=null;
      brakeUntil=waveUntil=horn=0;
      wasDriving=wasWaving=false;
      return;
    }
    const driving=cars.driving;
    elapsed+=dt;
    const minute=minutes(),epoch=(Math.floor(Date.now()/86400000+8/24)*1440+minute-480)*60000;
    const report=weather(),activity=streetActivity??cityActivity(epoch,report?.mode??report);
    climate=lifeWeather(report,minute/60);
    day=pedestrianDay(epoch,activity);
    pace=activity.pace*climate.pace;
    const stride=previousPlayer&&player.visible?player.position.distanceTo(previousPlayer):0;
    const running=stride>dt*3.5&&stride<3;
    // Keep one-shot signals long enough for the slowest off-camera update.
    // Holding a gesture or standing close must not restart a reaction.
    const waving=!driving&&wave();
    if(waving&&!wasWaving)waveUntil=elapsed+.35;
    wasWaving=waving;
    if(driving&&wasDriving&&Math.abs(previousSpeed)>2&&Math.abs(previousSpeed)-Math.abs(cars.speed)>dt*4)
      brakeUntil=elapsed+.3;
    if(!driving)brakeUntil=horn=0;
    const origin=driving?cars.position:eye;
    if(!sharedView)view.refresh(driving);
    const limit=stationApproach(origin.x,origin.z)?2:Math.min(12,Math.round(streetPopulation(minute).walkers*climate.flow));
    if(!driving)pavement.prepare(origin.x,origin.z,36);
    let count=0,depart,departExpired=false,priority=-Infinity;
    for(const w of walkers){
      if(!w.active)continue;
      const p=w.root.position;
      // Free distant off-screen slots for the street ahead, keeping nearby
      // walkers around the player even when the camera faces the other way.
      const rangeSq=(p.x-origin.x)**2+(p.z-origin.z)**2;
      if(rangeSq>(driving?70:48)**2||
         (rangeSq>(driving?40:26)**2&&w.fall===null&&!view.contains(w.root))){
        hide(w);
      }else{
        count++;
        // Keep conversations and falls intact. When an activity finishes,
        // let that household leave before retiring an ordinary passer-by.
        if(elapsed<departAfter||w.fall!==null||w.immunity||w===speaker||w.action)continue;
        const expired=day.levels[w.period]===0||
          w.root.userData.activity==='购物'&&(minute<360||minute>=1260);
        const rank=w.root.visible?rangeSq:Infinity;
        if(expired&&!departExpired||expired===departExpired&&rank>priority){
          priority=rank;depart=w;departExpired=expired;
        }
      }
    }
    // A large time-slider jump or sudden storm must not clear the whole
    // street in a frame, or leave schoolchildren on the route all night.
    if(depart&&(count>limit||departExpired)){
      hide(depart);count--;
      departAfter=elapsed+.85+Math.random()*.65;
    }
    // A search or a map jump can land on another street during the refill timer.
    const initial=lastOrigin.distanceToSquared(origin)>36**2;
    lastOrigin.copy(origin);
    if(driving!==wasDriving||initial)replenish=0;
    wasDriving=driving;
    replenish-=dt;
    greetingDelay-=dt;
    if(count<limit&&replenish<=0){
      populate(origin,initial?limit-count:driving?1:Math.min(2,limit-count),initial);
      replenish=driving?.8:1.8;
    }
    let incident;
    for(const w of walkers){
      if(!w.active)continue;
      w.immunity=Math.max(0,w.immunity-dt);
      if(w.fall===null&&w.immunity===0&&cars.driving&&cars.spec?.id!=='helicopter'&&Math.abs(cars.speed)>1.8&&
         pedestrianImpact(w.root.position,previousCar,cars.position,cars.heading,cars.spec?.width,cars.spec?.length)){
        w.fall=0;w.action=null;
        w.root.userData.reaction='impact';
        if(speaker===w){speaker=null;sprite.visible=false;}
      }
      if(w.fall!==null&&w.fall<.35)incident=w.root.position;
    }
    for(const w of walkers){
      if(!w.active)continue;
      if(w.fall!==null){
        w.overlay?.restore();
        poseResident(w,.4,'',elapsed,false);
        w.fall+=dt;
        w.root.rotation.z=pedestrianFallPose(w.fall);
        w.update(dt,0);
        if(w.root.visible)w.carry?.();
        if(w.fall>=3.8){w.fall=null;w.root.rotation.z=0;w.root.userData.reaction=null;w.immunity=3;w.pause=.8;}
        continue;
      }
      w.elapsed+=dt;
      const distant=w.root.position.distanceToSquared(eye)>18**2;
      // Turning back must reveal the same walkers immediately. Keep their
      // logical positions moving even when we skip skeletal animation.
      if(w.elapsed<.2){
        if(!view.contains(w.root)){
          w.root.visible=false;
          continue;
        }
        if(w.root.visible&&distant&&w.elapsed<1/15)continue;
      }
      if(!w.immunity){
        const p=w.root.position;
        const source=driving?cars.position:player.visible?player.position:null;
        const d=source?p.distanceTo(source):Infinity;
        const approach=driving&&previousCar&&d<7&&d<p.distanceTo(previousCar)&&Math.abs(cars.speed)>2;
        const greeting=!driving&&elapsed<waveUntil&&d<10;
        const alarm=driving&&(horn>0&&d<18||elapsed<brakeUntil&&d<11);
        const startled=d<6&&(alarm||approach)||running&&d<2;
        const watch=incident&&p.distanceToSquared(incident)<8**2;
        const notice=d<1.8&&!w.nearby||approach||running&&d<4.8;
        if(d>3)w.nearby=false;
        else if(d<1.8)w.nearby=true;
        const alert=alarm||greeting||startled||watch;
        if(alert?elapsed>w.alertAfter:notice&&elapsed>w.reactAfter){
          const name=startled?'startle':watch?'watch':greeting?'wave':'look';
          if(speaker===w){speaker=null;sprite.visible=false;delay=1;}
          startAction(w,name,name==='wave'?2.2:name==='watch'?2.7:1.25,name==='watch'?incident:source,name);
          if(alert)w.alertAfter=elapsed+4.5;
          w.reactAfter=elapsed+5+Math.random()*3;
        }
      }
      w.overlay?.restore();
      walk(w,w.elapsed);
      poseResident(w,w.elapsed,w.action?.name,elapsed,climate.umbrella&&!w.carry);
      if(w.root.visible)w.carry?.();
      w.elapsed=0;
    }
    previousCar=driving&&cars.position?{x:cars.position.x,y:cars.position.y,z:cars.position.z}:null;
    previousSpeed=cars.speed;
    previousPlayer=player.visible?player.position.clone():null;
    horn=Math.max(0,horn-dt);
    speak(dt);
  }
  let honked=-Infinity;
  return {update,honk(){
    if(!cars.driving||cars.spec?.id==='helicopter'||elapsed-honked<2.5)return;
    horn=.3;honked=elapsed;
    window.dispatchEvent(new CustomEvent('street-horn',{detail:{x:cars.position.x,z:cars.position.z}}));
  }};
}
