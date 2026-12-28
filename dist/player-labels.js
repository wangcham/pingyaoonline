import * as T from 'three';
import {reactions} from './street-games.js';

// Screen-facing sprites still use the scene depth buffer, so walls hide them.
function makeSprite(text,emoji=false){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  const font=emoji?'76px "Segoe UI Emoji","Apple Color Emoji",sans-serif':'600 42px system-ui,sans-serif';
  ctx.font=font;
  canvas.width=emoji?108:Math.ceil(ctx.measureText(text).width)+36;
  canvas.height=emoji?108:66;
  if(!emoji){
    ctx.fillStyle='rgba(0,0,0,.62)';
    ctx.fillRect(0,0,canvas.width,canvas.height);
  }else{
    ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=5;ctx.shadowOffsetY=3;
  }
  ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='white';
  ctx.fillText(text,canvas.width/2,canvas.height/2);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.minFilter=T.LinearFilter;map.generateMipmaps=false;
  const sprite=new T.Sprite(new T.SpriteMaterial({map,sizeAttenuation:false,depthWrite:false,fog:false,toneMapped:false}));
  sprite.center.set(.5,0);
  sprite.frustumCulled=false;
  return sprite;
}

function remove(sprite){
  if(!sprite)return;
  sprite.removeFromParent();
  sprite.material.map.dispose();
  sprite.material.dispose();
}

export function createPlayerLabels({el,scene,camera,player,business,rides,peers,displayName,send,reset,notify}){
  const button=el('emotes'),picker=el('emoji-picker'),menu=el('signals-menu');
  const labels=new Map(),visibleLabels=[],projection=new T.Vector3();
  let me;
  const horn=document.createElement('button');
  horn.textContent='鸣笛';horn.title='鸣笛 (H)';
  horn.setAttribute('aria-keyshortcuts','H');
  const canHonk=()=>me&&business.driving&&business.vehicle!=='helicopter';
  horn.onclick=()=>{picker.close();if(canHonk())send({horn:true});};
  function honk(event){
    if(event.code!=='KeyH'||event.repeat||event.ctrlKey||event.metaKey||event.altKey||event.isComposing||
      !canHonk()||document.querySelector('dialog[open]')||event.target?.closest?.('input,textarea,select,[contenteditable=true]'))return;
    send({horn:true});
  }
  window.addEventListener('keydown',honk);
  button.onclick=()=>{reset();horn.hidden=!canHonk();picker.showModal();};
  el('emoji-close').onclick=()=>picker.close();
  menu.replaceChildren(...reactions.map(([emoji,title],index)=>{
    const choice=document.createElement('button'),icon=document.createElement('b');
    icon.textContent=emoji;icon.setAttribute('aria-hidden','true');
    choice.append(icon,title);
    choice.onclick=()=>{picker.close();send({signal:index});};
    return choice;
  }),horn);

  function receive(data){
    if(data.wait==='signal')return notify('稍等一下再发表情');
    const [id,index]=data.signal;
    const label=labels.get(id);
    if(!label||!reactions[index])return;
    remove(label.emoji);
    label.emoji=makeSprite(reactions[index][0],true);
    label.end=performance.now()+2600;
    scene.add(label.emoji);
  }
  function leave(id){
    const label=labels.get(id);
    if(!label)return;
    remove(label.name);remove(label.emoji);labels.delete(id);
  }
  function draw(id,root,height,visible,unit,now){
    let label=labels.get(id);
    const title=displayName(id);
    if(label?.title!==title){
      remove(label?.name);
      label={...label,name:makeSprite(title),title};
      labels.set(id,label);scene.add(label.name);
    }
    const {name,emoji,end}=label;
    name.visible=visible;
    name.position.copy(root.position);name.position.y+=height+.07;
    const distance=camera.position.distanceTo(name.position);
    const scale=unit*Math.min(1,18/Math.max(1,distance),Math.max(.86,window.innerHeight/600));
    const size=22*scale;
    name.scale.set(size*name.material.map.image.width/66,size,1);
    if(visible){
      projection.copy(name.position).project(camera);
      if(Math.abs(projection.z)<=1&&Math.abs(projection.x)<1.2&&Math.abs(projection.y)<1.2){
        label.x=projection.x*window.innerWidth/2;
        label.y=projection.y*window.innerHeight/2;
        label.shift=0;
        visibleLabels.push(label);
      }
    }
    if(!emoji)return;
    if(now>=end){remove(emoji);label.emoji=null;return;}
    emoji.visible=visible;
    emoji.position.copy(name.position);
    const lift=1-Math.min(1,(end-now)/2600);
    emoji.center.y=-(23+8*lift)/44;
    emoji.scale.set(44*scale,44*scale,1);
    emoji.material.opacity=Math.min(1,(end-now)/350);
  }
  // Spread nearby nameplates in screen space without moving the avatars.
  function separate(unit){
    visibleLabels.sort((a,b)=>a.x-b.x);
    for(let i=0;i<visibleLabels.length;i++){
      const a=visibleLabels[i];
      for(let j=i+1;j<visibleLabels.length;j++){
        const b=visibleLabels[j];
        if(Math.abs(a.y-b.y)>(a.name.scale.y+b.name.scale.y)/(2*unit))continue;
        const gap=(a.name.scale.x+b.name.scale.x)/(2*unit)+4;
        const offset=(gap-(b.x+b.shift-a.x-a.shift))/2;
        if(offset<=0)continue;
        a.shift=Math.max(-.45*a.name.scale.x/unit,a.shift-offset);
        b.shift=Math.min(.45*b.name.scale.x/unit,b.shift+offset);
      }
      a.name.center.x=.5-a.shift*unit/a.name.scale.x;
      if(a.emoji)a.emoji.center.x=.5-a.shift*unit/a.emoji.scale.x;
    }
  }
  function height(vehicle,walking){
    if(!vehicle)return walking;
    if(vehicle==='helicopter')return 3.8;
    return vehicle==='ebike'||vehicle==='trike'?2.15:1.9;
  }
  function update(now){
    if(!me)return;
    visibleLabels.length=0;
    camera.updateMatrixWorld();
    const unit=2/(window.innerHeight*camera.projectionMatrix.elements[5]);
    const visible=business.driving?!business.cockpit:player.root.visible&&!player.firstPerson;
    const own=rides.seat;
    draw(me,player.root,own?height(own.vehicle)+own.index*.46:height(business.vehicle,player.headHeight),!!own||visible,unit,now);
    for(const peer of peers.values()){
      const root=peer.carrier??peer.rig?.root;
      if(!root){leave(peer.id);continue;}
      const lift=peer.carrier?height(peer.carrierType)+peer.seat*.46:height(peer.driving,peer.rig.height);
      draw(peer.id,root,lift,root.visible,unit,now);
    }
    separate(unit);
  }
  function clear(){
    me=null;button.hidden=true;visibleLabels.length=0;
    if(picker.open)picker.close();
    for(const id of labels.keys())leave(id);
  }
  return {receive,update,leave,clear,start(id){me=id;button.hidden=false;},
    dispose(){clear();window.removeEventListener('keydown',honk);button.onclick=el('emoji-close').onclick=null;menu.replaceChildren();}};
}
