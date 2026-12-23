import {assembly,classes,courses,gateRadius,inCircle,maxDrivers,raceTime,timeLimit} from './race-course.js';
import {vehicleById} from './fleet.js';

function node(tag,value){
  const n=document.createElement(tag);n.textContent=value;return n;
}
function button(label,action){
  const b=node('button',label);b.onclick=action;return b;
}
function line(left,right){
  const div=node('div','');div.className='race-row';
  div.append(node('b',left),node('span',right));return div;
}
function choices(items,index,choose){
  const div=node('div','');div.className='race-options';
  items.forEach((value,i)=>{
    const b=button(value,()=>choose(i));
    b.setAttribute('aria-pressed',index===i);div.append(b);
  });
  return div;
}

// The radar is drawn entirely in the HUD. Forward is always up.
function radar(canvas,p,yaw,points,next,others){
  const ctx=canvas.getContext('2d'),goal=points[next];
  const range=next?104:Math.max(26,Math.min(150,Math.hypot(p.x-goal.x,p.z-goal.z)*1.3));
  const k=150/range,c=Math.cos(yaw),s=Math.sin(yaw);
  const project=q=>[((q.x-p.x)*c-(q.z-p.z)*s)*k,((q.x-p.x)*s+(q.z-p.z)*c)*k];
  function circle(x,y,r,fill,stroke){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=4;ctx.stroke();}
  }
  ctx.save();ctx.translate(160,160);ctx.fillStyle='#102e2c';ctx.fillRect(-160,-160,320,320);
  circle(0,0,95,'transparent','#284740');
  if(next){
    ctx.beginPath();
    for(const q of points)ctx.lineTo(...project(q));
    ctx.lineWidth=30;ctx.lineJoin='round';ctx.strokeStyle='#4b6962';ctx.stroke();
    ctx.strokeStyle='#c1ddc8';ctx.lineWidth=4;ctx.setLineDash([9,10]);ctx.stroke();ctx.setLineDash([]);
  }
  const [x,y]=project(goal),factor=Math.min(1,132/Math.hypot(x,y));
  circle(x*factor,y*factor,next?gateRadius*k:assembly.radius*k,'#ffbf4255','#ffcf56');
  for(const q of others)circle(...project(q),8,'#7edaff');
  ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(14,15);ctx.lineTo(0,9);ctx.lineTo(-14,15);ctx.closePath();
  ctx.fillStyle='white';ctx.fill();ctx.restore();
  return Math.atan2(x,-y);
}

export function raceUI({el,send,reset,notify,player,camera,peers,displayName,id,driving,time}){
  const sheet=el('race-sheet'),body=el('race-body'),title=el('race-title'),note=el('race-note');
  const action=el('race-action'),enter=el('race-enter'),hud=el('race-hud'),stop=el('race-stop');
  const dash=el('race-pos'),timer=el('race-timer'),direction=el('race-direction'),bar=el('race-bar');
  const count=el('race-count'),canvas=el('race-radar'),chosen=new Set();
  let track=0,vehicle=0,guide=false,race=null,lastDraw=-Infinity,kmh=0,signature='',confirmUntil=0;
  const position=()=>player.root.position;
  const inside=()=>!driving()&&inCircle(position().toArray());
  const others=()=>[...peers.values()].filter(b=>!b.driving&&inCircle(b.target.toArray()));
  const me=()=>race.rows.find(b=>b.id===id());
  const sendRace=request=>send({race:request});
  const show=()=>{reset();if(!sheet.open)sheet.showModal();};
  function controls(label,handler){
    action.textContent=label;action.disabled=false;action.onclick=handler;
  }
  function hideHUD(){
    guide=false;hud.hidden=count.hidden=true;
    el('hud').classList.remove('racing','race-guide');
    stop.textContent='退出竞速';confirmUntil=0;
  }
  function clear(){
    hideHUD();sheet.close();race=null;chosen.clear();signature='';
    enter.textContent='多人竞速';note.textContent='';
  }
  function navigate(){
    sheet.close();reset();guide=true;hud.hidden=false;bar.hidden=true;
    el('hud').classList.add('race-guide');
    player.facePoint(assembly);stop.textContent='停止导航';
    enter.textContent='竞速集合';lastDraw=-Infinity;
  }
  function lobby(){
    if(driving()){notify('请先下车，再步行进入集合圈');return;}
    if(race){show();return;}
    title.textContent='高铁站竞速';note.textContent='';body.replaceChildren();
    if(!inside()){
      signature='outside';
      body.append(line('下西关街 · 集合圈',Math.ceil(Math.hypot(position().x-assembly.x,position().z-assembly.z))+' 米'),
        node('p','和朋友一起步行进入导航上的金色圆圈。圈内可选 1 至 5 名对手，确认后一起到文景大道发车。'),
        line('终点','平遥古城站 · 站前环岛'),node('p','全员免费借用同款车。跟随金色目标依次过点，最快抵达者获胜。'));
      controls('导航到集合圈',navigate);show();return;
    }
    hideHUD();
    const list=others(),route=courses[track],car=classes[vehicle];
    signature=list.map(b=>b.id).join(',');
    for(const i of chosen)if(!list.some(b=>b.id===i))chosen.delete(i);
    body.append(node('h3','赛道 · 终点为平遥古城站'),
      choices(courses.map(c=>c.name+'\n'+Math.round(c.length)+' 米'),track,i=>{track=i;lobby();}),
      node('h3','统一配车 · 免费借用'),
      choices(classes.map(v=>vehicleById.get(v).name),vehicle,i=>{vehicle=i;lobby();}),
      line('限时 '+timeLimit(route,car)/1000+' 秒',Math.round(vehicleById.get(car).speed*3.6)+' km/h'),
      node('h3','选择圈内对手（最多 '+(maxDrivers-1)+' 人）'));
    if(!list.length)body.append(node('p','等朋友点「多人竞速」，步行进同一个圈。名单会自动更新。'));
    for(const b of list){
      const selected=chosen.has(b.id);
      const option=button(displayName(b.id)+(selected?'　✓':'　＋'),()=>{
        if(selected)chosen.delete(b.id);else chosen.add(b.id);
        lobby();
      });
      option.className='race-peer';option.disabled=!selected&&chosen.size>=maxDrivers-1;
      option.setAttribute('aria-pressed',selected);body.append(option);
    }
    controls(chosen.size?'邀请 '+chosen.size+' 人竞速':'等待选择对手',()=>{
      action.disabled=true;sendRace({ids:[...chosen],track,vehicle:car});
    });
    action.disabled=!chosen.size;show();
  }
  function render(r){
    const done=r.phase==='results',mine=me();
    const route=courses[r.track];
    title.textContent=done?'完赛成绩':r.rows[0].name+' 发起竞速';
    body.replaceChildren(line(route.name,vehicleById.get(r.vehicle).name+' · '+Math.round(route.length)+' 米'),
      node('p',done?'终点 · 平遥古城站前环岛':'全员同车同起点。确认后自动发车，依次通过金色检查点。可提前按住油门。'));
    for(const row of r.rows){
      const label=(done&&row.rank?'第 '+row.rank+' 名　':'')+row.name+(row===mine?'（你）':'');
      body.append(line(label,done?(row.out?'未完赛':raceTime(row.ms)):row.ready?'已就绪':'待确认'));
    }
    note.textContent='';
    if(done){
      controls('再来一场',()=>{clear();lobby();});
    }else{
      controls(mine.ready?'取消本场':'接受邀请',()=>{
        action.disabled=true;sendRace(mine.ready?{id:r.id,leave:true}:{id:r.id,accept:true});
      });
      if(!mine.ready)body.append(button('拒绝邀请',()=>sendRace({id:r.id,leave:true})));
    }
    show();
  }
  function receive(data){
    if(data.raceError){
      if(sheet.open){note.textContent=data.raceError;action.disabled=false;}
      else notify(data.raceError);
      return;
    }
    const r=data.race;
    if(r.phase==='cancelled'){clear();notify(r.message);return;}
    const first=r.phase!==race?.phase;
    race=r;
    if(r.phase==='running'){
      if(first){
        sheet.close();reset();hideHUD();hud.hidden=bar.hidden=false;
        el('hud').classList.add('racing');lastDraw=-Infinity;
      }
      return;
    }
    if(r.phase==='waiting'&&first&&(el('hud').hidden||document.querySelector('dialog[open]:not(#race-sheet)'))){
      sendRace({id:r.id,leave:true});return;
    }
    hideHUD();enter.textContent=r.phase==='waiting'?'竞速邀请':'多人竞速';
    render(r);
  }
  function close(){
    if(race?.phase==='waiting'){sendRace({id:race.id,leave:true});return;}
    if(race?.phase==='results')clear();
    else sheet.close();
  }
  enter.onclick=lobby;el('race-close').onclick=close;
  sheet.oncancel=e=>{e.preventDefault();close();};sheet.onclose=reset;
  stop.onclick=()=>{
    if(guide){clear();return;}
    if(!race)return;
    if(time()<confirmUntil){sendRace({id:race.id,leave:true});return;}
    confirmUntil=time()+3000;stop.textContent='确认退出';
  };
  function step(now){
    if(now-lastDraw<65)return;
    lastDraw=now;
    if(race?.phase==='waiting'){
      note.textContent='等待全员确认 · '+Math.max(0,Math.ceil((race.until-time())/1000))+' 秒';
      return;
    }
    if(!race&&sheet.open&&signature!==(inside()?others().map(b=>b.id).join(','):'outside')){
      const scroll=sheet.scrollTop;lobby();sheet.scrollTop=scroll;
    }
    if(hud.hidden)return;
    if(guide&&driving()){clear();return;}
    if(guide&&inside()){lobby();return;}
    const p=position(),yaw=Math.atan2(camera.position.x-p.x,camera.position.z-p.z);
    const row=guide?null:me(),route=guide?null:courses[race.track];
    const points=guide?[assembly]:route.points,next=guide?0:Math.min(points.length-1,row.next);
    const goal=points[next],meters=Math.ceil(Math.hypot(goal.x-p.x,goal.z-p.z));
    const turn=radar(canvas,p,yaw,points,next,[...peers.values()].filter(b=>guide||race.rows.some(r=>r.id===b.id)).map(b=>b.target));
    const arrow=Math.abs(turn)>2.45?'掉头':Math.abs(turn)<.13?'直行':turn>0?'向右 ↗':'向左 ↖';
    if(guide){
      el('race-gap').hidden=true;
      dash.textContent='步行进金圈';timer.textContent=meters+' 米';
      direction.textContent=arrow+' · 下西关街集合';return;
    }
    const t=time(),elapsed=t-race.start,finished=row.ms!=null;
    if(t>confirmUntil)stop.textContent='退出竞速';
    count.hidden=elapsed>850;
    count.textContent=elapsed<0?(elapsed< -3000?'准备':Math.ceil(-elapsed/1000)):'出发';
    dash.textContent='第 '+row.rank+' / '+race.rows.length+' 名';
    const rival=race.rows.find(b=>b.id!==id()&&!b.out);
    const gap=el('race-gap');
    gap.hidden=false;
    if(rival){
      const diff=Math.round(row.progress-rival.progress);
      gap.textContent=rival.name+' · '+(rival.ms!=null?'已冲线':!diff?'并驾齐驱':(diff>0?'你领先 ':'你落后 ')+Math.abs(diff)+' 米');
    }else gap.textContent='其余选手已退赛';
    timer.textContent=raceTime(row.ms??Math.max(0,elapsed)).slice(0,-1);
    bar.value=row.progress/route.length;
    direction.textContent=finished?'已冲线 · 等待其他选手 '+Math.ceil((race.until-t)/1000)+' 秒':
      elapsed<0?'按住油门 · 统一发车':arrow+' · '+(next===points.length-1?'终点':next+'/'+(points.length-1))+'  '+meters+' m · '+kmh+' km/h'+
      (race.until-t<20000?' · 剩 '+Math.ceil((race.until-t)/1000)+' 秒':'');
  }
  return {step,receive,clear,speed:s=>kmh=Math.round(Math.abs(s)*3.6),dispose(){
    enter.onclick=stop.onclick=sheet.onclose=sheet.oncancel=action.onclick=el('race-close').onclick=null;body.replaceChildren();
  }};
}
