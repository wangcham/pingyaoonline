import {randomInt} from 'node:crypto';
import {createServer} from 'node:http';
import {networkInterfaces} from 'node:os';
import {accounts} from './accounts.mjs';
import {photoRoutes} from './photos.mjs';
import {createEnvironment} from './environment.mjs';
import {postgresConfig} from './database.mjs';
import {openStore,openPostgres} from './store.mjs';
import {isIP,BlockList} from 'node:net';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {mkdir,readFile,stat,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import QRCode from 'qrcode';
import {createRoom} from './room.mjs';

const root=new URL('../',import.meta.url);
const cache=new URL('.mobile-cache/',root);
const files=new URL('dist/',root);
const types={html:'text/html',css:'text/css',js:'text/javascript',glb:'model/gltf-binary',png:'image/png',jpg:'image/jpeg'};
const local=ip=>ip==='127.0.0.1';
const privateIP=ip=>/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
export async function start({lan=false,port=4188,origin='',inviteCode='',manualReview=false,database=':memory:',postgres=null,
  adminCode='',localAccounts=false,environment=createEnvironment()}={}){
  const production=!!origin;
  if(production&&(lan||!origin.startsWith('https://')||new URL(origin).origin!==origin))
    throw Error('PUBLIC_ORIGIN must be an HTTPS origin without a trailing slash');
  if(inviteCode&&!/^[a-zA-Z0-9_-]{4,32}$/.test(inviteCode))throw Error('Invalid INVITE_CODE');
  const publicHost=production?new URL(origin).host:null;
  const site=req=>origin||'http://'+req.headers.host;
  const clientIP=req=>production?req.headers['x-forwarded-for']:req.socket.remoteAddress;
  const hosts=['127.0.0.1','localhost'],networks=new BlockList();
  if(lan)for(const [name,list] of Object.entries(networkInterfaces())){
    if(!/^(en\d+|eth\d+|wlan\d+|wl\w+|enp\w+)$/.test(name))continue;
    for(const item of list){
      if(item.family!=='IPv4'||!privateIP(item.address)||!item.cidr)continue;
      networks.addSubnet(item.address,Number(item.cidr.split('/')[1]));
      hosts.push(item.address);
    }
  }
  const manifest=new Set(JSON.parse(await readFile(new URL('index.json',cache),'utf8')));
  const regions=new Set(JSON.parse(await readFile(new URL('far-v6.json',cache),'utf8')));
  const compressed=new Map();
  const allowed=req=>{
    const ip=req.socket.remoteAddress;
    if(production)return local(ip)&&req.headers.host===publicHost&&
      req.headers['x-forwarded-proto']==='https'&&!!isIP(clientIP(req));
    return hosts.some(h=>req.headers.host===h+':'+port)&&
      (local(ip)||(lan&&privateIP(ip)&&networks.check(ip)));
  };
  const named=production||(!lan&&localAccounts);
  const key=named?inviteCode:'';
  const store=postgres?await openPostgres(postgres,key):openStore(database,key);
  const invite=named?'':inviteCode||String(randomInt(100000,1000000));
  const auth=accounts(store,production,inviteCode||invite,manualReview,{named,adminCode});
  const photos=photoRoutes(auth,store);
  let phone,qr;
  const server=createServer(async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Cache-Control','no-store');
    const end=(status,body='',type='text/plain')=>{res.writeHead(status,{'Content-Type':type});res.end(body);};
    if(!allowed(req))return end(403);
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');

    try{
      const path=req.url.split('?')[0];
      if(path==='/api/session')return await auth.handle(req,res,end,site(req),clientIP(req),room.disconnect);
      if(path==='/api/photos'||path.startsWith('/api/photos/'))return await photos(req,res,end,site(req),path);
      if(!['GET','HEAD'].includes(req.method))return end(405);
      if(path==='/healthz'){await store.ready();return end(200,'ok');}
      if(path==='/api/environment')return end(200,JSON.stringify(await environment()),'application/json');
      if(path==='/admin/'||path.startsWith('/api/admin/')){
        const user=await auth.identify(req);
        if(!user?.name||!await store.isAdmin(user.id))return end(403,'请先使用管理员账号登录','text/plain; charset=utf-8');
        if(path==='/admin/'){
          res.setHeader('Content-Security-Policy',"default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'");
          return end(200,await readFile(new URL('console.html',import.meta.url)),'text/html; charset=utf-8');
        }
        if(path==='/api/admin/users'||path==='/api/admin/audit'){
          const params=new URL(req.url,site(req)).searchParams;
          const before=Number(params.get('before')??2147483648),player=Number(params.get('player')??0);
          const search=(params.get('search')??'').trim(),role=params.get('role')??'';
          if(!Number.isInteger(before)||before<1||before>2147483648||!Number.isInteger(player)||player<0||player>2147483647||
             search.length>64||search.includes('\0')||!['','admin','user','banned'].includes(role))return end(400);
          const data=path==='/api/admin/users'?await store.adminUsers({before,search,role}):await store.adminHistory(player,before);
          return end(200,JSON.stringify(data),'application/json');
        }
        if(path==='/api/admin/details')return end(200,JSON.stringify({
          self:user.id,name:user.name,online:await store.adminRoster(room.roster()),pending:await store.pending(),events:await store.history()
        }),'application/json');
        if(path!=='/api/admin/summary')return end(404);
        const {players,peak,uptime,rejected}=room.stats();
        return end(200,JSON.stringify({online:players.length,peak,uptime,rejected}),'application/json');
      }
      if(path==='/admin'||path==='/status'||path==='/qr'){
        if(production||!local(req.socket.remoteAddress)||!['127.0.0.1','localhost'].includes(req.headers.host.split(':')[0]))return end(403);
        if(path==='/status')return end(200,JSON.stringify({...room.stats(),phone,invite}),'application/json');
        if(path==='/qr')return qr?end(200,qr,'image/png'):end(404);
        return end(200,await readFile(new URL('admin.html',import.meta.url)),'text/html; charset=utf-8');
      }
      const tile=path.match(/^\/tiles\/((?:far_)?-?\d+_-?\d+)$/)?.[1];
      if(tile){
        if(tile.startsWith('far_')&&!regions.has(tile))return end(200,'{}','application/json');
        if(!regions.has(tile)&&!manifest.has(tile))return end(200,'{"parts":[],"ground":[],"walls":[]}','application/json');
        const data=await readFile(new URL(tile+'.gz',cache));
        res.setHeader('Content-Encoding','gzip');
        res.setHeader('Cache-Control','private, max-age=3600');
        return end(200,data,'application/json');
      }
      if(path==='/favicon.ico')return end(204);
      if(path==='/index.html'){res.writeHead(302,{Location:'/'});return res.end();}
      if(path.endsWith('.html')&&path!=='/walk.html')return end(404);
      const name=path==='/'?'home.html':path==='/browse'?'index.html':path.slice(1);
      if(!/^(?:[\w-]+\/)*[\w.-]+\.(?:js|css|html|glb|png|jpg)$/.test(name))return end(404);
      const file=new URL(name,files),type=types[name.split('.').pop()];
      const {mtimeMs,size}=await stat(file);
      const tag='W/"'+size+'-'+Math.floor(mtimeMs)+'"';
      res.setHeader('ETag',tag);res.setHeader('Cache-Control','private, no-cache');
      res.setHeader('Vary','Accept-Encoding');
      if(req.headers['if-none-match']===tag)return end(304);
      if(size>800&&/\bgzip\b/.test(req.headers['accept-encoding']??'')){
        if(compressed.get(name)?.tag!==tag)compressed.set(name,{tag,body:gzipSync(await readFile(file),{level:4})});
        res.setHeader('Content-Encoding','gzip');
        return end(200,compressed.get(name).body,type);
      }
      end(200,await readFile(file),type);
    }catch(error){
      if(error.code!=='ENOENT')console.error('HTTP error',error.code);
      end(error.code==='ENOENT'?404:500);
    }
  });
  server.requestTimeout=15000;
  server.headersTimeout=10000;
  server.maxConnections=512;
  const room=createRoom(server,allowed,invite,{site,clientIP,auth,store,environment});
  await new Promise((resolve,reject)=>{
    server.once('error',reject);server.listen(port,hosts.length>2?'0.0.0.0':'127.0.0.1',resolve);
  }).catch(async error=>{await room.stop();await store.close();throw error;});
  port=server.address().port;
  phone=hosts[2]?'http://'+hosts[2]+':'+port+'/#'+invite:null;
  if(phone)qr=await QRCode.toBuffer(phone,{width:360,margin:3});
  return {url:'http://127.0.0.1:'+port,phone,async close(){
    const drained=new Promise(resolve=>server.close(()=>resolve()));
    server.closeAllConnections();
    await Promise.all([room.stop(),drained]);
    await store.close();
  }};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{await stat(new URL('index.json',cache));await stat(new URL('far-v6.json',cache));}catch{
    execFileSync(process.execPath,['--no-warnings','--experimental-loader','./scripts/three-loader.mjs','scripts/build-mobile.mjs'],{cwd:fileURLToPath(root),stdio:'inherit'});
  }
  {
    try{process.loadEnvFile(fileURLToPath(new URL('deploy/.env',root)));}
    catch(error){if(error.code!=='ENOENT')throw error;}
  }
  const origin=process.env.PUBLIC_ORIGIN??'';
  const inviteCode=process.env.INVITE_CODE??'';
  if(origin&&!inviteCode)throw Error('Set INVITE_CODE before starting the public server');
  if(process.env.NODE_ENV==='production'&&!origin)throw Error('Production requires PUBLIC_ORIGIN');
  process.umask(0o077);
  const dir=process.env.DATA_DIR||fileURLToPath(new URL('.game-data/',root));
  const postgres=postgresConfig();
  if(origin&&!postgres)throw Error('Server saves require DATABASE_URL or PGHOST');
  if(!postgres)await mkdir(dir,{recursive:true,mode:0o700});
  console.log(postgres?'存档使用 PostgreSQL':'本地预览使用 SQLite');
  const app=await start({origin,inviteCode,postgres,manualReview:process.env.NICKNAME_REVIEW==='manual',database:dir+'/local.sqlite',
    adminCode:process.env.ADMIN_APPLY_CODE,localAccounts:process.env.LOCAL_ACCOUNTS!=='0',
    lan:process.argv.includes('--lan'),port:Number(process.env.PORT??4188)});
  if(app.phone){
    const image=await QRCode.toBuffer(app.phone,{width:320,margin:4});
    await writeFile(new URL('手机体验.png',cache),image,{mode:0o600});
  }
  if(origin)console.log('平遥 online',origin);
  else console.log('游戏',app.url,'管理',app.url+'/admin','手机',app.phone?.split('#')[0]??'仅本机');
  process.once('SIGTERM',()=>app.close());
  process.once('SIGINT',()=>app.close());
}
