import {createArchitecture} from './architecture.js';

// User-confirmed “bell tower” = 市楼 / 金井楼. No invented bell or clock face.
export function createPingyaoBellTower(materials) {
  const a=createArchitecture(materials);
  // Mapped base ≈ 8.6 × 10.9 m. Keep the north–south passage open.
  for(const x of [-3.05,3.05])a.box('brick',x,2.2,0,2.35,4.4,10.7);
  for(const x of [-3.5,3.5])for(const z of [-4.8,0,4.8])a.column(x,4.4,z,2.5,.24);
  a.box('wood',0,4.6,0,8.6,.4,10.7);
  a.roof(0,6.7,0,11.5,12.2,2.4,{mat:'green'});
  a.hall({w:7.5,d:8.4,h:3,base:7.6,bays:3,hip:true,wall:'red',mat:'green'});
  a.hall({w:6,d:6.6,h:2.5,base:12.1,bays:3,hip:true,wall:'red',mat:'green'});
  // Finish at 18.5 m including the central ridge ornament.
  a.column(0,16.63,0,1.87,.18,'gold');
  a.beam([-2.45,16.75,0],[2.45,16.75,0],.18,'gold',false);
  for(const z of [-4.3,4.3]) {
    a.box('gold',0,10.35,z,6,.12,.15);
    for(let x=-3.3;x<=3.3;x+=.55)a.box('wood',x,8.4,z,.1,1.2,.1,0,true);
  }
  // Three distinct tiers of bracket arms, painted fascia and open balconies.
  for(const [y,w,d] of [[6.45,10.4,11.2],[10.6,8.7,9.4],[14.6,7.2,7.8]]) {
    for(const s of [-1,1]) {
      a.box('paint',0,y-.13,s*d/2,w,.28,.18,0,true);
      a.box('gold',0,y-.13,s*(d/2+.10),w,.04,.025,0,true);
      for(let x=-w/2+.6;x<w/2;x+=1.15)for(let k=0;k<4;k++) {
        a.box(k%2?'wood':'paint',x,y-.7+k*.19,s*(d/2-.2),.3+k*.21,.13,.5+k*.3,0,true);
      }
    }
  }
  for(const y of [8.1,12.6]) {
    const w=y<10?7.6:6.1,d=y<10?8.7:6.9;
    for(const s of [-1,1]){a.rail(-w/2,s*d/2,w/2,s*d/2,y,'wood');a.rail(s*w/2,-d/2,s*w/2,d/2,y,'wood');}
  }
  // Keep the tower free of lettering, including facade plaques and roof glyphs.
  for(const s of [-1,1])a.box('paint',0,5.48,s*5.36,5.3,.26,.12,0,true);
  // Alternating glazed strips emphasize the yellow/green eaves without changing
  // the mapped base or blocking the street-level passage.
  for(const s of [-1,1])for(let x=-5.2;x<5.3;x+=.25)a.box(Math.round(x*4)%3?'green':'gold',x,6.79,s*6.08,.18,.13,.3,0,true);
  for(const s of [-1,1])for(const x of [-3.65,3.65])a.lamp(x,4.15,s*5.25,.8);
  return a.finish();
}
