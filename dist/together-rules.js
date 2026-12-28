export const togetherLimit=8;
export const togetherKinds=Object.freeze({
  shake:{name:'握手',range:1.55,ms:3400},
  five:{name:'击掌',range:1.55,ms:2600},
  hug:{name:'拥抱',range:1.3,ms:4300},
  sit:{name:'一起坐下',range:3,ms:60000},
  wave:{name:'同步招手',range:6,ms:4500},
  walk:{name:'并肩行走',range:5,ms:600000},
  photo:{name:'合影',range:6,ms:30000,group:true},
  convoy:{name:'车队出行',range:60,ms:900000,group:true},
  meet:{name:'来我这里集合',ms:900000,group:true}
});
export const movingTogether=kind=>kind==='walk'||kind==='convoy';
