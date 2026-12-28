// Shared by offline physics and the authoritative room. Speeds are metres per second.
export function grip(weather){
  switch(weather?.mode??weather){
    case 'rain':return .89;
    case 'storm':return .83;
    case 'snow':return .76;
    default:return 1;
  }
}
export function power(health){
  return health<=0?0:health<=20?.52:health<=40?.76:1;
}
export function speedFactor(health){
  return health<=0?0:health<=20?.46:health<=40?.85:1;
}
export function condition(health){
  return health<=0?'已报废':health<=20?'严重受损 · 限速':health<=40?'冒烟 · 动力下降':
    health<=75?'车身受损':health<100?'轻微擦碰':'完好';
}
export function collisionLoss(speed,normal,object='wall'){
  const force=Math.abs(speed)*(.18+.82*Math.max(0,Math.min(1,normal)));
  const factor=object==='bike'?.36:object==='vehicle'?.74:object==='fixture'?.68:1;
  return force<=2.6?0:Math.max(1,Math.round((force-2.6)**2*.16*factor));
}
