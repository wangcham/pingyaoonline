import {randomBytes,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {reviewNickname} from './nicknames.mjs';
import {lifetime} from './store.mjs';

const derive=promisify(scrypt);
const salt=()=>randomBytes(16).toString('hex');
async function passwordKey(password,value){
  return derive(password,value,64,{N:65536,r:8,p:2,maxmem:96*1024*1024});
}

export function accounts(store,production,invite,manualReview,{named=production,adminCode=''}={}){
  const key=production?'__Host-pingyao':'pingyao-local';
  const cookie=(token='')=>key+'='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+(token?lifetime:0)+(production?'; Secure':'');
  const identify=async req=>{
    const value=(req.headers.cookie??'').split(/;\s*/).find(pair=>pair.startsWith(key+'='));
    const user=await store.identify(value?.slice(key.length+1));
    return user&&Boolean(user.name)===named?user:null;
  };
  let working=0;
  const attempts=new Map(),applications=new Map();
  function checkAdminCode(ip,code){
    if(!adminCode)return 403;
    const now=Date.now();
    for(const [k,v] of applications)if(v.until<=now)applications.delete(k);
    if(applications.size>=4096||applications.get(ip)?.count>=5)return 429;
    if(typeof code!=='string'||Buffer.byteLength(code)!==Buffer.byteLength(adminCode)||
      !timingSafeEqual(Buffer.from(code),Buffer.from(adminCode))){
      if(!applications.has(ip))applications.set(ip,{count:0,until:now+900000});
      applications.get(ip).count++;
      return 403;
    }
    return 200;
  }
  function limited(ip){
    const now=Date.now();
    if(attempts.size>4096){
      for(const [k,v] of attempts)if(now>=v.end)attempts.delete(k);
      if(attempts.size>4096)return true;
    }
    if(!attempts.has(ip)||attempts.get(ip).end<=now)attempts.set(ip,{end:now+60000,count:0});
    return ++attempts.get(ip).count>(named?12:120);
  }
  async function handle(req,res,end,origin,ip,disconnect){
    const respond=(status,data)=>end(status,JSON.stringify(data),'application/json; charset=utf-8');
    const fail=(status,error)=>respond(status,{error});
    const info=async user=>{
      const names=user&&await store.nickname(user.id);
      const saved=user&&await store.load(user.id);
      return respond(200,{production:named,inviteRequired:!!invite,user:user?.name??null,active:!!user,
        savedLook:saved?.look,campus:saved?.campus??null,
        admin:!!user&&await store.isAdmin(user.id),canApply:named&&!!adminCode,
        nickname:names?.approved??'',pending:names?.pending??'',manualReview});
    };
    if(req.method==='GET')return info(await identify(req));
    if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return fail(403,'请求来源无效');
    if(!Number.isInteger(Number(req.headers['content-length']))||Number(req.headers['content-length'])>1024)return fail(413,'请求过长');
    let data;
    try{
      let body='';
      req.setEncoding('utf8');
      for await(const chunk of req)body+=chunk;
      data=JSON.parse(body);
    }catch{return fail(400,'请求无效');}
    const {action,name,password,code}=data??{};
    const current=await identify(req);
    if(action==='logout'){
      if(current){await store.logout(current.id);await disconnect(current.id);}
      res.setHeader('Set-Cookie',cookie());return info(null);
    }
    if(limited(ip)||working>=3)return fail(429,'请求过多，请稍后重试');
    if(action==='reviewName'){
      if(!current?.name||!await store.isAdmin(current.id))return fail(403,'没有审核权限');
      if(!Number.isSafeInteger(data.player)||data.player<=0||typeof data.expected!=='string'||
         !['approve','reject'].includes(data.decision))return fail(400,'审核信息无效');
      if(!await store.review(current.id,data.player,data.expected,data.decision))return fail(409,'请刷新列表核对申请，不能审核自己的昵称');
      if(data.decision==='approve')await disconnect(data.player);
      return respond(200,{ok:true});
    }
    if(action==='moderate'){
      if(!current?.name||!await store.isAdmin(current.id))return fail(403,'没有管理权限');
      const {player,decision}=data,reason=typeof data.reason==='string'?data.reason.trim():'';
      if(!Number.isSafeInteger(player)||player<1||player>2147483647||
         !['ban','unban','kick','demote'].includes(decision))return fail(400,'操作无效');
      if(decision==='ban'&&(!reason||reason.length>120||/[\u0000-\u001f\u007f]/.test(reason)))return fail(400,'请填写 1–120 字的封禁原因');
      if(!await store.moderate(current.id,player,decision,reason))return fail(409,'不能操作自己、封禁管理员或重复操作，请刷新后核对角色与状态');
      if(decision==='ban'||decision==='kick')await disconnect(player);
      return respond(200,{ok:true});
    }
    if(action==='applyAdmin')return fail(403,'管理员识别码仅在注册时使用');
    if(action==='nickname'){
      if(!current||!named)return fail(401,'请重新登录');
      const plan=reviewNickname(data.nickname,manualReview);
      if(plan.error)return fail(400,plan.error);
      if(!await store.rename(current.id,plan))return fail(409,'昵称已被使用，请换一个');
      await disconnect(current.id);
      return info(current);
    }
    if(invite&&code!==invite)return fail(403,'邀请码不正确，请重新输入');
    let issued;
    if(!named){
      if(action!=='guest')return fail(403,'请选择访客登录');
      if(current)return info(current);
      issued=await store.issue();
    }else{
      if(!['login','register'].includes(action)||typeof name!=='string'||!/^[a-z0-9_]{3,24}$/.test(name)||
        typeof password!=='string'||password.length<10||password.length>128)
        return fail(400,'账号需 3–24 位小写字母、数字或下划线，密码需 10–128 位');
      const plan=action==='register'?reviewNickname(data.nickname,manualReview):null;
      if(plan?.error)return fail(400,plan.error);
      const asAdmin=action==='register'&&data.adminCode!==undefined&&data.adminCode!=='';
      if(asAdmin){
        const status=checkAdminCode(ip,data.adminCode);
        if(status!==200)return fail(status,status===429?'识别码尝试次数过多，请 15 分钟后再试':'管理员识别码无效，普通注册请留空');
      }
      working++;
      try{
        const user=await store.find(name);
        const [value,expected]=user?.password.split(':')??[salt(),null];
        const digest=await passwordKey(password,value);
        if(action==='login'){
          if(!expected||!timingSafeEqual(digest,Buffer.from(expected,'hex')))return fail(401,'账号或密码不正确');
          issued=await store.issue(null,null,user.id);
          if(issued.banned)return fail(403,'账号已被封禁，原因是'+issued.banned);
        }else{
          if(user)return fail(409,'账号已被使用');
          issued=await store.issue(name,value+':'+digest.toString('hex'),null,plan,asAdmin);
          if(issued?.conflict)return fail(409,'昵称已被使用，请换一个');
          if(!issued)return fail(409,'账号已被使用');
        }
      }finally{working--;}
    }
    await disconnect(issued.id);
    res.setHeader('Set-Cookie',cookie(issued.token));
    return info({id:issued.id,name:named?name:null});
  }
  return {identify,handle};
}
