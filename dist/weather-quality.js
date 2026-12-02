// Match weather cost to the existing adaptive render scale. No extra UI or
// per-frame particle allocation: quality only changes the GPU draw range.
export function weatherQuality(renderScale=1){
  if(renderScale<=.75)return {level:'low',rain:900,snow:700,storm:1200,reflectionSize:192,reflectionInterval:750};
  if(renderScale<.95)return {level:'balanced',rain:1700,snow:1400,storm:2100,reflectionSize:384,reflectionInterval:400};
  return {level:'high',rain:2600,snow:2300,storm:3200,reflectionSize:512,reflectionInterval:250};
}
export function weatherParticleCount(mode,budget){return ['rain','snow','storm'].includes(mode)?budget[mode]:0;}
