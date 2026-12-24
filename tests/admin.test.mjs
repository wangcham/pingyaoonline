import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import WebSocket from 'ws';
import {start} from '../server/main.mjs';
import {gameStore,openStore} from '../server/store.mjs';
import {sqliteDatabase} from '../server/database.mjs';

const password='test-password-only',adminCode='local-tests-only',code='trial_01';
async function fixture(t,opts={}){
  const app=await start({localAccounts:true,port:0,inviteCode:code,adminCode,environment:()=>({season:'summer'}),...opts});
  t.after(()=>app.close());
  const get=(path,cookie='')=>fetch(app.url+path,{headers:{cookie}});
  const post=(body,cookie='',origin=app.url)=>fetch(app.url+'/api/session',{method:'POST',
    headers:{origin,cookie,'content-type':'application/json'},body:JSON.stringify(body)});
  async function register(name,admin=false){
    const res=await post({action:'register',name,nickname:name,password,code,adminCode:admin?adminCode:''});
    assert.equal(res.status,200);
    assert.equal((await res.json()).admin,admin);
    return res.headers.get('set-cookie').split(';')[0];
  }
  return {get,post,register,url:app.url};
}

test('multiple code registrations, protected directory, revocation and no self-demotion',async t=>{
  const {register,get,post}=await fixture(t);
  const a=await register('admin_a',true),b=await register('admin_b',true),c=await register('player_c');
  for(const path of ['/admin/','/api/admin/users','/api/admin/audit','/api/admin/details']){
    assert.equal((await get(path)).status,403);
    assert.equal((await get(path,c)).status,403);
    assert.equal((await get(path,b)).status,200);
  }
  const directory=await (await get('/api/admin/users?role=admin',a)).json();
  assert.deepEqual(directory.counts,{admins:2,banned:0,total:3});
  assert.deepEqual(directory.items.map(x=>x.name),['admin_b','admin_a']);
  assert.doesNotMatch(JSON.stringify(directory),/password|session|token|local-tests-only|coins|snapshot/);
  const revoke={action:'moderate',player:2,decision:'demote'};
  assert.equal((await post(revoke,c)).status,403);
  assert.equal((await post(revoke,a,'https://other.invalid')).status,403);
  assert.equal((await post(revoke,b)).status,409);
  assert.equal((await post({...revoke,decision:'ban',reason:'测试'},a)).status,409);
  assert.equal((await post(revoke,a)).status,200);
  assert.equal((await get('/api/admin/users',b)).status,403);
  assert.equal((await post({...revoke,player:1},b)).status,403);
  assert.equal((await post({...revoke,decision:'promote'},a)).status,400);
  const login=await post({action:'login',name:'admin_b',password,code,adminCode});
  assert.equal((await login.json()).admin,false);
  assert.equal((await get('/api/admin/users?role=constructor',a)).status,400);
  assert.equal((await get('/api/admin/users?before=-1',a)).status,400);
});

test('ban disconnects a live player, invalidates the session, persists a reason and requires a new login after unban',async t=>{
  const {url,get,post,register}=await fixture(t);
  const a=await register('admin_main',true),cookie=await register('walker');
  const ws=new WebSocket(url+'/live',{headers:{cookie,origin:url}});
  t.after(()=>ws.terminate());
  await once(ws,'open');
  const joined=once(ws,'message');
  ws.send(JSON.stringify(['',1,0,2,0,0]));
  await joined;
  const {online}=await (await get('/api/admin/details',a)).json();
  assert.equal(online[0].account,2);
  const act=(decision,reason)=>post({action:'moderate',decision,player:2,reason},a);
  const login=()=>post({action:'login',name:'walker',password,code});
  assert.equal((await act('ban',' ')).status,400);
  const closed=once(ws,'close');
  assert.equal((await act('ban','违规操作')).status,200);
  assert.equal((await closed)[0],4001);
  assert.equal((await (await get('/api/session',cookie)).json()).active,false);
  const denied=await login();
  assert.equal(denied.status,403);assert.match((await denied.json()).error,/违规操作/);
  const list=await (await get('/api/admin/users?role=banned',a)).json();
  assert.equal(list.items[0].reason,'违规操作');
  assert.equal((await act('unban')).status,200);
  assert.equal((await (await get('/api/session',cookie)).json()).active,false);
  const fresh=await login();
  assert.equal(fresh.status,200);
  assert.equal((await act('kick')).status,200);
  assert.equal((await (await get('/api/session',fresh.headers.get('set-cookie').split(';')[0])).json()).active,false);
  assert.equal((await login()).status,200);
  const history=await (await get('/api/admin/audit?player=2',a)).json();
  assert.deepEqual(history.items.map(x=>x.event),['强制下线','解除封禁','封禁账号 · 违规操作']);
});

test('disabled admin registration and invitation checks cannot be bypassed',async t=>{
  const {post}=await fixture(t,{adminCode:''});
  const data={action:'register',name:'walker',nickname:'小雨',password,adminCode};
  assert.equal((await post(data)).status,403);
  assert.equal((await post({...data,code})).status,403);
  assert.equal((await (await post({...data,adminCode:'',code})).json()).admin,false);
});

test('registration and admin audit roll back together, only one competing revocation can succeed',async t=>{
  const db=sqliteDatabase(':memory:'),store=gameStore(db);
  t.after(()=>store.close());
  await db.run(q=>q("CREATE TRIGGER fail BEFORE INSERT ON audit BEGIN SELECT RAISE(ABORT,'fixture'); END"));
  await assert.rejects(store.issue('sample','test',null,null,true),/fixture/);
  assert.equal(await store.find('sample'),undefined);
  await db.run(q=>q('DROP TRIGGER fail'));
  const a=await store.issue('user1','test',null,null,true),b=await store.issue('user2','test',null,null,true);
  const results=await Promise.all([store.moderate(a.id,b.id,'demote'),store.moderate(b.id,a.id,'demote')]);
  assert.equal(results.filter(Boolean).length,1);
  assert.equal((await store.adminUsers({role:'admin'})).counts.admins,1);
});

test('directory pagination and literal search',async t=>{
  const store=openStore(':memory:');
  t.after(()=>store.close());
  for(let i=1;i<=26;i++)await store.issue('user'+i,'test',null,{approved:'昵称'+i+(i===3?'_%':''),pending:null});
  const first=await store.adminUsers({}),last=await store.adminUsers({before:first.next});
  assert.equal(first.items.length,25);assert.deepEqual(last.items.map(u=>u.id),[1]);
  assert.deepEqual((await store.adminUsers({search:'_%'})).items.map(u=>u.id),[3]);
  assert.deepEqual((await store.adminUsers({search:'#1'})).items.map(u=>u.id),[1]);
});
