// r180 calls this option "reversedDepthBuffer". Never enable both depth modes.
export function stableDepthOptions(context) {
  // Reversing a 24-bit integer buffer alone does not give floating-point precision.
  const reversed=Boolean(context?.getExtension('EXT_clip_control'))
    && context.getParameter(context.DEPTH_BITS)>=32;
  return {reversedDepthBuffer:reversed,logarithmicDepthBuffer:!reversed};
}

export function stableDetailVisibility(visible,distance,enter,leave) {
  return visible?distance<leave:distance<enter;
}

export function adaptiveRenderScale(maximum,onChange,{minimumRatio=.7}={}){
  const minimum=Math.min(minimumRatio,maximum);
  let ratio=maximum,slow=0,fast=0;
  return milliseconds=>{
    if(milliseconds<=0||milliseconds>=1000){slow=0;fast=0;return;}
    slow=milliseconds>26?slow+1:Math.max(0,slow-1);
    fast=milliseconds<18?fast+1:0;
    const next=slow>=12?Math.max(minimum,ratio-.15):fast>=100?Math.min(maximum,ratio+.10):ratio;
    if(next===ratio)return;
    ratio=next;slow=0;fast=0;onChange(ratio);
  };
}

// Under sustained GPU load, spend the distance budget on street level.
// Interpolate inverse depth so haze changes smoothly, with full range aloft.
export function adaptiveStreetRange(camera,sky,fog){
  const full=camera.far,minimum=1350;
  let slow=0,fast=0,pressure=0;
  return (ms,baseFog,active=true)=>{
    const altitude=Math.max(0,Math.min(1,(camera.position.y-15)/135));
    if(!active){
      pressure=slow=fast=0;
    }else if(ms<=0||ms>=1000||altitude===1){
      slow=fast=0;
    }else{
      slow=ms>32?Math.min(slow+1,24):Math.max(0,slow-2);
      fast=ms<21?Math.min(fast+1,90):0;
      if(slow===24)pressure=Math.min(1,pressure+1/48);
      if(fast===90)pressure=Math.max(0,pressure-1/150);
    }
    const strength=pressure*(1-altitude*altitude*(3-2*altitude));
    const far=strength===0?full:1/(1/full+strength*(1/minimum-1/full));
    // Match the background before the clip plane; never thin natural fog.
    fog.density=Math.max(baseFog,1.9/far);
    if(camera.far===far)return;
    camera.far=far;
    camera.updateProjectionMatrix();
    sky.scale.setScalar(far/full);
  };
}
