import {deliveryRoute,drawDeliveryLine} from './delivery-navigation.js';
import {avatars,faces,playerName,shirts,bottoms} from './profiles.js';
import {pickup} from './street-games.js';
import {places,drawRadar,mapControls} from './street-radar.js';

const distance=(p,q)=>Math.round(Math.hypot(p.x-q.x,p.z-q.z));
function element(tag,text){
  const node=document.createElement(tag);node.textContent=text;return node;
}

// Draw only while the sheet is open. The roads come from the loaded city.
function streetMap(canvas,me,peers,focus,goal,drawStreets,meeting,cash,cityView,track,controls){
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const dots=[...peers.values()].map(p=>({id:p.id,...p.target}));
  const route=controls?(goal?[goal]:[]):goal?[pickup,goal]:[pickup];
  const navigation=goal&&deliveryRoute(me,goal,NaN,goal.aircraft);
  const points=[me,...dots,...route];
  if(cityView||controls)points.push(...cash);
  if(controls)points.push(...places);
  if(meeting)points.push(meeting);
  if(navigation)points.push(...navigation.points);
  let left=me.x,right=me.x,top=me.z,bottom=me.z;
  for(const {x,z} of points){
    left=Math.min(x,left);right=Math.max(x,right);
    top=Math.min(z,top);bottom=Math.max(z,bottom);
  }
  const view=controls?.state;
  if(view){
    if(!view.scale){
      view.scale=Math.min(3.6,(w-108)/(right-left||1),(h-100)/(bottom-top||1));
      view.x=(left+right)/2;view.z=(top+bottom)/2;
    }
    left=right=view.x;top=bottom=view.z;
  }
  const s=view?.scale??Math.min(3.6,(w-108)/(right-left||1),(h-100)/(bottom-top||1));
  const X=x=>w/2+(x-(left+right)/2)*s,Y=z=>h/2+(z-(top+bottom)/2)*s;
  const line=navigation?.points.map(({x,z})=>[X(x)-w/2,Y(z)-h/2])??[];
  drawStreets(ctx,{x:(left+right)/2,z:(top+bottom)/2},0,s,line);
  if(navigation)drawDeliveryLine(ctx,line,navigation.offRoad);
  ctx.font='bold 21px system-ui';ctx.fillStyle='#426052';ctx.fillText('↑ 北',18,35);
  const meters=Math.max(1,Math.round(92/s));
  ctx.fillRect(18,h-21,meters*s,3);ctx.fillText(meters+' m',18,h-32);
  function dot(point,color,label,r=18){
    const x=point.labelX??X(point.x),y=point.labelY??Y(point.z);
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);
    ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke();
    ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText(label,x,y+7);
  }
  const markers=[];
  for(const coin of cash){
    const x=X(coin.x),y=Y(coin.z);
    if(x<14||y<14||x>w-14||y>h-14)continue;
    markers.push({coin,x,y});
    ctx.beginPath();ctx.arc(x,y,14,0,Math.PI*2);
    ctx.fillStyle='#ffcf56';ctx.fill();ctx.strokeStyle='#965408';ctx.lineWidth=2;ctx.stroke();
    ctx.textAlign='center';ctx.fillStyle='#5b3200';ctx.fillText('¥',x,y+7);
  }
  route.forEach((p,i)=>{
    dot(p,'#a46b16',controls||i?'收':'发',16);
    ctx.fillStyle='#51614d';ctx.textAlign='center';
    ctx.fillText(p.name,Math.max(78,Math.min(w-78,X(p.x))),Y(p.z)+(i?44:-26));
  });
  // Fan out labels at the school and in crowds. Keep the
  // actual positions as the line anchors and use label positions for taps.
  const occupied=[[X(me.x),Y(me.z)]];
  function place(p,group=false){
    const x=X(p.x),y=Y(p.z);
    p.labelX=x;p.labelY=y;
    if(x<0||y<0||x>w||y>h)return;
    for(let i=0;i<80;i++){
      const radius=24*Math.sqrt(i),angle=i*2.4;
      const a=x+radius*Math.cos(angle),b=y+radius*Math.sin(angle);
      if(a<20||a>w-20||b<(group?52:20)||b>h-20)continue;
      if(occupied.some(([u,v])=>(a-u)**2+(b-v)**2<(group?44:40)**2))continue;
      if(group&&occupied.some(([u,v])=>Math.abs(Math.max(90,Math.min(w-90,a))-u)<105&&Math.abs(b-35-v)<35))continue;
      p.labelX=a;p.labelY=b;break;
    }
    occupied.push([p.labelX,p.labelY]);
    if(p.labelX!==x||p.labelY!==y){
      ctx.strokeStyle=group?'#a03847':'#425aa485';ctx.lineWidth=2;ctx.beginPath();
      ctx.moveTo(x,y);ctx.lineTo(p.labelX,p.labelY);ctx.stroke();
    }
  }
  const pins=[];
  if(controls){
    for(const p of places){
      if(X(p.x)<0||X(p.x)>w||Y(p.z)<0||Y(p.z)>h)continue;
      const marker={...p};place(marker);
      dot(marker,p.color,p.icon,p===view.goal?23:19);
      pins.push({p,x:marker.labelX,y:marker.labelY});
    }
  }
  if(meeting&&(!controls||(X(meeting.x)>=0&&X(meeting.x)<=w&&Y(meeting.z)>=0&&Y(meeting.z)<=h))){
    // The host starts exactly on the meeting point. Offset only the label.
    const marker={...meeting};
    for(const p of route)occupied.push([X(p.x),Y(p.z)]);
    place(marker,true);
    const x=Math.max(90,Math.min(w-90,marker.labelX)),y=marker.labelY-35;
    occupied.push([x-60,y],[x,y],[x+60,y]);
    dot(marker,'#a03847','集',20);
    ctx.fillStyle='#852139';ctx.textAlign='center';
    const meters=Math.round(Math.hypot(me.x-meeting.x,me.z-meeting.z,(meeting.y??me.y)-me.y));
    ctx.fillText('集合 · '+meters+' 米',x,y+7);
  }
  for(const p of dots)place(p);
  for(const p of dots)dot(p,'#425aa4',String(p.id));
  dot(me,'#145c4c','我',19);
  ctx.textAlign='left';
  canvas.onclick=e=>{
    if(view?.dragged)return;
    const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)*w/rect.width,y=(e.clientY-rect.top)*h/rect.height;
    let closest,range=37;
    for(const p of dots){
      const d=Math.hypot(x-p.labelX,y-p.labelY);
      if(d<range){closest=p.id;range=d;}
    }
    let selected;
    for(const marker of markers){
      const d=Math.hypot(x-marker.x,y-marker.y);
      if(d<range){selected=marker.coin;range=d;}
    }
    let pin;
    for(const marker of pins){
      const d=Math.hypot(x-marker.x,y-marker.y);
      if(d<range){pin=marker.p;range=d;}
    }
    if(pin)controls.select(pin);
    else if(selected)track(selected);
    else if(closest)focus(closest);
  };
}

export function createMapSheet({el,player,peers,focus,reset,displayName=playerName,goal,drawStreets,meeting,camera,onFoot}){
  const sheet=el('meet'),me=player.root.position,open=el('map-open');
  const guide=el('cash-guide'),panel=el('cash-panel'),toggle=el('cash-view');
  const forward=camera?.position.clone();
  let cash=[],target,cityView=false,nextGuide=0;
  const mini=el('mini-map');
  const controls=mini?mapControls(el,renderSheet,close,me):null;
  let nextMap=0;
  function radar(now){
    if(!mini||open.disabled||now<nextMap||!el('navigation').hidden||!el('race-hud').hidden)return;
    nextMap=now+140;
    const pin=controls.state.goal;
    const destination=pin??target;
    camera.getWorldDirection(forward);
    drawRadar(mini,drawStreets,me,peers,cash,destination,Math.atan2(forward.x,-forward.z),meeting?.());
    const label=destination?(pin?.icon??'¥')+' · '+distance(me,destination)+' 米':'点击放大';
    if(el('mini-label').textContent!==label)el('mini-label').textContent=label;
  }
  function setCash(coins){
    cash=coins;
    if(target)target=coins.find(c=>c.id===target.id);
    nextGuide=0;
    if(guide)guide.hidden=true;
    if(panel){
      panel.hidden=!coins.length;
      panel.querySelector('strong').textContent='¥ 街头金币 · '+coins.length+' 处';
    }
    if(!coins.length)cityView=false;
  }
  function updateGuide(now){
    if(!guide||now<nextGuide)return;
    nextGuide=now+100;
    let nearest=target,range=target?distance(me,target):65;
    if(!target)for(const coin of cash){
      const d=Math.hypot(coin.x-me.x,coin.z-me.z);
      if(d<range){nearest=coin;range=d;}
    }
    const walking=onFoot();
    guide.hidden=!!controls?.state.goal||!nearest||(!target&&!walking);
    if(guide.hidden)return;
    camera.getWorldDirection(forward);
    const angle=Math.atan2(nearest.x-me.x,me.z-nearest.z)-Math.atan2(forward.x,-forward.z);
    const arrow='↑↗→↘↓↙←↖'[Math.round(angle*4/Math.PI)&7];
    const text=(walking?nearest.amount+' 金币':'下车拾取')+' '+arrow+' '+Math.ceil(range)+' 米';
    if(guide.lastElementChild.textContent!==text)guide.lastElementChild.textContent=text;
  }
  let refreshed=-Infinity;
  function close(){if(sheet.open)sheet.close();reset();}
  function track(coin){
    if(coin&&!cash.some(c=>c.id===coin.id))return;
    if(coin)controls?.clear();
    target=coin;nextGuide=0;
    if(coin&&onFoot())player.facePoint(coin);
    close();
  }
  function showPeer(id){if(peers.has(id)){focus(id);close();}}
  function renderSheet(){
    const list=el('company'),delivery=goal();
    el('headcount').textContent=(peers.size+1)+' 人在线';
    if(toggle){
      toggle.textContent=cityView?'返回附近':'查看全城';
      toggle.setAttribute('aria-pressed',String(cityView));
      el('cash-stop').hidden=!target;
    }
    if(controls){
      controls.updateActions(!!delivery);
      const p=controls.state.goal;
      const text=p?p.name+' · '+distance(me,p)+' 米':'购车请到平遥中学东南门';
      if(el('place-title').textContent!==text)el('place-title').textContent=text;
      toggle.hidden=true;
    }
    streetMap(el('street-map'),me,peers,showPeer,delivery,drawStreets,meeting?.(),cash,cityView,track,controls);
    // Keep touch targets alive while the positions change.
    for(const row of [...list.children])if(!peers.has(Number(row.dataset.id)))row.remove();
    if(!peers.size)list.textContent='当前只有你在线。';
    else if(!list.children.length)list.replaceChildren();
    for(const p of peers.values()){
      let row=list.querySelector('[data-id="'+p.id+'"]');
      if(!row){
        row=element('button','');row.dataset.id=p.id;
        row.append(element('span',''),element('b',''));list.append(row);
        row.onclick=()=>showPeer(p.id);
      }
      const title=faces[p.face][1]+' '+displayName(p.id)+' · '+avatars[p.kind]+(p.sighting?' · 上次定位':p.driver?' · 搭车中':p.driving?' · 开车中':'');
      const outfit=shirts[p.outfit][0]+' / '+bottoms[p.bottom][0];
      if(row.firstChild.textContent!==title+outfit)row.firstChild.replaceChildren(title,element('small',outfit));
      const label=distance(me,p.target)+' 米 ›';
      if(row.lastChild.textContent!==label)row.lastChild.textContent=label;
    }
  }
  open.onclick=()=>{reset();controls?.reset();sheet.showModal();sheet.scrollTop=0;renderSheet();};
  if(toggle){
    toggle.onclick=()=>{cityView=!cityView;renderSheet();};
    el('cash-stop').onclick=()=>track(null);
  }
  el('dismiss').onclick=close;
  function clear(){setCash([]);controls?.clear();open.disabled=true;if(sheet.open)close();el('company').replaceChildren();}
  return {clear,setCash,start(){open.disabled=false;},
    update(now){updateGuide(now);if(!sheet.open)radar(now);if(sheet.open&&now-refreshed>=150){refreshed=now;renderSheet();}},
    dispose(){clear();controls?.dispose();if(toggle)toggle.onclick=el('cash-stop').onclick=null;open.onclick=el('dismiss').onclick=el('street-map').onclick=null;}
  };
}
