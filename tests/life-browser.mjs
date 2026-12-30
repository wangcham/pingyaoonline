// Optional end-to-end test. Use the same Playwright setup as scripts/play-street.mjs.
import {start} from '../server/main.mjs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {once} from 'node:events';
import WebSocket from 'ws';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const app=await start({port:0,environment:async()=>({
  time:Date.parse('2026-07-15T16:00:00+08:00'),mode:'clear',temperature:27,season:'summer',source:'cached'
})});
const errors=[],frames=[],received=[],snapshots=[];
let browser,observer;
try{
  browser=await chromium.launch({executablePath:process.env.STREET_BROWSER,headless:true,
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-logging',
      '--disable-renderer-backgrounding','--disable-background-timer-throttling']});
  const {invite}=await (await fetch(app.url+'/status')).json();
  const narrow=process.argv.includes('--touch');
  const page=await browser.newPage({viewport:narrow?{width:390,height:844}:{width:1060,height:684},
    hasTouch:narrow,isMobile:narrow});
  page.setDefaultTimeout(90000);
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.message);});
  page.on('console',msg=>{if(/THREE.WebGLProgram: Shader Error/.test(msg.text()))errors.push(msg.text());});
  page.on('websocket',socket=>socket.on('framesent',({payload})=>{
    const data=JSON.parse(payload);
    if(data.life)frames.push(data.life);
  }));
  const capture=async name=>{
    if(process.env.STREET_SHOTS)await page.screenshot({path:process.env.STREET_SHOTS+'/life-'+(narrow?'touch-':'desktop-')+name+'.jpg'});
  };
  async function enter(p,touch){
    await p.goto(app.url+'/walk.html#'+invite);
    if(touch)await p.tap('#start:enabled');else await p.click('#start:enabled');
    await p.waitForSelector('#map-open:enabled');
    await p.waitForSelector('#travel[open]',{state:'detached'});
    await p.click('#book-skip');
    await p.waitForSelector('#emotes:visible');
  }
  // One software-rendered viewport plus a separate guest connection.
  // Reuse the guest cookie to exercise the room's actual reconnect path.
  let cookie;
  async function observe(){
    if(!cookie){
      const login=await fetch(app.url+'/api/session',{method:'POST',headers:{origin:app.url,'content-type':'application/json'},
        body:JSON.stringify({action:'guest',code:invite})});
      assert.ok(login.ok);
      cookie=login.headers.get('set-cookie').split(';')[0];
    }
    const before=snapshots.length;
    observer=new WebSocket(app.url.replace('http:','ws:')+'/live',{origin:app.url,headers:{cookie}});
    observer.on('message',payload=>{
      const data=JSON.parse(payload);
      if(data.lifeSnapshot)snapshots.push(data.lifeSnapshot);
      if(data.life)received.push(data.life);
    });
    await once(observer,'open',{signal:AbortSignal.timeout(10000)});
    observer.send(JSON.stringify([invite,1,1,0,0,0]));
    // The renderer can take many seconds between taps on a software GPU.
    // Keep this guest active with the normal street-clock request.
    const ws=observer;
    const pulse=setInterval(()=>{if(ws.readyState===WebSocket.OPEN)ws.send('[]');},3000);
    ws.once('close',()=>clearInterval(pulse));
    for(let n=0;n<120&&snapshots.length===before;n++)await page.waitForTimeout(100);
    assert.ok(snapshots.length>before);
    return snapshots.at(-1);
  }
  await enter(page,narrow);
  console.log('joined',narrow?'touch':'desktop');
  if(narrow)await page.tap('#emotes');
  else await page.keyboard.press('g');
  await page.waitForSelector('#life-menu button',{timeout:12000});
  await capture('menu');
  async function play(label,expected,shot){
    const action=page.locator('#life-menu').getByRole('button',{name:label,exact:true});
    const before=frames.length,seen=received.length;
    if(narrow)await action.tap();else await action.click();
    for(let n=0;n<120&&frames.length===before;n++)await page.waitForTimeout(100);
    assert.ok(frames.length>before,label);
    assert.deepEqual(frames.at(-1)?.slice(0,2),expected);
    if(observer){
      for(let n=0;n<120&&received.length===seen;n++)await page.waitForTimeout(100);
      assert.deepEqual(received[seen]?.[2].slice(0,2),expected);
    }
    await page.waitForTimeout(850);
    await capture(shot);
    if(narrow)await page.tap('#emotes');else await page.click('#emotes');
  }
  await play('撑伞',['',true],'umbrella');
  await play('收伞',['',false],'closed');
  await play('蹲下',['crouch',false],'crouch');
  if(process.argv.includes('--observer')){
    const [row]=await observe();
    assert.deepEqual(row?.[2],['crouch',false,0,0]);
    console.log('late observer saw crouch',row[0]);
  }
  await play('看手机',['phone',false],'phone');
  if(observer){
    assert.equal(observer.readyState,WebSocket.OPEN);
    const closed=once(observer,'close',{signal:AbortSignal.timeout(10000)});
    observer.close();await closed;
    assert.deepEqual(await observe(),[received.at(-1)]);
    console.log('observer rejoined with same pose and start time');
    await play('打电话',['call',false],'call');
    await play('收起动作',['',false],'clear');
  }
  await play('拍照',['photo',false],'photo');
  await page.waitForSelector('#life-photo:visible');
  assert.match(await page.locator('#life-photo').getAttribute('href'),/^data:image\/jpeg;base64,.{5000}/);
  assert.deepEqual(errors,[]);
  console.log('verified',frames);
}finally{
  observer?.terminate();
  await browser?.close();
  await app.close();
}
