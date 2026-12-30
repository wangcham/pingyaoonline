// Local axes are right and forward (-Z at yaw zero). Width is a half extent.
const bus={front:3.32,rear:3.32,width:1.07,height:3};
const car={front:2.22,rear:2.22,width:.94,height:1.55};
export const trafficBody=type=>type===4?bus:car;

// Intersect a segment with the local rectangle, including a crossing for
// which both ends are outside. Return the first contact along the segment.
export function bodyEntry(u,v,endU,endV,body,pad=0){
  const w=body.width+pad,f=body.front+pad,r=body.rear+pad;
  let start=0,end=1;
  if(u===endU){
    if(Math.abs(u)>w)return null;
  }else{
    const a=(-w-u)/(endU-u),b=(w-u)/(endU-u);
    start=Math.max(start,Math.min(a,b));end=Math.min(end,Math.max(a,b));
  }
  if(v===endV){
    if(v>f||v< -r)return null;
  }else{
    const a=(-r-v)/(endV-v),b=(f-v)/(endV-v);
    start=Math.max(start,Math.min(a,b));end=Math.min(end,Math.max(a,b));
  }
  return start<=end?start:null;
}

export function carBlocksWalk(from,to,x,y,z,yaw,body,pad=.28){
  const [a,b,c]=from,[i,j,k]=to;
  if(Math.min(a,i)>x+4||Math.max(a,i)<x-4||Math.min(c,k)>z+4||Math.max(c,k)<z-4)return false;
  const s=Math.sin(yaw),h=Math.cos(yaw);
  const u=(a-x)*h-(c-z)*s,v=-(a-x)*s-(c-z)*h;
  const endU=(i-x)*h-(k-z)*s,endV=-(i-x)*s-(k-z)*h;
  const entry=bodyEntry(u,v,endU,endV,body,pad);
  if(entry===null)return false;
  const feet=b+(j-b)*entry;
  if(feet>=y+body.height||feet+1.7<=y)return false;
  // A car can pull up around someone or share their spawn. Let them get
  // out on their side without letting one long packet cross the whole car.
  if(entry===0){
    const side=body.width-Math.abs(u),end=body.front-Math.abs(v);
    return side<=end?u*(endU-u)<0:v*(endV-v)<0;
  }
  return true;
}
