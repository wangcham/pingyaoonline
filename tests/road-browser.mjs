// Optional browser smoke test, with the same Playwright setup as play-street.mjs.
import {start} from '../server/main.mjs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdtemp,unlink,rmdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {openStore} from '../server/store.mjs';
import WebSocket from 'ws';
import {once} from 'node:events';
import {schoolSiteStops} from '../dist/school-sites-data.js';
import {dealership} from '../dist/fleet.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const crash=process.argv.includes('--crash'),wall=process.argv.includes('--wall');
assert.ok(!(crash&&wall),'choose a second driver or a wall');
const wreck=crash||wall||process.argv.includes('--wreck');
const school=process.argv.find(arg=>arg.startsWith('--school='))?.slice(9);
const {eye,target}=schoolSiteStops.find(s=>s.id==='school-gutao-gate');
const schoolViews={
  pingyao:[dealership.x,2.2,dealership.z,dealership.angle],
  // Leave clearance to recall the sedan after riding the scooter, outside the active lanes.
  second:[-1858,2.2,146,Math.PI],
  gutao:[eye[0],2.2,eye[2],Math.atan2(eye[0]-target[0],eye[2]-target[2])]
};
if(school)assert.ok(Object.hasOwn(schoolViews,school)&&!wreck);
const folder=(wreck||school)?await mkdtemp(join(tmpdir(),'pingyao-road-')):null;
const database=folder?join(folder,'guest.sqlite'):':memory:';
const app=await start({port:0,database,environment:async()=>({
  time:Date.parse('2026-12-28T07:30:00+08:00'),season:'winter',festival:'',mode:'rain',temperature:7,rain:1.8,source:'cached'
})});
const {invite}=await (await fetch(app.url+'/status')).json();
const errors=[],frames=[],trips=[],wallets=[];
let browser,driver,driverCookie;
const seen=[];
try{
  browser=await chromium.launch({executablePath:process.env.STREET_BROWSER,headless:true,
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-logging']});
  const touch=process.argv.includes('--touch');
  const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1060,height:684},hasTouch:touch,isMobile:touch});
  page.setDefaultTimeout(110000);
  if(folder){
    // This new database is isolated to the test guest. Use the regular store
    // purchase and load paths to start in a parked or damaged sedan.
    const guest=await page.request.post(app.url+'/api/session',{headers:{origin:app.url},data:{action:'guest',code:invite}});
    assert.ok(guest.ok());
    if(crash){
      const second=await fetch(app.url+'/api/session',{method:'POST',headers:{origin:app.url,'content-type':'application/json'},
        body:JSON.stringify({action:'guest',code:invite})});
      assert.ok(second.ok);
      driverCookie=second.headers.get('set-cookie').split(';')[0];
    }
    const seed=new DatabaseSync(database);
    let id,other;
    try{
      [id,other]=seed.prepare('SELECT id FROM players ORDER BY id').all().map(row=>row.id);
      seed.prepare('UPDATE players SET coins=?').run(880135);
    }finally{seed.close();}
    const store=openStore(database);
    try{
      const bought=await store.vehicle(id,'sedan',true,3);
      assert.equal(bought.wallet.coins,135);
      const pose=schoolViews[school]??[-1875,2.2,134,crash?Math.PI/2:0];
      const ride=school?{vehicle:'sedan'}:{vehicle:'sedan',health:crash||wall?1:0,dent:[1,-1]};
      await store.save(id,{pose,ride});
      if(crash){
        await store.vehicle(other,'sedan',true,4);
        await store.save(other,{pose:[-1887,2.2,134,-Math.PI/2],ride:{vehicle:'sedan'}});
      }
    }finally{await store.close();}
  }
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
  page.on('console',msg=>{if(msg.type()==='error'&&msg.text().includes('Shader Error'))errors.push(msg.text());});
  page.on('websocket',socket=>socket.on('framereceived',({payload})=>{
    const data=JSON.parse(payload);
    if(data.error||data.socialError)console.warn(data.error??data.socialError);
    if(data.roadTraffic)frames.push(data.roadTraffic);
    if(data.trip)trips.push(data.trip);
    if(data.wallet)wallets.push(data.wallet);
  }));
  const shot=async name=>{
    if(process.env.STREET_SHOTS)await page.screenshot({path:process.env.STREET_SHOTS+'/road-'+(touch?'phone-':'desktop-')+name+'.jpg'});
  };
  await page.goto(app.url+'/walk.html#'+invite);
  await page.click('#start:enabled');
  await page.waitForSelector('#map-open:enabled');
  await page.waitForSelector('#travel[open]',{state:'detached'});
  if(!folder)await page.click('#book-skip');
  if(!folder)await page.click('#ride');
  await page.waitForSelector('#meter:visible');
  await page.waitForTimeout(1000);
  if(wall){
    assert.match(await page.innerText('#meter'),/耐久 1%/);
    if(touch){
      const box=await page.locator('#pad').boundingBox();
      await page.mouse.move(box.x+box.width/2,box.y+box.height*.2);
      await page.mouse.down();
    }else await page.keyboard.down('w');
    try{
      await page.getByText('载具报废',{exact:true}).waitFor({timeout:15000});
      const hit=trips.find(t=>t.health===0);
      assert.equal(hit.impact.object,'wall');
      assert.equal(hit.impact.loss,1);
      assert.equal(hit.speed,0);
    }catch(error){
      console.error({samples:trips.length,peak:Math.max(...trips.map(t=>t.speed)),last:trips.at(-1),errors});
      throw error;
    }finally{
      if(touch)await page.mouse.up();else await page.keyboard.up('w');
    }
  }
  if(crash){
    assert.match(await page.innerText('#meter'),/耐久 1%/);
    await shot('damaged');
    // An independent driver holds the accelerator on the room clock. This
    // keeps impact speed independent of software WebGL rendering cadence.
    driver=new WebSocket(app.url.replace('http:','ws:')+'/live',{origin:app.url,headers:{cookie:driverCookie}});
    driver.on('message',raw=>{
      const data=JSON.parse(raw);
      if(data.roadTraffic)seen.push(...data.roadTraffic.states);
    });
    await once(driver,'open');
    driver.send(JSON.stringify([invite,0,0]));
    await once(driver,'message');
    driver.send(JSON.stringify({world:true}));
    const pedal=setInterval(()=>{if(driver.readyState===WebSocket.OPEN)driver.send(JSON.stringify({drive:[1,0]}));},160);
    try{
      await page.getByText('载具报废',{exact:true}).waitFor({timeout:25000});
      const hit=trips.find(t=>t.health===0);
      assert.equal(hit.speed,0);
      assert.equal(hit.impact.loss,1);
      assert.equal(hit.impact.object,'vehicle');
      await shot('impact');
      assert.deepEqual(trips.at(-1).pose,hit.pose);
    }catch(error){
      console.error({samples:trips.length,peak:Math.max(...trips.map(t=>t.speed)),last:trips.at(-1),errors});
      await shot('stalled');
      throw error;
    }finally{
      clearInterval(pedal);
      if(driver.readyState===WebSocket.OPEN)driver.send(JSON.stringify({drive:[0,0]}));
    }
  }
  if(wreck){
    assert.match(await page.innerText('#meter'),/耐久 0%/);
    assert.match(await page.innerText('#meter'),/免费重召/);
  }else assert.match(await page.innerText('#meter'),/耐久 100%/);
  // The closest surveyed traffic lane at the southeast gate is 73 m
  // away, just outside the room's 71 m snapshot radius.
  assert.ok(frames.some(f=>f.lights&&(school==='pingyao'||f.rows.length)));
  if(school==='pingyao')assert.match(await page.innerText('#meter'),/平遥中学/);
  await shot(school??(wreck?'wreck':'ride'));
  if(!touch&&!folder){
    await page.keyboard.down('w');await page.waitForTimeout(1800);await page.keyboard.up('w');
    assert.ok(trips.some(t=>t.speed>0));
  }
  await page.click('#dismount');
  await page.waitForSelector('#meter',{state:'hidden'});
  if(school==='second'){
    assert.equal(await page.innerText('#ride'),'骑电驴');
    await page.locator('#board').filter({hasText:'重新上车'}).waitFor({timeout:12000});
    await shot('board');
    if(touch)await page.tap('#board');
    else{
      await page.keyboard.down('f');
      await page.keyboard.down('f');
      await page.keyboard.up('f');
    }
    await page.waitForSelector('#meter:visible',{timeout:8000});
    assert.equal(trips.at(-1).vehicle,'sedan');
    await page.keyboard.press('f');
    await page.waitForSelector('#meter',{state:'hidden'});
    await page.click('#ride');
    await page.waitForSelector('#meter:visible',{timeout:8000});
    assert.equal(trips.at(-1).vehicle,'ebike');
    await page.waitForTimeout(300); // Server cooldown between garage switches.
    await page.click('#dismount');
    await page.waitForSelector('#meter',{state:'hidden'});
  }
  await page.click('#social-open');
  await page.waitForSelector('#social-cars button:enabled');
  if(folder)await page.locator('#social-cars button:enabled').filter({hasText:'轿车'}).click();
  else await page.locator('#social-cars button:enabled').first().click();
  await page.waitForSelector('#meter:visible',{timeout:15000});
  assert.match(await page.innerText('#meter'),/耐久 100%/);
  if(folder){
    assert.equal(trips.at(-1).vehicle,'sedan');
    assert.equal(trips.at(-1).health,100);
    assert.ok(wallets.length>=2);
    for(const wallet of wallets){
      const exploration=wallet.ledger.filter(e=>e.reason.startsWith('探索 · ')).reduce((sum,e)=>sum+e.delta,0);
      assert.equal(wallet.coins,135+exploration);
      assert.deepEqual(wallet.vehicles,['ebike','sedan']);
      assert.equal(wallet.paints.sedan,3);
    }
  }
  if(!school)await shot(wreck?'restored':'recall');
  if(crash){
    await page.waitForTimeout(450);
    assert.deepEqual(seen.filter(([,health],i)=>!i||health!==seen[i-1][1]).map(row=>row[1]),[1,0,100]);
  }
  assert.deepEqual(errors,[]);
  console.log({touch,wreck,crash,wall,school,hit:trips.find(t=>!t.health)?.impact?.object,
    frames:frames.length,maxRows:Math.max(...frames.map(f=>f.rows.length)),
    maxSpeed:Math.max(...trips.map(t=>t.speed)),lastHealth:trips.at(-1).health,errors});
}finally{
  driver?.terminate();
  await browser?.close();
  await app.close();
  if(folder){await unlink(database);await rmdir(folder);}
}
