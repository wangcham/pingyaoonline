import {photoPanel} from './photos.js';
const $=s=>document.querySelector(s);
const rows=$('#rows'),filters=$('#filters'),dialog=$('dialog'),form=$('#confirm');
const stamp=ms=>new Date(ms).toLocaleString('zh-CN',{hour12:false});
const modes={walking:'步行',roaming:'驾驶',driving:'送货',delivered:'已送达',expired:'已超时'};
let view='users',query='',role='',player=0,pages=[null],next=null,revision=0;
function add(parent,tag,text='',className=''){
  const node=document.createElement(tag);
  node.textContent=text;node.className=className;parent.append(node);
  return node;
}
function button(parent,label,click,style=''){
  const b=add(parent,'button',label,style);
  b.type='button';b.onclick=click;
}
async function api(url,body){
  const r=await fetch(url,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
  if(!r.ok){
    const data=await r.json().catch(()=>({}));
    if(r.status===403&&!body)location.replace('/walk.html');
    throw Error(data.error||'无法加载，请刷新或重新登录');
  }
  return r.json();
}
function confirmAction(label,name,message,body){
  const reason=$('dialog input'),submit=$('dialog [type=submit]'),error=$('dialog [role=alert]');
  $('#title').textContent=label;
  $('#description').textContent=name+'。'+message;
  reason.parentElement.hidden=reason.disabled=body.decision!=='ban';
  reason.required=!reason.disabled;reason.value='';error.textContent='';
  submit.textContent='确认'+label;
  form.onsubmit=async e=>{
    e.preventDefault();
    if(submit.disabled)return;
    submit.disabled=true;
    try{
      await api('/api/session',{...body,reason:reason.value});
      dialog.close();
      await refresh();
    }catch(err){error.textContent=err.message;}
    finally{submit.disabled=false;}
  };
  dialog.showModal();
}
$('dialog [type=button]').onclick=()=>dialog.close();
function row(title,detail,status='',style=''){
  const item=add(rows,'article'),info=add(item,'div');
  add(info,'strong',title);
  if(status)add(info,'span',status,'tag '+style);
  add(info,'small',detail);
  return add(item,'div','','actions');
}
function logs(id){player=id;switchView('audit');}
function moderation(actions,id,name,admin,banned,online){
  button(actions,'日志',()=>logs(id));
  const action=(decision,label,note)=>button(actions,label,()=>confirmAction(label,name,note,
    {action:'moderate',player:id,decision}),decision==='unban'?'':'danger');
  if(admin)action('demote','撤销管理权限','此账号将恢复为普通玩家，原有存档保留。');
  else if(banned)action('unban','解除封禁','该玩家可以重新登录。');
  else{
    if(online)action('kick','强制下线','当前会话将失效，玩家可以重新登录。');
    action('ban','封禁','立即下线并禁止登录，直至管理员解除封禁。');
  }
}
function users(data,details){
  for(const u of data.items){
    const me=u.id===details.self,online=details.online.some(p=>p.account===u.id);
    const name=u.name+'  #'+u.id;
    const info=[u.approved||'暂无昵称',u.pending&&'待审 '+u.pending,online&&'在线',
      u.granted&&'授权于 '+stamp(u.granted*1000),u.banned&&stamp(u.banned)+' 由 #'+u.actor+' 封禁 · '+u.reason];
    const actions=row(name,info.filter(Boolean).join('  /  '),me?'我 · 管理员':u.admin?'管理员':u.banned?'已封禁':'普通玩家',
      u.banned?'red':u.admin?'gold':'');
    if(me)button(actions,'日志',()=>logs(u.id));
    else moderation(actions,u.id,name,u.admin,u.banned,online);
  }
}
function online(details){
  for(const p of details.online){
    const name=(p.nickname||'玩家')+'  #'+p.account;
    const actions=row(name,'在线 '+Math.max(0,Math.floor((Date.now()-p.joined)/60000))+' 分钟',modes[p.status]||'在线');
    button(actions,'查看账号',()=>{
      query='#'+p.account;role='';filters.querySelector('input').value=query;
      filters.querySelector('select').value='';switchView('users');
    });
    if(p.account!==details.self&&!p.admin)button(actions,'强制下线',()=>confirmAction('强制下线',name,
      '当前会话将失效，玩家可以重新登录。',{action:'moderate',player:p.account,decision:'kick'}),'danger');
  }
}
function review(details){
  for(const u of details.pending){
    const actions=row(u.pending,'账号 #'+u.player+(u.approved?'  /  原昵称 '+u.approved:''));
    if(u.player===details.self){add(actions,'small','请其他管理员审核');continue;}
    for(const [decision,label] of [['approve','通过'],['reject','退回']]){
      button(actions,label,()=>confirmAction(label,'#'+u.player+' 申请使用「'+u.pending+'」',
        decision==='approve'?'新昵称将在重新进入街区后显示。':'保留原有昵称。',
        {action:'reviewName',decision,player:u.player,expected:u.pending}),decision==='approve'?'primary':'');
    }
  }
}
function audit(data){
  for(const e of data.items){
    const by=(e.operator||'玩家')+' #'+e.actor,to=e.subject?' → '+(e.target||'玩家')+' #'+e.subject:'';
    row(e.event,stamp(e.created)+'  /  '+by+to);
  }
}
async function refresh(){
  const current=++revision,before=pages.at(-1);
  const params=new URLSearchParams({search:query,role});
  if(before&&view==='users')params.set('before',before);
  const logParams=new URLSearchParams({player});
  if(before&&view==='audit')logParams.set('before',before);
  $('#notice').textContent='正在读取…';
  $('#pager').hidden=true;rows.replaceChildren();
  try{
    const [stats,details,directory,events]=await Promise.all([
      api('/api/admin/summary'),api('/api/admin/details'),api('/api/admin/users?'+params),
      view==='audit'?api('/api/admin/audit?'+logParams):null
    ]);
    if(current!==revision)return;
    $('#me').textContent=details.name;
    $('#health').textContent='运行 '+Math.floor(stats.uptime/60)+' 分钟  ·  峰值 '+stats.peak+' 人  ·  拒绝连接 '+stats.rejected+' 次';
    const metrics=$('#metrics'),{total,admins,banned}=directory.counts;
    metrics.replaceChildren();
    for(const [label,n] of [['注册账号',total],['管理员',admins],['当前在线',stats.online],['昵称待审',details.pending.length],['已封禁',banned]]){
      const box=add(metrics,'div');add(box,'span',label);add(box,'b',n);
    }
    if(view==='users')users(directory,details);
    if(view==='online')online(details);
    if(view==='review')review(details);
    if(view==='audit')audit(events);
    if(!rows.children.length)add(rows,'p',({users:'没有匹配的账号',online:'当前没有在线玩家',review:'待审核昵称已全部处理',audit:'暂无操作记录'})[view],'empty');
    next=view==='users'?directory.next:events?.next;
    $('#pager').hidden=pages.length===1&&!next;
    $('#pager span').textContent='第 '+pages.length+' 页';
    $('#prev').disabled=pages.length===1;$('#next').disabled=!next;
    $('#notice').textContent='';
  }catch(err){if(current===revision)$('#notice').textContent=err.message;}
}
function switchView(name){
  view=name;pages=[null];
  for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-pressed',String(b.dataset.view===name));
  filters.hidden=name!=='users';
  $('#scope').hidden=name!=='audit'||!player;
  $('#scope span').textContent='账号 #'+player+' 的相关记录';
  $('#hint').textContent=({users:'注册时填写管理员识别码可获得管理权限。封禁管理员前，需要先撤销其权限。',
    online:'强制下线后，玩家可以重新登录。',review:'管理员不能审核自己的昵称。',
    audit:'保留最近约 1,000 条管理操作和联机校验记录。'})[name];
  refresh();
}
filters.onsubmit=e=>{
  e.preventDefault();query=filters.querySelector('input').value.trim();role=filters.querySelector('select').value;
  switchView('users');
};
filters.querySelector('select').onchange=()=>filters.requestSubmit();
for(const b of document.querySelectorAll('nav [data-view]'))b.onclick=()=>{player=0;switchView(b.dataset.view);};
const photos=photoPanel(true);
$('#photo-review').onclick=()=>photos.open();
$('#scope button').onclick=()=>logs(0);
$('#prev').onclick=()=>{pages.pop();refresh();};
$('#next').onclick=()=>{pages.push(next);refresh();};
$('#refresh').onclick=refresh;
window.addEventListener('pageshow',e=>{if(e.persisted)refresh();});
switchView('users');
