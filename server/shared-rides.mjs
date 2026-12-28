import {separation} from './street-rounds.mjs';
import {westGroundHeight} from '../dist/west-terrain.js';
import {playerName} from '../dist/profiles.js';
import {validPose,walkable} from './progress.mjs';
import {vehicleById} from '../dist/fleet.js';

const name=p=>p.nickname||playerName(p.id);
const canBoard=(driver,rider)=>driver.trip.health!==0&&!driver.trip.airborne&&Math.abs(driver.trip.speed)<=.5&&separation(driver,rider)<=8;

export function sharedRides({members,clock,moved,busy,blocked,seatChanged}){
  const drivers=new Set();
  let serial=0;
  function sync(p,driver){
    p.pose=driver.pose.slice();
    p.last=Date.now();p.dirty=true;moved(p);
  }
  function exitPose(p,driver){
    const [x,,z,a]=driver.pose,c=Math.cos(a),s=Math.sin(a);
    const centre=[x,westGroundHeight(x,z),z,a];
    const side=p.seat===2?-1.5:1.5;
    const rows=vehicleById.get(driver.trip.vehicle).seats>1
      ?(p.seat===1?[-.55,.7,-1.65]:[.7,-.55,-1.65]):[0];
    let fallback;
    for(const row of rows)for(const offset of [side,-side]){
      const u=x+offset*c+row*s,v=z-offset*s+row*c;
      const pose=[u,westGroundHeight(u,v),v,a];
      if(!validPose(pose)||!walkable(centre,pose,blocked))continue;
      fallback??=pose;
      const occupied=[...members.values()].some(b=>b!==p&&b!==driver&&!b.driver&&
        Math.hypot(b.pose[0]-u,b.pose[2]-v)<.9);
      if(!occupied)return pose;
    }
    return fallback??(validPose(centre)&&!blocked(x,z,1)?centre:p.boarded);
  }
  function drop(p,forced=false){
    const driver=p.driver;
    if(!driver)return;
    if(driver.trip?.airborne&&!forced)return p.reply({socialError:'请等直升机降落后再下机'});
    driver.riders.delete(p);
    if(!driver.riders.size)drivers.delete(driver);
    // A lost pilot must not leave a passenger suspended over a roof.
    p.pose=driver.trip?.airborne?p.boarded:exitPose(p,driver);
    p.boarded=p.driver=p.seat=null;
    p.last=Date.now();p.travel=6;p.dirty=true;moved(p);
    p.reply({seat:null,dismount:p.pose});
    seatChanged?.(p,driver);
    driver.reply({socialNote:name(p)+' 已下车'});
  }
  function clearInvitations(p){
    for(const b of members.values())if(b.invitation&&(b===p||b.invitation.from===p)){
      b.invitation=null;b.reply({invitation:null});
    }
  }
  // A request belongs to one parked vehicle and one walking passenger.
  // Release the confirmation slot as soon as either player moves away,
  // switches roles or joins a game, so a nearby pair can board immediately.
  function expireInvitation(p,now){
    const ask=p.invitation;
    if(!ask)return;
    const driver=ask.driver,rider=driver===p?ask.from:p;
    if(now<ask.until&&driver.trip===ask.trip&&driver.trip?.status==='roaming'&&
      !rider.trip&&!rider.driver&&!driver.round&&!rider.round&&!busy(driver)&&!busy(rider)&&canBoard(driver,rider))return;
    p.invitation=null;
    p.reply({invitation:null});
  }
  function leave(p){
    drop(p,true);
    for(const rider of p.riders??[])drop(rider,true);
    clearInvitations(p);
  }
  function action(p,req){
    const now=clock(),error=message=>p.reply({socialError:message});
    if(req?.exit===true)return drop(p);
    const answering=Number.isInteger(req?.answer);
    let other,driver,rider;
    if(answering){
      const ask=p.invitation;
      if(!ask||ask.id!==req.answer||now>=ask.until)return error('搭车邀请已失效');
      p.invitation=null;p.reply({invitation:null});
      other=ask.from;driver=ask.driver;rider=driver===p?other:p;
      if(req.accept!==true)return other.reply({socialNote:name(p)+' 已婉拒搭车'});
      if(driver.trip!==ask.trip)return error('车辆已变更，请重新邀请');
    }else{
      if(now<(p.nextRideAsk??0))return error('请稍后再邀请');
      other=[...members.values()].find(b=>b.id===req?.ask);
      if(!other||other===p)return error('请选择在线同伴');
      driver=p.trip?p:other;rider=driver===p?other:p;
    }
    if(driver.trip?.status!=='roaming'||rider.trip||[driver,rider].some(b=>b.driver||b.round||busy(b)))
      return error('需要一位自由驾驶的司机和一位步行同伴，请先结束活动');
    if(driver.trip.health===0)return error('载具已报废，请换车后再搭乘');
    if(!canBoard(driver,rider))
      return error('请在 8 米内停车，直升机请先降落');
    // Both players can move while an invitation is pending. Recheck the
    // approach at acceptance, using the same ground level as dismounting.
    const [x,,z,yaw]=driver.pose;
    if(!walkable(rider.pose,[x,westGroundHeight(x,z),z,yaw],blocked))
      return error('中间有建筑阻挡，请走到车辆旁再搭乘');
    const seats=vehicleById.get(driver.trip.vehicle).seats;
    if(driver.riders?.size>=seats)return error('这辆车已经满座');
    if(!answering){
      expireInvitation(other,now);
      if(other.invitation)return error('对方正在处理邀请');
      p.nextRideAsk=now+3000;
      const info={id:++serial,until:now+15000};
      other.invitation={...info,from:p,driver,trip:driver.trip};
      other.reply({invitation:{...info,from:name(p),invited:driver===p,vehicle:driver.trip.vehicle}});
      return p.reply({socialNote:'已发送，等待对方确认'});
    }
    driver.riders??=new Set();
    const taken=new Set([...driver.riders].map(b=>b.seat));
    let seat=1;
    while(taken.has(seat))seat++;
    rider.driver=driver;rider.seat=seat;rider.boarded=rider.pose.slice();
    driver.riders.add(rider);drivers.add(driver);sync(rider,driver);
    clearInvitations(rider);
    if(driver.riders.size>=seats)clearInvitations(driver);
    rider.reply({seat:{driver:driver.id,index:seat,vehicle:driver.trip.vehicle,pose:driver.pose}});
    seatChanged?.(rider,driver);
    driver.reply({socialNote:name(rider)+' 已上车'});
  }
  function tick(){
    const now=clock();
    for(const p of members.values())if(p.invitation)expireInvitation(p,now);
    for(const driver of drivers)for(const p of driver.riders){
      if(p.pose.some((v,i)=>v!==driver.pose[i]))sync(p,driver);
    }
  }
  return {action,drop,leave,tick};
}
