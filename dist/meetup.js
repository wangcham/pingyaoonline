import * as T from 'three';
import {citySurfaceRoads} from './city-extension.js';
import {avatars,faces,playerName,shirts,bottoms} from './profiles.js';
import {reactions,pickup} from './street-games.js';

const empty=()=>({pins:[]});
const distance=(p,q)=>Math.round(Math.hypot(p.x-q.x,p.z-q.z));
function element(tag,text){
  const node=document.createElement(tag);node.textContent=text;return node;
}

// Draw only while the sheet is open. The roads come from the loaded city.
function streetMap(canvas,me,peers,pins,focus,goal){
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const dots=[...peers.values()].map(p=>({id:p.id,...p.target}));
  const route=goal?[pickup,goal]:[pickup];
  const points=[me,...dots,...pins,...route];
  let left=me.x,right=me.x,top=me.z,bottom=me.z;
  for(const {x,z} of points){
    left=Math.min(x,left);right=Math.max(x,right);
    top=Math.min(z,top);bottom=Math.max(z,bottom);
  }
  const s=Math.min(22,(w-108)/(right-left||1),(h-100)/(bottom-top||1));
  const X=x=>w/2+(x-(left+right)/2)*s,Y=z=>h/2+(z-(top+bottom)/2)*s;
  ctx.clearRect(0,0,w,h);
  ctx.lineCap='round';ctx.strokeStyle='#fffcf2';
  ctx.beginPath();
  for(const [,,,path] of citySurfaceRoads){
    for(let i=1;i<path.length;i++){
      const [a,b]=path[i-1],[x,z]=path[i];
      const x0=X(a),x1=X(x),y0=Y(b),y1=Y(z);
      if(Math.max(x0,x1)<-80||Math.min(x0,x1)>w+80||Math.max(y0,y1)<-80||Math.min(y0,y1)>h+80)continue;
      ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);
    }
  }
  ctx.lineWidth=Math.max(3,7*s);ctx.stroke();
  ctx.font='bold 21px system-ui';ctx.fillStyle='#426052';ctx.fillText('↑ 北',18,35);
  const meters=Math.max(1,Math.round(92/s));
  ctx.fillRect(18,h-21,meters*s,3);ctx.fillText(meters+' m',18,h-32);
  function dot(point,color,label,r=18){
    const x=point.labelX??X(point.x),y=point.labelY??Y(point.z);
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);
    ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke();
    ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText(label,x,y+7);
  }
  route.forEach((p,i)=>{
    dot(p,'#a46b16',i?'收':'发',16);
    ctx.fillStyle='#51614d';ctx.textAlign='center';
    ctx.fillText(p.name,Math.max(78,Math.min(w-78,X(p.x))),Y(p.z)+(i?44:-26));
  });
  // Fan out labels at the school and at busy rally points. Keep the
  // actual positions as the line anchors and use label positions for taps.
  const occupied=[[X(me.x),Y(me.z)]];
  for(const p of dots){
    const x=X(p.x),y=Y(p.z);
    p.labelX=x;p.labelY=y;
    for(let i=0;i<80;i++){
      const radius=24*Math.sqrt(i),angle=i*2.4;
      const a=x+radius*Math.cos(angle),b=y+radius*Math.sin(angle);
      if(a<20||a>w-20||b<20||b>h-20)continue;
      if(occupied.some(([u,v])=>(a-u)**2+(b-v)**2<40**2))continue;
      p.labelX=a;p.labelY=b;break;
    }
    occupied.push([p.labelX,p.labelY]);
    if(p.labelX!==x||p.labelY!==y){
      ctx.strokeStyle='#425aa485';ctx.lineWidth=2;ctx.beginPath();
      ctx.moveTo(x,y);ctx.lineTo(p.labelX,p.labelY);ctx.stroke();
    }
  }
  for(const p of dots)dot(p,'#425aa4',String(p.id));
  dot(me,'#145c4c','我',19);
  for(const p of pins){
    ctx.fillStyle='#b13f1f';ctx.font='bold 30px system-ui';ctx.fillText('◆',X(p.x),Y(p.z)-22);
  }
  ctx.textAlign='left';
  canvas.onclick=e=>{
    const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)*w/rect.width,y=(e.clientY-rect.top)*h/rect.height;
    let closest,range=37;
    for(const p of dots){
      const d=Math.hypot(x-p.labelX,y-p.labelY);
      if(d<range){closest=p.id;range=d;}
    }
    if(closest)focus(closest);
  };
}

export function createMeetup({el,player,scene,ground,camera,peers,focus,reset,notify,displayName=playerName,send,clock,goal}){
  const sheet=el('meet'),me=player.root.position,guide=el('guide');
  const signals=new Map(),projection=new T.Vector3();
  let games=empty(),myId,following,refreshed=-Infinity,lastGuide='';
  const pins=()=>games.pins.filter(pin=>pin.until>clock());
  function close(){if(sheet.open)sheet.close();reset();}
  function turn(target){player.facePoint(target);close();}
  function showPeer(id){if(peers.has(id)){focus(id);close();}}
  function signal([id,index]){
    const [emoji,label]=reactions[index];
    signals.get(id)?.node.remove();
    const node=element('span',emoji);node.setAttribute('aria-label',label);
    el('signals').append(node);signals.set(id,{node,end:performance.now()+2600});
    if(id!==myId)notify(displayName(id)+'  '+emoji+' '+label);
  }
  function updateSignals(now){
    for(const [id,{node,end}] of signals){
      if(now>=end){node.remove();signals.delete(id);continue;}
      const root=id===myId?player.root:peers.get(id)?.rig?.root;
      if(!root){node.hidden=true;continue;}
      projection.copy(root.position);projection.y+=id===myId?1.86:2.35;
      projection.project(camera);
      node.hidden=Math.abs(projection.z)>1||Math.abs(projection.x)>1;
      node.style.left=(projection.x+1)*50+'%';node.style.top=(1-projection.y)*50+'%';
    }
  }

  const partner=el('partner'),confirm=el('confirm-tea'),result=el('social-result');
  let offer,invitation,city,personal;
  function cancelTea(){offer=null;confirm.hidden=true;}
  function syncPartners(){
    const ids=[...peers.keys()];
    if(partner.dataset.list!==ids.join(',')){
      const previous=partner.value;
      partner.dataset.list=ids.join(',');
      partner.replaceChildren(...ids.map(id=>new Option(displayName(id)+' · '+id,id)));
      if(!ids.length)partner.add(new Option('等待同伴上线',''));
      else if(ids.includes(Number(previous)))partner.value=previous;
    }
    el('high-five').disabled=el('tea').disabled=partner.disabled=!ids.length;
    if(offer&&(clock()>=offer.until||offer.target!==Number(partner.value))){
      cancelTea();result.textContent='请茶确认已失效';
    }
    el('high-five').textContent=invitation?.from===Number(partner.value)&&clock()<invitation.until?'回应击掌':'邀请击掌';
  }
  partner.onchange=()=>{cancelTea();result.textContent='';syncPartners();};
  el('high-five').onclick=()=>send({highFive:Number(partner.value)});
  el('tea').onclick=()=>send({tea:Number(partner.value)});
  confirm.onclick=()=>{
    if(offer&&Number(partner.value)===offer.target)send({confirmTea:offer.ticket});
    cancelTea();
  };
  sheet.onclose=cancelTea;
  el('claim').onclick=()=>send({claim:true});
  function social(data){
    if(data.city)city=data.city;
    if(data.wallet)personal=data.wallet;
    if(city&&(data.city||data.wallet)){
      const {day,goal,minimum,total,contributors,reward}=city;
      const sameDay=personal?.day===day;
      const mine=sameDay?personal.contribution:0;
      const claimed=sameDay&&personal.claimed;
      el('city-score').textContent='全城 '+total+' / '+goal+' 单 · '+contributors+' / '+minimum+' 人参与 · 我送了 '+mine+' 单。'+
        (claimed?'今日协作奖已领取。':'达标后，当天送过货的玩家每人可领 '+reward.toLocaleString()+' 金币。');
      el('claim').hidden=claimed||!mine||total<goal||contributors<minimum;
    }
    const info=data.community;
    if(!info)return;
    if(info.ticket){
      if(!sheet.open||Number(partner.value)!==info.target)return;
      offer=info;confirm.hidden=false;
      result.textContent='15 秒内确认，每天最多请茶 5 次。';
      confirm.textContent='确认送给 '+info.name+' '+info.amount.toLocaleString()+' 金币';
    }else{
      if(info.from){
        invitation={from:info.from,until:clock()+15000};
        syncPartners();
        if(!offer)partner.value=String(info.from);
      }
      result.textContent=info.message;
      if(!sheet.open)notify(info.message);
    }
  }
  function renderSheet(){
    if(!sheet.open)return;
    syncPartners();
    const active=pins(),list=el('company');
    el('headcount').textContent=(peers.size+1)+' 人在线';
    streetMap(el('street-map'),me,peers,active,showPeer,goal());
    // Keep touch targets alive while the positions change.
    for(const row of [...list.children])if(!peers.has(Number(row.dataset.id)))row.remove();
    if(!peers.size)list.textContent='还没有同伴，可以先接单送货。';
    else if(!list.children.length)list.replaceChildren();
    for(const p of peers.values()){
      let row=list.querySelector('[data-id="'+p.id+'"]');
      if(!row){
        row=element('button','');row.dataset.id=p.id;
        row.append(element('span',''),element('b',''));list.append(row);
        row.onclick=()=>showPeer(p.id);
      }
      const title=faces[p.face][1]+' '+displayName(p.id)+' · '+avatars[p.kind]+(p.driving?' · 开车中':'');
      const outfit=shirts[p.outfit][0]+' / '+bottoms[p.bottom][0];
      if(row.firstChild.textContent!==title+outfit)row.firstChild.replaceChildren(title,element('small',outfit));
      const label=distance(me,p.target)+' 米 ›';
      if(row.lastChild.textContent!==label)row.lastChild.textContent=label;
    }
    const pinList=el('pins');
    for(const b of [...pinList.children])if(!active.some(p=>p.id===Number(b.dataset.id)))b.remove();
    for(const p of active){
      let b=pinList.querySelector('[data-id="'+p.id+'"]');
      if(!b){
        b=element('button','');b.dataset.id=p.id;pinList.prepend(b);
        b.onclick=()=>{following=p.id;turn(pins().find(q=>q.id===p.id)??p);};
      }
      b.replaceChildren('◆ '+(p.id===myId?'我的':displayName(p.id))+'集合点 · '+Math.ceil((p.until-clock())/1000)+' 秒',element('b',distance(me,p)+' 米 ›'));
    }
  }
  function receive(data){
    if(data.city||data.community||data.wallet){social(data);return;}
    if(data.signal){signal(data.signal);return;}
    if(data.wait){
      notify({signal:'稍等一下再发表情',rally:'集合点每 10 秒可发一次'}[data.wait]);return;
    }
    games=data.games;
    const [type,id,value]=data.event??[],self=id===myId;
    if(type==='rally'){
      following=id;notify(self?'已标记集合点 · 保留 30 秒':displayName(id)+' 邀你集合，点距离看方向');
    }
    refreshed=-Infinity;
  }
  function update(now){
    updateSignals(now);
    if(!myId||now-refreshed<150)return;
    refreshed=now;renderSheet();
    const pin=pins().find(p=>p.id===following);
    let text='';
    if(pin)text='◆ 集合点 · '+distance(me,pin)+' 米';
    if(text!==lastGuide){guide.hidden=!text;guide.textContent=text;lastGuide=text;}
  }
  function clear(){
    myId=following=null;games=empty();lastGuide='';refreshed=-Infinity;
    cancelTea();invitation=city=personal=null;delete partner.dataset.list;result.textContent='';
    if(sheet.open)close();
    guide.hidden=el('together').hidden=true;
    signals.clear();el('signals').replaceChildren();
  }
  el('together').onclick=()=>{reset();sheet.showModal();sheet.scrollTop=0;renderSheet();};
  el('dismiss').onclick=close;
  el('rally').onclick=()=>{send({rally:true});close();};
  guide.onclick=()=>{const pin=pins().find(p=>p.id===following);if(pin)turn(pin);};
  el('signals-menu').replaceChildren(...reactions.map(([emoji,label],index)=>{
    const b=element('button',label);b.prepend(element('b',emoji));
    b.onclick=()=>{send({signal:index});close();};
    return b;
  }));
  return {update,receive,clear,
    start(id,snapshot){myId=id;games=snapshot;el('together').hidden=false;},
    leave(id){
      games.pins=games.pins.filter(p=>p.id!==id);
      signals.get(id)?.node.remove();signals.delete(id);
    },
    dispose(){
      partner.onchange=sheet.onclose=null;
      for(const id of ['tea','high-five','confirm-tea','claim'])el(id).onclick=null;
      clear();
      for(const id of ['together','dismiss','rally','guide','street-map'])el(id).onclick=null;
      for(const id of ['pins','signals-menu','company'])el(id).replaceChildren();
    }
  };
}
