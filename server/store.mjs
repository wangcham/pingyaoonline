import {vehicleById,validPaint} from '../dist/fleet.js';
import {stopById,dailyGoal,dailyReward} from '../dist/street-games.js';
import {postgresDatabase,sqliteDatabase} from './database.mjs';
import {photoStore} from './photo-store.mjs';
import {byPlace,milestones,stampReward} from '../dist/exploration.js';
import {homes} from './homes.mjs';
import {createHash, randomBytes, randomUUID} from 'node:crypto';

export const catalog=[
  ['cake','景林江米油糕',580000,1200,'店铺'],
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
  ['bank','日昇昌票号',980000,3200,'地标'],
  ...homes.map(({id,name,price})=>[id,name,price,0,'房产'])
].map(([id,name,price,bonus,kind='学校'])=>({id,name,price,bonus,kind}));
const byId=new Map(catalog.map(a=>[a.id,a]));
const retiredAssetBonuses=new Map([['books',1400]]);
// Rotate the route bonus at midnight in Pingyao (UTC+8).
export const businessDay=()=>Math.floor((Date.now()+8*3600000)/86400000);
export const lifetime=30*86400;
const hash=token=>createHash('sha256').update(token).digest('hex');

const seconds=()=>Math.floor(Date.now()/1000);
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
    const bonus=assets.reduce((n,key)=>n+(byId.get(key)?.bonus??retiredAssetBonuses.get(key)??0),0);
    const routes=(await q('SELECT route FROM daily_routes WHERE player=? AND day=? ORDER BY route',id,day)).map(r=>r.route);
    const vehicles=['ebike',...(await q('SELECT vehicle FROM garage WHERE player=? ORDER BY vehicle',id)).map(r=>r.vehicle)];
    const active=(await q('SELECT active FROM preferences WHERE player=?',id))[0]?.active??'ebike';
    const [{coins}]=await q('SELECT coins FROM players WHERE id=?',id);
    const ledger=await q('SELECT reason,delta,balance,created FROM ledger WHERE player=? ORDER BY id DESC LIMIT 10',id);
    const paints=Object.fromEntries((await q('SELECT vehicle,paint FROM vehicle_paints WHERE player=?',id))
      .filter(r=>vehicles.includes(r.vehicle)&&validPaint(r.paint)).map(r=>[r.vehicle,r.paint]));
    return {vehicles,active,paints,coins,assets,bonus,ledger,routes,day};
  }
  async function change(q,id,reason,delta){
    const [{coins}]=await q('UPDATE players SET coins=coins+? WHERE id=? RETURNING coins',delta,id);
    await q('INSERT INTO ledger(player,reason,delta,balance,created) VALUES (?,?,?,?,?)',id,reason,delta,coins,seconds());
    return {wallet:await wallet(q,id),receipt:{reason,delta}};
  }
  async function save(q,id,state){
    await q('INSERT INTO player_saves(player,snapshot,saved) VALUES(?,?,?) ON CONFLICT(player) DO UPDATE SET snapshot=excluded.snapshot,saved=excluded.saved',id,JSON.stringify(state),Date.now());
  }
  async function audit(q,actor,event,subject=null){
    await q('INSERT INTO audit(actor,subject,event,created) VALUES(?,?,?,?)',actor,subject,event,Date.now());
    await q('DELETE FROM audit WHERE id <= (SELECT max(id)-1000 FROM audit)');
  }
  async function grant(q,id){
    await q('INSERT INTO administrators(player,granted) VALUES(?,?) ON CONFLICT DO NOTHING',id,seconds());
    await audit(q,id,'开通管理权限');
  }
  const directory=` FROM players p
    LEFT JOIN administrators a ON a.player=p.id
    LEFT JOIN player_bans b ON b.player=p.id
    LEFT JOIN nicknames n ON n.player=p.id WHERE p.name IS NOT NULL`;
  const conflict=(err)=>err.code==='23505'||err.errcode===2067;
  return {
    photos:photoStore(run,accounts,audit),
    find:name=>one('SELECT id,password FROM players WHERE name=?',name),
    isAdmin:async id=>!!await one('SELECT 1 FROM administrators WHERE player=?',id),
    async adminRoster(online){
      if(!online.length)return online;
      const ids=online.map(p=>p.account);
      const admins=await run(q=>q('SELECT player FROM administrators WHERE player IN ('+ids.map(()=>'?').join(',')+')',...ids));
      return online.map(p=>({...p,admin:admins.some(a=>a.player===p.account)}));
    },
    promote:id=>accounts([id],q=>grant(q,id)),
    adminUsers({search='',role='',before=2147483648}){
      return run(async q=>{
        const filters={admin:' AND a.player IS NOT NULL',user:' AND a.player IS NULL',banned:' AND b.player IS NOT NULL'};
        const args=[before-1];
        let where=' AND p.id<=?'+(filters[role]||'');
        if(/^#\d+$/.test(search)){
          where+=' AND CAST(p.id AS TEXT)=?';
          args.push(search.slice(1));
        }else if(search){
          const term='%'+search.toLowerCase().replace(/[!%_]/g,'!$&')+'%';
          where+=" AND (CAST(p.id AS TEXT)=? OR lower(p.name) LIKE ? ESCAPE '!' OR lower(n.approved) LIKE ? ESCAPE '!')";
          args.push(search,term,term);
        }
        const rows=await q(`SELECT p.id,p.name,n.approved,n.pending,a.player AS admin,a.granted,b.created AS banned,b.reason,b.actor`+
          directory+where+' ORDER BY p.id DESC LIMIT 26',...args);
        const [counts]=await q('SELECT count(*) AS total,count(a.player) AS admins,count(b.player) AS banned'+directory);
        return {counts,items:rows.slice(0,25),next:rows.length>25?rows[24].id:null};
      });
    },
    async moderate(actor,id,action,reason){
      if(actor===id)return false;
      try{
        return await accounts([actor,id],async q=>{
          // Recheck both roles under the same ordered locks as revocation.
          if(!(await q('SELECT 1 FROM administrators WHERE player=?',actor)).length)return false;
          const [target]=await q('SELECT a.player AS admin,b.player AS banned'+directory+' AND p.id=?',id);
          if(!target)return false;
          let event;
          if(action==='demote'&&target.admin){
            await q('DELETE FROM administrators WHERE player=?',id);
            event='取消管理员权限';
          }else if(action==='unban'&&target.banned){
            await q('DELETE FROM player_bans WHERE player=?',id);
            event='解除封禁';
          }else if(!target.admin&&!target.banned&&['ban','kick'].includes(action)){
            if(action==='ban'){
              if(!reason)return false;
              await q('INSERT INTO player_bans(player,actor,reason,created) VALUES(?,?,?,?)',id,actor,reason,Date.now());
              event='封禁账号 · '+reason;
            }else event='强制下线';
            await q('UPDATE players SET session=NULL,expires=NULL WHERE id=?',id);
          }else return false;
          await audit(q,actor,event,id);
          return true;
        });
      }catch(error){if(error.message==='Missing player')return false;throw error;}
    },
    nickname:id=>run(q=>nameFor(q,id)),
    async rename(id,plan){
      try{return await accounts([id],q=>rename(q,id,plan));}
      catch(err){if(conflict(err))return false;throw err;}
    },
    async issue(name=null,password=null,existing=null,plan=null,admin=false){
      try{
        return await run(async(q,pg)=>{
          const id=existing??(await q('INSERT INTO players(name,password) VALUES(?,?) ON CONFLICT(name) DO NOTHING RETURNING id',name,password))[0]?.id;
          if(!id)return null;
          if(existing){
            await q('SELECT id FROM players WHERE id=?'+(pg?' FOR UPDATE':''),id);
            const [ban]=await q('SELECT reason FROM player_bans WHERE player=?',id);
            if(ban)return {banned:ban.reason};
          }
          if(plan&&!await rename(q,id,plan))throw Error('Nickname taken');
          if(admin&&name&&!existing)await grant(q,id);
          const token=randomBytes(32).toString('hex');
          await q('UPDATE players SET session=?,expires=? WHERE id=?',sessionKey(token),seconds()+lifetime,id);
          return {id,token};
        });
      }catch(err){if(conflict(err)||err.message==='Nickname taken')return {conflict:true};throw err;}
    },
    identify:token=>token?one('SELECT id,name,expires FROM players WHERE session=? AND expires>? AND NOT EXISTS (SELECT 1 FROM player_bans WHERE player=players.id)',sessionKey(token),seconds()):undefined,
    logout:id=>one('UPDATE players SET session=NULL,expires=NULL WHERE id=?',id),
    async load(id){
      const row=await one('SELECT snapshot FROM player_saves WHERE player=?',id);
      return typeof row?.snapshot==='string'?JSON.parse(row.snapshot):row?.snapshot;
    },
    save:(id,state)=>accounts([id],q=>save(q,id,state)),
    wallet:id=>accounts([id],q=>wallet(q,id)),
    async passport(id){
      const row=await one('SELECT stamps FROM exploration WHERE player=?',id);
      return row?JSON.parse(row.stamps):null;
    },
    beginExploration:id=>accounts([id],q=>q('INSERT INTO exploration(player,stamps) VALUES(?,?) ON CONFLICT DO NOTHING',id,'[]')),
    discover(id,key){
      const place=byPlace.get(key);
      if(!place)throw Error('Unknown place');
      // The player lock covers the stamp, milestone and wallet in the same transaction.
      return accounts([id],async q=>{
        const [row]=await q('SELECT stamps FROM exploration WHERE player=?',id);
        if(!row)return;
        const stamps=JSON.parse(row.stamps);
        if(stamps.includes(key))return;
        stamps.push(key);
        const milestone=milestones.find(([count])=>count===stamps.length);
        await q('UPDATE exploration SET stamps=? WHERE player=?',JSON.stringify(stamps),id);
        const reason='探索 · '+place.name+(milestone?' · '+milestone[2]:'');
        const result=await change(q,id,reason,stampReward+(milestone?.[1]??0));
        return {...result,discovered:key};
      });
    },
    collectCash(id,amount,ticket){
      if(!ticket||!Number.isSafeInteger(amount)||amount<=0||amount>5000)throw Error('Invalid street cash');
      return accounts([id],async q=>{
        // Reuse the unique settlement tickets, never the daily route counters.
        // A lost COMMIT response must not let another player collect the drop.
        const rows=await q('INSERT INTO deliveries(ticket,player,day) VALUES(?,?,?) ON CONFLICT DO NOTHING RETURNING ticket',
          'cash:'+ticket,id,businessDay());
        return rows.length?change(q,id,'街头拾金',amount):{claimed:true};
      });
    },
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
    vehicle(id,key,purchase,paint){
      return accounts([id],async q=>{
        const item=vehicleById.get(key),current=await wallet(q,id);
        if(!item)return {wallet:current,error:'没有这款车'};
        if(paint!==undefined&&!validPaint(paint))return {wallet:current,error:'请选择有效车色'};
        if(purchase){
          if(current.vehicles.includes(key))return {wallet:current,error:'已经拥有这款车'};
          if(current.coins<item.price)return {wallet:current,error:'金币不足'};
          await q('INSERT INTO garage(player,vehicle) VALUES(?,?)',id,key);
        }else if(!current.vehicles.includes(key))return {wallet:current,error:'请先购买载具'};
        if(paint!==undefined)await q('INSERT INTO vehicle_paints(player,vehicle,paint) VALUES(?,?,?) ON CONFLICT(player,vehicle) DO UPDATE SET paint=excluded.paint',id,key,paint);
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
    audit:(actor,event)=>run(q=>audit(q,actor,event)),
    pending:()=>run(q=>q('SELECT player,approved,pending FROM nicknames WHERE pending IS NOT NULL ORDER BY player')),
    history:()=>run(q=>q('SELECT actor,subject,event,created FROM audit ORDER BY id DESC LIMIT 20')),
    adminHistory:(player,before)=>run(async q=>{
      const rows=await q(`SELECT l.id,l.actor,l.subject,l.event,l.created,p.name AS operator,s.name AS target
        FROM audit l JOIN players p ON p.id=l.actor LEFT JOIN players s ON s.id=l.subject
        WHERE l.id<=?`+(player?' AND (l.actor=? OR l.subject=?)':'')+
        ' ORDER BY l.id DESC LIMIT 51',before-1,...(player?[player,player]:[]));
      return {items:rows.slice(0,50),next:rows.length>50?rows[49].id:null};
    }),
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
