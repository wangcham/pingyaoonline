// Stamp a single environment report with the street clock. New players use
// the same observation and advance time from the same reference instant.
export function worldFeed(environment,clock,members){
  let pending,latest;
  function refresh(){
    if(pending)return pending;
    pending=Promise.resolve().then(environment).then(report=>{
      latest={...report,at:clock()};
      for(const p of members.values())if(p.world)p.reply({world:latest});
    }).catch(()=>{latest=null;}).finally(()=>{pending=null;});
    return pending;
  }
  const stale=()=>!latest||clock()-latest.at>=30000;
  return {
    at(now){return latest?latest.time+now-latest.at:undefined;},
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
