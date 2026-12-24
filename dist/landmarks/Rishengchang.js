import * as T from 'three';
import {createArchitecture} from './architecture.js';

// The shop and middle hall have faceted hanging lanterns with a pale paper core.
function bankPalaceLantern(a,x,y,z,street=false) {
  const shade=new T.CylinderGeometry(.24,.24,.62,6);
  a.add(shade,'paperLantern',[x,y,z],[1,1,1],0,true);
  shade.dispose();
  a.column(x,y+.35,z,.40,.022,'dark',true);
  const frame=street?'red':'wood';
  for(const dy of [-.36,.30])a.column(x,y+dy,z,.07,.31,frame,true);
  for(let i=0;i<6;i++) {
    const angle=i*Math.PI/3,xx=x+.24*Math.sin(angle),zz=z+.24*Math.cos(angle);
    a.column(xx,y-.31,zz,.65,.024,street?'red':'dark',true);
    if(street){
      const tip=[x+.34*Math.sin(angle),y+.41,z+.34*Math.cos(angle)];
      a.beam([xx,y+.24,zz],tip,.036,'red');
      a.beam(tip,[x+.32*Math.sin(angle),y+.08,z+.32*Math.cos(angle)],.024,'red');
    }
    if(i%2===0)a.column(xx,y-.56,zz,.26,.032,'red',true);
  }
}

function bankStreetSteps(a,center,front,width){
  // The 2013 street photograph shows low courses of rectangular slabs
  // across the whole frontage. The existing shop floor fixes the top level.
  for(let row=0;row<3;row++){
    const height=.18+row*.09,z=front-1.33+row*.43,blocks=10+row%2;
    const blockWidth=width/blocks;
    a.box('earth',center,height/2-.01,z,width,height-.02,.43);
    for(let b=0;b<blocks;b++){
      const x=center-width/2+(b+.5)*blockWidth;
      a.box('stone',x,height/2,z,blockWidth-.012,height,.429);
    }
  }
}

function bankCarvedEntrance(a,center,front){
  // The 2013 elevation and the closer raking view both show four openwork
  // panels over a lower box frieze, then stepped drops beside the door.
  const face=front-.225;
  a.box('dark',center,3.78,front+.02,3.55,1.06,.19);
  // Small S-curves return toward the central stepped fret. Open areas in
  // the carving lead to a recessed dark surface instead of a painted line.
  const curlCurve=new T.CatmullRomCurve3([
    [-.47,-.42],[-.29,.08],[-.05,.44],[.35,.39],[.43,.03],[.19,-.12],[.12,.08],
  ].map(([x,y])=>new T.Vector3(x,y,0)));
  const curl=new T.TubeGeometry(curlCurve,12,.080,5,false);
  const vessel=new T.LatheGeometry([
    [.29,0],[.36,.06],[.23,.13],[.29,.23],[.45,.43],[.42,.59],
    [.27,.76],[.15,.87],[.22,.91],[.22,.97],[.16,1],
  ].map(([r,y])=>new T.Vector2(r,y)),12);
  const head=new T.SphereGeometry(1,9,6);
  const robe=new T.Shape();
  robe.moveTo(-.45,0);robe.lineTo(-.28,.34);
  robe.quadraticCurveTo(-.38,.50,-.45,.62);robe.lineTo(-.29,.72);robe.lineTo(-.17,.61);
  robe.lineTo(-.17,.76);robe.quadraticCurveTo(.04,.87,.21,.72);
  robe.lineTo(.40,.47);robe.lineTo(.24,.41);robe.lineTo(.15,.53);
  robe.quadraticCurveTo(.16,.28,.45,.03);robe.closePath();
  const animal=new T.Shape();
  animal.moveTo(-.47,.56);animal.quadraticCurveTo(-.35,.77,-.01,.68);
  animal.quadraticCurveTo(.14,.61,.18,.87);animal.lineTo(.29,.95);animal.lineTo(.34,.79);
  animal.lineTo(.51,.70);animal.lineTo(.46,.57);animal.lineTo(.28,.51);
  animal.lineTo(.24,.12);animal.lineTo(.13,.12);animal.lineTo(.11,.43);
  animal.quadraticCurveTo(-.02,.34,-.18,.39);animal.lineTo(-.29,.08);animal.lineTo(-.42,.08);
  animal.lineTo(-.34,.43);animal.lineTo(-.50,.51);animal.closePath();
  const relief=shape=>{
    const g=new T.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:false,curveSegments:5});
    g.translate(0,0,-.06);return g;
  };
  const figures=relief(robe),creature=relief(animal);
  for(const y of [3.66,4.11])a.box('gateWood',center,y,face,3.6,.065,.12);
  for(let i=0;i<4;i++){
    const x=center+(i-1.5)*.86;
    for(const dy of [-.125,.125])a.box('gateWood',x,3.9+dy,face-.024,.77,.048,.07);
    for(const dx of [-.37,.37])a.box('gateWood',x+dx,3.9,face-.024,.048,.27,.07);
    for(const side of [-1,1]){
      const angle=side>0?0:Math.PI;
      for(const dy of [-.038,.042])a.add(curl,'earth',[x+side*.227,3.90+dy,face-.058],[.236,.12,.15],angle,true);
      for(const dy of [-.060,.060]){
        a.box('gateWood',x+side*.048,3.90+dy,face-.056,.115,.026,.045,0,true);
        a.box('gateWood',x+side*.092,3.90+dy*.51,face-.055,.028,.078,.044,0,true);
      }
    }
  }
  // Five lower compartments have different widths and subjects. Only the
  // distinguishable silhouettes are drawn, without attributing identities.
  let left=center-1.68;
  for(const [bay,width] of [.73,.51,.88,.51,.73].entries()){
    const x=left+width/2,bottom=3.16+.053*(1-Math.abs(bay-2)/2),low=bottom+.037;
    left+=width;
    for(const dx of [-width/2,width/2])a.box('gateWood',x+dx,(3.59+bottom)/2,face-.035,.049,3.65-bottom,.10);
    a.box('gateWood',x,bottom,face-.035,width,.057,.12);
    if(bay===2){
      for(const [j,dy] of [[-1,-.01],[0,.025],[1,.007]]){
        const u=x+j*.225;
        a.add(figures,j===0?'wood':'earth',[u,low,face-.11],[.21,.34+dy,.47],j===1?Math.PI:0,true);
        a.add(head,'earth',[u,low+.305+dy,face-.119],[.049,.054,.034],0,true);
      }
      a.add(head,'gateWood',[x,bottom-.042,face-.06],[.089,.058,.049],0,true);
      for(const side of [-1,1])a.add(curl,'earth',[x+side*.175,bottom-.023,face-.07],[.19,.09,.15],side>0?0:Math.PI,true);
    }else if(bay===1||bay===3){
      const side=bay===1?1:-1;
      a.add(creature,'earth',[x-side*.079,low,face-.09],[.29,.27,.54],side>0?0:Math.PI,true);
      a.add(vessel,'gateWood',[x+side*.118,low+.02,face-.10],[.156,.27,.11],0,true);
    }else{
      const side=bay===0?1:-1,u=x-side*.184;
      a.box('earth',u,low+.13,face-.09,.19,.24,.12,0,true);
      a.box('gateWood',u,low+.26,face-.09,.225,.045,.14,0,true);
      a.add(head,'earth',[u,low+.28,face-.10],[.074,.044,.055],0,true);
      a.add(vessel,'earth',[x+side*.115,low+.004,face-.096],[.236,.234,.14],0,true);
      a.add(curl,'gateWood',[x+side*.095,low+.266,face-.086],[.28,.18,.20],side>0?0:Math.PI,true);
    }
  }
  for(const side of [-1,1]){
    const x=center+side*1.60;
    for(let j=0;j<3;j++){
      const u=x+side*j*.043,y=3.06-j*.21,width=.30-j*.066;
      for(const dx of [-width/2,width/2])a.box('gateWood',u+dx,y,face-.045,.038,.24,.09,0,true);
      a.box('gateWood',u,y-.11,face-.045,width+.03,.04,.09,0,true);
    }
    a.add(vessel,'earth',[x,2.80,face-.088],[.20,.28,.12],0,true);
    a.add(curl,'gateWood',[x,3.095,face-.082],[.20,.17,.14],side>0?0:Math.PI,true);
  }
  for(const geometry of [curl,vessel,head,figures,creature])geometry.dispose();
  a.plaque('中國票號博物館',center-1.9,1.99,front-.32,.33,2.37,Math.PI);
}

function bankProtectionMarker(a,x,front){
  const z=front-.36;
  a.box('stone',x,.45,z,2.65,.18,.64);
  a.box('stone',x,.74,z,2.34,.46,.50);
  a.box('stone',x,1.02,z,2.68,.15,.66);
  a.plaque('日昇昌舊址',x,1.76,z-.105,2.15,1.28,Math.PI,'stone');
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
  bankStreetSteps(a,center,front,width+.30);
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
    if(bay===2){bankCarvedEntrance(a,center,front);continue;}
    a.box('wood',x,4.23,front,3.54,2.1,.22);
    for(let i=-1;i<=1;i++) {
      const xx=x+i*1.13;
      a.box('plaster',xx,3.71,front-.14,1.03,.74,.06);
      // Individual still-life panels below the fretwork alternate vessels and floral sprays.
      const variant=(i+1+bay)%3;
      a.column(xx,3.45,front-.20,variant===1?.16:.25,variant===2?.13:.09,variant===1?'red':'paint',true);
      const bend=variant===2?-.14:.13;
      a.beam([xx,3.59,front-.21],[xx+bend,3.92,front-.21],.028,'wood',true);
      a.box('leaves',xx+bend,3.81,front-.22,.13,.06,.035,0,true);
      if(variant===1)a.box('red',xx+bend,3.92,front-.22,.095,.082,.03,0,true);
    }
    // A wide, geometric centre light is flanked by two pale picture
    // panels; the three painted panels beneath it have more uniform widths.
    for(const side of [-1,1]){
      a.box('plaster',x+side*1.26,4.73,front-.14,.70,.76,.06);
      a.beam([x+side*1.26-.11,4.54,front-.19],[x+side*1.26+.10,4.87,front-.19],.029,'earth');
    }
    a.box('ivory',x,4.73,front-.14,1.57,.74,.06);
    for(const dx of [-.76,-.49,-.23,.23,.49,.76])a.box('dark',x+dx,4.73,front-.19,.048,.75,.045,0,true);
    for(const dx of [-.60,0,.60])for(const dy of [-.20,.20])a.box('dark',x+dx,4.73+dy,front-.19,.36,.048,.046,0,true);
    if(Math.abs(bay-2)===2){
      // The end bays have removable dark plank shutters.
      a.box('wood',x,1.65,front,3.51,2.60,.27);
      for(let i=-3;i<=3;i++)a.box('dark',x+i*.46,1.65,front-.15,.024,2.60,.025,0,true);
    }
    if(Math.abs(bay-2)===1){
      // A broad dark plank leaf partly covers each side opening. Its
      // lattice sits behind the street plane and above a short masonry sill.
      a.box('wood',x+.78,1.64,front+.06,1.77,2.52,.25);
      const aperture=x-.92;
      a.box('brick',aperture,.57,front+.66,1.65,.42,.46);
      for(let j=0;j<5;j++){
        const xx=aperture+(j-2)*.298;
        a.box('dark',xx,1.89,front+.65,.045,2.18,.10,0,true);
        for(const yy of [1.27,2.27]){
          a.beam([xx-.14,yy+.16,front+.64],[xx+.14,yy-.16,front+.64],.036,'dark');
          a.beam([xx+.14,yy+.16,front+.64],[xx-.14,yy-.16,front+.64],.036,'dark');
        }
      }
      for(const y of [.81,1.58,2.59,2.98])a.box('wood',aperture,y,front+.65,1.62,.06,.10,0,true);
    }
  }
  for(let i=0;i<=30;i++)a.box('wood',center-9.6+i*.64,eaveLevel((i-15)/16)-.12,-31.95,.15,.17,1.24,0,true);
  a.plaque('日昇昌記',center,4.71,front-.24,3.53,.96,Math.PI);
  for(const offset of [-5.7,-1.9,1.9,5.7])bankPalaceLantern(a,center+offset,4.30,front-.61,true);
  bankProtectionMarker(a,center-7.60,front);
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
