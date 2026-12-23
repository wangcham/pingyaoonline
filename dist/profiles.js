export const avatars=['原角色','奶蛙'];
export const genders=['暂不选','男','女'];
export const original=6;
export const shirts=[
  ['湖蓝短袖','#3479ab'],['枣红拉链衫','#ac3828'],['松绿运动衫','#23775b'],
  ['向日葵背心','#eca731'],['海军条纹衫','#253e65'],['奶油棒球衫','#fff0d4'],
  ['原装上身',null],['樱粉领结衫','#e9879d']
];
export const bottoms=[
  ['深灰长裤','#363d49'],['水洗牛仔裤','#5176a3'],['卡其短裤','#bc9664'],
  ['松绿工装裤','#456451'],['藏蓝运动裤','#203458'],['砖红短裤','#b44c3b'],
  ['原装下身',null],['梅紫百褶裙','#8b4f77']
];
export const faces=[['微笑','🙂'],['眯眼笑','😄'],['眨眼','😉'],['惊喜','😮']];
export function validProfile(outfit,face,bottom=0,kind=0,gender=0){
  return Number.isInteger(outfit)&&outfit>=0&&outfit<shirts.length&&
    Number.isInteger(face)&&face>=0&&face<faces.length&&
    Number.isInteger(bottom)&&bottom>=0&&bottom<bottoms.length&&
    Number.isInteger(kind)&&kind>=0&&kind<avatars.length&&
    Number.isInteger(gender)&&gender>=0&&gender<genders.length;
}
export function spawnPoint(slot){
  // Fill rows either side of the road centre. Extra arrivals subdivide
  // the spaces between rows instead of wrapping onto existing positions.
  const n=slot-1,row=Math.floor(n/9),col=[0,1,-1,2,-2,3,-3,4,-4][n%9];
  let offset=[0,1,-1,2,-2,3,-3][row];
  if(offset===undefined){
    const r=row-7,level=Math.floor(Math.log2(1+r/6)),step=2**level;
    offset=-3+((r-6*(step-1))+.5)/step;
  }
  return [-1861.8+col*1.2,133.8+offset*1.14-col*.13];
}
export const playerName=id=>'玩家 '+String(id).padStart(2,'0');
