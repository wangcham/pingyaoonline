import {vehicleById} from '../dist/fleet.js';
import {stopById,dailyGoal,dailyReward} from '../dist/street-games.js';
import {DatabaseSync} from 'node:sqlite';
import {createHash, randomBytes} from 'node:crypto';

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
const businessDay=()=>Math.floor((Date.now()+8*3600000)/86400000);
export const lifetime=30*86400;
const hash=token=>createHash('sha256').update(token).digest('hex');

export function openStore(path,inviteCode=''){
  // A change of invitation invalidates old sessions without touching player progress.
  const sessionKey=token=>hash(inviteCode?inviteCode+':'+token:token);
  const db=new DatabaseSync(path);
  db.exec(`
    PRAGMA busy_timeout=3000;
    PRAGMA journal_mode=WAL;
    PRAGMA synchronous=FULL;
    PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS players(
      id INTEGER PRIMARY KEY, name TEXT UNIQUE, password TEXT,
      coins INTEGER NOT NULL DEFAULT 0 CHECK(coins>=0),
      session TEXT UNIQUE, expires INTEGER
    ) STRICT;
    CREATE TABLE IF NOT EXISTS nicknames(
      player INTEGER PRIMARY KEY REFERENCES players(id),
      approved TEXT COLLATE NOCASE UNIQUE, pending TEXT
    ) STRICT;
    CREATE TABLE IF NOT EXISTS assets(
      player INTEGER REFERENCES players(id), asset TEXT NOT NULL,
      PRIMARY KEY(player,asset)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS garage(
      player INTEGER NOT NULL REFERENCES players(id), vehicle TEXT NOT NULL,
      PRIMARY KEY(player,vehicle)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS preferences(
      player INTEGER PRIMARY KEY REFERENCES players(id), active TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS daily_routes(
      player INTEGER NOT NULL REFERENCES players(id), route TEXT NOT NULL, day INTEGER NOT NULL,
      PRIMARY KEY(player,route)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS ledger(
      id INTEGER PRIMARY KEY, player INTEGER NOT NULL REFERENCES players(id),
      reason TEXT NOT NULL, delta INTEGER NOT NULL, balance INTEGER NOT NULL,
      created INTEGER DEFAULT(unixepoch())
    ) STRICT;
    CREATE INDEX IF NOT EXISTS history ON ledger(player,id);
  `);
  const sql=query=>db.prepare(query);
  const create=sql('INSERT INTO players(name,password) VALUES(?,?) ON CONFLICT(name) DO NOTHING RETURNING id');
  const find=sql('SELECT id,password FROM players WHERE name=?');
  const setSession=sql('UPDATE players SET session=?,expires=? WHERE id=?');
  const session=sql('SELECT id,name,expires FROM players WHERE session=? AND expires>unixepoch()');
  const names=sql('SELECT approved,pending FROM nicknames WHERE player=?');
  const taken=sql('SELECT player FROM nicknames WHERE approved=? AND player<>?');
  const saveName=sql('INSERT INTO nicknames(player,approved,pending) VALUES(?,?,?) ON CONFLICT(player) DO UPDATE SET approved=excluded.approved,pending=excluded.pending');
  function rename(id,plan){
    const approved='approved' in plan?plan.approved:names.get(id)?.approved??null;
    if(approved&&taken.get(approved,id))return false;
    saveName.run(id,approved,plan.pending);
    return true;
  }
  const owned=sql('SELECT asset FROM assets WHERE player=?');
  const buy=sql('INSERT INTO assets(player,asset) VALUES(?,?)');
  const fleet=sql('SELECT vehicle FROM garage WHERE player=?');
  const acquire=sql('INSERT INTO garage(player,vehicle) VALUES(?,?)');
  const preferred=sql('SELECT active FROM preferences WHERE player=?');
  const selectVehicle=sql('INSERT INTO preferences(player,active) VALUES(?,?) ON CONFLICT(player) DO UPDATE SET active=excluded.active');
  const cash=sql('SELECT coins FROM players WHERE id=?');
  const adjust=sql('UPDATE players SET coins=coins+? WHERE id=? RETURNING coins');
  const record=sql('INSERT INTO ledger(player,reason,delta,balance) VALUES (?,?,?,?)');
  const history=sql('SELECT reason,delta,balance,created FROM ledger WHERE player=? ORDER BY id DESC LIMIT 10');
  const stamp=sql('INSERT INTO daily_routes(player,route,day) VALUES(?,?,?) ON CONFLICT(player,route) DO UPDATE SET day=excluded.day WHERE day<excluded.day');
  const completed=sql('SELECT route FROM daily_routes WHERE player=? AND day=?');
  function wallet(id,day=businessDay()){
    const assets=owned.all(id).map(row=>row.asset);
    const bonus=assets.reduce((n,key)=>n+(byId.get(key)?.bonus??0),0);
    const routes=completed.all(id,day).map(r=>r.route);
    const vehicles=['ebike',...fleet.all(id).map(r=>r.vehicle)];
    const active=preferred.get(id)?.active??'ebike';
    return {vehicles,active,coins:cash.get(id).coins,assets,bonus,ledger:history.all(id),routes,day};
  }
  function transaction(fn){
    db.exec('BEGIN IMMEDIATE');
    try{
      const result=fn();
      db.exec('COMMIT');
      return result;
    }catch(error){db.exec('ROLLBACK');throw error;}
  }
  function change(id,reason,delta){
    const {coins}=adjust.get(delta,id);
    record.run(id,reason,delta,coins);
    return {wallet:wallet(id),receipt:{reason,delta}};
  }
  return {
    find:name=>find.get(name),
    nickname:id=>names.get(id),
    rename:(id,plan)=>transaction(()=>rename(id,plan)),
    issue(name=null,password=null,existing=null,plan=null){
      return transaction(()=>{
        if(plan?.approved&&taken.get(plan.approved,0))return {conflict:true};
        const id=existing??create.get(name,password)?.id;
        if(!id)return null;
        if(plan)rename(id,plan);
        const token=randomBytes(32).toString('hex');
        setSession.run(sessionKey(token),Math.floor(Date.now()/1000)+lifetime,id);
        return {id,token};
      });
    },
    identify:token=>token?session.get(sessionKey(token)):undefined,
    logout:id=>setSession.run(null,null,id),
    wallet,
    purchase(id,key){
      return transaction(()=>{
        const item=byId.get(key),current=wallet(id);
        if(!item)return {wallet:current,error:'资产不存在'};
        if(current.assets.includes(key))return {wallet:current,error:'你已拥有这项资产'};
        if(current.coins<item.price)return {wallet:current,error:'金币不足'};
        buy.run(id,key);
        return change(id,'购入'+item.name,-item.price);
      });
    },
    vehicle(id,key,purchase){
      return transaction(()=>{
        const item=vehicleById.get(key),current=wallet(id);
        if(!item)return {wallet:current,error:'没有这款车'};
        if(purchase){
          if(current.vehicles.includes(key))return {wallet:current,error:'已经拥有这款车'};
          if(current.coins<item.price)return {wallet:current,error:'金币不足'};
          acquire.run(id,key);
        }else if(!current.vehicles.includes(key))return {wallet:current,error:'请先购买载具'};
        selectVehicle.run(id,key);
        return purchase?change(id,'购入'+item.name,-item.price):{wallet:wallet(id)};
      });
    },
    settleTrip(id,key){
      const job=stopById.get(key);
      if(!job)throw Error('Unknown delivery');
      return transaction(()=>{
        const day=businessDay();
        const first=stamp.run(id,key,day).changes;
        const {routes,bonus}=wallet(id,day);
        const daily=first&&routes.length===dailyGoal?dailyReward:0;
        const result=change(id,job.name+'配送'+(daily?'＋今日配送奖':''),job.pay+bonus+daily);
        Object.assign(result.receipt,{pay:job.pay,bonus,daily});
        return result;
      });
    },
    ready:()=>db.prepare('SELECT 1 FROM players LIMIT 1').get(),
    close:()=>db.close()
  };
}
