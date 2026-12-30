// Optional Playwright check, using the same local installation as play-street.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import WebSocket from 'ws';
import {start} from '../server/main.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const app=await start({port:0,environment:async()=>({
  time:Date.parse('2026-07-15T20:00:00+08:00'),season:'summer',festival:'',mode:'clear',temperature:25,source:'cached'
})});
const touch=process.argv.includes('--touch'),errors=[];
let browser,peer,pulse;
// Use Chrome's audio graph without opening an output device. Runtime scene
// changes are applied at scheduled pauses in one continuous stereo render.
async function checkMix(page){
  await page.goto(app.url+'/status');
  const levels=await page.evaluate(async()=>{
    const html=await (await fetch('/walk.html')).text();
    const map=document.createElement('script');
    map.type='importmap';
    map.textContent=new DOMParser().parseFromString(html,'text/html').querySelector('script[type="importmap"]').textContent;
    document.head.append(map);
    const {createStreetAudio}=await import('/street-audio.js');
    const {PerspectiveCamera}=await import('three');
    const rate=48000,button=document.createElement('button');
    let ctx,seed=123,weather='clear',active=true;
    Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    globalThis.AudioContext=class extends OfflineAudioContext{
      constructor(){super(2,rate*(steps.length+1),rate);ctx=this;}
      async resume(){if(this.currentTime>0)await super.resume();}
      async close(){}
    };
    const car={motor:true,speed:9,x:4,y:1,z:0};
    const audio=createStreetAudio(button,{visible:true,userData:{vehicles:[car]},children:[]});
    const camera=new PerspectiveCamera();
    camera.position.set(0,1,0);
    const frame=()=>audio.update(camera,null,144,weather,active);
    const steps=[()=>car.x=-4,()=>car.x=-60,()=>{car.x=4;camera.lookAt(0,.6,2);},
      ()=>audio.setVolume(.5),()=>audio.setVolume(0),
      ()=>{car.x=-60;audio.setVolume(1);weather='rain';},()=>weather='storm',
      ()=>active=false,()=>{active=true;weather='snow';}];
    await audio.toggle();audio.setVolume(1);frame();
    const pauses=steps.map((_,i)=>ctx.suspend(i+1));
    const rendered=ctx.startRendering();
    for(const [i,change] of steps.entries()){
      await pauses[i];change();frame();await ctx.resume();
    }
    const buffer=await rendered;
    await audio.toggle();
    let peak=0;
    const rms=[0,1].map(ch=>{
      const samples=buffer.getChannelData(ch);
      for(const v of samples)peak=Math.max(peak,Math.abs(v));
      return Array.from({length:steps.length+1},(_,i)=>{
        let sum=0;
        for(let j=i*rate+rate*.7;j<(i+1)*rate;j++)sum+=samples[j]**2;
        return Math.sqrt(sum/(rate*.3));
      });
    });
    return {rms,peak};
  });
  const {rms:[left,right],peak}=levels;
  console.log('Chrome OfflineAudioContext',levels);
  assert.ok(peak>0&&peak<1);
  assert.ok(right[0]>left[0]*2&&left[1]>right[1]*2,'pan follows car');
  assert.ok(left[2]+right[2]<right[0]*.5,'far car fades');
  assert.ok(left[3]>right[3]*2,'turning the camera reverses stereo direction');
  assert.ok(Math.abs(left[4]/left[3]-.5)<.05,'half volume');
  assert.ok(Math.max(left[5],right[5])<.00001,'mute fades to silence');
  for(const channel of [left,right]){
    assert.ok(channel[6]>channel[2]*1.5,'rain rises above clear weather');
    assert.ok(channel[7]>channel[6]*1.5,'storm intensifies wind and rain');
    assert.ok(channel[8]<.00001,'outside the game the storm fades to silence');
    assert.ok(channel[9]>.0001&&channel[9]<channel[6]*.75,'returning in snow restores wind without rain');
  }
}
async function run(){
  browser=await chromium.launch({headless:true,executablePath:process.env.STREET_BROWSER,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-logging']});
  if(process.argv.includes('--mix'))return checkMix(await browser.newPage());
  const {invite}=await (await fetch(app.url+'/status')).json();
  const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1060,height:684},hasTouch:touch,isMobile:touch});
  page.setDefaultTimeout(95000);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  page.on('websocket',socket=>{
    socket.on('close',()=>console.log('browser socket closed'));
    socket.on('framereceived',({payload})=>{
      const data=JSON.parse(payload);
      if(data.id)console.log('browser joined',data.id);
    });
  });
  const click=async selector=>touch?page.tap(selector):page.click(selector);
  const action=label=>page.locator('#social').getByRole('button',{name:label,exact:true});
  const shot=async name=>{
    if(process.env.STREET_SHOTS)await page.screenshot({path:process.env.STREET_SHOTS+'/together-'+(touch?'touch-':'desktop-')+name+'.jpg'});
  };
  await page.goto(app.url+'/walk.html#'+invite);
  await click('#start:enabled');
  await page.waitForSelector('#map-open:enabled');
  await page.waitForSelector('#travel[open]',{state:'detached'});
  await click('#book-skip');
  const guest=await fetch(app.url+'/api/session',{method:'POST',headers:{origin:app.url,'content-type':'application/json'},
    body:JSON.stringify({action:'guest',code:invite})});
  peer=new WebSocket(app.url.replace('http','ws')+'/live',{origin:app.url,headers:{cookie:guest.headers.get('set-cookie').split(';')[0]}});
  const send=together=>peer.send(JSON.stringify({together}));
  let ask,session,error;
  peer.on('message',raw=>{
    const packet=JSON.parse(raw);
    if(packet.socialError){error=packet.socialError;console.warn('peer',error);}
    if(packet.socialNote)console.log('peer',packet.socialNote);
    if(packet.togetherAsk)ask=packet.togetherAsk;
    if(packet.together)session=packet.together;
    if(packet.togetherEnd)session=null;
  });
  await once(peer,'open');peer.send(JSON.stringify([invite,1,1]));
  pulse=setInterval(()=>{if(peer.readyState===WebSocket.OPEN)peer.send('[]');},3000);
  // Wait for the browser to actually receive the roster. A software WebGL
  // client may still be compiling shaders or reconnecting after the first frame.
  await page.getByText(/2 人在线/).first().waitFor();
  await page.waitForSelector('dialog[open]',{state:'detached'});
  console.log('both peers ready',await page.innerText('#online'));
  if(touch)await click('#social-open');
  else await page.keyboard.press('i'); // accessible even with pointer capture
  await page.waitForSelector('#social[open]',{timeout:15000});
  await click('#street-audio');
  assert.equal(await page.getAttribute('#street-audio','aria-pressed'),'true');
  assert.match(await page.innerText('#city-activity'),/夏夜/);
  await page.locator('#street-volume').press('Home');
  assert.equal(await page.inputValue('#street-volume'),'0');
  await page.locator('#street-volume').press('End');
  console.log('volume and season verified');
  await action('同行').click();await shot('options');
  await action('合影').click();
  for(let i=0;i<50&&!ask;i++)await page.waitForTimeout(80);
  assert.equal(ask?.kind,'photo');assert.ok(!session);
  send({answer:ask.id,accept:true});
  await action('保存合影').waitFor();await page.waitForTimeout(1250);
  const file=page.waitForEvent('download',{timeout:20000});
  await action('保存合影').click();
  const download=await file;
  assert.match(download.suggestedFilename(),/平遥合影.*jpg/);
  if(process.env.STREET_SHOTS)await download.saveAs(process.env.STREET_SHOTS+'/portrait-'+(touch?'touch':'desktop')+'.jpg');
  await click('#social-status');await action('结束同行').click();
  await action('结束同行').waitFor({state:'detached'});
  for(let i=0;i<50&&session;i++)await page.waitForTimeout(80);
  assert.ok(!session,'room should have ended the photo');
  send({kind:'sit',ask:ask.from});
  await page.waitForTimeout(300);
  assert.ok(!error,error);
  await action('同意').waitFor({timeout:14500});await action('同意').click();
  await page.waitForTimeout(1200);await shot('sit');
  assert.equal(session?.kind,'sit');
  await click('#social-status');await action('结束同行').click();
  await action('结束同行').waitFor({state:'detached'});
  await click('#street-audio');assert.equal(await page.getAttribute('#street-audio','aria-pressed'),'false');
  await action('同行').click();
  await action('握手').waitFor();
  peer.close();
  await page.getByText(/1 人在线/).first().waitFor();
  await action('握手').waitFor({state:'detached',timeout:10000});
  await action('同行').waitFor({state:'detached',timeout:10000});
  assert.equal(await page.locator('#social[open]').count(),1);
  assert.deepEqual(errors,[]);
  assert.equal((await (await fetch(app.url+'/status')).json()).connections,2,'unexpected reconnect');
  console.log(touch?'touch':'desktop','volume, seasonal label, invite, photo download, seated pose, cancellation and peer departure passed');
}
try{await run();}catch(error){
  console.error('room status',await (await fetch(app.url+'/status')).json().then(data=>({connections:data.connections,rejected:data.rejected})));
  throw error;
}finally{
  clearInterval(pulse);peer?.terminate();await browser?.close();await app.close();
}
