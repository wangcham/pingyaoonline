// Only the Wenjing approach and station roundabout have sparse foot traffic.
export function stationApproach(x,z){
  if(z<2440||z>5540)return false;
  return (z<5260&&Math.abs(x+4190-.27*(z-2530))<132)||
    (x+3470)**2+(z-5310)**2<225**2;
}

// One short walking section every ~60 m, alternating the two outer shoulders.
// Derive positions from existing road centrelines, never the player's viewpoint.
export function stationWalks(roads){
  const paths=[];
  function add(a,b,width,d){
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(length<9)return;
    const dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
    const along=Math.max(.5,Math.min(length-8.5,d-4)),side=width/2+.85;
    const x=a[0]+dx*along-dz*side,z=a[1]+dz*along+dx*side;
    paths.push(['station/'+paths.length,x,z,dx,dz,8,.24,1]);
  }
  for(const [,width,name,line] of roads){
    if(name!=='文景大道')continue;
    const south=line[0][1]<line.at(-1)[1];
    for(let z=south?2560:2620;z<=5170;z+=120){
      const i=line.findIndex((p,i)=>i>0&&(line[i-1][1]-z)*(p[1]-z)<=0);
      if(i<1)continue;
      const a=line[i-1],b=line[i];
      add(a,b,width,(z-a[1])/(b[1]-a[1])*Math.hypot(b[0]-a[0],b[1]-a[1]));
    }
  }
  const ring=roads.find(r=>r[3].some(([x,z])=>x===-3500.4&&z===5206.5)&&r[3].some(([x,z])=>x===-3471.2&&z===5412.2));
  if(ring){
    let next=30;
    for(let i=1;i<ring[3].length;i++){
      const a=ring[3][i-1],b=ring[3][i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if(next<length){add(a,b,ring[1],next);next+=72;}
      next-=length;
    }
  }
  return paths;
}
