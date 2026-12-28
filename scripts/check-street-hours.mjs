// Two isolated clients play the normal walk page in different time zones.
// Read the resident meshes after the game's update without changing their plan.
import {start} from '../server/main.mjs';
import {createEnvironment} from '../server/environment.mjs';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {streetZone,compilePlan} from '../dist/street-plan.js';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({executablePath:process.env.STREET_BROWSER,headless:true,
  args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const errors=[];
async function join(url,timezoneId){
  const page=await browser.newPage({timezoneId,hasTouch:true,isMobile:true,viewport:{width:740,height:414}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/walk.js',async route=>{
    const response=await route.fetch();
    const probe=`
      const observeWalk=crowd.update,readPlan=crowd.setPlan,readEvents=crowd.receive;
      let plan,conditions,generation=0;
      const reactions=new Map();
      crowd.setPlan=(value,reset)=>{
        if(reset){
          reactions.clear();conditions=undefined;window.streetFrame=undefined;generation++;
        }
        plan=value;readPlan(value,reset);
      };
      crowd.receive=packet=>{
        for(const [id,e] of packet.updates)reactions.set(id,e);
        conditions=packet.conditions??conditions;
        readEvents(packet);
      };
      crowd.update=function(origin,seconds,epoch){
        observeWalk(origin,seconds,epoch);
        if(!Number.isFinite(epoch)||!plan||!conditions)return;
        const meshes=scene.getObjectByName('街道路人').children;
        window.streetFrame={generation,x:origin.x,z:origin.z,seconds,epoch,plan,conditions,events:[...reactions],
          rows:meshes.map(m=>[m.userData.residentId,m.position.x,m.position.z,m.visible,m.userData.reaction,m.userData.role])};
      };`;
    await route.fulfill({response,body:await response.text()+probe});
  });
  await page.goto(url);
  page.setDefaultTimeout(120000);
  await page.click('#start:enabled',{timeout:90000});
  // The last resident can walk out of the zone at 02:05. Waiting for a
  // non-empty frame would bias the overnight count towards busier moments.
  await page.waitForFunction(()=>Number.isFinite(window.streetFrame?.epoch),null,{timeout:90000});
  return page;
}
async function check(hour){
  const epoch=Date.UTC(2026,11,24,hour-8,5);
  const environment=createEnvironment(async()=>{throw Error('offline');},()=>epoch);
  const app=await start({port:0,environment});
  const clients=[];
  try{
    const {invite}=await fetch(app.url+'/status').then(r=>r.json());
    for(const zone of ['Asia/Shanghai','America/New_York']){
      clients.push(await join(app.url+'/walk.html#'+invite,zone));
    }
    await clients[1].waitForTimeout(1500);
    if(hour===8){
      // The same page and GLTF pool survive a mobile pagehide / pageshow.
      // Wait for both a new handshake and its first street-state packet.
      const page=clients[1];
      const old=await page.evaluate(()=>{
        const id=window.streetFrame.generation;
        window.dispatchEvent(new Event('pagehide'));
        return id;
      });
      await page.waitForSelector('#reconnect[open]');
      await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
      await page.waitForFunction(id=>window.streetFrame?.generation>id,old);
      await page.waitForSelector('#reconnect[open]',{state:'detached'});
      console.log('resumed with new street snapshot after pagehide');
    }
    const frames=await Promise.all(clients.map(p=>p.evaluate(()=>window.streetFrame)));
    const [a,b]=frames;
    assert.deepEqual(streetZone(a.x,a.z),streetZone(b.x,b.z));
    for(const {x,z,seconds,rows,epoch:time,plan:paths,events,conditions} of frames){
      assert.ok(Math.abs(time-epoch)<60000);
      const plan=compilePlan(paths)(x,z,seconds,time,new Map(events),conditions);
      const expected=new Map(plan.map(p=>[p.id,p]));
      assert.equal(new Set(rows.map(r=>r[0])).size,rows.length);
      for(const [id,u,v,,reaction,role] of rows){
        const point=expected.get(id);
        assert.ok(point&&Math.hypot(u-point.x,v-point.z)<.001,id);
        assert.equal(reaction,point.reaction);
        assert.equal(role,point.role);
      }
    }
    // Differences in frame times can legitimately move a resident into
    // range. Compare the overlapping IDs at their own exact server times.
    const common=a.rows.filter(([id])=>b.rows.some(([other])=>other===id));
    assert.ok(common.length>=Math.max(a.rows.length,b.rows.length)-2);
    if(hour!==2)assert.ok(common.length>0);
    assert.deepEqual(errors,[]);
    console.log('Beijing',hour,'counts',a.rows.length,b.rows.length,'common',common.length,
      'in camera',frames.map(f=>f.rows.filter(r=>r[3]).length));
    if(process.env.STREET_SHOTS)await clients[0].screenshot({path:process.env.STREET_SHOTS+'/crowd-'+hour+'.jpg',quality:82});
    return frames.map(f=>f.rows.length);
  }finally{
    for(const page of clients)await page.close();
    await app.close();
  }
}
try{
  const morning=await check(8),lunch=await check(13),night=await check(2);
  for(let i=0;i<2;i++)assert.ok(morning[i]>lunch[i]&&lunch[i]>night[i]);
}finally{await browser.close();}
