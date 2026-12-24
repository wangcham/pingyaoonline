// Locally synthesised sounds. No samples, network requests or autoplay.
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
  function update(t,eye,yaw,minutes){
    const level=market?.visible&&minutes>=330&&minutes<570?
      streetSoundPosition(eye,yaw,market.position).level:0;
    if(level<.35){stop();return;}
    if(utterance||t<next)return;
    next=t+6;
    try{
      const speech=globalThis.speechSynthesis;
      if(!speech||speech.speaking||speech.pending||speech.paused)return;
      const voice=speech.getVoices().find(v=>v.localService&&/^zh[-_](CN|Hans)([-_]|$)/i.test(v.lang));
      if(!voice)return;
      const call=new globalThis.SpeechSynthesisUtterance(calls[line%calls.length]);
      call.voice=voice;call.lang=voice.lang;call.volume=.25*level;call.rate=.96;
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
export function createStreetAudio(button,traffic,market){
  const vendor=createBreakfastCall(market);
  let mix=null;
  function createMix(ctx){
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
      const ch=channel(),tone=ctx.createOscillator(),t=ctx.currentTime+delay;
      ch.pan.pan.value=pan;
      tone.frequency.setValueAtTime(from,t);tone.frequency.exponentialRampToValueAtTime(to,t+length);
      ch.amp.gain.setValueAtTime(.0001,t);ch.amp.gain.exponentialRampToValueAtTime(gain,t+.015);
      ch.amp.gain.exponentialRampToValueAtTime(.0001,t+length);
      tone.connect(ch.amp);tone.onended=()=>{tone.disconnect();ch.amp.disconnect();ch.pan.disconnect();};
      tone.start(t);tone.stop(t+length+.02);
    }
    let nextBird=2,nextBell=3,last=-1;
    function frame(camera,cars,minutes,weather,active){
      const t=ctx.currentTime;
      if(t-last<.08)return;
      last=t;
      const smooth=(param,value)=>param.setTargetAtTime(value,t,.09);
      smooth(master.gain,active&&!document.hidden ? .19 : 0);
      if(!active||document.hidden){vendor.stop();return;}
      const eye=camera.position,yaw=camera.rotation.y;
      vendor.update(t,eye,yaw,minutes);
      const storm=weather=== 'storm',wet=storm||weather==='rain';
      smooth(wind.amp.gain,(storm?.37:.14)*(.83+.17*Math.sin(t*.73)));
      smooth(wind.filter.frequency,storm?780:360+85*Math.sin(t*.54));
      smooth(rain.amp.gain,wet?(storm?.105:.052):0);
      const driving=cars.driving&&!cars.destroyed&&cars.spec.id!=='helicopter'&&cars.spec.id!=='bicycle';
      const speed=driving?Math.abs(cars.speed):0,ev=driving&&cars.spec.id!=='sedan';
      smooth(player.tone.frequency,ev?170+speed*19:49+speed*5);
      smooth(player.amp.gain,driving?(ev?Math.min(.065,speed*.009):.085+Math.min(.08,speed*.005)):0);
      let nearest=0,pan=0,velocity=0;
      if(traffic?.visible)for(const node of traffic.children){
        if(!node.visible||node.userData.roadSpeed===undefined)continue;
        const sound=streetSoundPosition(eye,yaw,node.position);
        if(node.userData.scooter){
          if(sound.level>.55&&node.userData.roadSpeed>2&&t>=nextBell){
            note(980,940,0,.15,.11*sound.level,sound.pan);
            note(980,940,.19,.15,.085*sound.level,sound.pan);nextBell=t+12;
          }
        }else if(sound.level>nearest){
          nearest=sound.level;pan=sound.pan;velocity=node.userData.roadSpeed;
        }
      }
      smooth(passing.pan.pan,pan);smooth(road.pan.pan,pan);
      smooth(passing.tone.frequency,55+velocity*6);smooth(passing.amp.gain,.15*nearest);
      smooth(road.amp.gain,nearest*(wet?.38:.22)*Math.min(1,velocity/7));
      if(t>nextBird&&!wet&&minutes>=320&&minutes<1110){
        const side=Math.random()*1.8-.9,f=1900+Math.random()*600;
        note(f,f*1.32,0,.14,.047,side);note(f*1.16,f*.88,.18,.2,.035,side);
        nextBird=t+(minutes<540?4:10)+Math.random()*8;
      }
    }
    return {ctx,frame,crackle:firecrackerSound(ctx,master),chime(){note(660,660,0,.25,.105);note(880,880,.15,.33,.085);}};
  }
  function label(value){
    button.textContent='M 环境音 · '+value;
    button.setAttribute('aria-pressed',String(!!mix));
  }
  async function toggle(){
    if(mix){vendor.stop();const old=mix;mix=null;label('关');await old.ctx.close().catch(()=>{});return;}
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
    if(document.hidden)vendor.stop();
    if(mix)(document.hidden?mix.ctx.suspend():mix.ctx.resume()).catch(()=>{});
  });
  button.addEventListener('click',toggle);
  return {toggle,crackle(level){mix?.crackle(level);},update(...args){mix?.frame(...args);},chime(){mix?.chime();}};
}
