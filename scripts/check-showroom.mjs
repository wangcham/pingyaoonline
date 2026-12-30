// All accounts and earnings are confined to a fresh loopback SQLite database.
import {start} from '../server/main.mjs';
import {openStore} from '../server/store.mjs';
import {createEnvironment} from '../server/environment.mjs';
import {vehicles,categories,paints} from '../dist/fleet.js';
import {createRequire} from 'node:module';
import {mkdtemp,unlink,rmdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const dir=await mkdtemp(join(tmpdir(),'pingyao-showroom-')),database=join(dir,'shop.sqlite');
const errors=[];
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let app,store,browser,a,b;
async function register(name,nickname,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true});
  page.setDefaultTimeout(18000);
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
  const response=await page.request.post(app.url+'/api/session',{headers:{origin:app.url},
    data:{name,nickname,action:'register',password:'local-only-shop-test'}});
  assert.equal(response.status(),200,await response.text());
  return page;
}
async function enter(page,returning=false){
  await page.goto(app.url+'/walk.html');
  await page.click('#start:enabled',{timeout:90000});await page.waitForSelector('#map-open:enabled',{timeout:90000});
  if(!returning){
    await page.click('#book-skip',{timeout:90000});
    await page.waitForFunction(()=>document.getElementById('book-count').textContent==='1 / 60');
  }
}
async function visit(page){
  await page.click('#visit');await page.waitForSelector('#dealer[open]');
}
async function snapshot(page,label){
  if(page&&process.env.STREET_SHOTS&&!page.isClosed())await page.screenshot({
    path:process.env.STREET_SHOTS+'/shop-'+label+'.jpg',quality:84,timeout:8000}).catch(()=>{});
}
const lastRequest=new WeakMap();
async function board(passenger=b){
  // The same passenger can request another ride after three seconds.
  await pause(Math.max(0,3100-(Date.now()-(lastRequest.get(passenger)??0))));
  await passenger.waitForSelector('#social-people .gold');await passenger.click('#social-people .gold');
  lastRequest.set(passenger,Date.now());
  await a.waitForSelector('#social-open.pending');await a.click('#social-open');await a.click('#social-invite .primary');
  await passenger.waitForSelector('#hud.passenger');
  await passenger.waitForSelector('#social-status');
  await checkPassengerHud(passenger);
}
async function checkPassengerHud(page){
  const {status,toast,width,height}=await page.evaluate(()=>{
    const bounds=id=>document.getElementById(id).getBoundingClientRect().toJSON();
    return {status:bounds('social-status'),toast:bounds('toast'),width:innerWidth,height:innerHeight};
  });
  assert.ok(status.top>height*.7&&status.bottom<=height&&status.left>=0&&status.right<=width);
  if(toast.width){
    assert.ok(toast.top>height*.68&&toast.bottom<=height&&toast.left>=0&&toast.right<=width);
    assert.ok(toast.bottom<=status.top||toast.left>=status.right);
  }
}
async function passengerFlight(){
  await board();
  assert.equal(await b.innerText('#dismount'),'离机');
  assert.ok((await b.innerText('#toast')).includes('已登机'));
  await a.keyboard.down('Space');
  try{
    await a.waitForFunction(()=>Number(document.querySelector('#trip-info').textContent.match(/高度 (\d+)/)?.[1])>=6);
  }finally{await a.keyboard.up('Space');}
  await b.click('#dismount');
  await b.waitForFunction(()=>document.querySelector('#toast').textContent==='请等直升机降落后再下机');
  assert.equal(await b.locator('#hud.passenger').count(),1);
  await checkPassengerHud(b);
  await snapshot(b,'flight');
  await a.keyboard.down('KeyQ');
  try{
    await a.waitForFunction(()=>document.querySelector('#trip-info').textContent.includes('起飞'));
  }finally{await a.keyboard.up('KeyQ');}
  await b.click('#dismount');
  await b.waitForSelector('#hud:not(.passenger)');
  assert.equal(await b.innerText('#toast'),'已离机');
  await b.waitForSelector('#ride');
  await b.click('#social-open');
  console.log('flight, airborne exit refusal and safe landing OK');
}
async function fullCar(){
  await board();
  const riders=[b];
  for(const [name,nickname,w,h] of [['seat_two','南门旅客',640,320],['seat_three','西门旅客',375,720]]){
    const page=await register(name,nickname,w,h);
    riders.push(page);
    await enter(page);await visit(page);await page.click('#dealer-close');
    await page.click('#dismount');await page.waitForSelector('#ride');
    await page.click('#social-open');await board(page);
  }
  await pause(900);
  const info=()=>fetch(app.url+'/status').then(r=>r.json());
  const {players}=await info();
  assert.equal(players.length,4);
  for(const p of players.slice(1))assert.deepEqual(p.pose,players[0].pose);
  await snapshot(a,'full-driver');
  for(const [i,page] of riders.entries())await snapshot(page,'full-seat-'+(i+1));
  await a.click('#dismount');
  for(const page of riders)await page.waitForSelector('#hud:not(.passenger)');
  const after=await info();
  assert.equal(new Set(after.players.map(p=>[p.pose[0],p.pose[2]].join(','))).size,4);
  assert.equal(after.rejected,0);
  console.log('four browsers, three passengers and separate dismounts OK');
}
try{
  app=await start({port:0,localAccounts:true,database,environment:createEnvironment(async()=>{throw Error('offline')})});
  store=openStore(database);
  browser=await chromium.launch({executablePath:process.env.STREET_BROWSER,headless:true,
    args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
  a=await register('shop_driver','北关司机',390,760);
  b=await register('shop_guest','东门旅客',812,375);
  const {id}=await store.find('shop_driver');
  let balance=0;
  const fullOnly=process.argv.includes('--full-car-only');
  const cost=fullOnly?vehicles.find(v=>v.id==='sedan').price:vehicles.reduce((n,v)=>n+v.price,0);
  while(balance<cost)balance=(await store.settleTrip(id,'yimin')).wallet.coins;
  if(fullOnly){
    assert.equal((await store.vehicle(id,'sedan',true,4)).wallet.active,'sedan');
    await enter(a);await enter(b);
    await visit(a);await a.click('#dealer-close');await a.waitForSelector('#meter');
    await visit(b);await b.click('#dealer-close');await b.click('#dismount');await b.waitForSelector('#ride');
    await b.click('#social-open');
    await fullCar();
  }else await testCatalogue(id,balance);
  assert.deepEqual(errors,[]);
}catch(error){
  await snapshot(a,'driver-error');await snapshot(b,'guest-error');
  throw error;
}finally{
  await browser?.close();await store?.close();await app?.close();
  for(const suffix of ['','-wal','-shm','-journal'])await unlink(database+suffix).catch(e=>{if(e.code!=='ENOENT')throw e;});
  await rmdir(dir);
}
async function testCatalogue(id,balance){
  await enter(a);await enter(b);
  await visit(b);await b.click('#dealer-close');await b.click('#dismount');await b.waitForSelector('#ride');
  await visit(a);
  await a.waitForFunction(()=>document.getElementById('book-count').textContent==='2 / 60');
  balance+=10000; // First visits to the spawn school and the vehicle pickup school.
  const colors={};
  for(const [i,v] of vehicles.entries()){
    const paint=i%7+1;
    colors[v.id]=paint;
    await a.locator('#vehicle-tabs button').nth(categories.indexOf(v.category)).click();
    await a.locator('#vehicles button').filter({hasText:new RegExp('^'+v.name)}).first().click();
    await a.locator('#paint-list button').nth(paint).click();
    assert.ok((await a.innerText('#vehicle-summary')).includes(paints[paint][0]));
    await pause(320);
    const buy=a.locator('#vehicle-apply');
    await buy.click();
    if(v.price){
      assert.equal(await buy.innerText(),'确认购买');
      assert.equal((await store.wallet(id)).coins,balance);
      await buy.click();
    }
    await a.waitForFunction(()=>document.querySelector('#vehicle-apply').textContent==='使用中');
    balance-=v.price;
    const saved=await store.wallet(id);
    assert.equal(saved.coins,balance);assert.equal(saved.active,v.id);assert.equal(saved.paints[v.id],paint);
    assert.ok((await a.innerText('#garage-balance')).includes(balance.toLocaleString('zh-CN')));
    if(['suv','sport','trike'].includes(v.id))await snapshot(a,v.id);
    console.log('confirmed',v.id,paint,balance);
  }
  await a.click('#go-ride');
  await b.click('#social-open');
  await board();await snapshot(b,'mountain');
  await b.click('#dismount');await b.waitForSelector('#hud:not(.passenger)');
  await enter(a,true);await a.waitForSelector('#meter');
  await visit(a);
  assert.ok((await a.innerText('#vehicle-summary')).includes('山地自行车'));
  assert.equal(await a.getAttribute('#paint-list [aria-pressed=true]','aria-label'),paints[colors.mountain][0]);
  assert.deepEqual((await store.wallet(id)).paints,colors);
  console.log('passenger, reload and per-model colors OK');
  await a.click('#go-ride');await b.click('#social-open');
  for(const v of vehicles){
    await pause(300);
    await a.click('#social-open');
    await a.locator('#social-cars').getByRole('button',{name:v.name,exact:true}).click();
    await b.waitForFunction(name=>document.querySelector('#social-people').textContent.includes(' · '+name),v.name);
    const saved=await store.wallet(id);
    assert.equal(saved.active,v.id);
    assert.equal(saved.coins,balance);
    assert.deepEqual(saved.paints,colors);
    console.log('mounted',v.id);
    if(process.argv.includes('--passengers')&&['trike','sport','pickup'].includes(v.id)){
      await board();
      await pause(700);
      await snapshot(b,'passenger-'+v.id);
      await b.click('#dismount');
      await b.waitForSelector('#hud:not(.passenger)');
      await b.click('#social-open');
    }
    if(v.id==='helicopter'&&process.argv.includes('--flight'))await passengerFlight();
  }
  if(process.argv.includes('--full-car')){
    await pause(320);
    await a.click('#social-open');
    await a.locator('#social-cars').getByRole('button',{name:'轿车',exact:true}).click();
    await b.waitForFunction(()=>document.querySelector('#social-people').textContent.includes(' · 轿车'));
    await fullCar();
  }
}
