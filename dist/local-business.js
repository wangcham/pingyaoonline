// Prices, trading rules, stops and depot are fictional gameplay settings.
export const townJobs=[
  ['西大街 · 西口候车点',-1075.4,42.9,'客'],
  ['西大街 · 中段候车点',-823.7,-5.3,'客'],
  ['西大街 · 北大街口',-445.8,-77.5,'客'],
  ['景林江米油糕',-1888,136,'店',9_999_999],
  ['晓亮书店',-1766,123,'店',360],
  ['下西关街 · 物资中转点',-2027,151,'货']
];
export const shopPrice=amount=>'¥'+amount.toLocaleString('zh-CN');
export const shopSupplies={3:'糯米与红枣',4:'教辅与文具'};
export const townStops=townJobs.map(([name,x,z,kind],i)=>({name:'经营 · '+name,keywords:'经营任务 赚钱 '+(i<3?'观光车 载客 巴士':i===5?'补货 原料':'购买 资产'),
  address:'游戏经营点 · '+kind,eye:[x,1.8,z],
  target:i===5?[x,1.58,z-6]:i>=3?[x,2.3,z+9]:i===2?[x-12,1.65,z+2]:[x+12,1.65,z-2]}));
// The game starts fresh on every page load. Persistence requires an explicit store.
export function createTownBusiness(storage=null){
  const key='pingyao.business.v1';
  let state={cash:999_999_999,owned:[],trips:0,orders:0,fault:null},target=0,job=null,pickup=null,saved=true;
  const mirror=key+'.backup';
  let recovered=false;
  function load(slot){
    if(!storage)return null;
    try{
      const raw=storage.getItem(slot);
      if(raw==null)return null;
      const data=JSON.parse(raw);
      if(data&&Number.isSafeInteger(data.cash)&&data.cash>=0&&Array.isArray(data.owned)&&
         data.owned.every(i=>i===3||i===4)&&new Set(data.owned).size===data.owned.length&&
         Number.isSafeInteger(data.trips)&&data.trips>=0&&Number.isSafeInteger(data.orders)&&
         data.orders>=0&&data.orders<=data.trips&&(data.fault===null||data.owned.includes(data.fault)))return data;
    }catch{}
    saved=false;
    return null;
  }
  const primary=load(key);
  if(primary)state=primary;
  else{
    const backup=load(mirror);
    if(backup){state=backup;recovered=true;saved=true;}
  }
  if(state.fault!==null)target=5;
  // Older saves contain no ledger. Malformed receipts cannot change the balance.
  state.ledger=Array.isArray(state.ledger)?state.ledger.slice(0,8).filter(row=>
    row&&typeof row.label==='string'&&row.label.length<=32&&Number.isSafeInteger(row.amount)&&
    Number.isSafeInteger(row.balance)&&row.balance>=0):[];
  function record(label,amount){
    state.cash+=amount;
    state.ledger.unshift({label,amount,balance:state.cash});
    state.ledger.length=Math.min(8,state.ledger.length);
  }
  function save(){
    if(!storage)return;
    const raw=JSON.stringify(state);
    try{
      storage.setItem(key,raw);
      saved=storage.getItem(key)===raw;
    }catch{saved=false;}
    if(!saved)return;
    recovered=false;
    // Never replace the fallback if the main write failed.
    try{storage.setItem(mirror,raw);}catch{}
  }
  function cycle(){
    if(job)return;
    target=(target+1)%townJobs.length;
    if(target===5&&state.fault===null)target=0;
  }
  function prompt(){
    if(job)return job==='tour'?'送达游客':'卸货复业';
    if(target<3)return '小巴接客';
    if(target===5)return state.fault===null?'查看中转点':'开车装货';
    if(!state.owned.includes(target))return '买店 '+shopPrice(townJobs[target][4]);
    return state.fault===target?'前往取货':'查看营业';
  }
  function act(pos,vehicle,speed){
    const [name,x,z]=townJobs[target];
    if(Math.hypot(pos.x-x,pos.z-z)>13)return '请先到达'+name;
    if(Math.abs(speed)>.35)return '请先停车';
    if(vehicle==='helicopter')return '请降落后换乘地面车辆';
    if(target<3){
      if(vehicle!=='cart')return 'Tab 选择观光小巴，F 上车';
      if(!job){job='tour';pickup=target;target=(target+1)%3;
        return pickup===2?'6 位游客已上车。返程往西口，若车头朝东，可在路口空旷处低速左转、右打倒车，再左转驶回西大街。':'6 位游客已上车';}
      job=null;pickup=null;state.trips++;
      record('送客至'+name.split(' · ')[1],80);
      let income=0;
      for(const i of state.owned)if(i!==state.fault){
        const sales=i===3?24:36;
        record(townJobs[i][0]+'营业',sales);
        income+=sales;
      }
      if(state.owned.length&&state.fault===null&&++state.orders%3===0){
        state.fault=state.owned[(state.orders/3-1)%state.owned.length];target=5;
      }
      save();return '车费 +¥80 · 店铺 +¥'+income+(target===5?' · 供货车故障，需补货':'');
    }
    if(target===5){
      if(state.fault===null)return '店铺供货正常，暂时无需取货';
      if(!['cart','sedan'].includes(vehicle))return '请驾驶轿车或空载小巴';
      job='supply';target=state.fault;return shopSupplies[target]+'已装车，请送往'+townJobs[target][0];
    }
    if(job==='supply'){
      if(!['cart','sedan'].includes(vehicle))return '请驾驶送货车辆到店';
      job=null;state.fault=null;record(name+'补货',35);save();return '补货完成 · 恢复营业 +¥35';
    }
    if(state.fault===target){target=5;return '供货车故障，请到中转点取货';}
    if(state.owned.includes(target))return '营业中 · 每次送客收入 ¥'+(target===3?24:36);
    const price=townJobs[target][4];
    if(state.cash<price)return '还差 '+shopPrice(price-state.cash)+'，可先送客';
    record('购入'+name,-price);state.owned.push(target);save();return '已购买'+name;
  }
  return {act,cycle,prompt,get pickup(){return pickup;},get state(){return state;},get job(){return job;},get target(){return target;},get saved(){return saved;},get recovered(){return recovered;},
    select(i){if(!job&&Number.isInteger(i)&&i>=0&&i<townJobs.length)target=i;},
    cancel(){if(job)target=pickup??5;pickup=null;job=null;}};
}

// Run immediately after vehicle movement, independently of HUD refresh rate.
export function checkBusinessTrip(business,cars,insideWall){
  if(!business.job)return '';
  let reason='';
  if(cars.destroyed){
    reason=business.job==='tour'?'小巴无法继续行驶，换车后请回原站接客。':'车辆无法继续行驶，请换车后重新取货。';
  }else if(business.job==='tour'&&!insideWall(cars.position)){
    reason='已驶出城墙，接送结束，本趟不结算。';
  }
  if(reason){
    business.cancel();
    cars.setGuests(false);
    cars.setCargo(null);
  }
  return reason;
}

// Project onto West Street before computing distance. The final return leg
// runs in the opposite direction, so the next waypoint must reverse too.
// These three stopping points sit within 0.4 m of the mapped road centre.
export function supplyCorridor(lowerWestRoad){
  return [...lowerWestRoad,...townJobs.slice(3,6).map(([,x,z])=>[x,z])].sort((a,b)=>a[0]-b[0]);
}
export function tourGuidance(road,pos,heading,target,action='送达',speed=0){
  const street=target<3?'西大街':'下西关街';
  const [,tx,tz]=townJobs[target];
  let best=Infinity,along=0,length=0,goal=0,projection;
  const marks=[0];
  for(let i=1;i<road.length;i++){
    const [x,z]=road[i-1],[u,v]=road[i];
    const dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
    if(!len){marks.push(length);continue;}
    const t=Math.max(0,Math.min(1,((pos.x-x)*dx+(pos.z-z)*dz)/(len*len)));
    const dist=Math.hypot(pos.x-x-t*dx,pos.z-z-t*dz);
    if(dist<best){best=dist;along=length+len*t;projection=[x+t*dx,z+t*dz];}
    length+=len;marks.push(length);
    if(u===tx&&v===tz)goal=length;
  }
  const sign=goal>=along?1:-1;
  const path=road.filter((p,i)=>(marks[i]-along)*sign>0&&(goal-marks[i])*sign>=0);
  if(sign<0)path.reverse();
  if(!projection||((target>=3||action==='小巴接客')&&best>25))return null;
  // At a lateral offset, draw the return to the road before the next bend.
  if(best>2)path.unshift(projection);
  const [wx,wz]=path.find(([x,z])=>Math.hypot(x-pos.x,z-pos.z)>8)??[tx,tz];
  const angle=Math.atan2(pos.x-wx,pos.z-wz)-heading;
  const delta=Math.atan2(Math.sin(angle),Math.cos(angle));
  const arrived=Math.hypot(pos.x-tx,pos.z-tz)<=13;
  const remaining=Math.round(Math.abs(goal-along)+best);
  const approaching=best<=12&&!arrived&&remaining<=36&&Math.abs(delta)<.75;
  const cue=arrived?(Math.abs(speed)>.35?'已到达，请停车':'停车按 E '+action):
    best>12?'返回'+street:Math.abs(delta)>2.2?'前方找宽处调头':
    approaching?'即将到达，注意减速':
    Math.abs(delta)<.22?'沿'+street+'直行':delta>0?'向左调整':'向右调整';
  return {cue,remaining,approaching,arrived,path:[[pos.x,pos.z],...path]};
}
