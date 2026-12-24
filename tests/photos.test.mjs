import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import sharp from 'sharp';
import {unzipSync} from 'fflate';
import {start} from '../server/main.mjs';

const original=await sharp({create:{width:128,height:80,channels:3,background:'#218775'}})
  .withExif({IFD0:{Make:'PrivateCamera'}}).jpeg().toBuffer();
const data='data:image/jpeg;base64,'+original.toString('base64');
const photo={data,label:'正面'};
const item={place:'东街 1 号',kind:'外观变化',message:'窗户有变化',photos:[photo],
  viewpoint:{x:10,z:-120,heading:302,lat:37},shot:data};

async function fixture(t){
  const dir=await mkdtemp(join(tmpdir(),'py-photos-'));
  const options={localAccounts:true,adminCode:'test-admin',port:0,database:join(dir,'test.db'),environment:()=>({time:Date.now()})};
  let app=await start(options);
  t.after(async()=>{await app.close();await rm(dir,{force:true,recursive:true});});
  async function user(name,admin=false){
    const res=await fetch(app.url+'/api/session',{method:'POST',headers:{origin:app.url,'content-type':'application/json'},
      body:JSON.stringify({action:'register',name,nickname:name,password:'test-only-long-password',adminCode:admin?options.adminCode:''})});
    assert.equal(res.status,200);
    return res.headers.get('set-cookie').split(';')[0];
  }
  const call=(cookie,path='',body,origin=app.url)=>fetch(app.url+'/api/photos'+path,{
    method:body?'POST':'GET',headers:{origin,cookie,'content-type':'application/json'},body:JSON.stringify(body)});
  return {user,call,async restart(){await app.close();app=await start(options);}};
}

test('private photos persist and only validated updates reach the modelling and publication stages',async t=>{
  const {user,call,restart}=await fixture(t);
  const owner=await user('owner'),other=await user('other'),admin=await user('reviewer',true);
  assert.equal((await call('', '',item)).status,401);
  assert.equal((await call(owner,'',item,'https://example.org')).status,403);
  const create=await call(owner,'',item);
  assert.equal(create.status,201);
  const {id}=await create.json(),path='/'+id;
  assert.deepEqual((await (await call(other)).json()).items,[]);
  for(const p of ['?scope=all',path,path+'/images/1',path+'/images/0',path+'/bundle']){
    assert.equal((await call(other,p)).status,403);
  }
  assert.equal((await call(owner,path+'/bundle')).status,403);
  assert.equal((await call(owner,path+'/status',{status:'queued',revision:1})).status,403);
  await restart();
  const image=await call(owner,path+'/images/1');
  assert.equal(image.headers.get('content-type'),'image/jpeg');
  assert.equal(image.headers.get('cache-control'),'no-store');
  const meta=await sharp(Buffer.from(await image.arrayBuffer())).metadata();
  assert.equal(meta.width,128);assert.equal(meta.exif,undefined);
  assert.equal((await call(admin,path+'/images/0')).status,200);
  const queue=await (await call(admin,'?scope=all&status=submitted')).json();
  assert.equal(queue.items[0].id,id);
  const decide=(revision,status,message)=>call(admin,path+'/status',{revision,status,message});
  assert.equal((await decide(1,'live','跳步')).status,409);
  assert.equal((await decide(1,'more')).status,400);
  assert.equal((await decide(1,'more','请补充侧面')).status,200);
  const extra={revision:2,photos:[{data,label:'侧面'}],message:'已补充'};
  assert.equal((await call(other,path+'/supplement',extra)).status,403);
  assert.equal((await call(admin,path+'/supplement',extra)).status,403);
  assert.equal((await call(owner,path+'/supplement',extra)).status,200);
  assert.equal((await call(owner,path+'/supplement',extra)).status,409);
  assert.equal((await decide(3,'queued')).status,200);
  assert.equal((await decide(3,'rejected','已处理')).status,409);
  assert.equal((await decide(4,'building')).status,200);
  assert.equal((await decide(5,'checking')).status,200);
  assert.equal((await decide(6,'live')).status,400);
  assert.equal((await decide(6,'live','版本 4')).status,200);
  const result=await (await call(owner,path)).json();
  assert.equal(result.timeline.length,7);assert.equal(result.timeline[1].message,'请补充侧面');
  assert.equal(result.status,'live');
  assert.deepEqual(result.viewpoint,{x:10,z:-120,heading:302});
  const files=unzipSync(new Uint8Array(await (await call(admin,path+'/bundle')).arrayBuffer()));
  assert.deepEqual(Object.keys(files).sort(),['photo-1.jpg','photo-2.jpg','report.json','view.jpg']);
  assert.equal(JSON.parse(new TextDecoder().decode(files['report.json'])).images[2].label,'侧面');
});

test('invalid files, quota, self-review and malformed inputs',async t=>{
  const {call,user}=await fixture(t),admin=await user('manager',true);
  for(const photos of [[],[photo,{...photo,data:'data:image/jpeg;base64,/9j/bm90LWEtanBlZw=='}],
    [{...photo,label:'fake'}],Array(5).fill(photo)]){
    assert.equal((await call(admin,'',{...item,photos})).status,400);
  }
  assert.equal((await call(admin,'',{...item,viewpoint:{x:0,z:0,heading:999}})).status,400);
  assert.equal((await call(admin,'?status=constructor')).status,400);
  assert.equal((await (await call(admin)).json()).items.length,0);
  for(let i=0;i<5;i++)assert.equal((await call(admin,'',{...item,shot:null,viewpoint:null})).status,201);
  assert.equal((await call(admin,'',item)).status,429);
  assert.equal((await call(admin,'/1/status',{revision:1,status:'queued'})).status,403);
  assert.equal((await call(admin,'/1/images/0')).status,404);
});
