import * as T from 'three';
import {createArchitecture} from './architecture.js';
import {landmarkRecords} from './data.js';
import {mapData} from '../map-data.js';

const bellTowerRecord=landmarkRecords.find(r=>r.id==='tower');
export const marketTowerBuilding=mapData.buildings.find(([name,,ring])=>name==='市楼'&&
  ring.some(([x,z])=>Math.hypot(x-bellTowerRecord.position[0],z-bellTowerRecord.position[1])<10));
const bellTowerPier={radius:.84,spring:1.52,length:4.25,thickness:1.64,inside:2.14};
const bellTowerC=Math.cos(bellTowerRecord.rotation),bellTowerS=Math.sin(bellTowerRecord.rotation);
export function marketTowerMasonryBlocks(x,y,z){
  const dx=x-bellTowerRecord.position[0],dz=z-bellTowerRecord.position[1];
  if(Math.abs(dx)>7||Math.abs(dz)>7||y<0)return false;
  const localX=dx*bellTowerC-dz*bellTowerS,localZ=dx*bellTowerS+dz*bellTowerC;
  const u=Math.abs(localX),v=Math.abs(localZ);
  const {radius,spring,length,thickness,inside}=bellTowerPier;
  if(y>=4.80)return u<4.4&&v<4.89&&y<=6.54;
  if(u>=inside&&u<=inside+thickness&&v<=length&&y<=3.84){
    return v>=radius||y>=spring+Math.sqrt(radius**2-v*v);
  }
  if(Math.abs(localX+3.39)<.56&&Math.abs(localZ-4.95)<.20&&y<=1.21)return true;
  // Freestanding posts and screens occupy both street elevations. The main
  // opening and the two transverse archways remain separate public passages.
  if(Math.abs(v-4.7)<.28){
    if([2.30,3.94].some(c=>Math.abs(u-c)<(y<.34?.275:.205)))return true;
    if(u>=2.575&&u<=3.865&&y<=2.11)return true;
    if(u<=4.325&&y>4.42)return true;
  }
  return false;
}

// South and north photographs show two shallow apron roofs, an open balcony,
// and one steep gabled crown. The street passes between the masonry piers.
export function createPingyaoBellTower(materials) {
  const a=createArchitecture(materials);

  function masonryPier(side) {
    const {radius,spring,length,thickness,inside}=bellTowerPier;
    const section=new T.Shape();
    section.moveTo(-length,0);
    section.lineTo(-radius,0);
    section.absarc(0,spring,radius,Math.PI,0,true);
    section.lineTo(radius,0);
    section.lineTo(length,0);
    section.lineTo(length,3.84);
    section.lineTo(-length,3.84);
    section.closePath();
    const pier=new T.ExtrudeGeometry(section,{depth:thickness,bevelEnabled:false,curveSegments:12});
    a.add(pier,'brick',[side*inside,0,0],[1,1,1],side*Math.PI/2);
    pier.dispose();
    for(const x of [side*inside,side*(inside+thickness)]) {
      for(const z of [-radius,radius])a.box('stone',x,spring/2,z,.12,spring,.16);
      for(let i=0;i<13;i++) {
        const angle=i*Math.PI/13,next=(i+1)*Math.PI/13;
        a.beam([x,spring+radius*Math.sin(angle),radius*Math.cos(angle)],
          [x,spring+radius*Math.sin(next),radius*Math.cos(next)],.17,'stone');
      }
    }
  }

  // A skirt meets the floor above at a flat curb. Only the uppermost roof
  // continues above that curb into a pair of steep slopes and two gables.
  function glazedRoof(y,width,depth,curbWidth,curbDepth,rise,crownRise=0) {
    const halfW=width/2,halfD=depth/2,cw=curbWidth/2,cd=curbDepth/2;
    const positions={towerJade:[],towerAmber:[],gateWood:[]};
    function quad(mat,p,q,r,s) {positions[mat].push(...p,...q,...r,...p,...r,...s);}
    for(const front of [true,false])for(const sign of [-1,1]) {
      function point(u,t) {
        const w=halfW+(cw-halfW)*t,d=halfD+(cd-halfD)*t;
        const lift=.56*Math.abs(u)**6*(1-t)**2;
        const height=y+rise*(.42*t+.58*t*t)+lift;
        return front?[u*w,height,sign*d]:[sign*w,height,u*d];
      }
      const count=Math.round((front?width:depth)/.235);
      for(let i=0;i<count;i++) {
        const u=i*2/count-1,next=(i+1)*2/count-1;
        for(let j=0;j<4;j++){
          const mat=(Math.floor(i/2)+j*2)%5<2?'towerAmber':'towerJade';
          quad(mat,point(u,j/4),point(next,j/4),point(next,(j+1)/4),point(u,(j+1)/4));
        }
        const lip=point(u,0),end=point(next,0);
        a.beam(lip,end,.15,'towerAmber',true);
        for(let j=0;j<4;j++){
          const mat=(i+j)%4===0?'towerAmber':'towerJade';
          a.beam(point(u,j/4),point(u,(j+1)/4),.065,mat,true);
        }
        // The regularly spaced dark rafter tails are visible from street level.
        const under=p=>[p[0],p[1]-.11,p[2]];
        for(let j=0;j<4;j++){
          const p=under(point(u,j/4)),q=under(point(next,j/4)),r=under(point(next,(j+1)/4)),s=under(point(u,(j+1)/4));
          if((front?1:-1)*sign>0)quad('gateWood',p,s,r,q);
          else quad('gateWood',p,q,r,s);
        }
        a.beam(under(lip),under(point(u,.74)),.135,'gateWood',true);
        quad('gateWood',lip,end,under(end),under(lip));
      }
      a.beam(point(-1,1),point(1,1),.16,'towerJade',false);
      if(front)for(const u of [-1,1]) {
        for(let j=0;j<4;j++)a.beam(point(u,j/4),point(u,(j+1)/4),.18,'towerJade',false);
        const tip=point(u,0);
        a.beam(tip,[tip[0]+u*.20,tip[1]+.25,tip[2]+sign*.20],.14,'towerAmber');
      }
    }
    if(crownRise) {
      const ridgeY=y+rise+crownRise;
      for(const side of [-1,1]) {
        const at=(x,t)=>[x,y+rise+crownRise*t,side*cd*(1-t)];
        quad('towerAmber',at(-cw,0),at(cw,0),at(cw,1),at(-cw,1));
        for(let j=0;j<=24;j++){
          const x=cw*(j/12-1);
          a.beam(at(x,0),at(x,1),.09,j%4===0?'towerJade':'towerAmber',true);
        }
        for(const x of [-cw,cw])a.beam(at(x,0),at(x,1),.18,'towerJade',false);
        positions.gateWood.push(side*cw,y+rise,side*cd,side*cw,y+rise,-side*cd,side*cw,ridgeY,0);
      }
      a.box('towerJade',0,ridgeY+.12,0,curbWidth+.30,.34,.29);
      a.box('towerAmber',0,ridgeY+.32,0,curbWidth+.34,.09,.31);
      for(const sign of [-1,1]) {
        const x=sign*cw;
        a.beam([x, ridgeY+.2,0],[x+sign*.23,ridgeY+.74,0],.28,'towerJade',false);
        a.beam([x+sign*.23,ridgeY+.74,0],[x+sign*.11,ridgeY+.91,0],.20,'towerAmber',false);
      }
    }
    for(const [mat,vertices] of Object.entries(positions)) {
      const mesh=new T.BufferGeometry();
      mesh.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      mesh.computeVertexNormals();
      a.add(mesh,mat);
      mesh.dispose();
    }
  }

  // Cantilevered brackets carry the balcony as well as the two upper eaves.
  function brackets(y,w,d) {
    for(const front of [true,false])for(const side of [-1,1])for(let i=0;i<5;i++) {
      const along=(i/2-1)*(front?w:d)*.45,edge=(front?d:w)/2;
      for(let tier=0;tier<3;tier++) {
        const out=edge+.13*tier,length=.44+tier*.22,reach=.43+tier*.21;
        const x=front?along:side*out,z=front?side*out:along;
        a.box('gateWood',x,y+tier*.20,z,front?length:reach,.17,front?reach:length,0,true);
        a.box('paint',x,y+.10+tier*.20,z,front?.18:reach+.1,.08,front?reach+.1:.18,0,true);
      }
    }
  }

  for(const side of [-1,1])masonryPier(side);
  // On the south face the photograph resolves two shallow stone approaches
  // outside the timber screens and a taller inset block to the west.
  for(const side of [-1,1]){
    for(let step=0;step<3;step++){
      const h=.13*(step+1),z=5.72-step*.30;
      a.box('stone',side*3.16,h/2,z,1.93,h,.32);
      a.box('stone',side*3.16,h-.022,z+.143,1.96,.045,.065);
    }
    a.box('stone',side*3.18,.23,4.98,1.94,.46,.63);
  }
  a.box('stone',-3.39,.77,4.95,1.11,.67,.34);
  a.box('stone',-3.39,.51,4.95,1.27,.14,.43);
  a.box('stone',-3.39,1.15,4.95,1.21,.11,.41);
  for(const z of [-4.7,4.7]) {
    for(const x of [-3.94,-2.30,2.30,3.94]) {
      a.box('stone',x,.17,z,.55,.34,.56);
      a.column(x,.29,z,4.57,.205,'gateWood');
    }
    a.box('gateWood',0,4.65,z,8.65,.45,.52);
    const face=z+Math.sign(z)*.28;
    a.box('paint',0,4.65,face,8.4,.27,.045,0,true);
    for(let k=-7;k<=7;k++){
      const x=k*.52;
      a.beam([x-.19,4.65,face],[x,4.73,face+Math.sign(z)*.035],.045,'ivory');
      a.beam([x,4.73,face+Math.sign(z)*.035],[x+.19,4.65,face],.045,'ivory');
    }
    for(const side of [-1,1]) {
      // Corner braces frame a rectangular opening through South Street.
      a.beam([side*2.32,3.81,z],[side*1.13,4.5,z],.26,'gateWood',false);
      a.box('stone',side*3.22,.30,z,1.27,.6,.32);
      for(let j=-2;j<=2;j++)a.box('gateWood',side*3.22+.21*j,1.43,z,.064,1.72,.08,0,true);
      for(const h of [.73,2.05])a.box('gateWood',side*3.22,h,z,1.26,.11,.11);
    }
  }
  a.box('gateWood',0,4.96,0,8.8,.32,9.78);
  glazedRoof(5.16,11.9,12.0,8.0,8.6,1.24);
  a.box('gateWood',0,6.90,0,7.55,1.20,8.05);
  brackets(7.07,7.65,8.16);
  a.box('gateWood',0,7.89,0,8.85,.46,9.26);
  a.box('stone',0,8.16,0,8.92,.14,9.31);

  // The freestanding gallery columns sit forward of the latticed enclosure.
  for(const front of [true,false])for(const side of [-1,1]) {
    const span=front?7.86:8.42,edge=front?4.25:4.02;
    for(let i=0;i<4;i++) {
      const along=-span/2+i*span/3;
      if(front||i===1||i===2)a.column(front?along:side*edge,8.22,front?side*edge:along,2.84,.14,'gateWood');
    }
    const place=(mat,u,y,v,w,h,d,fine=false)=>
      a.box(mat,front?u:side*v,y,front?side*v:u,front?w:d,h,front?d:w,0,fine);
    place('gateWood',0,8.49,edge,span,.47,.12);
    for(const y of [8.82,9.02])place('gateWood',0,y,edge,span,.085,.12);
    for(let i=0;i<=24;i++)place('gateWood',(i/24-.5)*span,8.79,edge,.055,.43,.09,true);
    const back=edge-.80;
    place('gateWood',0,9.65,back,span-1.29,2.87,.19);
    for(let bay=-1;bay<=1;bay++)for(const leaf of [-1,1]) {
      const u=bay*1.93+leaf*.42;
      place('ivory',u,9.88,back+.115,.73,1.02,.035);
      // Diagonal fretwork clipped to the rectangular glazing.
      for(const slope of [-1,1])for(let j=-4;j<=4;j++) {
        const intercept=j*.21,lo=Math.max(-.365,-.51-intercept),hi=Math.min(.365,.51-intercept);
        if(hi<=lo)continue;
        const end=t=>front?[u+slope*t,9.88+t+intercept,side*(back+.15)]:[side*(back+.15),9.88+t+intercept,u+slope*t];
        a.beam(end(lo),end(hi),.047,'dark');
      }
    }
  }
  a.box('gateWood',0,10.97,0,8.42,.34,8.87);
  glazedRoof(11.06,10.66,11.08,7.12,7.45,1.10);
  a.box('gateWood',0,13.03,0,6.61,2.01,7.02);
  brackets(12.44,7.05,7.38);
  glazedRoof(13.18,10.17,9.96,5.08,4.85,.72,3.01);

  // Stepped ceramic finial and its narrow neck reach the documented 18.5 m.
  const profile=[[.36,17.23],[.36,17.39],[.22,17.45],[.24,17.58],[.16,17.70],[.10,17.79],
    [.18,17.87],[.20,18.01],[.10,18.12],[.14,18.20],[.10,18.31],[.025,18.50]];
  const finial=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),12);
  a.add(finial,'towerAmber');
  finial.dispose();
  const root=a.finish();
  root.traverse(child=>{if(child.isMesh)child.userData.hasDetailedCollider=true;});
  return root;
}
