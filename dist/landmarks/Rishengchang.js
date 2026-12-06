import * as T from 'three';
import {createArchitecture} from './architecture.js';

// The shop and middle hall have faceted hanging lanterns with a pale paper core.
function bankPalaceLantern(a,x,y,z) {
  const shade=new T.CylinderGeometry(.24,.24,.62,6);
  a.add(shade,'ivory',[x,y,z],[1,1,1],0,true);
  shade.dispose();
  a.column(x,y+.35,z,.40,.022,'dark',true);
  for(const dy of [-.36,.30])a.column(x,y+dy,z,.07,.31,'wood',true);
  for(let i=0;i<6;i++) {
    const angle=i*Math.PI/3,xx=x+.24*Math.sin(angle),zz=z+.24*Math.cos(angle);
    a.column(xx,y-.31,zz,.65,.024,'dark',true);
    if(i%2===0)a.column(xx,y-.56,zz,.26,.032,'red',true);
  }
}

function bankDeskItems(a,x,y,z,yaw=0){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const item=(mat,u,v,t,w,h,d)=>a.box(mat,x+c*u+s*t,y+v,z-s*u+c*t,w,h,d,yaw,true);
  item('ivory',-.65,.05,0,.48,.10,.46);
  item('paint',-.65,.11,0,.51,.035,.49);
  item('wood',.35,.05,0,.85,.10,.46);
  item('ivory',.35,.11,0,.73,.025,.35);
  for(let j=0;j<8;j++){
    const u=.03+j*.09;
    item('wood',u,.145,0,.018,.02,.34);
    for(const dz of [-.10,-.025,.10])item('dark',u,.17,dz,.06,.055,.05);
  }
  item('dark',.95,.08,0,.22,.08,.26);
}

function bankShopfront(a) {
  const center=-3,front=-31.5,back=-24.5,width=19;
  a.box('stone',center,.18,-28,width+.5,.36,7.5);
  for(const s of [-1,1]){
    a.box('brick',center+s*9.45,2.93,-28,.50,5.50,7);
    a.box('brick',center+s*5.5,2.93,back,8.0,5.5,.35);
    a.box('brick',center+s*10,1.72,-32.16,1.12,3.40,1.92);
    a.box('tile',center+s*10,3.47,-32.16,1.19,.17,2.06);
  }
  a.box('wood',center,3.62,-28,width,.25,7);
  a.box('dark',center,5.46,front,width,.44,.42);
  a.box('wood',center,3.05,front,width,.22,.39);
  a.roof(center,5.76,-28,20.4,9,2.7,{hip:false});
  // Close the space above the shop beam with timber soffits rising toward the gables.
  const eaveLevel=u=>5.76+.25*Math.abs(u)**8;
  for(let bay=0;bay<20;bay++){
    const u=bay/10-1,v=(bay+1)/10-1,x=center+(u+v)*5.1;
    const top=(eaveLevel(u)+eaveLevel(v))/2;
    a.box('wood',x,(top+5.57)/2,-31.97,1.03,top-5.57,1.03);
  }
  for(let i=0;i<=5;i++) {
    const x=center-9.5+i*3.8;
    a.box('dark',x,2.88,front,.36,5.48,.52);
    a.box('stone',x,.29,front,.51,.32,.63);
  }
  for(let bay=0;bay<5;bay++){
    const x=center+(bay-2)*3.8;
    a.box('wood',x,4.23,front,3.54,2.1,.22);
    for(let i=-1;i<=1;i++) {
      const xx=x+i*1.13;
      a.box('gold',xx,3.71,front-.14,1.03,.74,.06);
      // Individual still-life panels below the fretwork alternate vessels and floral sprays.
      const variant=(i+1+bay)%3;
      a.column(xx,3.45,front-.20,variant===1?.16:.25,variant===2?.13:.09,variant===1?'red':'paint',true);
      const bend=variant===2?-.14:.13;
      a.beam([xx,3.59,front-.21],[xx+bend,3.92,front-.21],.028,'wood',true);
      a.box('leaves',xx+bend,3.81,front-.22,.13,.06,.035,0,true);
      if(variant===1)a.box('red',xx+bend,3.92,front-.22,.095,.082,.03,0,true);
      if(bay!==2){
        a.box('window',xx,4.73,front-.14,.98,.65,.06);
        for(const dx of [-.32,0,.32])a.box('dark',xx+dx,4.73,front-.19,.035,.64,.035,0,true);
        for(const dy of [-.22,.22])a.box('dark',xx,4.73+dy,front-.19,.65,.04,.035,0,true);
      }
    }
    if(Math.abs(bay-2)===2){
      // The end bays have removable dark plank shutters.
      a.box('wood',x,1.65,front,3.51,2.60,.27);
      for(let i=-3;i<=3;i++)a.box('dark',x+i*.46,1.65,front-.15,.024,2.60,.025,0,true);
    }
    if(Math.abs(bay-2)===1){
      a.box('brick',x,.75,front+.66,3.36,.87,.50);
      for(let i=-3;i<=3;i++)a.box('dark',x+i*.47,1.98,front+.65,.085,1.6,.10,0,true);
      for(const y of [1.28,2.63])a.box('wood',x,y,front+.65,3.40,.10,.12,0,true);
    }
  }
  for(let i=0;i<=30;i++)a.box('wood',center-9.6+i*.64,eaveLevel((i-15)/16)-.12,-31.95,.15,.17,1.24,0,true);
  a.plaque('日昇昌記',center,4.71,front-.24,3.53,.96,Math.PI);
  for(const offset of [-5.7,-1.9,1.9,5.7])bankPalaceLantern(a,center+offset,4.30,front-.61);
}

function bankFrontCourt(a) {
  // Stepped brick walkways run the length of both inward-facing service counters.
  for(const sign of [-1,1]) {
    const x=-3+sign*5.13;
    a.box('paving',x,.23,-18,1.76,.38,13.0);
    a.box('stone',x-sign*.86,.36,-18,.12,.17,13.0);
    for(let k=0;k<12;k++)a.box('stone',x,.424,-23.8+k*1.04,1.62,.025,.97,0,true);
    for(const z of [-21.5,-15])a.lamp(-3+sign*5.36,3.45,z,.77);
  }
  // A counter under the east eave remains visible from the existing accounting-room viewpoint.
  a.box('wood',2.93,1.31,-18,1.32,.17,2.80);
  a.box('brick',3.22,.82,-18,.64,.88,2.40);
  bankDeskItems(a,2.82,1.395,-18,Math.PI/2);
  const vessel=new T.LatheGeometry([[.32,.03],[.49,.24],[.60,.72],[.62,1.03],[.66,1.06],[.66,1.14],[.57,1.14],[.55,.95],[.44,.25]].map(p=>new T.Vector2(...p)),24);
  a.add(vessel,'earth',[-3,.09,-19.0]);
  a.column(-3,1.10,-19,.012,.55,'water');
  const foliage=new T.IcosahedronGeometry(1,1);
  for(const [dx,dz] of [[-1.22,.44],[1.25,.44],[0,1.35]]){
    const x=-3+dx,z=-19+dz;
    a.add(vessel,'earth',[x,.09,z],[.52,.47,.52]);
    a.column(x,.44,z,.43,.065,'wood',true);
    a.add(foliage,'leaves',[x,.98,z],[.50,.53,.48]);
  }
  foliage.dispose();vessel.dispose();
  // The hall at the end of the first court has an openwork ridge visible against the sky.
  const medallion=new T.TorusGeometry(.18,.037,5,10);
  for(let j=-19;j<=19;j++)a.add(medallion,'stone',[-3+j*.48,6.86,-8],[1,1,1],0,true);
  for(const y of [6.63,7.09])a.box('tile',-3,y,-8,19.3,.09,.16);
  medallion.dispose();
}

export function createRishengchang(materials) {
  const a=createArchitecture(materials,{enclosedGables:true});a.courtyard(46,66,3,-3,21);
  bankShopfront(a);
  for(const [z,h] of [[-8,4.2],[12,5.8],[28,4.8]])a.hall({x:-3,z,w:19,d:6,h,bays:5,yaw:Math.PI,through:true,painted:true});
  for(const z of [-18,2,21])for(const side of [-1,1])a.hall({x:-3+side*8,z,w:10,d:3.7,h:3.5,bays:3,yaw:-side*Math.PI/2});
  for(const side of [-1,1])for(const z of [-24,-7,10,26])a.hall({x:side*18,z,w:11,d:5,h:3.5,bays:3});
  a.plaque('匯通天下',-3,3.87,-11.35,4.20,.98,Math.PI);
  a.plaque('紫垣樞極',-3,4.93,8.64,4.4,1.05,Math.PI);
  for(const x of [-5.05,-.95])bankPalaceLantern(a,x,4.62,8.10);
  for(const z of [-11.46,24.5])for(const x of [-6.4,.4])a.lamp(x,3.7,z,.83);
  bankFrontCourt(a);
  for(const z of [-11.27,8.42])for(const x of [-10,-7,1,4]){
    a.box('wood',x,2.22,z,2.25,2.85,.12,0,true);
    a.box('window',x,2.55,z-.08,1.96,1.64,.035);
    for(let j=0;j<5;j++){
      const xx=x-.78+j*.39;
      for(const dx of [-.13,.13])a.box('dark',xx+dx,2.55,z-.115,.045,1.62,.04,0,true);
      for(let k=0;k<4;k++)a.box('wood',xx,1.95+k*.40,z-.14,.30,.045,.035,0,true);
    }
    a.box('paint',x,1.22,z-.09,1.97,.70,.045,0,true);
    for(const dx of [-.82,.82])a.box('wood',x+dx,1.22,z-.13,.05,.60,.04,0,true);
    for(const y of [.92,1.52])a.box('wood',x,y,z-.13,1.69,.05,.04,0,true);
  }
  for(const z of [2,21]){
    a.tree(10,z,4.4,1.1);
    for(const x of [-8,2]){
      a.box('wood',x,1.03,z,2.5,.12,.8);
      for(const dx of [-1,1])a.box('wood',x+dx,.55,z,.13,.95,.65);
      bankDeskItems(a,x,1.09,z);
    }
  }
  a.path(-3,0,2.6,65);
  for(let z=-32;z<33;z+=1.1){
    a.box('stone',-3,.15,z,2.24,.055,1.04,0,true);
    for(const x of [-5.1,-.9])for(let j=0;j<3;j++)a.box('stone',x,.145,z-.34+j*.34,1.24,.035,.30,0,true);
  }
  return a.finish();
}
