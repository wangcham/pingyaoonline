// Run before Three.js and the page modules so the first tip is available on slow connections.
(()=>{
  const page=location.pathname;
  const home=page==='/',browse=page==='/browse';
  if(!home&&!browse&&page!=='/walk.html')return;
  if(home&&/^#[a-zA-Z0-9_-]{4,32}$/.test(location.hash))return;

  const tips=[
    ['古城地标','南大街的市楼','沿南大街走，街道从市楼脚下穿过。退到街口再回头，能一眼数清楼上三层飞檐。'],
    ['晋商故事','日昇昌票号','过去出远门做生意，怎么带上大笔银两？在西大街的日昇昌办张汇票，就能到异地分号取银。'],
    ['登城远眺','迎薰门','平遥古城有六座城门，南边的这座叫迎薰门。登上城墙朝城里望，灰瓦屋顶间藏着一进又一进的院子。'],
    ['平遥手艺','推光漆器','漆盒上能照出人影的光泽，是匠人用手掌一点点推磨出来的。换个角度，看看光线怎样滑过漆面。'],
    ['城外寻古','双林寺彩塑','走出古城，双林寺还有一群值得细看的“人物”。看彩塑时，试着顺着衣纹找到手势，再看每张脸上的神情。'],
    ['老城滋味','平遥牛肉','南大街上，切几片平遥牛肉尝尝。腌制和慢煮都要花工夫，先尝一片原味，再试试配山西陈醋。'],
    ['古建细看','镇国寺万佛殿','站在万佛殿前，不妨先抬头。屋檐下层层伸出的木构件叫斗拱，它们把宽大的屋檐稳稳托住。'],
    ['街巷漫步','平遥县衙','从衙门街走进县衙，沿中轴线依次找找仪门、大堂和二堂。再往深处走，便是当年官员生活的内宅。']
  ];
  const dialog=document.createElement('dialog');
  dialog.id='travel';
  dialog.setAttribute('aria-label','网上平遥 · 加载与旅游介绍');
  dialog.innerHTML=`
    <div class="tour-page">
      <div class="tour-top">
        <div class="tour-brand"><span aria-hidden="true">平<br>遥</span>网上平遥</div>
        <button type="button" class="tour-action"></button>
      </div>
      <div class="tour-bottom">
        <div class="tour-row">
          <div class="tour-story">
            <div class="tour-tag">平遥漫游志 <i></i> <span></span></div>
            <h2></h2><p></p>
          </div>
          <div class="tour-controls" role="group" aria-label="切换旅游介绍">
            <span class="tour-count"></span>
            <button type="button" aria-label="上一条介绍"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button>
            <button type="button" class="tour-pause"><svg viewBox="0 0 24 24"><path/></svg></button>
            <button type="button" aria-label="下一条介绍"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button>
          </div>
        </div>
        <div class="tour-line" aria-hidden="true"></div>
        <div class="tour-status"><span role="status"></span><span class="tour-mode"></span></div>
      </div>
    </div>`;
  document.body.append(dialog);
  const find=s=>dialog.querySelector(s);
  const [previous,pause,next]=dialog.querySelectorAll('.tour-controls button');
  const action=find('.tour-action'),status=find('[role=status]');
  let index=-1,rotation,finish,started,leave;
  let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  try{
    const saved=Number(sessionStorage.getItem('pingyao.travel.next'));
    if(Number.isInteger(saved)&&saved>=0&&saved<tips.length)index=saved-1;
  }catch{}
  const number=n=>String(n).padStart(2,'0');
  function schedule(){
    clearTimeout(rotation);
    if(dialog.open&&!paused&&!document.hidden)rotation=setTimeout(()=>change(1),7000);
  }
  function change(step){
    index=(index+step+tips.length)%tips.length;
    const [category,title,story]=tips[index];
    find('.tour-tag span').textContent=category;
    find('h2').textContent=title;
    find('p').textContent=story;
    find('.tour-count').textContent=number(index+1)+' / '+number(tips.length);
    try{sessionStorage.setItem('pingyao.travel.next',String((index+1)%tips.length));}catch{}
    schedule();
  }
  function syncPause(){
    pause.title=paused?'自动轮换':'暂停轮换';
    pause.setAttribute('aria-label',pause.title);
    find('.tour-pause path').setAttribute('d',paused?'M7 4l12 8-12 8Z':'M8 5v14M16 5v14');
    find('.tour-story').setAttribute('aria-live',paused?'polite':'off');
    schedule();
  }
  previous.onclick=()=>change(-1);
  next.onclick=()=>change(1);
  pause.onclick=()=>{paused=!paused;syncPause();};
  dialog.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();change(e.key==='ArrowLeft'?-1:1);
    }
  });
  document.addEventListener('visibilitychange',schedule);
  function hide(){
    clearTimeout(rotation);clearTimeout(finish);
    dialog.close();
  }
  function setAction(text,handler){
    leave=handler;
    action.textContent=text;
    action.onclick=handler;
  }
  dialog.oncancel=e=>{
    e.preventDefault();
    if(leave===hide)hide();
  };
  function stage(text){status.textContent=text;}
  function show(mode,text){
    clearTimeout(finish);
    started=performance.now();
    dialog.classList.remove('tour-ready');
    find('.tour-mode').textContent=mode;
    stage(text);
    if(home)setAction('跳过介绍 →',hide);
    else setAction('返回首页',()=>location.assign('/'));
    if(!dialog.open)dialog.showModal();
    syncPause();change(1);
  }
  function ready(){
    if(!dialog.open||dialog.classList.contains('tour-ready'))return;
    dialog.classList.add('tour-ready');
    stage(home?'首页已就绪':'地图已就绪');
    setAction(home?'进入首页 →':'进入街区 →',hide);
    const remaining=(home?4500:2400)-(performance.now()-started);
    if(remaining<=0)hide();
    else finish=setTimeout(hide,remaining);
  }
  window.pingyaoTravel={show,stage,setAction,ready,hide,get open(){return dialog.open;}};
  if(home){
    show('网站首页','正在加载网上平遥…');
    window.addEventListener('load',ready,{once:true});
    // A stalled decoration must not lock the mode selector.
    finish=setTimeout(hide,12000);
  }else if(browse)show('在线浏览','正在读取古城地图…');
  else show('多人联机','正在加载角色和街区…');
})();
