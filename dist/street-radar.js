import {dealership} from './fleet.js';
import {assembly} from './race-course.js';
import {pickup} from './street-games.js';
import {homes} from './residences.js';

export const places=[
  {...dealership,key:'visit',icon:'车',color:'#ac452a',name:'购车 · 平遥中学东南门',action:'前往购车'},
  {...pickup,key:'taxi',icon:'送',color:'#97620b',name:'送货 · 景林江米油糕',action:'限时送货'},
  {...assembly,key:'race-enter',icon:'赛',color:'#61489c',name:'竞速 · 下西关街集合点',action:'参加竞速'},
  ...homes.map(({id,name,entry:[x,z]})=>({x,z,key:id,icon:'房',color:'#146e79',name:'房产 · '+name,action:'查看房产'}))
];

export function drawRadar(canvas,drawStreets,me,peers,coins,waypoint,heading,meeting){
  const ctx=canvas.getContext('2d'),c=canvas.width/2,scale=1.35;
  drawStreets(ctx,me,0,scale);
  ctx.save();ctx.translate(c,c);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 25px system-ui';
  function mark(p,r,color,label='',edge=false){
    let x=(p.x-me.x)*scale,z=(p.z-me.z)*scale;
    const d=Math.hypot(x,z),max=c-r-6;
    if(d>max){
      if(!edge)return;
      x*=max/d;z*=max/d;
    }
    ctx.beginPath();ctx.arc(x,z,r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();
    ctx.strokeStyle='#fffaf1';ctx.lineWidth=3;ctx.stroke();
    if(label){ctx.fillStyle='#fff';ctx.fillText(label,x,z+1);}
  }
  for(const p of coins)mark(p,9,'#e79604');
  for(const peer of peers.values())mark(peer.target,9,'#425aa4');
  for(const p of places)if(p!==waypoint)mark(p,19,p.color,p.icon,p.key==='visit'&&!waypoint);
  if(meeting)mark(meeting,18,'#983d67','集',true);
  if(waypoint){
    ctx.beginPath();ctx.moveTo(0,0);
    ctx.lineTo((waypoint.x-me.x)*scale,(waypoint.z-me.z)*scale);
    ctx.strokeStyle=waypoint.color??'#a4630a';ctx.lineWidth=5;
    ctx.setLineDash([9,6]);ctx.stroke();ctx.setLineDash([]);
    mark(waypoint,21,ctx.strokeStyle,waypoint.icon??'¥',true);
  }
  ctx.rotate(heading);
  ctx.beginPath();ctx.moveTo(0,-22);ctx.lineTo(15,16);ctx.lineTo(0,10);ctx.lineTo(-15,16);ctx.closePath();
  ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#0a4437';ctx.lineWidth=4;ctx.stroke();
  ctx.restore();
}

// User-controlled projection for the expanded street sheet. Normal gameplay
// only redraws the small radar, never the full atlas.
export function mapControls(el,render,close,me){
  const canvas=el('street-map'),mini=el('mini-open'),nav=el('navigation');
  const state={scale:2.5,x:me.x,z:me.z,goal:null,dragged:false};
  let drag;
  const reset=()=>{state.x=me.x;state.z=me.z;state.scale=2.5;};
  function zoom(by){
    state.scale=Math.min(10,Math.max(.025,state.scale*by));render();
  }
  function select(p){
    state.goal=p;state.x=p.x;state.z=p.z;state.scale=3;
    el('place-action').hidden=false;
    el('place-clear').hidden=false;
    render();
  }
  const list=el('place-list');
  for(const p of places){
    const b=document.createElement('button'),icon=document.createElement('b');
    icon.style.background=p.color;icon.textContent=p.icon;b.append(icon,p.name);
    b.onclick=()=>select(p);list.append(b);
  }
  function clear(){
    state.goal=null;el('place-action').hidden=el('place-clear').hidden=true;
    reset();
  }
  el('place-clear').onclick=()=>{clear();render();};
  function updateActions(delivering){
    const p=state.goal,action=el('place-action');
    const available=button=>!button.disabled&&button.getClientRects().length>0;
    el('place-social').disabled=!available(el('social-open'));
    if(!p)return;
    const busy=delivering&&p.key==='taxi';
    action.disabled=busy||!available(el(p.icon==='房'?'wallet':p.key));
    const label=busy?'配送中':action.disabled?'暂不可用':p.action;
    if(action.textContent!==label)action.textContent=label;
  }
  el('place-action').onclick=()=>{
    const p=state.goal;
    close();clear();
    if(p.icon==='房'){
      el('wallet').click();el('tabs').firstElementChild.click();
    }else el(p.key).click();
  };
  el('place-social').onclick=()=>{close();el('social-open').click();};
  el('map-plus').onclick=()=>zoom(1.65);
  el('map-minus').onclick=()=>zoom(1/1.65);
  el('map-me').onclick=()=>{reset();render();};
  el('map-all').onclick=()=>{state.scale=0;render();};
  canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?.8:1.25);};
  canvas.onpointerdown=e=>{
    if(drag)return;
    state.dragged=false;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:state.x,b:state.z};
  };
  canvas.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.hypot(dx,dy)<5&&!state.dragged)return;
    state.dragged=true;
    const ratio=canvas.width/canvas.getBoundingClientRect().width/state.scale;
    state.x=drag.a-dx*ratio;state.z=drag.b-dy*ratio;render();
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  mini.onclick=nav.onclick=()=>el('map-open').click();
  return {state,reset,clear,select,updateActions,dispose(){
    clear();list.replaceChildren();
    canvas.onwheel=canvas.onpointerdown=canvas.onpointermove=canvas.onlostpointercapture=null;
    mini.onclick=nav.onclick=null;
    for(const key of ['place-clear','place-action','place-social','map-plus','map-minus','map-me','map-all'])el(key).onclick=null;
  }};
}
