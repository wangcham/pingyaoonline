// Prefer the smallest round trip in a short rolling window. Samples with
// delayed delivery (tab throttling, slow asset loads) must not reset a walk.
export function roomTime(){
  let samples=[],offset=0,next=Infinity,sent=0;
  return {
    begin(now){samples=[];sent=now;next=Infinity;},
    receive(server,now){
      const rtt=now-sent;
      if(rtt<0)return;
      if(!samples.length||rtt<500){
        samples.push({rtt,delta:server-(sent+now)/2});
        if(samples.length>6)samples.shift();
        const best=samples.reduce((a,b)=>a.rtt<b.rtt?a:b);
        offset=best.delta;
      }
      next=now+(samples.length<4?350:5000);
    },
    due(now){
      if(now<next)return false;
      sent=now;next=Infinity;return true;
    },
    at(now){return Math.max(0,now+offset);}
  };
}
