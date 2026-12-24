import * as T from 'three';
import {firecrackerSound} from './street-audio.js';
import {springDay} from './beijing-calendar.js';
import {landscapeWalkingHeight} from './moat-terrain.js';

const colors={'元旦':'#c75228','除夕':'#c42a24','春节':'#c42a24','元宵节':'#d93922',
  '端午节':'#127c63','七夕':'#ae4771','中秋节':'#bf681e','重阳节':'#ab5328',
  '国庆节':'#c01f1d','劳动节':'#b54329','儿童节':'#187caa','腊八节':'#9d3824'};

// A fixed grid in world coordinates keeps nearby lanterns in the same places
// for every player. These are temporary decorations, never collision geometry.
export function festivalLights(scene){
  let day='',spring,loading,night,lanterns;
  const button=document.createElement('button');
  button.type='button';button.hidden=true;button.textContent='爆竹声 · 关';
  document.getElementById('friends')?.append(button);
  let audio,crackle;
  function mute(){
    audio?.close().catch(()=>{});audio=crackle=null;
    button.textContent='爆竹声 · 关';button.setAttribute('aria-pressed','false');
  }
  button.onclick=()=>{
    if(audio){mute();return;}
    try{
      audio=new (globalThis.AudioContext||globalThis.webkitAudioContext)();
      const gain=audio.createGain();gain.gain.value=.16;gain.connect(audio.destination);
      crackle=firecrackerSound(audio,gain);audio.resume().catch(mute);
      button.textContent='爆竹声 · 开';button.setAttribute('aria-pressed','true');
    }catch{mute();button.textContent='声音不可用';}
  };
  function build(){
    const group=new T.Group(),canvas=document.createElement('canvas');
    canvas.width=256;canvas.height=384;
    const texture=new T.CanvasTexture(canvas);
    texture.colorSpace=T.SRGBColorSpace;
    const material=new T.SpriteMaterial({map:texture,depthWrite:false});
    for(let i=0;i<49;i++){
      const lamp=new T.Sprite(material);
      lamp.scale.set(2.8,4.2,1);
      group.add(lamp);
    }
    group.name='节日天灯';scene.add(group);
    return {group,paint(name){
      const ctx=canvas.getContext('2d');
      ctx.clearRect(0,0,256,384);
      ctx.fillStyle='#f2b450';ctx.fillRect(122,263,12,94);
      ctx.fillRect(84,30,88,38);ctx.fillRect(80,257,96,23);
      const shade=ctx.createRadialGradient(128,170,15,128,165,130);
      shade.addColorStop(0,colors[name]);shade.addColorStop(1,'#601f12');
      ctx.shadowColor='#ffb545';ctx.shadowBlur=16;
      ctx.beginPath();ctx.ellipse(128,155,105,111,0,0,Math.PI*2);ctx.fillStyle=shade;ctx.fill();
      ctx.shadowBlur=0;ctx.strokeStyle='#ffce73';ctx.lineWidth=4;ctx.stroke();
      ctx.fillStyle='#ffedbb';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='bold 55px KaiTi,serif';
      [...name].forEach((c,i)=>ctx.fillText(c,128,155+(i-(name.length-1)/2)*60));
      texture.needsUpdate=true;
    }};
  }
  return {
    select(name,dark){
      night=dark;
      if(day!==name){
        day=name;
        if(day){
          lanterns??=build();
          lanterns.paint(day);
        }
        if(lanterns)lanterns.group.visible=!!day;
      }
      const active=springDay(day);
      button.hidden=!active;
      if(!active&&audio)mute();
      if(active&&!spring&&!loading){
        loading=import('./spring-festival.js').then(({createSpringFestival})=>{
          spring=createSpringFestival(scene);
          spring.setVisible(springDay(day));spring.setNight(night);
        }).catch(error=>{loading=null;console.warn('节日街灯未加载',error);});
      }
      spring?.setVisible(active);spring?.setNight(night);
    },
    update(camera,ms){
      if(!day)return;
      spring?.update(camera,ms,crackle);
      const cx=Math.round(camera.position.x/56),cz=Math.round(camera.position.z/56);
      let i=0;
      for(let x=cx-3;x<=cx+3;x++)for(let z=cz-3;z<=cz+3;z++){
        const lamp=lanterns.group.children[i++],seed=x*89+z*53;
        const px=x*56+Math.sin(seed)*15,pz=z*56+Math.cos(seed)*15;
        lamp.position.set(px,landscapeWalkingHeight(px,pz)+24+5*Math.sin(seed)+Math.sin(ms/2100+seed),pz);
      }
    }
  };
}
