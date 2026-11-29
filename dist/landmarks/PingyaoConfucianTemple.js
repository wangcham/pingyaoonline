import {createArchitecture} from './architecture.js';

export function createPingyaoConfucianTemple(materials) {
  const a=createArchitecture(materials);a.courtyard(48,221,7);
  a.hall({z:99,w:17,d:5,h:4,open:true,bays:3,hip:true});
  a.panPool(0,75.4,8.5);
  a.box('stone',0,.7,79,3,.4,14);
  for(const x of [-1.7,1.7])for(let z=73;z<86;z+=2)a.column(x,.6,z,1,.1,'stone',true);
  for(const s of [-1,1])for(let i=0;i<5;i++)a.box('stone',0,(i+1)*.09,79+s*(9.4-i*.5),3,(i+1)*.18,.55);
  a.hall({z:56,w:25,d:9,h:5,bays:5,hip:true,through:true});
  // Five-bay, deep single-eave Dacheng hall; restrained early timber proportions.
  a.hall({z:14,w:25,d:23,h:6.2,base:1.2,bays:5,hip:true,through:true});
  a.box('stone',0,.48,34,20,.96,14);
  for(const side of [-1,1]) {
    a.hall({x:side*19,z:31,w:30,d:6,h:3.6,bays:7,yaw:side*Math.PI/2});
    a.hall({x:side*19,z:-44,w:30,d:6,h:3.6,bays:7,yaw:side*Math.PI/2});
  }
  a.hall({z:-27,w:24,d:11,h:5,bays:5});
  a.hall({z:-61,w:9,d:8,h:4,open:true,bays:3,hip:true});
  a.hall({z:-96,w:23,d:10,h:4.2,bays:5});
  a.hall({z:-96,w:19,d:8,h:3.3,base:7.5,bays:3,hip:true});
  for(const side of [-1,1])a.box('plaster',side*15,1.8,91,5,3.6,.6);
  a.plaque('大成門',0,4.8,60.8,4.5,1.05);
  a.plaque('大成殿',0,6.6,26,1.0,2.5);
  a.plaque('明倫堂',0,4.6,-21.2,4.2,.85);
  a.plaque('尊經閣',0,9.6,-90.8,3.8,.9);
  for(const s of [-1,1]){
    a.rail(s*10,27,s*10,40,1.0);a.rail(s*1.7,72.5,s*1.7,85.5,.5);
    for(const z of [44,69,-9,-62])a.tree(s*13.5,z,8.8,1.8);
    for(const z of [87,-9])a.stele(s*9,z,2.3);
  }
  for(const [z,d] of [[92,9],[66,8],[45,8],[-10,10],[-44,9]])a.path(0,z,3.4,d);
  // Quiet street-facing forecourt: framed light paving, brick-backed panels,
  // benches and low planting, preserving the centre gate and pool bridge.
  for(const side of [-1,1]){
    for(let z=103;z<110;z+=.8)a.box('plaster',side*2.9,.145,z,.38,.065,.75,0,true);
    const x=side*15;
    a.box('brick',x,.38,91,5.2,.7,.72);
    a.box('tile',x,3.68,91,5.5,.20,.92);
    a.box('stone',x,2.0,91.34,3.5,1.8,.08,0,true);
    a.box('plaster',x,2.0,91.40,3.26,1.56,.045,0,true);
    for(let k=-3;k<=3;k++)a.box('brick',x+k*.42,2.0,91.45,.065,1.37,.04,0,true);
    for(const y of [1.47,2,2.53])a.box('brick',x,y,91.45,3.05,.055,.04,0,true);
    a.box('stone',side*10.6,.55,104,3.3,.18,.75);
    for(const dx of [-1.12,1.12])a.box('stone',side*10.6+dx,.28,104,.34,.45,.58);
    a.tree(side*18.7,103,5.0,1.5);
    for(let z=93;z<108;z+=1.2)a.box('dark',side*3.65,.13,z,.10,.025,1.15,0,true);
  }
  a.burner(5,36,1.0);
  return a.finish();
}
