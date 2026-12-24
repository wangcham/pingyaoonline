import test from 'node:test';
import assert from 'node:assert/strict';
import {calendar,createEnvironment,weatherMode} from '../server/environment.mjs';
import {start} from '../server/main.mjs';

test('Beijing midnight, lunar dates, leap month and seasons',()=>{
  const day=date=>calendar(Date.parse(date));
  assert.equal(day('2026-02-16T15:59:59Z').festival,'除夕');
  assert.deepEqual(day('2026-02-16T16:00:00Z'),{season:'winter',festival:'春节'});
  assert.deepEqual(day('2026-03-03'),{season:'spring',festival:'元宵节'});
  assert.deepEqual(day('2026-06-19'),{season:'summer',festival:'端午节'});
  assert.deepEqual(day('2026-09-25'),{season:'autumn',festival:'中秋节'});
  assert.equal(day('2026-10-01').festival,'国庆节');
  assert.equal(day('2026-12-01').season,'winter');
  assert.equal(day('2026-12-23').festival,'');
  assert.equal(day('2009-06-27').festival,''); // leap fifth month
});
test('coalesced refresh, WMO modes, stale observations and unavailable services',async()=>{
  assert.deepEqual([0,3,48,61,85,99,500].map(weatherMode),['clear','cloudy','fog','rain','snow','storm',undefined]);
  let now=Date.parse('2026-02-16T15:59:55Z'),calls=0;
  const snapshot=createEnvironment(async url=>{
    if(++calls>2)throw Error('offline');
    return {ok:true,json:async()=>url.includes('open-meteo')?
      {current:{time:'2026-02-16T23:45',weather_code:71,temperature_2m:-3}}:
      {sysTime2:'2026-02-16 23:59:58'}};
  },()=>now);
  const [a,b]=await Promise.all([snapshot(),snapshot()]);
  assert.deepEqual(a,b);assert.equal(calls,2);
  assert.equal(a.synced,true);assert.equal(a.mode,'snow');assert.equal(a.festival,'除夕');
  now+=2500;
  assert.equal((await snapshot()).festival,'春节');assert.equal(calls,2);
  now+=720000;
  assert.equal((await snapshot()).source,'cached');
  now+=7200000;
  const offline=await snapshot();
  assert.equal(offline.source,'fallback');assert.equal(offline.synced,false);assert.equal(offline.temperature,null);
  const missing=await createEnvironment(async()=>{throw Error('offline');},()=>now)();
  assert.equal(missing.mode,'clear');assert.equal(missing.time,now);
});
test('active precipitation overrides an overlapping cloudy report while storms retain lightning',async()=>{
  for(const [weather_code,snowfall,rain,showers,expected] of [
    [3,.2,0,0,'snow'],[3,0,.5,0,'rain'],[1,0,0,.5,'rain'],[95,0,1,0,'storm'],[3,0,0,0,'cloudy']
  ]){
    const snapshot=createEnvironment(async url=>({ok:true,json:async()=>url.includes('open-meteo')
      ?{current:{time:'2026-12-01T12:00',temperature_2m:0,weather_code,snowfall,rain,showers}}
      :{sysTime2:'2026-12-01 12:00:00'}}),()=>Date.parse('2026-12-01T12:01:00+08:00'));
    const report=await snapshot();
    assert.equal(report.season,'winter');
    assert.equal(report.mode,expected);
  }
});

test('home links to each mode once and both modes load with the branded carousel',async t=>{
  const app=await start({port:0});
  t.after(()=>app.close());
  const home=await (await fetch(app.url+'/')).text();
  assert.match(home,/平遥online/);
  assert.match(home,/<h1>网上平遥<\/h1>/);
  assert.doesNotMatch(home,/景点导览|tour-open/);
  assert.match(home,/在平遥和不在平遥的人们注意了，<br>是时候回来跌面了。/);
  for(const path of ['/browse','/walk.html']){
    assert.equal(home.split(`href="${path}"`).length-1,1,path);
    const page=await (await fetch(app.url+path)).text();
    assert.equal(page.includes('id="quick-time"'),path==='/browse',path);
    assert.match(page,/href="\.\/travel\.css"/);
    const loader=page.indexOf('src="./travel.js"');
    assert.ok(loader>0&&loader<page.indexOf('<script type="module"'),path);
  }
  for(const [name,type] of [['travel.css','text/css'],['travel.js','text/javascript'],['pingyao-night.jpg','image/jpeg']]){
    const response=await fetch(app.url+'/'+name);
    assert.equal(response.status,200);
    assert.equal(response.headers.get('content-type'),type);
    const bytes=await response.arrayBuffer();
    assert.ok(bytes.byteLength>0);
    if(name==='travel.js'){
      const loader=new TextDecoder().decode(bytes);
      assert.match(loader,/平遥online/);
      assert.match(loader,/网上平遥/);
      assert.match(loader,/双林寺/);
      assert.match(loader,/镇国寺万佛殿/);
      assert.match(loader,/<progress /);
      assert.match(loader,/store\.is\.autonavi\.com/);
      assert.match(loader,/tour-controls/);
      assert.doesNotMatch(loader,/平遥漫游志|古城地标/);
    }
  }
});

test('home and both modes, role checks, rate limits and administrator re-login',async t=>{
  const adminCode='test-only-value';
  const app=await start({port:0,adminCode,localAccounts:true,environment:()=>({season:'summer'})});
  t.after(()=>app.close());
  const get=(path,cookie='')=>fetch(app.url+path,{headers:{cookie}});
  const post=(data,cookie='')=>fetch(app.url+'/api/session',{method:'POST',
    headers:{origin:app.url,cookie,'content-type':'application/json'},body:JSON.stringify(data)});
  const session=r=>r.headers.get('set-cookie').split(';')[0];
  for(const [path,term] of [['/','网上平遥'],['/browse','quick-weather'],['/walk.html','加入街区|角色搭配'],['/api/environment','summer']]){
    const r=await get(path),text=await r.text();
    assert.equal(r.status,200);assert.match(text,new RegExp(term));assert.ok(!text.includes(adminCode));
  }
  assert.equal((await get('/deploy/.env')).status,404);
  const path='/api/admin/summary',apply={action:'applyAdmin',adminCode};
  assert.equal((await get(path)).status,403);
  assert.equal((await post(apply)).status,403);
  const user={name:'site_player',password:'long-secret-sample'};
  const register={...user,action:'register',nickname:'古城小麦'};
  assert.equal((await post({...register,adminCode:'wrong'})).status,403);
  const created=await post({...register,adminCode});
  const cookie=session(created);
  assert.equal((await created.json()).admin,true);
  const stats=await (await get(path,cookie)).json();
  assert.deepEqual(Object.keys(stats).sort(),['online','peak','rejected','uptime']);
  await post({action:'logout'},cookie);
  assert.equal((await get(path,cookie)).status,403);
  const login=await post({...user,action:'login'});
  assert.equal((await login.json()).admin,true);
  const ordinary=await post({...register,name:'player_two',nickname:'古城小米',admin:true,role:'admin'});
  const other=session(ordinary);
  assert.equal((await ordinary.json()).admin,false);
  assert.equal((await get(path,other)).status,403);
  assert.equal((await post(apply,other)).status,403);
  for(let i=0;i<4;i++)assert.equal((await post({...register,adminCode:'wrong'})).status,403);
  assert.equal((await post({...register,adminCode})).status,429);
});
