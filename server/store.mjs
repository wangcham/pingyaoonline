import {vehicleById} from '../dist/fleet.js';
import {stopById,dailyGoal,dailyReward} from '../dist/street-games.js';
import {postgresDatabase,sqliteDatabase} from './database.mjs';
import {createHash, randomBytes, randomUUID} from 'node:crypto';

export const catalog=[
  ['cake','景林江米油糕',580000,1200,'店铺'],
  ['books','晓亮书店',620000,1400,'店铺'],
  ['second','平遥二中',680000,1700],
  ['gutao2','古陶二中',700000,1800],
  ['gutao1','古陶一中',720000,1900],
  ['third','平遥三中',740000,2000],
  ['experiment','平遥实验中学',760000,2100],
  ['vocational','平遥现代工程技术学校',780000,2200],
  ['ninggu','宁固中学',800000,2300],
  ['yuebi','岳壁中学',820000,2400],
  ['hecheng','平遥和诚中学',850000,2550],
  ['pingyao','平遥中学',880000,2700],
  ['tower','市楼',930000,2950,'地标'],
  ['bank','日昇昌票号',980000,3200,'地标']
].map(([id,name,price,bonus,kind='学校'])=>({id,name,price,bonus,kind}));
const byId=new Map(catalog.map(a=>[a.id,a]));
// Rotate the route bonus at midnight in Pingyao (UTC+8).
export const businessDay=()=>Math.floor((Date.now()+8*3600000)/86400000);
export const lifetime=30*86400;
const hash=token=>createHash('sha256').update(token).digest('hex');

const seconds=()=>Math.floor(Date.now()/1000);
export const tea=1000;
export function openStore(path,inviteCode=''){
  return gameStore(sqliteDatabase(path),inviteCode);
}
export async function openPostgres(config,inviteCode=''){
  return gameStore(await postgresDatabase(config),inviteCode);
}

export function gameStore(db,inviteCode=''){
  const sessionKey=token=>hash(inviteCode?inviteCode+':'+token:token);
  const run=db.run;
  // Lock accounts in a stable order for all mutations involving money.
  const accounts=(ids,fn)=>run(async(q,pg)=>{
    const keys=[...new Set(ids)].sort((a,b)=>a-b);
    for(const key of keys){
      const [found]=await q('SELECT id FROM players WHERE id=?'+(pg?' FOR UPDATE':''),key);
      if(!found)throw Error('Missing player');
    }
    return fn(q);
  });
  const one=(sql,...args)=>run(async q=>(await q(sql,...args))[0]);
  const nameFor=async(q,id)=>(await q('SELECT approved,pending FROM nicknames WHERE player=?',id))[0];
  async function rename(q,id,plan){
    const approved='approved' in plan?plan.approved:(await nameFor(q,id))?.approved??null;
    if(approved&&(await q('SELECT player FROM nicknames WHERE lower(approved)=lower(?) AND player<>?',approved,id)).length)return false;
    await q('INSERT INTO nicknames(player,approved,pending) VALUES(?,?,?) ON CONFLICT(player) DO UPDATE SET approved=excluded.approved,pending=excluded.pending',id,approved,plan.pending);
    return true;
  }
  async function wallet(q,id,day=businessDay()){
    const assets=(await q('SELECT asset FROM assets WHERE player=? ORDER BY asset',id)).map(r=>r.asset);
    const bonus=assets.reduce((n,key)=>n+(byId.get(key)?.bonus??0),0);
    const routes=(await q('SELECT route FROM daily_routes WHERE player=? AND day=? ORDER BY route',id,day)).map(r=>r.route);
    const vehicles=['ebike',...(await q('SELECT vehicle FROM garage WHERE player=? ORDER BY vehicle',id)).map(r=>r.vehicle)];
    const active=(await q('SELECT active FROM preferences WHERE player=?',id))[0]?.active??'ebike';
    const [{coins,contribution,claimed}]=await q(`SELECT coins,
      (SELECT count(*) FROM deliveries WHERE player=players.id AND day=?) AS contribution,
      (SELECT count(*) FROM rewards WHERE player=players.id AND day=?) AS claimed
      FROM players WHERE id=?`,day,day,id);
    const ledger=await q('SELECT reason,delta,balance,created FROM ledger WHERE player=? ORDER BY id DESC LIMIT 10',id);
    return {vehicles,active,coins,assets,bonus,ledger,routes,day,contribution,claimed:!!claimed};
  }
  async function change(q,id,reason,delta){
    const [{coins}]=await q('UPDATE players SET coins=coins+? WHERE id=? RETURNING coins',delta,id);
    await q('INSERT INTO ledger(player,reason,delta,balance,created) VALUES (?,?,?,?,?)',id,reason,delta,coins,seconds());
    return {wallet:await wallet(q,id),receipt:{reason,delta}};
  }
  async function save(q,id,state){
    await q('INSERT INTO player_saves(player,snapshot,saved) VALUES(?,?,?) ON CONFLICT(player) DO UPDATE SET snapshot=excluded.snapshot,saved=excluded.saved',id,JSON.stringify(state),Date.now());
  }
  async function progress(q,day=businessDay()){
    const [counts]=await q('SELECT count(*) AS total,count(DISTINCT player) AS contributors FROM deliveries WHERE day=?',day);
    return {...counts,day,goal:8,minimum:2,reward:12000};
  }
  async function audit(q,actor,event,subject=null){
    await q('INSERT INTO audit(actor,subject,event,created) VALUES(?,?,?,?)',actor,subject,event,Date.now());
    await q('DELETE FROM audit WHERE id <= (SELECT max(id)-1000 FROM audit)');
  }
  const conflict=(err)=>err.code==='23505'||err.errcode===2067;
  return {
    find:name=>one('SELECT id,password FROM players WHERE name=?',name),
    isAdmin:async id=>!!await one('SELECT 1 FROM administrators WHERE player=?',id),
    promote:id=>accounts([id],async q=>{
      await q('INSERT INTO administrators(player,granted) VALUES(?,?) ON CONFLICT DO NOTHING',id,seconds());
      await audit(q,id,'开通管理权限');
    }),
    nickname:id=>run(q=>nameFor(q,id)),
    async rename(id,plan){
      try{return await accounts([id],q=>rename(q,id,plan));}
      catch(err){if(conflict(err))return false;throw err;}
    },
    async issue(name=null,password=null,existing=null,plan=null){
      try{
        return await run(async q=>{
          const id=existing??(await q('INSERT INTO players(name,password) VALUES(?,?) ON CONFLICT(name) DO NOTHING RETURNING id',name,password))[0]?.id;
          if(!id)return null;
          if(plan&&!await rename(q,id,plan))throw Error('Nickname taken');
          const token=randomBytes(32).toString('hex');
          await q('UPDATE players SET session=?,expires=? WHERE id=?',sessionKey(token),seconds()+lifetime,id);
          return {id,token};
        });
      }catch(err){if(conflict(err)||err.message==='Nickname taken')return {conflict:true};throw err;}
    },
    identify:token=>token?one('SELECT id,name,expires FROM players WHERE session=? AND expires>?',sessionKey(token),seconds()):undefined,
    logout:id=>one('UPDATE players SET session=NULL,expires=NULL WHERE id=?',id),
    async load(id){
      const row=await one('SELECT snapshot FROM player_saves WHERE player=?',id);
      return typeof row?.snapshot==='string'?JSON.parse(row.snapshot):row?.snapshot;
    },
    save:(id,state)=>accounts([id],q=>save(q,id,state)),
    wallet:id=>accounts([id],q=>wallet(q,id)),
    purchase(id,key){
      return accounts([id],async q=>{
        const item=byId.get(key),current=await wallet(q,id);
        if(!item)return {wallet:current,error:'资产不存在'};
        if(current.assets.includes(key))return {wallet:current,error:'你已拥有这项资产'};
        if(current.coins<item.price)return {wallet:current,error:'金币不足'};
        await q('INSERT INTO assets(player,asset) VALUES(?,?)',id,key);
        return change(q,id,'购入'+item.name,-item.price);
      });
    },
    vehicle(id,key,purchase){
      return accounts([id],async q=>{
        const item=vehicleById.get(key),current=await wallet(q,id);
        if(!item)return {wallet:current,error:'没有这款车'};
        if(purchase){
          if(current.vehicles.includes(key))return {wallet:current,error:'已经拥有这款车'};
          if(current.coins<item.price)return {wallet:current,error:'金币不足'};
          await q('INSERT INTO garage(player,vehicle) VALUES(?,?)',id,key);
        }else if(!current.vehicles.includes(key))return {wallet:current,error:'请先购买载具'};
        await q('INSERT INTO preferences(player,active) VALUES(?,?) ON CONFLICT(player) DO UPDATE SET active=excluded.active',id,key);
        return purchase?change(q,id,'购入'+item.name,-item.price):{wallet:await wallet(q,id)};
      });
    },
    settleTrip(id,key,ticket=randomUUID(),state){
      const job=stopById.get(key);
      if(!job)throw Error('Unknown delivery');
      return accounts([id],async q=>{
        const day=businessDay();
        const result=await q('INSERT INTO deliveries(ticket,player,day) VALUES(?,?,?) ON CONFLICT DO NOTHING RETURNING ticket',ticket,id,day);
        if(!result.length)return {wallet:await wallet(q,id),error:'订单已结算'};
        const first=await q('INSERT INTO daily_routes(player,route,day) VALUES(?,?,?) ON CONFLICT(player,route) DO UPDATE SET day=excluded.day WHERE daily_routes.day<excluded.day RETURNING day',id,key,day);
        const {routes,bonus}=await wallet(q,id,day);
        const daily=first.length&&routes.length===dailyGoal?dailyReward:0;
        const receipt=await change(q,id,job.name+'配送'+(daily?'＋今日配送奖':''),job.pay+bonus+daily);
        Object.assign(receipt.receipt,{pay:job.pay,bonus,daily});
        if(state)await save(q,id,state);
        return receipt;
      });
    },
    progress:()=>run(q=>progress(q)),
    claim:id=>accounts([id],async q=>{
      const {total,contributors,goal,minimum,day,reward}=await progress(q);
      if(total<goal||contributors<minimum)return {error:'全城目标尚未达成'};
      if(!(await q('SELECT 1 FROM deliveries WHERE player=? AND day=? LIMIT 1',id,day)).length)return {error:'请先完成一单配送'};
      if(!(await q('INSERT INTO rewards(player,day) VALUES(?,?) ON CONFLICT DO NOTHING RETURNING day',id,day)).length)return {error:'今日已领取'};
      return change(q,id,'全城协作奖',reward);
    }),
    transfer:(from,to,ticket)=>accounts([from,to],async q=>{
      if(from===to)return {error:'不能送给自己'};
      const day=businessDay();
      if((await q('SELECT coins FROM players WHERE id=?',from))[0].coins<tea)return {error:'金币不足'};
      if((await q('SELECT count(*) AS n FROM gifts WHERE sender=? AND day=?',from,day))[0].n>=5)return {error:'每日最多请茶五次'};
      if(!(await q('INSERT INTO gifts(ticket,sender,recipient,day) VALUES(?,?,?,?) ON CONFLICT DO NOTHING RETURNING ticket',ticket,from,to,day)).length)return {error:'已经送过这杯茶'};
      const sender=await change(q,from,'请同伴喝茶',-tea);
      const recipient=await change(q,to,'收到茶钱',tea);
      return {sender,recipient};
    }),
    audit:(actor,event)=>run(q=>audit(q,actor,event)),
    pending:()=>run(q=>q('SELECT player,approved,pending FROM nicknames WHERE pending IS NOT NULL ORDER BY player')),
    history:()=>run(q=>q('SELECT actor,subject,event,created FROM audit ORDER BY id DESC LIMIT 20')),
    async review(actor,id,expected,action){
      if(actor===id||!['approve','reject','revoke'].includes(action))return false;
      try{
        return await accounts(actor?[actor,id]:[id],async q=>{
          if(actor&&!(await q('SELECT 1 FROM administrators WHERE player=?',actor)).length)return false;
          const current=await nameFor(q,id);
          if(!expected||current?.[action==='revoke'?'approved':'pending']!==expected)return false;
          const plan=action==='revoke'?{approved:null,pending:current.pending}:action==='approve'?{approved:expected,pending:null}:{pending:null};
          if(!await rename(q,id,plan))return false;
          await audit(q,actor??id,(actor?'':'控制台')+({approve:'通过昵称',reject:'退回昵称',revoke:'撤回昵称'}[action]),id);
          return true;
        });
      }catch(err){if(conflict(err)||err.message==='Missing player')return false;throw err;}
    },
    ready:()=>one('SELECT 1 FROM players LIMIT 1'),
    close:db.close
  };
}
