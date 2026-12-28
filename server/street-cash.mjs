import {randomUUID} from 'node:crypto';
import {cityExperienceBounds,citySurfaceRoads} from '../dist/city-extension.js';
import {segments,sample} from '../dist/geography.js';
import {westGroundHeight} from '../dist/west-terrain.js';
import {walkable} from './progress.mjs';

const [west,north,east,south]=cityExperienceBounds;
const lanes=citySurfaceRoads.flatMap(([type,,,points])=>
  ['residential','living_street','footway','pedestrian','path'].includes(type)?segments(points):[]
).filter(line=>line.length>=10);
const distance=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;

// The room owns the drops. No client can nominate a position, amount or winner.
export function streetCash({members,blocked,broadcast,credit,clock,random=Math.random}){
  const slots=Array.from({length:24},(_,i)=>({local:i<5,due:0}));
  const pick=items=>items[Math.floor(random()*items.length)];
  let serial=0,nextFill=0;
  const list=()=>slots.filter(s=>s.coin).map(s=>s.coin);
  const publish=()=>broadcast({cash:list()});

  function place(slot,players,now){
    for(let attempt=0;attempt<12;attempt++){
      // Mix city-wide lanes with the room's already clipped pavement sections.
      const paths=slot.local&&attempt<10?pick(players).plan.paths:null;
      const path=paths?.length?pick(paths):null;
      const t=.12+random()*.76;
      const [x,z]=path?[path[1]+path[3]*path[5]*t,path[2]+path[4]*path[5]*t]:sample(pick(lanes),t);
      if(x<west||x>east||z<north||z>south)continue;
      const point={x,z};
      if(players.some(({pose:[a,,b]})=>(x-a)**2+(z-b)**2<14**2)||
        slots.some(s=>s.coin&&distance(s.coin,point)<18**2)||
        slot.last&&distance(slot.last,point)<18**2)continue;
      if(blocked(x,z)||blocked(x-.6,z)||blocked(x+.6,z)||blocked(x,z-.6)||blocked(x,z+.6))continue;
      slot.coin={id:++serial,x,z,amount:pick([1000,2000,3000,5000])};
      slot.ticket=randomUUID();
      slot.until=now+(slot.local?180000:600000)+Math.floor(random()*60000);
      return true;
    }
    return false;
  }

  function retire(slot,due){
    slot.last=slot.coin;
    slot.coin=null;
    slot.due=due;
  }
  async function award(slot,player){
    // Reserve before awaiting the account queue, including while a write stalls.
    slot.pending=true;
    try{
      const result=await credit(player,slot.coin.amount,slot.ticket);
      if(!result)return;
      retire(slot,clock()+45000);
      publish();
      if(result.receipt)player.reply(result);
    }catch(error){
      slot.retry=clock()+3000;
      console.error('Street cash error',error.code);
    }finally{slot.pending=false;}
  }
  function tick(now){
    if(!members.size)return;
    let changed=false;
    if(now>=nextFill){
      const players=[...members.values()];
      nextFill=now+500;
      // Limit cold tile reads per tick. Local paths are already in memory.
      let budget=2;
      for(const slot of slots){
        if(slot.pending)continue;
        if(slot.coin&&now>=slot.until){retire(slot,now);changed=true;}
        if(slot.coin||now<slot.due)continue;
        if(!slot.local){
          if(!budget)continue;
          budget--;
        }
        if(place(slot,players,now))changed=true;
      }
    }
    for(const slot of slots){
      if(!slot.coin||slot.pending||now<slot.retry)continue;
      const {x,z}=slot.coin;
      let winner,best=2.5**2;
      for(const p of members.values()){
        if(p.trip||p.driver||p.round||p.changing||p.settling||!p.walked)continue;
        const [a,y,b]=p.pose,d=(x-a)**2+(z-b)**2;
        if(d>best||Math.abs(y-westGroundHeight(a,b))>1.5)continue;
        if(!walkable(p.pose,[x,westGroundHeight(x,z),z],blocked))continue;
        winner=p;best=d;
      }
      if(winner)award(slot,winner);
    }
    if(changed)publish();
  }
  return {list,tick};
}
