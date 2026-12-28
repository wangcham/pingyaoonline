import {createCityListener,cityVoices,sceneVoices} from './city-soundscape.js';
// Locally synthesised sounds. No samples, network requests or autoplay.
function listenerYaw(camera){
  // lookAt can encode a half turn in X and Z for an XYZ Euler camera.
  // Project its right axis onto the street to keep both camera modes aligned.
  if(!camera.quaternion)return camera.rotation.y;
  const {x,y,z,w}=camera.quaternion;
  return Math.atan2(2*(w*y-x*z),1-2*(y*y+z*z));
}
export function streetSoundPosition(eye,yaw,source){
  const x=source.x-eye.x,z=source.z-eye.z,d=Math.hypot(x,z,source.y-eye.y);
  return {level:Math.max(0,1-d/48)**2,pan:(x*Math.cos(yaw)-z*Math.sin(yaw))/Math.max(1,d)};
}
// Speech cannot be routed through Web Audio. Estimate volume at call time
// and use only voices explicitly marked as local by the browser.
export function createBreakfastCall(market){
  let utterance=null,next=0,line=0;
  const calls=['热包子，热豆浆嘞！','刚出笼的包子，趁热吃！','豆浆，包子，来一份吧！'];
  function stop(){
    if(!utterance)return;
    utterance=null;
    try{globalThis.speechSynthesis.cancel();}catch{}
  }
  let speakingAt;
  function update(t,eye,yaw,minutes,place,activity,volume=1,speaker){
    // The stall remains visible up to 74 m away, even inside another shop's sound zone.
    const stall=market?.visible&&minutes>=330&&minutes<570?
      streetSoundPosition(eye,yaw,market.position).level:0;
    const local=place?.level??0;
    const nearby=speaker&&sceneVoices[speaker.kind]&&streetSoundPosition(eye,yaw,speaker).level;
    const scene=nearby>.58;
    const kind=scene?speaker.id:stall>local?'breakfast':place?.kind;
    const level=scene?nearby:Math.max(stall,local);
    const festive=['oldTown','park','residential'].includes(kind)&&line%2===0&&cityVoices[activity?.kind];
    const lines=scene?sceneVoices[speaker.kind]:kind==='breakfast'?calls:festive||cityVoices[kind];
    if(utterance&&kind!==speakingAt)stop();
    if(!lines||level<.35||!volume||minutes<330||minutes>1330){stop();return;}
    if(utterance||t<next)return;
    next=t+6;
    try{
      const speech=globalThis.speechSynthesis;
      if(!speech||speech.speaking||speech.pending||speech.paused)return;
      const voice=speech.getVoices().find(v=>v.localService&&/^zh[-_](CN|Hans)([-_]|$)/i.test(v.lang));
      if(!voice)return;
      const index=scene?speaker.id:festive?line/2:line;
      const call=new globalThis.SpeechSynthesisUtterance(lines[index%lines.length]);
      speakingAt=kind;
      call.voice=voice;call.lang=voice.lang;call.volume=.22*level*volume;call.rate=.96;
      call.onend=call.onerror=()=>{if(utterance===call)utterance=null;};
      utterance=call;speech.speak(call);
      next=t+35+Math.random()*15;line++;
    }catch{utterance=null;}
  }
  return {update,stop};
}
// Short noise transients, always routed through an explicitly enabled mix.
export function firecrackerSound(ctx,destination){
  const noise=ctx.createBuffer(1,Math.round(ctx.sampleRate*.1),ctx.sampleRate);
  const samples=noise.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*Math.exp(-7*i/samples.length);
  return level=>{
    if(document.hidden||ctx.state!=='running')return;
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=noise;source.playbackRate.value=.8+Math.random()*.55;
    gain.gain.value=.48*level;source.connect(gain);gain.connect(destination);
    source.onended=()=>{source.disconnect();gain.disconnect();};source.start();
  };
}
export function createStreetAudio(button,traffic,market,options={}){
  let mix=null,volume=.65,locate;
  const slider=options.volume,storageKey='pingyao.ambientVolume';
  try{
    const stored=globalThis.localStorage?.getItem(storageKey);
    if(stored!=null&&Number.isFinite(+stored))volume=Math.max(0,Math.min(1,+stored));
  }catch{}
  function setVolume(v){
    if(!Number.isFinite(v))return;
    volume=Math.min(1,Math.max(0,v));mix?.vendor.stop();
    if(slider)slider.value=String(Math.round(volume*100));
    try{globalThis.localStorage?.setItem(storageKey,String(volume));}catch{}
  }
  if(slider){
    slider.value=String(Math.round(volume*100));
    slider.oninput=()=>setVolume(+slider.value/100);
  }
  function createMix(ctx){
    // The speech cooldown runs on this context's clock, which restarts at zero.
    const vendor=createBreakfastCall(market);
    const master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
    function channel(){
      const amp=ctx.createGain(),pan=ctx.createStereoPanner();
      amp.gain.value=0;amp.connect(pan);pan.connect(master);
      return {amp,pan};
    }
    const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
    const samples=buffer.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=2*Math.random()-1;
    function noise(type,freq){
      const ch=channel(),src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
      src.buffer=buffer;src.loop=true;filter.type=type;filter.frequency.value=freq;
      src.connect(filter);filter.connect(ch.amp);src.start();
      return {...ch,filter};
    }
    function motor(){
      const ch=channel(),tone=ctx.createOscillator();tone.type='triangle';
      tone.connect(ch.amp);tone.start();return {...ch,tone};
    }
    const wind=noise('lowpass',420),rain=noise('highpass',1500),road=noise('bandpass',610);
    const player=motor(),passing=motor();
    function note(from,to,delay,length,gain,pan=0){
      // Exponential Web Audio ramps reject a zero target (e.g. high above a park).
      if(!Number.isFinite(gain)||gain<=.0001)return;
      const ch=channel(),tone=ctx.createOscillator(),t=ctx.currentTime+delay;
      ch.pan.pan.value=pan;
      tone.frequency.setValueAtTime(from,t);tone.frequency.exponentialRampToValueAtTime(to,t+length);
      ch.amp.gain.setValueAtTime(.0001,t);ch.amp.gain.exponentialRampToValueAtTime(gain,t+.015);
      ch.amp.gain.exponentialRampToValueAtTime(.0001,t+length);
      tone.connect(ch.amp);tone.onended=()=>{tone.disconnect();ch.amp.disconnect();ch.pan.disconnect();};
      tone.start(t);tone.stop(t+length+.02);
    }
    const street=noise('bandpass',350),life=noise('bandpass',2300);
    const impacts=new WeakMap(),localSpeeds=new WeakMap();
    let nextBird=2,nextBell=3,last=-1,nextDetail=2,nextBrake=0,nextHorn=0,nextHit=0;
    let previousSpeed=0,lastCamera,heard=false,lastPlace=-1,place;
    function horn({x,z}){
      if(!heard||!lastCamera||ctx.currentTime<nextHorn||document.hidden)return;
      const sound=streetSoundPosition(lastCamera.position,listenerYaw(lastCamera),{x,y:0,z});
      if(sound.level<.015)return;
      note(392,388,0,.29,.16*sound.level,sound.pan);
      note(493,489,.01,.25,.095*sound.level,sound.pan);
      nextHorn=ctx.currentTime+.65;
    }
    function hit(loss,level=1,pan=0){
      if(!heard||document.hidden||ctx.currentTime<nextHit)return;
      const strength=level*Math.min(.32,.1+loss*.008);
      note(125,36,0,.31,strength,pan);note(650,90,.03,.17,strength*.43,pan);
      nextHit=ctx.currentTime+.32;
    }
    function frame(camera,cars,minutes,weather,active,activity,room){
      const t=ctx.currentTime;
      const audible=!!(active&&!document.hidden&&volume);
      if(t-last<.08&&heard===audible)return;
      heard=audible;lastCamera=camera;
      last=t;
      const smooth=(param,value)=>param.setTargetAtTime(value,t,.09);
      smooth(master.gain,heard?.19*volume:0);
      if(!heard){vendor.stop();return;}
      const eye=camera.position,yaw=listenerYaw(camera);
      if(activity&&t-lastPlace>=.24){
        locate??=createCityListener();
        place=locate(eye,minutes);lastPlace=t;
      }
      const kind=place?.kind,park=kind==='park',afterDark=activity?.night??(minutes>=1110||minutes<315);
      let crowd=0;
      for(const p of options.crowd?.children??[]){
        if((p.position.x-eye.x)**2+(p.position.z-eye.z)**2<15**2)crowd++;
        if(crowd>=6)break;
      }
      const storm=weather=== 'storm',wet=storm||weather==='rain';
      const snowy=weather==='snow',winter=activity?.season==='winter';
      const altitude=Math.max(0,1-Math.max(0,eye.y-8)/35);
      const strength=(place?.level??0)*altitude*(wet?.58:1);
      const bustle=Math.min(1,strength*(activity?.[kind]??1)*(.58+crowd*.09))*(minutes<330||minutes>=1330?.12:1);
      const side=place?streetSoundPosition(eye,yaw,place).pan:0;
      vendor.update(t,eye,yaw,minutes,place,activity,volume*altitude*(storm?.45:1),room?.sceneSpeaker?.());
      const fade=(param,value)=>param.setTargetAtTime(value,t,.52);
      fade(street.amp.gain,(place?.road??0)*altitude*(activity?.traffic??1)*(afterDark?.04:.11));
      fade(life.pan.pan,side);
      fade(life.filter.frequency,kind==='restaurant'?3200:kind==='station'?770:1700);
      fade(life.amp.gain,bustle*({restaurant:.075,breakfast:.067,market:.031,station:.06,oldTown:.035,park:.018,residential:.013}[kind]??0));
      if(t>=nextDetail&&place){
        const gain=.082*bustle;
        if(strength>0&&!wet&&!snowy&&afterDark&&['park','residential'].includes(kind)&&
            activity?.season==='summer'&&(activity.outdoorTemperature??20)>=16){
          for(let i=0;i<3;i++)note(3550,3840,i*.12,.085,.021*strength,side);
          nextDetail=t+2.7+Math.random()*3;
        }else{
          if(bustle>.11){
            if(kind==='restaurant'||kind==='breakfast'){
              note(1680,1640,0,.14,gain,side);note(2060,2030,.17,.17,gain*.52,side);
            }else if(kind==='market')note(1160,1160,0,.13,gain,side);
            else if(kind==='station')note(780,780,0,.42,gain,side);
            else if(kind==='oldTown'||kind==='residential'||park){
              note(160,66,0,.12,gain,side);note(152,61,.46,.12,gain,side);
            }
          }
          nextDetail=t+4+Math.random()*6;
        }
      }
      smooth(wind.amp.gain,(storm?.37:.14)*(.83+.17*Math.sin(t*.73)));
      smooth(wind.filter.frequency,storm?780:360+85*Math.sin(t*.54));
      smooth(rain.amp.gain,wet?(storm?.105:.052):0);
      const trip=room?.business.trip,vehicle=trip?.vehicle??cars?.spec?.id;
      const driving=(trip?trip.health!==0:cars?.driving&&!cars.destroyed)&&!['helicopter','bicycle','mountain'].includes(vehicle);
      const speed=driving?Math.abs(trip?.speed??cars?.speed??0):0;
      const ev=vehicle==='ebike'||vehicle==='touring'||vehicle==='trike'||vehicle==='cart';
      smooth(player.tone.frequency,ev?170+speed*19:49+speed*5);
      smooth(player.amp.gain,driving?(ev?Math.min(.065,speed*.009):.085+Math.min(.08,speed*.005)):0);
      let nearest=0,pan=0,velocity=0;
      function brake(level,side){
        if(t<nextBrake||level<.09)return;
        note(1050,430,0,.38,.083*level,side);nextBrake=t+1.7;
      }
      if(driving&&previousSpeed>4&&(trip?.braking||previousSpeed-speed>1.1))brake(1,0);
      previousSpeed=speed;
      function impact(owner,state,level,side){
        const at=state?.impact?.at;
        if(at==null||impacts.get(owner)===at)return;
        impacts.set(owner,at);
        if(room.time()-at<550)hit(state.impact.loss,level,side);
      }
      if(trip)impact(room.business,trip,1,0);
      function pass(point,speed,braking,bike,owner,state){
        if((point.x-eye.x)**2+(point.z-eye.z)**2>48**2)return;
        const {level,pan:p}=streetSoundPosition(eye,yaw,{x:point.x,y:point.y??0,z:point.z});
        if(!level)return;
        if(owner)impact(owner,state,level,p);
        if(state?.health===0||!Number.isFinite(speed))return;
        if(braking&&speed>2)brake(level,p);
        if(bike){
          if(level>.55&&speed>2&&t>=nextBell){
            note(980,940,0,.15,.11*level,p);note(980,940,.19,.15,.085*level,p);nextBell=t+12;
          }
        }else{
          // One passing channel. A parked car must not mask moving traffic.
          const motion=level*Math.min(1,Math.abs(speed)/3);
          if(motion>nearest){nearest=motion;pan=p;velocity=Math.abs(speed);}
        }
      }
      if(room)for(const peer of room.peers.values()){
        if(peer.driving&&peer.driving!=='helicopter')
          pass(peer.target,peer.soundSpeed??0,peer.road?.braking,['bicycle','mountain','ebike','touring'].includes(peer.driving),peer,peer.road);
      }
      // Offline traffic reuses slots. Keep one previous sample per active
      // vehicle and ignore jumps after a refill or a long pause.
      function localPass(owner,point,speed,bike){
        if((point.x-eye.x)**2+(point.z-eye.z)**2>48**2)return;
        let prev=localSpeeds.get(owner);
        if(!prev){prev={};localSpeeds.set(owner,prev);}
        const braking=t-prev.t<.36&&prev.speed>4&&prev.speed-speed>1&&
          (point.x-prev.x)**2+(point.z-prev.z)**2<16;
        prev.t=t;prev.x=point.x;prev.z=point.z;prev.speed=speed;
        pass(point,speed,braking,bike);
      }
      if(options.localTraffic?.visible)for(const v of options.localTraffic.userData.vehicles??[]){
        if(v.active)localPass(v,v.pose.position,Math.abs(v.speed),!v.motor);
        else localSpeeds.delete(v);
      }
      for(const v of traffic?.userData?.vehicles??[])pass(v,Math.abs(v.speed??0),v.braking,!v.motor);
      if(traffic?.visible)for(const node of traffic.children){
        if(!node.visible||node.userData.roadSpeed===undefined)continue;
        localPass(node,node.position,Math.abs(node.userData.roadSpeed),node.userData.scooter);
      }
      smooth(passing.pan.pan,pan);smooth(road.pan.pan,pan);
      smooth(passing.tone.frequency,55+velocity*6);smooth(passing.amp.gain,.15*nearest);
      smooth(road.amp.gain,nearest*(wet?.38:.22)*Math.min(1,velocity/7));
      if(t>nextBird&&!wet&&!snowy&&!afterDark){
        const side=Math.random()*1.8-.9,f=1900+Math.random()*600;
        note(f,f*1.32,0,.14,.047*altitude*(winter?.6:1),side);
        note(f*1.16,f*.88,.18,.2,.035*altitude*(winter?.6:1),side);
        nextBird=t+(park?3:minutes<540?6:14)*(winter?3:1)+Math.random()*8;
      }
    }
    return {ctx,vendor,frame,horn,hit,crackle:firecrackerSound(ctx,master),chime(){note(660,660,0,.25,.105);note(880,880,.15,.33,.085);}};
  }
  function label(value){
    button.textContent='M 环境音 · '+value;
    button.setAttribute('aria-pressed',String(!!mix));
  }
  async function toggle(){
    if(mix){mix.vendor.stop();const old=mix;mix=null;label('关');await old.ctx.close().catch(()=>{});return;}
    const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!Audio){label('不可用');return;}
    let ctx;
    try{
      ctx=new Audio();mix=createMix(ctx);label('开');await ctx.resume();
    }catch{
      if(mix?.ctx===ctx||!mix){mix=null;label('不可用');}
      if(ctx)await ctx.close().catch(()=>{});
    }
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)mix?.vendor.stop();
    if(mix)(document.hidden?mix.ctx.suspend():mix.ctx.resume()).catch(()=>{});
  });
  globalThis.addEventListener?.('street-horn',e=>mix?.horn(e.detail));
  button.addEventListener('click',toggle);
  return {toggle,setVolume,get volume(){return volume;},hit(loss){mix?.hit(loss);},
    crackle(level){mix?.crackle(level);},update(...args){mix?.frame(...args);},chime(){mix?.chime();}};
}
