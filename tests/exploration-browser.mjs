// Optional Playwright check. Uses a private, in-memory guest room.
import {once} from 'node:events';
import WebSocket from 'ws';
import {start} from '../server/main.mjs';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const app=await start({port:0,database:':memory:',environment:async()=>({
  time:Date.parse('2026-12-28T12:30:00+08:00'),season:'winter',festival:'',mode:'clear',temperature:7,source:'cached'
})});
let browser;
try{
  const {invite}=await (await fetch(app.url+'/status')).json();
  browser=await chromium.launch({executablePath:process.env.STREET_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
  for(const touch of [false,true]){
    const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1120,height:760},hasTouch:touch,isMobile:touch});
    page.setDefaultTimeout(20000);
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    const click=selector=>touch?page.tap(selector):page.click(selector);
    const shot=async key=>{
      if(process.env.STREET_SHOTS)await page.screenshot({path:process.env.STREET_SHOTS+'/'+(touch?'mobile':'desktop')+'-'+key+'.png'});
      assert.ok(await page.locator('#passport').evaluate(d=>d.scrollWidth<=d.clientWidth+1));
    };
    await page.goto(app.url+'/walk.html#'+invite);
    await page.waitForSelector('#start:enabled',{timeout:90000});
    await click('#campus-open');
    assert.equal(await page.locator('#campus-list button').count(),10);
    await click('#campus-list [value="gutao1"]');
    assert.equal(await page.isChecked('#campus-visible'),false);
    await shot('campus');
    await click('#campus-save');
    await shot('wardrobe');
    await click('#start:enabled');
    await page.waitForSelector('#book-welcome:visible',{timeout:90000});
    console.log('guide',touch);
    await shot('guide');
    await click('#book-start');
    await page.waitForFunction(()=>document.getElementById('book-summary').textContent.includes('1 / 60'));
    assert.equal(await page.locator('#book-list button').count(),60);
    await page.selectOption('#book-category','校园');
    assert.equal(await page.locator('#book-list button').count(),10);
    await shot('schools');
    assert.match(await page.innerText('#book-campus-value'),/古陶一中 · 仅自己/);
    await click('#book-campus');
    await click('#campus-list [value="pingyao"]');
    await click('#campus-visible');
    await click('#campus-save');
    await page.waitForSelector('#campus-sheet',{state:'hidden'});
    assert.match(await page.innerText('#book-campus-value'),/平遥中学 · 公开/);
    await page.fill('#book-search','宁固');
    assert.equal(await page.locator('#book-list button').count(),1);
    await click('#book-list button');
    await page.waitForFunction(()=>document.getElementById('book-count').textContent.includes('公里'));
    await shot('track');
    if(touch)await click('#book-open');else await page.keyboard.press('b');
    await click('#book-stop');
    await click('#book-badges');
    await shot('stamps');
    if(touch){
      await page.setViewportSize({width:844,height:390});
      await shot('landscape');
    }
    await click('#book-help');
    await click('#book-skip');
    await page.waitForSelector('#passport',{state:'hidden'});
    // A second, isolated guest changes visibility while the teammate list is open.
    const login=await fetch(app.url+'/api/session',{method:'POST',headers:{origin:app.url,'content-type':'application/json'},
      body:JSON.stringify({action:'guest',code:invite})});
    const peer=new WebSocket(app.url+'/live',{origin:app.url,headers:{cookie:login.headers.get('set-cookie').split(';')[0]}});
    try{
      await once(peer,'open');
      const send=data=>peer.send(JSON.stringify(data));
      send([invite,0,0,0,0,0,{id:'third',visible:true}]);
      await click('#map-open');
      await page.waitForFunction(()=>document.querySelector('#company').textContent.includes('平遥三中'));
      send({campus:{id:'third',visible:false}});
      await page.waitForFunction(()=>document.querySelector('#company button')&&!document.querySelector('#company').textContent.includes('平遥三中'));
      await click('#dismiss');
    }finally{peer.terminate();}
    await click('#closet');
    await click('#campus-open');
    await click('#campus-list [value="second"]');
    await click('#campus-save');
    await click('#cancel');
    await page.reload();
    await page.waitForSelector('#start:enabled',{timeout:90000});
    assert.match(await page.innerText('#campus-value'),/平遥中学 · 公开/);
    await click('#start:enabled');
    await page.waitForSelector('#book-open:visible');
    await page.waitForSelector('#travel[open]',{state:'detached'});
    if(!touch&&await page.evaluate(()=>!!document.pointerLockElement))await page.keyboard.press('Escape');
    await click('#book-open');
    assert.ok(await page.isVisible('#book-pages'));
    assert.match(await page.innerText('#book-summary'),/1 \/ 60/);
    await click('#book-campus');
    await click('#campus-list [value="vocational"]');
    assert.equal(await page.isChecked('#campus-visible'),false);
    await click('#campus-close');
    assert.match(await page.innerText('#book-campus-value'),/平遥中学 · 公开/);
    await click('#book-campus');
    await click('#campus-clear');
    await click('#campus-save');
    await page.waitForSelector('#campus-sheet',{state:'hidden'});
    assert.equal(await page.innerText('#book-campus-value'),'选择学校');
    await click('#book-close');
    await click('#visit');
    await page.waitForFunction(()=>document.getElementById('book-count').textContent==='2 / 60');
    assert.match(await page.innerText('#garage-balance'),/10,000/);
    await click('#dealer-close');
    await click('#book-open');
    await page.selectOption('#book-category','校园');
    await page.check('#book-unseen');
    assert.equal(await page.locator('#book-list button').count(),8);
    assert.deepEqual(errors,[]);
    console.log(touch?'touch passed':'desktop passed');
    await page.close();
  }
}finally{await browser?.close();await app.close();}
