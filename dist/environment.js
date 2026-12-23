const seasons={winter:'冬季',spring:'春季',summer:'夏季',autumn:'秋季'};
const modes={clear:'晴',cloudy:'多云',rain:'雨',snow:'雪',fog:'雾',storm:'雷暴'};
export function describe(data){
  const date=new Date(data.time+28800000).toISOString();
  const weather=data.source==='fallback'?'天气暂缺':modes[data.mode]+' '+Math.round(data.temperature)+'°C'+(data.source==='cached'?'（缓存）':'');
  return {clock:date.slice(5,7)+'月'+date.slice(8,10)+'日 '+date.slice(11,16),
    season:seasons[data.season]+(data.festival?' · '+data.festival:''),weather};
}
export function followEnvironment(onChange,onError){
  let busy=false;
  async function update(){
    if(document.hidden||busy)return;
    busy=true;
    try{
      const res=await fetch('/api/environment',{signal:AbortSignal.timeout(8000)});
      if(!res.ok)throw Error('同步失败');
      onChange(await res.json());
    }catch(error){onError(error);}
    finally{busy=false;}
  }
  update();
  setInterval(update,30000);
  document.addEventListener('visibilitychange',update);
}
