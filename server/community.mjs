import {randomUUID} from 'node:crypto';
import {tea} from './store.mjs';

export function community(store,members,clock){
  const find=id=>[...members.values()].find(p=>p.id===id&&p.available()&&Date.now()<p.expires*1000);
  return async function interact(p,data){
    const now=clock();
    const note=message=>p.reply({community:{message}});
    if(data.claim===true){
      if(now<(p.nextClaim??0))return note('请稍后再试');
      p.nextClaim=now+1000;
      return p.reply(await store.claim(p.account));
    }
    const paying=typeof data.confirmTea==='string';
    const request=paying?p.tea:null;
    if(paying){
      if(!request||request.ticket!==data.confirmTea||request.until<=now)return note('请茶确认已失效');
      p.tea=null;
    }else{
      if(now<(p.nextSocial??0))return note('请稍后再邀请');
      p.nextSocial=now+1200;
    }
    const other=find(paying?request.target:data.highFive??data.tea);
    if(!other||other===p||p.trip||other.trip||Math.hypot(...p.pose.slice(0,3).map((v,i)=>v-other.pose[i]))>8)
      return note('请和同伴下车并靠近到 8 米内');
    const label=q=>q.nickname||'玩家 '+q.id;
    if(data.highFive!==undefined){
      if(other.hand?.target===p.id&&other.hand.until>now){
        other.hand=p.hand=null;
        note('和'+label(other)+'击掌成功！');
        other.reply({community:{message:'和'+label(p)+'击掌成功！'}});
      }else{
        p.hand={target:other.id,until:now+15000};
        note('已邀请'+label(other)+'击掌');
        other.reply({community:{from:p.id,message:label(p)+' 想和你击掌，15 秒内在「同行」回应'}});
      }
    }else if(paying){
      const result=await store.transfer(p.account,other.account,request.ticket);
      if(result.error)return note(result.error);
      p.reply({...result.sender,community:{message:'已请'+label(other)+'喝茶'}});
      other.reply({...result.recipient,community:{message:label(p)+'送来 '+tea+' 金币茶钱'}});
    }else{
      p.tea={ticket:randomUUID(),target:other.id,until:now+15000};
      p.reply({community:{...p.tea,amount:tea,name:label(other)}});
    }
  };
}
