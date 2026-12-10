import * as T from 'three';
import {gongjiInner,gongjiPassages} from '../gongji-gates.js';
import {gongjiWallBase,gongjiWallDeck,gongjiCourt,gongjiGateLocal,gongjiArchHeight} from '../gongji-layout.js';

export function addGongjiStonework(a){
 return addSurveyedGateStonework(a,{
  inner:gongjiInner,passages:gongjiPassages,baseRing:gongjiWallBase,deckRing:gongjiWallDeck,
  courtyard:gongjiCourt,toLocal:gongjiGateLocal,vaultHeight:gongjiArchHeight,exteriorEdges:6
 });
}

// Build the faces where two surveyed bores connect a real courtyard hole
// to the outside. Both gates retain their own footprint, details and finish.
export function addSurveyedGateStonework(a,site){
 const {inner,passages,baseRing,deckRing,courtyard,toLocal,vaultHeight,exteriorEdges}=site;
 const top=10.5,facets={gongjiBrick:[],stone:[]};
 function quad(material,p,q,r,s,normal){
  const u=q.map((v,i)=>v-p[i]),v=r.map((val,i)=>val-p[i]);
  const dot=(u[1]*v[2]-u[2]*v[1])*normal[0]+(u[2]*v[0]-u[0]*v[2])*normal[1]+(u[0]*v[1]-u[1]*v[0])*normal[2];
  facets[material].push(...(dot>=0?[...p,...q,...r,...p,...r,...s]:[...p,...r,...q,...p,...s,...r]));
 }
 const rings=[{base:baseRing,deck:deckRing,hole:false},{base:courtyard,deck:courtyard,hole:true},
  ...(site.recesses??[]).map(r=>({base:r.ring,deck:r.ring,hole:true,floor:r.level,recess:true}))];
 function passageSection(p,u){
  const hits=[];
  for(const {base} of rings)for(const [i,pt] of base.entries()){
   const [a,b]=toLocal(p,...pt),[c,d]=toLocal(p,...base[(i+1)%base.length]);
   if(Math.abs(a-c)<1e-7)continue;
   const t=(u-a)/(c-a);
   if(t<-.00001||t>1.00001)continue;
   const v=b+(d-b)*t;
   if(Math.abs(v)<p.depth+3)hits.push(v);
  }
  return [Math.min(...hits),Math.max(...hits)];
 }
 function portalPoint(p,u,y,v){
  const c=Math.cos(p.passageAngle),s=Math.sin(p.passageAngle);
  return [p.x+u*c+v*s,y,p.z-u*s+v*c];
 }
 const samples=new Map(passages.map(p=>{
  const chords=Array.from({length:25},(_,i)=>p.opening*Math.cos(Math.PI*i/24));
  // A face may change direction halfway across a mouth. Put a vault vertex
  // at that surveyed corner so the curved soffit meets the actual face.
  for(const {base} of rings)for(const pt of base){
   const [u,v]=toLocal(p,...pt);
   if(Math.abs(u)<p.opening&&Math.abs(v)<p.depth+3)chords.push(u);
  }
  const sorted=chords.sort((a,b)=>a-b);
  return [p,sorted.filter((u,i)=>i===0||u-sorted[i-1]>.00001)];
 }));
 for(const {base,deck,hole,floor=-.16,recess=false} of rings){
  const area=base.reduce((sum,p,i)=>{const q=base[(i+1)%base.length];return sum+p[0]*q[1]-q[0]*p[1];},0);
  const outward=(area<0?1:-1)*(hole?-1:1);
  for(const [i,pt] of base.entries()){
   const j=(i+1)%base.length,q=base[j],dx=q[0]-pt[0],dz=q[1]-pt[1],length=Math.hypot(dx,dz);
   const normal=[-outward*dz/length,0,outward*dx/length],cuts=[0,1];
   for(const p of passages){
    const [u,v]=toLocal(p,...pt),[u2,v2]=toLocal(p,...q);
    if(Math.abs(u2-u)<1e-8)continue;
    for(const knot of samples.get(p)){
     const t=(knot-u)/(u2-u);
     if(t>1e-6&&t<1-1e-6&&Math.abs(v+t*(v2-v))<p.depth+3)cuts.push(t);
    }
   }
   cuts.sort((a,b)=>a-b);
   const wallAt=(t,y)=>[pt[0]+dx*t,y,pt[1]+dz*t];
   const deckAt=t=>[deck[i][0]+(deck[j][0]-deck[i][0])*t,top,deck[i][1]+(deck[j][1]-deck[i][1])*t];
   for(let k=1;k<cuts.length;k++){
    const lo=cuts[k-1],hi=cuts[k];if(hi-lo<1e-7)continue;
    const [x,,z]=wallAt((lo+hi)/2,0);
    const p=passages.find(port=>{const [u,v]=toLocal(port,x,z);return Math.abs(u)<port.opening&&Math.abs(v)<port.depth+3;});
    const bottom=t=>{const [x,,z]=wallAt(t,0);return wallAt(t,p?vaultHeight(p,toLocal(p,x,z)[0]):floor);};
    quad('gongjiBrick',bottom(lo),bottom(hi),deckAt(hi),deckAt(lo),normal);
   }
   if(site.appendEdge){
    site.appendEdge(a,{hole,recess,index:i,from:deck[i],to:deck[j],normal});
    continue;
   }
   // The inner lip is a low curb and railing. Crenellations stand on the
   // exterior of the barbican. Keep the main wall walk open at both joins.
   // Six exterior spans include the straight returns joining the two
   // neighbouring stretches of the north wall.
   if(!hole&&i>=exteriorEdges)continue;
   const from=deck[i],to=deck[j],yaw=-Math.atan2(to[1]-from[1],to[0]-from[0]);
   const mid=[(from[0]+to[0])/2,(from[1]+to[1])/2],span=Math.hypot(to[0]-from[0],to[1]-from[1]);
   const edge=(t,inset)=>[from[0]+(to[0]-from[0])*t-normal[0]*inset,from[1]+(to[1]-from[1])*t-normal[2]*inset];
   const station=u=>((u[0]-inner.x)*Math.cos(inner.angle)-(u[1]-inner.z)*Math.sin(inner.angle));
   const gateFace=hole&&Math.abs(station(mid))<9&&Math.hypot(mid[0]-inner.x,mid[1]-inner.z)<9;
   a.box('stone',mid[0],10.53,mid[1],span+.08,.11,.52,yaw);
   if(gateFace)continue;
   const n=Math.max(1,Math.round(span/(hole?2.0:2.8)));
   for(let k=0;k<n;k++){
    const [x,z]=edge((k+.5)/n,.30);
    a.box(hole?'wood':'gongjiBrick',x,hole?11.03:11.56,z,hole?.11:1.38,hole?.87:1.18,hole?.11:.63,yaw);
   }
   const [x,z]=edge(.5,.30);
   if(hole){
    a.box('wood',x,10.9,z,span,.07,.075,yaw);a.box('wood',x,11.43,z,span,.095,.09,yaw);
   }else a.box('gongjiBrick',x,10.78,z,span,.56,.62,yaw);
  }
 }
 for(const p of passages){
  const chords=samples.get(p),c=Math.cos(p.passageAngle),s=Math.sin(p.passageAngle);
  const ends=u=>passageSection(p,u).map(v=>portalPoint(p,u,vaultHeight(p,u),v));
  for(let i=1;i<chords.length;i++){
   const [n1,f1]=ends(chords[i-1]),[n2,f2]=ends(chords[i]);
   quad('gongjiBrick',n1,f1,f2,n2,[0,-1,0]);
  }
  for(const side of [-1,1]){
   const u=side*p.opening,[near,far]=passageSection(p,u);
   quad('gongjiBrick',portalPoint(p,u,-.16,near),portalPoint(p,u,-.16,far),portalPoint(p,u,p.spring,far),portalPoint(p,u,p.spring,near),[-side*c,0,side*s]);
  }
  // Individual voussoirs follow each angled mouth. Date and inscription
  // are unknown; leave the extrados free of a guessed plaque.
  for(const face of [0,1])for(let i=0;i<21;i++){
   const sign=face?1:-1;
   const rim=(t,r)=>{const u=r*Math.cos(t),v=passageSection(p,u)[face];return portalPoint(p,u,p.spring+r*Math.sin(t),v+sign*.038);};
   const lo=(i+.03)*Math.PI/21,hi=(i+.97)*Math.PI/21;
   quad('stone',rim(lo,p.opening),rim(hi,p.opening),rim(hi,p.opening+.27),rim(lo,p.opening+.27),[s*sign,0,c*sign]);
  }
 }
 const path=ring=>ring.map(([x,z])=>new T.Vector2(x,-z));
 const crest=new T.Shape(path(deckRing));
 for(const rim of rings)if(rim.hole)crest.holes.push(new T.Path(path(rim.deck)));
 const deck=new T.ShapeGeometry(crest);deck.rotateX(-Math.PI/2);a.add(deck,'paving',[0,top,0]);deck.dispose();
 // The room and exterior gallery share a wider masonry cap above the vault.
 a.box('gongjiBrick',inner.x,10.16,inner.z,17.30,.88,11.76,inner.angle);
 a.box('stone',inner.x,10.61,inner.z,17.36,.18,11.82,inner.angle);
 for(const [material,positions] of Object.entries(facets)){
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.computeVertexNormals();
  a.add(geometry,material);geometry.dispose();
 }
}
