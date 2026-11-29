import {createArchitecture} from './architecture.js';

export function createRishengchang(materials) {
  const a=createArchitecture(materials);a.courtyard(46,66,3,-3,21);
  // Main three-court axis, north-facing street facade; narrower subsidiary courts.
  for(const [z,h] of [[-28,6.4],[-8,4.4],[12,5.8],[28,4.8]])a.hall({x:-3,z,w:19,d:6,h,bays:5,yaw:Math.PI,through:true,painted:true});
  for(const z of [-18,2,21])for(const side of [-1,1])a.hall({x:-3+side*8,z,w:10,d:3.7,h:3.5,bays:3,yaw:side*Math.PI/2});
  for(const side of [-1,1])for(const z of [-24,-7,10,26])a.hall({x:side*18,z,w:11,d:5,h:3.5,bays:3});
  a.plaque('日昇昌記',-3,5.3,-31.55,6.2,1.15,Math.PI);
  a.plaque('匯通天下',-3,4.1,-11.15,4.6,.85,Math.PI);
  for(const z of [-31.7,-11.5,8.5,24.5])for(const x of [-9,3])a.lamp(x,3.7,z,.85);
  // Recessed, layered timber door surround and geometric carving in the panels.
  for(const x of [-4.55,-1.45]){
    a.box('wood',x,2.1,-31.45,.23,3.15,.36);
    for(let y=.8;y<3.7;y+=.38){a.box('ivory',x,y,-31.65,.12,.20,.05,0,true);a.box('wood',x,y,-31.69,.055,.12,.04,0,true);}
  }
  for(let x=-11.3;x<5.5;x+=1.65){
    a.box('wood',x,4.12,-31.38,1.30,.67,.08,0,true);
    for(const s of [-1,1])a.box('gold',x,4.12+s*.27,-31.44,1.15,.025,.025,0,true);
    for(let k=0;k<3;k++)a.box('paint',x+(k-1)*.32,4.12,-31.44,.18,.24,.025,0,true);
  }
  for(const z of [-18,2,21]){
    for(const x of [-8,2]){a.box('wood',x,1.03,z,2.5,.12,.8);for(const dx of [-1,1])a.box('wood',x+dx,.55,z,.13,.95,.65);}
    a.tree(10,z,4.4,1.1);
  }
  // Weathered timber / paper-backed fret windows based on the entrance photos.
  for(const z of [-31.57,-11.57,8.43])for(const x of [-10,-7,1,4]){
    a.box('wood',x,2.22,z,2.25,2.85,.12,0,true);
    a.box('ivory',x,2.55,z-.08,1.96,1.64,.035,0,true);
    for(let j=0;j<5;j++){
      const xx=x-.78+j*.39;
      for(const dx of [-.13,.13])a.box('paint',xx+dx,2.55,z-.115,.045,1.62,.04,0,true);
      for(let k=0;k<4;k++)a.box('wood',xx,1.95+k*.40,z-.14,.30,.045,.035,0,true);
    }
    a.box('paint',x,1.22,z-.09,1.97,.70,.045,0,true);
    for(const dx of [-.82,.82])a.box('wood',x+dx,1.22,z-.13,.05,.60,.04,0,true);
    for(const y of [.92,1.52])a.box('wood',x,y,z-.13,1.69,.05,.04,0,true);
  }
  for(const z of [-18,2,21]){
    for(const x of [-8,2]){
      // Abacus frame and rods, ledger stacks and writing trays: no mannequins.
      a.box('ivory',x-.65,1.14,z,.48,.10,.46,0,true);
      a.box('paint',x-.65,1.20,z,.51,.035,.49,0,true);
      a.box('wood',x+.35,1.14,z,.85,.10,.46,0,true);
      a.box('ivory',x+.35,1.20,z,.73,.025,.35,0,true);
      for(let j=0;j<8;j++){
        const xx=x+.03+j*.09;
        a.box('wood',xx,1.235,z,.018,.02,.34,0,true);
        for(const dz of [-.10,-.025,.10])a.box('dark',xx,1.26,z+dz,.06,.055,.05,0,true);
      }
      a.box('dark',x+.95,1.17,z,.22,.08,.26,0,true);
    }
    for(const side of [-1,1]){
      const x=-3+side*3.45;
      a.column(x,.18,z+2.8,.70,.44,'earth',true);
      a.column(x,.88,z+2.8,.12,.38,'stone',true);
      a.column(x,1.01,z+2.8,.025,.30,'dark',true);
    }
  }
  a.path(-3,0,2.6,65);
  // Long stone slabs on the axis, warm brick margins and narrow rain channels.
  for(let z=-32;z<33;z+=1.1){
    a.box('plaster',-3,.15,z,2.24,.055,1.04,0,true);
    for(const x of [-4.31,-1.69])a.box('dark',x,.125,z,.08,.02,1.08,0,true);
    for(const x of [-5.1,-.9])for(let j=0;j<3;j++)a.box('earth',x,.145,z-.34+j*.34,1.24,.035,.30,0,true);
  }
  return a.finish();
}
