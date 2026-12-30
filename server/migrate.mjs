import {DatabaseSync} from 'node:sqlite';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {banSchema,paintSchema,photoSchema,explorationSchema,forPostgres,poolFor,postgresConfig,postgresSchema,pgTransaction} from './database.mjs';

const columns={
  players:'id name password coins session expires', administrators:'player granted',
  nicknames:'player approved pending', assets:'player asset', garage:'player vehicle',
  preferences:'player active', daily_routes:'player route day',
  ledger:'id player reason delta balance created',
  player_saves:'player snapshot saved', deliveries:'ticket player day', rewards:'player day',
  gifts:'ticket sender recipient day', audit:'id actor subject event created',
  player_bans:'player actor reason created', vehicle_paints:'player vehicle paint',
  photo_reports:'id player place kind viewpoint status revision timeline created updated',
  photo_images:'report slot label jpeg', exploration:'player stamps'
};
// The rc3 SQLite schema predates administrators and the online state tables.
const legacy=['players','nicknames','assets','garage','preferences','daily_routes','ledger'];
export function inspectSource(db){
  if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok'||db.prepare('PRAGMA foreign_key_check').get())
    throw Error('Source failed integrity or foreign key checks');
  const tables=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all().map(r=>r.name);
  if(legacy.some(name=>!tables.includes(name))||tables.some(name=>!Object.hasOwn(columns,name)))
    throw Error('Unexpected SQLite tables');
  for(const table of tables){
    const actual=db.prepare('PRAGMA table_info('+table+')').all().map(r=>r.name);
    if(actual.sort().join(' ')!==columns[table].split(' ').sort().join(' '))throw Error('Unexpected columns in '+table);
  }
  return tables;
}
// Transactional DDL and a new, dedicated schema. Never merge or truncate a target.
export async function importRows(client,source,tables){
  const query=(sql,values)=>client.query(sql,values);
  await query('CREATE SCHEMA pingyao');
  await query('SET LOCAL search_path TO pingyao, pg_catalog, pg_temp');
  await query(postgresSchema);
  const counts={};
  for(const [table,fields] of Object.entries(columns)){
    if(!tables.includes(table))continue;
    const keys=fields.split(' '),names=keys.join(',');
    const sql='INSERT INTO '+table+'('+names+') VALUES('+keys.map((_,i)=>'$'+(i+1)).join(',')+') RETURNING '+names;
    let n=0;
    for(const row of source.prepare('SELECT '+names+' FROM '+table).iterate()){
      if(table==='photo_images')row.jpeg=Buffer.from(row.jpeg);
      const values=keys.map(k=>row[k]);
      const {rows}=await query(sql,values);
      if(table==='player_saves')row.snapshot=JSON.parse(row.snapshot);
      if(rows.length!==1||!isDeepStrictEqual({...row},rows[0]))throw Error('Content mismatch in '+table);
      n++;
    }
    const {rows}=await query('SELECT count(*) AS n FROM '+table);
    if(rows[0].n!==n)throw Error('Row count mismatch in '+table);
    counts[table]=n;
    if(['players','ledger','audit','photo_reports'].includes(table))
      await query("SELECT setval(pg_get_serial_sequence('pingyao."+table+"','id'),coalesce(max(id),1),count(*)>0) FROM "+table);
  }
  await query('CREATE TABLE schema_version(version INTEGER PRIMARY KEY)');
  await query('INSERT INTO schema_version VALUES(5)');
  return counts;
}
export async function upgradeAdmin(client){
  const {rows}=await client.query('SELECT version FROM pingyao.schema_version FOR UPDATE');
  if(rows.length!==1||![1,2].includes(rows[0].version))throw Error('Unknown schema');
  if(rows[0].version===1){
    await client.query(banSchema);
    await client.query('UPDATE pingyao.schema_version SET version=2 WHERE version=1');
  }
  return {version:2};
}
export async function upgradePaints(client){
  const {rows}=await client.query('SELECT version FROM pingyao.schema_version FOR UPDATE');
  if(rows.length!==1||![1,2,3].includes(rows[0].version))throw Error('Unknown schema');
  if(rows[0].version===1)await upgradeAdmin(client);
  if(rows[0].version<3){
    await client.query(paintSchema);
    await client.query('UPDATE pingyao.schema_version SET version=3 WHERE version=2');
  }
  return {version:3};
}
export async function upgradePhotos(client){
  const {rows}=await client.query('SELECT version FROM pingyao.schema_version FOR UPDATE');
  if(rows.length!==1||![1,2,3,4].includes(rows[0].version))throw Error('Unknown schema');
  if(rows[0].version<3)await upgradePaints(client);
  if(rows[0].version<4){
    await client.query(forPostgres(photoSchema));
    await client.query('UPDATE pingyao.schema_version SET version=4 WHERE version=3');
  }
  return {version:4};
}
export async function upgradeExploration(client){
  const {rows}=await client.query('SELECT version FROM pingyao.schema_version FOR UPDATE');
  if(rows.length!==1||![1,2,3,4,5].includes(rows[0].version))throw Error('Unknown schema');
  if(rows[0].version<5){
    if(rows[0].version<4)await upgradePhotos(client);
    await client.query(explorationSchema);
    await client.query('UPDATE pingyao.schema_version SET version=5 WHERE version=4');
  }
  return {version:5};
}
export async function migrate(args,env=process.env){
  const [mode,path]=args;
  if(!((['--empty','--upgrade-admin','--upgrade-paints','--upgrade-photos','--upgrade-exploration'].includes(mode)&&args.length===1)||(mode==='--from'&&path&&args.length===2)))
    throw Error('Use --empty, --upgrade-exploration, --upgrade-photos, --upgrade-paints, --upgrade-admin or --from <offline SQLite backup>');
  const pool=poolFor(postgresConfig(env));
  let source;
  try{
    if(mode==='--upgrade-exploration')return await pgTransaction(pool,upgradeExploration);
    if(mode==='--upgrade-photos')return await pgTransaction(pool,upgradePhotos);
    if(mode==='--upgrade-paints')return await pgTransaction(pool,upgradePaints);
    if(mode==='--upgrade-admin')return await pgTransaction(pool,upgradeAdmin);
    if(path){
      source=new DatabaseSync(path,{readOnly:true});
      source.exec('PRAGMA query_only=ON; BEGIN');
    }
    const tables=source?inspectSource(source):[];
    return await pgTransaction(pool,client=>importRows(client,source,tables));
  }finally{
    source?.close();
    await pool.end();
  }
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{console.table(await migrate(process.argv.slice(2)));}
  catch(error){
    // Constraint details may contain credentials, session hashes or player names.
    console.error('Migration stopped. Check source backup, target schema and configuration.',error.code??error.name);
    process.exitCode=1;
  }
}
