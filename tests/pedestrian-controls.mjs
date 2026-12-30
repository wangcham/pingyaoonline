// Use the real touch / keyboard controls against a local guest room only.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {start} from '../server/main.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const app=await start({port:0,environment:async()=>({
  time:Date.parse('2026-12-28T07:30:00+08:00'),mode:'clear',temperature:9
})});
let browser;
async function exercise(touch,invite){
  const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1200,height:740},
    hasTouch:touch,isMobile:touch});
  const errors=[],sent=[],received=[],gestures=[],poses=[];
  const press=selector=>touch?page.tap(selector):page.click(selector);
  page.setDefaultTimeout(90000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('websocket',socket=>{
    socket.on('framesent',({payload})=>{
      const msg=JSON.parse(payload);
      if(msg.horn||msg.signal===0)sent.push(msg);
      if(Array.isArray(msg)&&msg.length===4)poses.push(msg);
    });
    socket.on('framereceived',({payload})=>{
      const msg=JSON.parse(payload);
      if(msg.horn||msg.signal)received.push(msg);
      if(msg.pedestrians)gestures.push(...msg.pedestrians.updates.map(([,e])=>e.kind));
    });
  });
  async function awaitPacket(predicate){
    for(let i=0;i<100;i++){
      if(predicate())return;
      await page.waitForTimeout(100);
    }
    assert.fail(JSON.stringify({sent,received,gestures,errors}));
  }
  try{
    await page.goto(app.url+'/walk.html#'+invite);
    await press('#start:enabled');
    await page.waitForSelector('#map-open:enabled');
    await page.waitForSelector('#travel[open]',{state:'detached'});
    await press('#book-skip');
    if(touch)await press('#emotes');
    else await page.keyboard.press('g');
    await page.waitForSelector('#emoji-picker[open]');
    const horn=page.getByRole('button',{name:'鸣笛',exact:true});
    assert.ok(!await horn.isVisible());
    await press('#signals-menu button:first-child');
    await awaitPacket(()=>received.some(m=>m.signal?.[1]===0));
    await awaitPacket(()=>gestures.includes('wave'));
    assert.deepEqual(sent,[{signal:0}]);
    const guide=page.locator('#key-guide');
    if(touch){
      assert.ok(!await guide.isVisible());
      await press('#ride');
    }else{
      await guide.waitFor();
      assert.match(await guide.textContent(),/F(靠近上车|上车驾驶)/);
      assert.match(await guide.textContent(),/R骑电驴/);
      await awaitPacket(()=>poses.length>0);
      const [x,,z]=poses.at(-1);
      await page.keyboard.down('w');
      await awaitPacket(()=>Math.hypot(poses.at(-1)[0]-x,poses.at(-1)[2]-z)>.5);
      await page.keyboard.up('w');
      await page.keyboard.press('t');
      await page.waitForSelector('#orders[open]');
      await page.keyboard.press('f');
      assert.ok(!await page.locator('#meter').isVisible());
      await press('#orders-close');
      assert.equal(await page.innerText('#ride'),'骑电驴');
      if(!await page.locator('#board').isVisible()){
        await page.keyboard.press('f');
        await page.waitForTimeout(300);
        assert.ok(!await page.locator('#meter').isVisible(),'F does not summon a vehicle');
      }
      await page.keyboard.press('r');
      await page.waitForSelector('#key-guide span:has-text("下车")');
      assert.match(await guide.textContent(),/F下车/);
    }
    await page.waitForSelector('#meter:visible');
    await press('#emotes');
    await horn.waitFor();
    assert.equal(await horn.getAttribute('aria-keyshortcuts'),'H');
    await page.keyboard.press('h');
    await page.waitForTimeout(200);
    assert.equal(sent.length,1,'keyboard shortcut must not fire under a modal');
    if(touch)await horn.tap();
    else{
      await press('#emoji-close');
      await page.keyboard.down('h');
      await page.keyboard.down('h');
      await page.keyboard.up('h');
    }
    await awaitPacket(()=>received.some(m=>m.horn));
    assert.deepEqual(sent,[{signal:0},{horn:true}]);
    assert.equal(received.filter(m=>m.horn).length,1);
    if(!touch){
      await page.keyboard.press('f');
      await page.waitForSelector('#key-guide span:has-text("上车")');
      assert.ok(!await page.locator('#meter').isVisible());
      await page.keyboard.press('r');
      await page.waitForSelector('#meter:visible');
    }
    assert.deepEqual(errors,[]);
    console.log(touch?'touch':'keyboard','wave and horn requests acknowledged',new Set(gestures));
  }finally{await page.close();}
}
try{
  browser=await chromium.launch({executablePath:process.env.STREET_BROWSER,headless:true,
    args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
  const {invite}=await (await fetch(app.url+'/status')).json();
  await exercise(true,invite);
  await exercise(false,invite);
}finally{
  await browser?.close();
  await app.close();
}
