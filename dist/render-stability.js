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
