import {xinhuaResidence} from './xinhua-residence.js';

// Game prices in whole yuan. The two counters carry the same six varieties.
// A single set of coordinates drives both the visible trays and ray picks.
export const bakeryMenu=[
 {name:'脆皮泡芙',price:3,tint:'#cb873e'},
 {name:'芝士方包',price:6,tint:'#ecb65c'},
 {name:'可可面包',price:5,tint:'#70412b'},
 {name:'原味吐司',price:8,tint:'#dfa05a'},
 {name:'红豆餐包',price:4,tint:'#ad5729'},
 {name:'肉松小方',price:7,tint:'#c87c39'}
];
export const bakeryCounter={x:133.47,first:27.296,gap:.859,span:3.353,levels:[.893,1.354],till:31.71};
const {x,first,gap,span,till}=bakeryCounter;
const {origin,angle}=xinhuaResidence,c=Math.cos(angle),s=Math.sin(angle);
const world=(u,y,v)=>[origin[0]+u*c+v*s,y,origin[1]-u*s+v*c];
export const basketStart={
 name:'今度烘焙 · 凑满一袋',freeCamera:true,
 eye:world(x,1.742,29.34),target:world(x+span-.56,1.354,first),
 address:'上西关街 · 对准糕点按 K 装袋，再按一次放回。价格仅用于游戏。'
};

export function bakeryPick(position,direction){
 const px=position.x-origin[0],pz=position.z-origin[1];
 const u=px*c-pz*s-x,v=px*s+pz*c,y=position.y;
 const du=direction.x*c-direction.z*s,dv=direction.x*s+direction.z*c;
 // Never pick through the building from the street, roof or behind the register.
 if(Math.abs(u)>2.787||v<25.043||v>till||y<.39||y>3.49)return null;
 const distance=(Math.sign(du)*(span-.56)-u)/du;
 if(distance>0&&distance<5.6){
  const z=v+distance*dv,h=y+distance*direction.y;
  const i=Math.floor((z-first)/gap+.5);
  if(h>.767&&h<1.882&&i>=0&&i<bakeryMenu.length)return i;
 }
 if(dv>.001){
  const d=(till-v)/dv;
  if(d<5.6&&Math.abs(u+du*d)<2.386&&y+d*direction.y>.29&&y+d*direction.y<2.308)return 'till';
 }
 return null;
}

export function newBakeryBasket(target){
 const items=new Set();
 let checked=false;
 const total=()=>Array.from(items).reduce((n,i)=>n+bakeryMenu[i].price,0);
 function ready(){return items.size===3&&total()===target;}
 function select(i){
  if(checked)return;
  if(i==='till'){checked=ready();return;}
  if(!Number.isInteger(i)||!bakeryMenu[i])return;
  if(items.has(i))items.delete(i);
  else if(items.size<3)items.add(i);
 }
 function status(i){
  const amount=total();
  const names=Array.from(items,j=>bakeryMenu[j].name).join('、');
  if(checked)return {done:true,message:'装袋完成 · '+target+' 元刚刚好\n'+names,action:'收起 K'};
  const header='今度烘焙  ·  选 3 种凑 '+target+' 元  ·  已选 '+amount+' 元';
  let action='选取 K',hint='把圆点对准柜里的糕点';
  if(ready()){hint='金额刚好，转向店内收银台';action='结账 K';}
  else if(items.size===3){hint='换一种，'+(amount>target?'多了 ':'还差 ')+Math.abs(amount-target)+' 元';action='放回 K';}
  if(Number.isInteger(i)){
   const item=bakeryMenu[i];
   const label=item.name+'  ¥'+item.price;
   if(items.has(i)){action='放回 K';hint=label+' · 已选'+(ready()?'，可去收银台':'');}
   else if(items.size<3){action='装袋 K';hint=label+' · 再按一次可放回';}
   else action='袋已满';
  }else if(i==='till'){
   action='结账 K';
   if(ready())hint='收银台 · 按 K 确认';
   else if(items.size<3)hint='收银台 · 还要选 '+(3-items.size)+' 种';
  }
  return {done:false,message:header+'\n'+(names||'袋子还是空的')+'\n'+hint,action};
 }
 return {select,status};
}
