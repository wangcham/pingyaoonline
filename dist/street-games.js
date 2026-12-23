export const reactions=[['👋','招手'],['👍','点赞'],['👏','鼓掌'],['❤️','比心']];
export const pickup={name:'景林江米油糕',x:-1888,z:136.3};
export const radius=9,dailyReward=60000,dailyGoal=4;
// Names, not a claim about the number of distinct products on sale today.
// Keep the compound names as written on the photographed signs.
export const flavourSources=[
  ['店内照片',['黄米枣泥豆沙馅','白糖芝麻花生馅','长山药馅']],
  ['探店记录补充',['枣泥馅','豆沙馅','绿豆馅']],
  ['原场景校对',['红豆馅']]
];
export const cargo=flavourSources.flatMap(([,labels])=>labels);
const junction={x:-1523,z:96};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

// Distances via the junction only inform pricing and time budgets.
// Delivery is allowed from any direction, by any path.
export const stops=[
  ['second','平遥二中',-1861.8,133.8],
  ['books','晓亮书店',-1766,123.36],
  ['bike','美利达自行车',-2044,153],
  ['electric','正泰电器',-2019,150.4],
  ['food','遥来香美食广场',-1988,147.1],
  ['noodles','十凤牛肉丸子面',-1800,126.8],
  ['market','耿龙超市',-1774,124],
  ['laundry','爱心干洗',-1693,115.1],
  ['flower','木槿花艺',-1648,110.2],
  ['games','玩家国度电竞馆',-1563,101],
  ['tea','书亦烧仙草',-1396,80.8],
  ['coffee','库迪咖啡',-1365,76.9],
  ['pastry','禾木点心局',-1245,62],
  ['mall','光大时尚',-1504,330,true],
  ['station','中都街口',-1717,-183,true],
  ['yimin','益民街口',-1469,662,true]
].map(([id,name,x,z,turn=false])=>{
  const destination={x,z};
  const direct=distance(pickup,destination);
  const estimate=turn?distance(pickup,junction)+distance(junction,destination):direct;
  return {id,name,x,z,length:Math.round(direct),
    seconds:Math.ceil(12+estimate/8+(turn?22:0)),
    pay:Math.round(8+estimate*.092+(turn?10:0))*1000};
});
export const stopById=new Map(stops.map(s=>[s.id,s]));
