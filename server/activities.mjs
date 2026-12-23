import {reactions} from '../dist/street-games.js';

export function createActivities(clock,broadcast){
  const pins=new Map();

  function snapshot(){
    const now=clock();
    return {pins:[...pins.values()].filter(p=>p.until>now)};
  }
  function publish(event){broadcast({games:snapshot(),event});}
  function action(p,data,reply){
    if(!data||Array.isArray(data)||Object.keys(data).length!==1)return false;
    const {id,pose:[x,,z]}=p,now=clock();
    if(Number.isInteger(data.signal)&&data.signal>=0&&data.signal<reactions.length){
      if(now<(p.nextSignal??0))reply({wait:'signal'});
      else{
        p.nextSignal=now+1500;
        broadcast({signal:[id,data.signal]});
      }
    }else if(data.rally===true){
      if(now<(p.nextRally??0))reply({wait:'rally'});
      else{
        p.nextRally=now+10000;
        pins.set(id,{id,x,z,until:now+30000});
        publish(['rally',id]);
      }
    }else return false;
    return true;
  }
  return {snapshot,action,leave:id=>pins.delete(id)};
}
