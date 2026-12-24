import {reactions} from '../dist/street-games.js';

export function createActivities(clock,broadcast){
  function action(p,data,reply){
    if(!data||Array.isArray(data)||Object.keys(data).length!==1)return false;
    const now=clock();
    if(Number.isInteger(data.signal)&&data.signal>=0&&data.signal<reactions.length){
      if(now<(p.nextSignal??0))reply({wait:'signal'});
      else{
        p.nextSignal=now+1500;
        broadcast({signal:[p.id,data.signal]});
      }
    }else return false;
    return true;
  }
  return {action};
}
