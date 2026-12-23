// Show loading status before the scene modules start downloading.
(()=>{
  const browse=location.pathname==='/browse';


  // Source photographs from the project's heritage-landmark-pois and oldtown-reference-pois.
  const sights=[
    ["双林寺","从古城往西南去，先在山门前停一停。门里的彩塑，有的垂眼沉思，有的侧身回望。","4203bfc12b6281a40be3283f39ca6c19","3c08b251586d451ba93611087b475351"],
    ["镇国寺万佛殿","站在殿角往上看，一层层斗拱把屋檐托得很远。转到侧面，能看见檐角在树影里翘起。","dc3cd59f3bdebb92e810802eba95d567","a43f0da32c5640dd8f78b5de3b751466"],
    ["平遥城隍庙","顺着城隍庙街走进院子，留意屋脊上的琉璃。换个角度，阳光下的蓝绿就有了深浅。","e62ef1817d0c4c45bd5aef2d58cdf2eb","5f122bbded7601550000003047610350?type=pic"],
    ["清虚观","走到东大街，抬头看看清虚观的木构。沿着屋檐往下找，能数出多少层斗拱？","7658e0ea9aa05dae0000002359004214?type=pic","eefe875794dd6f2b0000002971668870?type=pic"],
    ["协同庆钱庄","南大街的店铺一间挨着一间。穿过协同庆的门洞，院子里的天光一下子亮了起来。","4710613fe91149769f2c99351154d76b","1abdb487227e24610000003391770193?type=pic"],
    ["百川通票号","南大街上，红对联衬着黑底金字的匾额。沿街找找百川通，再去看看附近的钱庄。","c6d56b2437fff241aadef13763ca4721","c6d56b2437fff241aadef13763ca4721"],
    ["城隍庙的灯笼","夜色落下来，门前的一排红灯笼格外醒目。约上好友，沿着街巷一起看灯。","5f122bbded7601550000003047610350?type=pic","e62ef1817d0c4c45bd5aef2d58cdf2eb"],
    ["清虚观的山门","从山门向里望，前后几道门框叠在一起。走近几步，再看看两侧的石雕。","eefe875794dd6f2b0000002971668870?type=pic","7658e0ea9aa05dae0000002359004214?type=pic"]
  ];

  const photoURL=id=>'https://store.is.autonavi.com/showpic/'+id;
  function preload(i){
    const image=new Image();
    image.referrerPolicy='no-referrer';
    image.fetchPriority='low';
    image.src=photoURL(sights[i][2]);
  }
  let index=-1;
  try{
    const saved=Number(sessionStorage.getItem('pingyao.travel.next'));
    if(Number.isInteger(saved)&&saved>=0&&saved<sights.length)index=saved-1;
  }catch{}
  if(location.pathname==='/'){preload(index+1);return;}
  if(!browse&&location.pathname!=='/walk.html')return;

  const dialog=document.createElement('dialog');
  dialog.id='travel';
  dialog.setAttribute('aria-labelledby','loading-title');
  dialog.innerHTML=`
    <div class="tour-page">
      <img class="tour-photo" referrerpolicy="no-referrer" alt="">
      <div class="tour-top">
        <h2 id="loading-title">平遥online<span class="tour-subtitle">网上平遥</span></h2>
        <button type="button" class="tour-action"></button>
      </div>
      <div>
        <div class="tour-row">
          <div class="tour-story"><h3></h3><p></p></div>
          <div class="tour-controls" role="group" aria-label="景点导览">
            <span class="tour-count"></span>
            <button type="button" aria-label="上一处景点"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>
            <button type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg></button>
            <button type="button" aria-label="下一处景点"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>
          </div>
        </div>
        <progress class="tour-line" max="100" value="0" aria-label="加载进度"></progress>
        <div class="tour-status"><span role="status"></span><span class="tour-mode"></span><b class="tour-percent"></b></div>
      </div>
    </div>`;
  document.body.append(dialog);
  const action=dialog.querySelector('.tour-action');
  const status=dialog.querySelector('[role=status]');
  const modeLabel=dialog.querySelector('.tour-mode');
  const story=dialog.querySelector('.tour-story');
  const [previous,pause,next]=dialog.querySelectorAll('.tour-controls button');
  let timer,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function schedule(){
    clearTimeout(timer);
    if(dialog.open&&!paused&&!document.hidden)timer=setTimeout(()=>change(1),7000);
  }
  const photo=dialog.querySelector('.tour-photo');
  const progress=dialog.querySelector('progress'),percent=dialog.querySelector('.tour-percent');
  let closing,revision=0;

  function change(step){
    index=(index+step+sights.length)%sights.length;
    const [title,description,src,alternate]=sights[index];
    const current=++revision;
    photo.hidden=true;
    photo.onload=()=>{
      if(current!==revision)return;
      photo.hidden=false;
      preload((index+1)%sights.length);
    };
    photo.onerror=()=>{
      if(current!==revision)return;
      photo.onerror=null;
      if(src!==alternate)photo.src=photoURL(alternate);
    };
    photo.src=photoURL(src);
    story.querySelector('h3').textContent=title;
    story.querySelector('p').textContent=description;
    dialog.querySelector('.tour-count').textContent=String(index+1).padStart(2,'0')+' / '+String(sights.length).padStart(2,'0');
    try{sessionStorage.setItem('pingyao.travel.next',String((index+1)%sights.length));}catch{}
    schedule();
  }
  function syncPause(){
    pause.title=paused?'继续轮播':'暂停轮播';
    pause.setAttribute('aria-label',pause.title);
    pause.querySelector('path').setAttribute('d',paused?'M7 4l12 8-12 8Z':'M8 5v14M16 5v14');
    story.setAttribute('aria-live',paused?'polite':'off');
    schedule();
  }
  previous.onclick=()=>change(-1);
  next.onclick=()=>change(1);
  pause.onclick=()=>{paused=!paused;syncPause();};
  dialog.addEventListener('keydown',event=>{
    event.stopPropagation();
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault();
      change(event.key==='ArrowLeft'?-1:1);
    }
  });
  document.addEventListener('visibilitychange',schedule);
  dialog.oncancel=event=>{event.preventDefault();};

  function hide(){clearTimeout(timer);clearTimeout(closing);dialog.close();}
  function ready(){
    if(!dialog.open)return;
    clearTimeout(timer);
    stage('加载完成',100);
    setAction('进入 →',hide);
    closing=setTimeout(hide,300);
  }
  function setAction(text,handler){
    action.textContent=text;
    action.onclick=handler;
  }
  function stage(text,value){
    status.textContent=text;
    if(value==null)return;
    progress.value=Math.max(progress.value,value);
    percent.textContent=progress.value+'%';
  }
  function show(mode,text){
    modeLabel.textContent=mode;
    clearTimeout(closing);
    progress.value=0;
    stage(text,3);
    setAction('返回首页',()=>location.assign('/'));
    if(!dialog.open)dialog.showModal();
    change(1);
  }
  syncPause();
  window.pingyaoTravel={show,stage,setAction,ready,hide,get open(){return dialog.open;}};
  if(browse)show('在线浏览','正在加载地图…');
  else show('多人联机','正在加载角色和街区…');
})();
