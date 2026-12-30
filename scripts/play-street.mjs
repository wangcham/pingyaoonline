// Run against a disposable, loopback-only room. Each page owns a different guest cookie.
import {start} from '../server/main.mjs';
import {createEnvironment} from '../server/environment.mjs';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const app=await start({port:0,environment:createEnvironment(async()=>{throw Error('offline')})});
const info=()=>fetch(app.url+'/status').then(r=>r.json()),{invite}=await info();
const errors=[];
const roundFeeds=new WeakMap();
let browser;
async function join(width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true});
  p.setDefaultTimeout(30000);
  if(process.argv.includes('--rounds')){
    const feed=[];
    roundFeeds.set(p,feed);
    p.on('websocket',socket=>socket.on('framereceived',({payload})=>{
      const data=JSON.parse(payload);
      if(data.round)feed.push(data.round);
    }));
  }
  p.on('pageerror',e=>{if(!errors.length)console.error(e);errors.push(e.message);});
  await p.goto(app.url+'/walk.html#'+invite);
  // Three software-rendered WebGL clients may compile shaders concurrently.
  // Allow extra time for startup only, keeping the in-game action deadlines.
  const start=Date.now();
  try{
    await p.click('#start:enabled',{timeout:90000});
    await p.waitForSelector('#map-open:enabled',{timeout:90000});
    await p.click('#book-skip',{timeout:90000});
  }catch(error){
    console.error('Join failed',width,height,errors,await p.locator('body').innerText({timeout:3000}).catch(()=>''));
    throw error;
  }
  console.log('Joined',width,height,Date.now()-start,'ms');
  return p;
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function hold(p,key,ms){
  await p.keyboard.down(key);await wait(ms);await p.keyboard.up(key);
}
async function screen(p,label){
  if(process.env.STREET_SHOTS)await p.screenshot({path:process.env.STREET_SHOTS+'/'+label+'.jpg',quality:80});
}
async function convoy(a,b){
  await b.click('#ride');await b.waitForSelector('#meter');
  await b.click('#social-open');
  await b.getByRole('button',{name:'跟随',exact:true}).click();
  await b.waitForSelector('#social-status');
  const from=(await info()).players[1].pose[0];
  await hold(a,'w',3600);
  let gap,travel;
  for(let i=0;i<48;i++){
    await wait(250);
    const [lead,tail]=(await info()).players;
    gap=Math.hypot(lead.pose[0]-tail.pose[0],lead.pose[2]-tail.pose[2]);
    travel=tail.pose[0]-from;
    if(travel>4&&gap<=5.1)break;
  }
  await wait(1200);
  const [lead,tail]=(await info()).players;
  gap=Math.hypot(lead.pose[0]-tail.pose[0],lead.pose[2]-tail.pose[2]);
  assert.ok(travel>4&&gap>3.5&&gap<5.5,'convoy '+JSON.stringify({travel,gap}));
  console.log('convoy travel and stopping gap',travel,gap);
  await b.click('#dismount');await b.waitForSelector('#ride');
  await b.waitForSelector('#social-status',{state:'hidden'});
}
// Stay in range for a complete round, using the live server clock,
// not a shortened timer. Compare both result dialogs and both event feeds.
async function completeRounds(a,b){
  const clients=[a,b],feeds=clients.map(p=>roundFeeds.get(p));
  for(const kind of ['chase','crown']){
    const title=kind==='chase'?'警察抓小偷':'抢夺皇冠';
    await a.click('#social-open');
    await a.getByRole('button',{name:title,exact:true}).click();
    await b.waitForSelector('#social-open.pending');
    await b.click('#social-open');
    await b.getByRole('button',{name:'参加',exact:true}).click();
    await a.waitForSelector('#social-games .scores .social-row:nth-child(2)');
    await a.getByRole('button',{name:'现在开始'}).click();
    for(const p of clients)await p.waitForSelector('#social:not([open])',{state:'attached'});
    const first=feeds[0].at(-1);
    assert.ok(first.start&&first.kind===kind);
    assert.equal(first.until-first.start,180000);
    if(kind==='chase'){
      assert.deepEqual(first.rows.map(b=>b.role).sort(),['cop','thief']);
      await screen(a,'capture-headstart');
      await a.waitForFunction(()=>document.querySelector('#social-status').textContent.includes('剩 '));
      await screen(a,'capture-contact');
    }else{
      await a.waitForFunction(()=>document.querySelector('#social-status').textContent.includes('保护'));
      await screen(b,'crown-shield');
      await wait(6000);
      assert.notEqual(feeds[0].at(-1).holder,first.holder);
    }
    for(const p of clients)await p.click((await p.locator('#social-status').isVisible())?'#social-status':'#social-open');
    await Promise.all(clients.map(p=>p.waitForSelector('#hud:not(.playing)',{timeout:kind==='chase'?15000:195000})));
    const result=feeds[0].at(-1);
    assert.deepEqual(feeds[1].at(-1),result);
    assert.ok(result.result);
    if(kind==='chase'){
      assert.ok(result.rows.find(r=>r.role==='thief').caught);
      assert.ok(result.rows.find(r=>r.role==='thief').hold>=1500);
      assert.match(result.result,/警察获胜/);
    }else{
      assert.equal(result.rows.reduce((s,r)=>s+r.score,0),180000);
      const live=feeds[0].filter(r=>r.kind==='crown'&&r.start);
      const shields=[...new Set(live.map(r=>r.shield))];
      assert.ok(shields.length>=34);
      for(let i=1;i<shields.length;i++)assert.ok(shields[i]-shields[i-1]>=5000);
      console.log('crown changes',shields.length-1,'scores',result.rows.map(r=>r.score));
    }
    for(const p of clients){
      await p.locator('#social-games h3').filter({hasText:result.result}).waitFor();
      assert.equal(await p.innerText('#social-note'),'');
      if(kind==='crown'){
        const sorted=result.rows.slice().sort((a,b)=>b.score-a.score);
        const cell=await p.locator('#social-games > .social-row b').allTextContents();
        assert.deepEqual(cell,sorted.map(r=>(r.score===sorted[0].score?'♛ ':'')+(r.score/1000).toFixed(3)+' 秒'));
      }
      await screen(p,kind+'-result-'+clients.indexOf(p));
      await p.click('#social-close');
    }
    console.log(kind,result.result);
  }
  assert.equal((await info()).rejected,0);
  assert.deepEqual(errors,[]);
}
try{
  browser=await chromium.launch({executablePath:process.env.STREET_BROWSER,headless:true,
    args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
  const a=await join(740,414),b=await join(390,760);
  assert.equal((await info()).players.length,2);console.log('two real sessions');
  await a.click('#ride');await a.waitForSelector('#meter');await wait(400);
  if(process.argv.includes('--rounds'))await completeRounds(a,b);
  else await playStreet(a,b);
}finally{await browser?.close();await app.close();}

async function playStreet(a,b){
  if(process.argv.includes('--convoy'))await convoy(a,b);
  await b.click('#social-open');await b.click('#social-people .gold');
  await a.waitForSelector('#social-open.pending');await a.click('#social-open');await a.click('#social-invite .primary');
  await b.waitForSelector('#hud.passenger');const start=(await info()).players[0].pose[0];
  await hold(a,'w',1500);await screen(b,'ride-night');
  const [driver,rider]=(await info()).players;
  assert.ok(Math.abs(driver.pose[0]-start)>.3);assert.deepEqual(driver.pose,rider.pose);
  await b.click('#dismount');await b.waitForSelector('#hud:not(.passenger)');
  await b.click('#social-open');await b.click('#social-people button:last-child');
  await b.waitForSelector('#social-status');await hold(a,'w',1600);await wait(1500);
  const follower=(await info()).players[1];assert.ok(Math.abs(follower.pose[0]-rider.pose[0])>.4);
  console.log('moving passenger and follow OK');
  await hold(b,'s',300);
  const c=await join(844,390);
  assert.equal((await info()).players.length,3);
  await a.click('#social-open');await a.click('#social-games .primary:last-child');
  await c.waitForSelector('#social-open.pending');await c.click('#social-open');
  await c.getByRole('button',{name:'放弃',exact:true}).click();
  await c.waitForSelector('#social-games .gold',{state:'detached'});await c.click('#social-close');
  await b.waitForSelector('#social-open.pending');await b.click('#social-open');await b.click('#social-games .gold');
  await a.waitForSelector('#social-games .scores .social-row:nth-child(2)');await a.click('#social-games .primary');
  await b.waitForSelector('#hud.playing');await wait(3800);
  assert.equal(await c.locator('#hud.playing').count(),0);
  await c.click('#ride');await c.waitForSelector('#meter');
  console.log('third guest declined and kept driving');
  await screen(b,'crown-night');await b.click('#social-status');await b.click('#social-games .actions button:last-child');
  await b.waitForSelector('#hud:not(.playing)');await b.click('#social-close');
  await a.waitForSelector('#hud:not(.playing)');await a.click('#visit');await a.waitForSelector('#dealer[open]');
  await screen(a,'dealer-night');
  await a.click('#vehicle-tabs button:nth-child(2)');
  assert.equal(await a.locator('#vehicles button').count(),8);
  for(let i=1;i<=8;i++){
    await a.click('#vehicles button:nth-child('+i+')');
    await a.click('#paint-list button:nth-child(5)');
    await screen(a,'vehicle-'+i);
  }
  for(const i of [3,4,1]){
    await a.click('#vehicle-tabs button:nth-child('+i+')');
    await a.click('#paint-list button:nth-child(4)');
    await screen(a,'vehicle-cat-'+i);
  }
  await a.click('#vehicle-apply');
  await a.waitForFunction(()=>document.getElementById('vehicle-result').textContent.includes('已换乘'));
  await a.click('#dealer-close');
  await b.click('#social-open');await b.click('#social-games .primary:first-child');
  await c.waitForSelector('#social-open.pending');
  await a.waitForSelector('#social-open.pending');await a.click('#social-open');await a.click('#social-games .gold');
  await c.click('#social-open');await c.click('#social-games .gold');
  await b.waitForSelector('#social-games .scores .social-row:nth-child(3)');await b.click('#social-games .primary');
  await wait(1000);await screen(a,'chase-night');
  const trio=[a,b,c],text=await Promise.all(trio.map(p=>p.innerText('#social-status')));
  assert.equal(text.filter(s=>s.startsWith('警察')).length,1,text.join('/'));
  assert.equal(text.filter(s=>s.startsWith('小偷')).length,2,text.join('/'));
  const cop=trio[text.findIndex(s=>s.startsWith('警察'))];
  const [leaver,remaining]=trio.filter(p=>p!==cop);
  await leaver.click('#social-status');await leaver.getByRole('button',{name:'退出本局',exact:true}).click();
  await leaver.waitForSelector('#hud:not(.playing)');
  await remaining.click('#social-status');
  await remaining.waitForFunction(()=>document.querySelectorAll('#social-games .scores .social-row').length===2);
  await cop.close();await remaining.waitForSelector('#hud:not(.playing)');
  await remaining.getByText(/警察已退出，小偷获胜/).first().waitFor();
  console.log('three-player chase, one thief left, last cop disconnected');
  const report=await info();assert.equal(report.rejected,0);assert.deepEqual(errors,[]);
  console.log('crown, dealer, chase and disconnect OK',report.crowd.shared,report.crowd.residents.length);
}
