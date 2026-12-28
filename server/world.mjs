import {beijingCalendar} from '../dist/beijing-calendar.js';

function observation(report,previous,at){
  const time=Number.isFinite(report?.time)&&Number.isFinite(new Date(report.time).getTime())?report.time:
    previous?previous.time+at-previous.at:Date.now();
  if(report?.mode&&report.source!=='fallback')return {...report,time,at};
  // Mirror the street renderer's one-hour observation lifetime. Late joiners
  // and the server must see the same rain, wipers, lamps and braking grip.
  const calendar=beijingCalendar(time);
  if(Number.isFinite(previous?.observed)&&Math.abs(time-previous.observed)<3600000){
    const sameDay=Math.floor((time+28800000)/86400000)===Math.floor((previous.time+28800000)/86400000);
    for(const key of ['season','festival']){
      calendar[key]=report?.[key]??(sameDay?previous[key]:undefined)??calendar[key];
    }
    return {...previous,...calendar,synced:!!report?.synced,source:'cached',time,at};
  }
  return {mode:'clear',temperature:null,source:'fallback',...calendar,...report,time,at};
}

// Stamp a single environment report with the street clock. New players use
// the same observation and advance time from the same reference instant.
export function worldFeed(environment,clock,members){
  let pending,latest;
  function refresh(){
    if(pending)return pending;
    pending=Promise.resolve().then(environment).catch(()=>undefined).then(report=>{
      latest=observation(report,latest,clock());
      for(const p of members.values())if(p.world)p.reply({world:latest});
    }).finally(()=>{pending=null;});
    return pending;
  }
  const stale=()=>!latest||clock()-latest.at>=30000;
  return {
    at(now){return latest?latest.time+now-latest.at:undefined;},
    get weather(){return latest;},
    subscribe(p){
      if(p.world)return;
      p.world=true;
      if(stale())return refresh();
      p.reply({world:latest});
    },
    tick(){
      if(stale()&&[...members.values()].some(p=>p.world))return refresh();
    }
  };
}
