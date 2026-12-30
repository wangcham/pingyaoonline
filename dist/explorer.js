import {places,byPlace,categories,collections,milestones,distance,stampReward} from './exploration.js';

const aliases={pingyao:'平中',vocational:'职中 职业中学',yuebi:'岳壁一中',ninggu:'宁固初级中学',rail:'高铁站',station:'火车站'};
const format=n=>n.toLocaleString('zh-CN');
const metres=d=>d<1000?Math.round(d)+' 米':(d/1000).toFixed(1)+' 公里';
function node(tag,text){
  const item=document.createElement(tag);
  item.textContent=text;
  return item;
}

export function explorer({el,send,reset,player,camera,touch,notify}){
  const book=el('passport'),opener=el('book-open'),welcome=el('book-welcome'),pages=el('book-pages');
  const list=el('book-list'),filter=el('book-category'),search=el('book-search'),unseen=el('book-unseen');
  const route=el('book-route'),note=el('book-note'),position=player.root.position;
  const forward=camera.position.clone(),seen=new Set();
  let target,first=false,badges=false,ready=false,last=-Infinity;
  const range=p=>distance(p,position.x,position.z);
  const count=category=>places.filter(p=>p.category===category&&seen.has(p.id)).length;
  const total=category=>places.filter(p=>p.category===category).length;
  const progress=()=>seen.size+' / '+places.length;
  const nearest=()=>places.filter(p=>!seen.has(p.id)).sort((a,b)=>range(a)-range(b))[0];
  filter.replaceChildren(...['全部',...categories].map(c=>new Option(c,c)));
  unseen.checked=false;search.value='';
  el('book-walk').textContent=touch?'左手推摇杆移动，右手拖动画面转向。点「骑电驴」就能出发。':
    'WASD 移动，鼠标转向，Esc 释放鼠标。靠近汽车按 F 上下车，R 骑电驴，T 送货，B 打开手册。';

  function begin(){
    if(!first)return;
    first=false;
    send({explore:true});
  }
  function show(guide){
    reset();
    welcome.hidden=!guide;pages.hidden=guide;
    el('book-title').textContent=guide?'欢迎来平遥':'城市探索手册';
    el('book-kicker').textContent=guide?'街区漫游  /  新手引导':'平遥  /  城市漫游';
    if(guide){
      const p=nearest();
      el('book-summary').textContent=p?'附近可以去 '+p.name:'已走遍手册里的全部地点';
    }else{
      begin();render();list.scrollTop=0;
    }
    if(!book.open)book.showModal();
    book.scrollTop=0;
    if(!guide)list.focus({preventScroll:true});
  }
  function stamp(title,detail,done){
    const row=node('div','');
    const text=node('div','');
    text.append(node('b',title),node('small',detail));
    row.append(text,node('span',done?'已解锁':'未解锁'));
    row.classList.toggle('collected',done);
    list.append(row);
  }
  function render(){
    const scroll=list.scrollTop;
    const current=milestones.filter(([n])=>seen.size>=n).at(-1);
    el('book-summary').textContent='已到访 '+progress()+'  ·  '+(current?.[2]??'初次漫游');
    el('book-spots').setAttribute('aria-pressed',!badges);
    el('book-badges').setAttribute('aria-pressed',badges);
    el('book-filters').hidden=badges;
    route.hidden=!target;
    if(target)route.firstElementChild.textContent='正在前往 · '+target.name;
    list.replaceChildren();
    if(badges){
      for(const [name,c] of collections){
        const n=count(c),all=total(c);
        stamp(name,c+'印章  '+n+' / '+all,n===all);
      }
      for(const [n,reward,title] of milestones)stamp(title,'到访 '+n+' 处  ·  +'+format(reward)+' 金币',seen.size>=n);
      note.textContent='集齐一组获得纪念印章，达到指定地点数自动发奖。';
    }else{
      for(const option of filter.options){
        const c=option.value;
        option.textContent=c==='全部'?'全部地点':c+' '+count(c)+'/'+total(c);
      }
      const q=search.value.trim().toLowerCase();
      const rows=places.filter(p=>(filter.value==='全部'||filter.value===p.category)&&
        (!unseen.checked||!seen.has(p.id))&&[p.name,p.hint,p.category,aliases[p.id]].join(' ').toLowerCase().includes(q));
      for(const p of rows.sort((a,b)=>range(a)-range(b))){
        const row=node('button',''),text=node('div','');
        text.append(node('b',p.name),node('small',p.category+' · '+p.hint));
        const status=node('div','');
        status.append(node('b',metres(range(p))),node('small',target===p?'取消指引':'去这里 →'));
        row.append(node('span',seen.has(p.id)?'已到':'待访'),text,status);
        row.classList.toggle('collected',seen.has(p.id));
        row.setAttribute('aria-pressed',target===p);
        row.onclick=()=>{
          target=target===p?null:p;
          last=-Infinity;book.close();
          notify(target?'前往'+target.name+' · 按手册箭头方向前进':'已取消探索指引');
        };
        list.append(row);
      }
      if(!rows.length)list.append(node('p',q?'没有匹配的地点，试试其他地名。':'这一组已全部到访。'));
      note.textContent=rows.length+' 处 · 按距离排列。箭头指向目的地，首次到访 +'+format(stampReward)+' 金币。';
    }
    list.scrollTop=scroll;
  }
  opener.onclick=el('book-start').onclick=()=>show(false);
  el('book-close').onclick=el('book-skip').onclick=()=>book.close();
  book.onclose=()=>{if(ready){begin();reset();}};
  el('book-help').onclick=()=>show(true);
  el('book-stop').onclick=()=>{target=null;last=-Infinity;render();};
  el('book-spots').onclick=()=>{badges=false;render();list.scrollTop=0;};
  el('book-badges').onclick=()=>{badges=true;render();list.scrollTop=0;};
  search.oninput=filter.onchange=unseen.onchange=()=>{render();list.scrollTop=0;};
  function guide(){
    if(first&&ready&&!book.open)show(true);
  }
  function start(data){
    if(!('passport' in data))return;
    seen.clear();
    for(const id of data.passport??[])seen.add(id);
    ready=true;opener.hidden=false;last=-Infinity;
    first=data.passport===null&&!data.resume?.trip;
    if(!first)send({explore:true});
    else{
      el('tip').hidden=true;
      if(el('travel')?.open)el('travel').addEventListener('close',guide,{once:true});
      else guide();
    }
  }
  function update(now){
    if(!ready||now-last<160)return;
    last=now;
    if(target&&seen.has(target.id)&&range(target)<=target.radius&&el('flight').hidden){
      notify('已到达'+target.name);target=null;
      if(book.open&&!pages.hidden)render();
    }
    let label=progress();
    if(target){
      camera.getWorldDirection(forward);
      const angle=Math.atan2(target.x-position.x,position.z-target.z)-Math.atan2(forward.x,-forward.z);
      label='↑↗→↘↓↙←↖'[Math.round(angle*4/Math.PI)&7]+' '+metres(range(target));
    }
    const name=target?.name??'探索手册';
    if(opener.firstChild.nodeValue!==name)opener.firstChild.nodeValue=name;
    const out=el('book-count');
    if(out.textContent!==label)out.textContent=label;
  }
  function award(data){
    const place=byPlace.get(data.discovered);
    seen.add(place.id);
    if(target===place)target=null;
    last=-Infinity;
    const group=collections.find(([,c])=>c===place.category&&count(c)===total(c));
    const milestone=milestones.find(([n])=>n===seen.size);
    const message=['发现'+place.name,progress(),'+'+format(data.receipt.delta)+' 金币',group?.[0],milestone?.[2]].filter(Boolean).join(' · ');
    if(book.open&&!pages.hidden){render();note.textContent=message;}
    else notify(message);
  }
  function clear(){
    ready=first=false;opener.hidden=true;
    el('travel')?.removeEventListener('close',guide);
    book.close();
  }
  return {start,update,award,clear};
}
