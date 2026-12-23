// Reuse the authenticated session. No administrator secret is sent in a URL.
export function adminEntry(button){
  const link=document.createElement('link');
  link.rel='stylesheet';link.href='/admin-entry.css';
  document.head.append(link);
  const dialog=document.createElement('dialog');
  dialog.id='application';dialog.setAttribute('aria-labelledby','apply-title');
  dialog.innerHTML=`<button class="dismiss" aria-label="关闭" type="button">×</button>
    <h2 id="apply-title">管理员申请</h2>
    <p class="message" role="status"></p>
    <a href="/walk.html?admin=1" hidden>登录或注册联机账号</a>
    <form hidden method="post">
      <label>管理员申请口令<input type="password" autocomplete="off" maxlength="128" required></label>
      <div class="failure" role="alert"></div>
      <button type="submit">申请成为管理员</button>
    </form>
    <section hidden><div class="stats"></div><button type="button">刷新状态</button><div class="details"></div></section>`;
  document.body.append(dialog);
  const find=s=>dialog.querySelector(s);
  const title=find('h2'),msg=find('p'),form=find('form'),field=find('input'),summary=find('section');
  find('.dismiss').onclick=()=>dialog.close();
  dialog.onclose=()=>{form.reset();button.blur();};
  async function api(path,data){
    const r=await fetch(path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{});
    const result=await r.json().catch(()=>({}));
    if(!r.ok)throw Error(result.error||'请重新登录后再试');
    return result;
  }
  function details({online,pending,events}){
    const panel=find('.details');
    panel.replaceChildren();
    function add(tag,text){
      const node=document.createElement(tag);
      node.textContent=text;panel.append(node);return node;
    }
    add('h3','昵称审核 · '+pending.length);
    for(const row of pending){
      add('p','#'+row.player+'　'+(row.approved?row.approved+' → ':'')+row.pending);
      const actions=add('div','');
      for(const [decision,label] of [['approve','通过'],['reject','退回']]){
        const b=document.createElement('button');
        b.type='button';b.textContent=label;actions.append(b);
        b.onclick=async()=>{
          for(const item of actions.children)item.disabled=true;
          try{
            await api('/api/session',{action:'reviewName',player:row.player,expected:row.pending,decision});
            await open();
          }catch(error){
            msg.textContent=error.message;
            for(const item of actions.children)item.disabled=false;
          }
        };
      }
    }
    add('h3','街区在线 · '+online.length);
    const modes={walking:'步行',roaming:'驾驶',driving:'送货',delivered:'已送达',expired:'已超时'};
    for(const p of online)add('p',(p.nickname||'玩家 '+p.id)+' · '+modes[p.status]+' · '+Math.max(0,Math.floor((Date.now()-p.joined)/60000))+' 分钟');
    add('h3','最近管理与校验记录');
    for(const log of events)add('p',new Date(log.created).toLocaleString('zh-CN')+'　#'+log.actor+' '+log.event+(log.subject?' #'+log.subject:''));
  }
  let revision=0;
  async function show(user){
    const current=++revision;
    find('.details').replaceChildren();
    form.hidden=summary.hidden=find('a').hidden=true;
    find('.failure').textContent='';
    title.textContent=user.admin?'联机管理':'管理员申请';
    if(user.admin){
      msg.textContent='管理员 · '+user.user;
      summary.hidden=false;
      find('.stats').textContent='正在读取…';
      const data=await api('/api/admin/summary');
      if(current!==revision)return;
      find('.stats').textContent='当前在线 '+data.online+' 人　峰值 '+data.peak+' 人\n已运行 '+Math.floor(data.uptime/60)+' 分钟　拒绝连接 '+data.rejected+' 次';
      try{
        const records=await api('/api/admin/details');
        if(current===revision)details(records);
      }catch{
        if(current===revision)find('.details').textContent='暂时无法读取管理明细，请刷新状态。';
      }
    }else if(!user.canApply){
      msg.textContent=user.production?'本服暂未开放申请。':'访客服不支持管理员申请，请使用账号服。';
    }else if(!user.user){
      msg.textContent='请先登录或注册联机账号，再输入管理员申请口令。';
      find('a').hidden=false;
    }else{
      msg.textContent='将为账号「'+user.user+'」开通在线状态、昵称审核和校验记录查看权限。';
      form.hidden=false;field.focus();
    }
  }
  async function open(){
    form.hidden=summary.hidden=find('a').hidden=true;
    title.textContent='管理员申请';msg.textContent='正在确认账号…';
    if(!dialog.open)dialog.showModal();
    try{await show(await api('/api/session'));}
    catch(error){msg.textContent=error.message;}
  }
  form.onsubmit=async e=>{
    e.preventDefault();
    const submit=find('[type=submit]');
    submit.disabled=true;
    try{await show(await api('/api/session',{action:'applyAdmin',adminCode:field.value}));}
    catch(error){find('.failure').textContent=error.message;field.focus();}
    finally{field.value='';submit.disabled=false;}
  };
  find('section button').onclick=button.onclick=open;
  return open;
}
