import * as T from 'three';
import {createArchitecture} from './architecture.js';
import {createRoadClearance,clearanceRect} from '../road-clearance.js';
import {citySurfaceRoads} from '../city-extension.js';
import {heritageWorld} from './data.js';
import {pointInRing} from '../geography.js';
import {addChenghuangMountainGate,addChenghuangGateStairs,addChenghuangPaifangPaint,chenghuangEntryAxis,chenghuangPaifangZ} from './ChenghuangMountainGate.js';

// A continuous masonry vault, open at both ends. Its depth and curved soffit
// remain visible when the player walks underneath the theatre or into a cave.
function templeVault(a,x,z,width,depth,height,radius,spring){
 const face=new T.Shape();
 face.moveTo(-width/2,0);face.lineTo(-radius,0);face.lineTo(-radius,spring);
 face.absarc(0,spring,radius,Math.PI,0,true);
 face.lineTo(radius,0);face.lineTo(width/2,0);face.lineTo(width/2,height);
 face.lineTo(-width/2,height);face.closePath();
 const g=new T.ExtrudeGeometry(face,{depth,bevelEnabled:false,curveSegments:12});
 a.add(g,'brick',[x,.09,z-depth/2]);g.dispose();
 for(let i=0;i<15;i++){
   const arcPoint=t=>[x+(radius+.12)*Math.cos(t),spring+.09+(radius+.12)*Math.sin(t),z+depth/2+.035];
   a.beam(arcPoint(i*Math.PI/15),arcPoint((i+1)*Math.PI/15),.22,'stone');
 }
}

function templePaifang(a,x,z,spans,heights,roofMaterial,wood,label){
 const width=spans.reduce((n,span)=>n+span,0),centre=Math.floor(spans.length/2);
 let left=-width/2;
 for(let i=0;i<=spans.length;i++){
   const h=Math.max(heights[i-1]??0,heights[i]??0),post=x+left;
   a.box('stone',post,.22,z,.84,.44,.95);
   a.column(post,.44,z,h-.44,.29,wood);
   for(const side of [-1,1]){
     a.box('stone',post,.19,z+side*1.4,.68,.38,.72);
     a.beam([post,.35,z+side*1.4],[post,h*.64,z],.29,wood,false);
   }
   if(i===spans.length)break;
   const bay=spans[i],mid=post+bay/2,eave=heights[i];
   a.box(wood,mid,eave-.85,z,bay,.82,.5);
   a.box(wood,mid,eave-.14,z,bay+1.2,.25,.72);
   for(const fraction of [-.45,-.23,0,.23,.45]){
     const xx=mid+fraction*bay;
     for(let tier=0;tier<3;tier++){
       a.box(wood,xx,eave-.43+tier*.17,z,.42+tier*.25,.16,.68+tier*.28,0,true);
       for(const side of [-1,1])a.beam([xx,eave-.55+tier*.16,z+side*.26],[xx+side*.39,eave-.31+tier*.16,z+side*(.36+.13*tier)],.11,wood);
     }
   }
   a.roof(mid,eave+.08,z,bay+2.1,i===centre?4.3:3.2,i===centre?1.85:1.2,{mat:roofMaterial});
   if(i===centre)a.plaque(label,mid,eave-.88,z+.33,bay*.78,1.13);
   left+=bay;
 }
}

function chenghuangCompound(a,w,d){
 const half=d/2,entryX=chenghuangEntryAxis,front=chenghuangPaifangZ,stage=30;
 // Low street wings flank a freestanding timber arch with three roof ridges.
 a.courtyard(w-5,d-5,w-5.02,0,5);
 a.groundPolygon([[-1.22,65.8],[24.5,65.8],[27,82.5],[-1.29,82.5]],'paving',.111);
 templePaifang(a,entryX,front,[4.1,6.6,4.1],[5.55,8.35,5.55],'gateTile','gateWood','城隍廟');
 addChenghuangPaifangPaint(a);
 for(let i=0;i<3;i++)a.box('stone',entryX,.115+(3-i)*.046,front+1.95+i*.36,15.86,(3-i)*.092,.37);
 a.box('stone',entryX,.253,front,15.78,.276,3.55);
 for(const side of [-1,1]){
   const x=entryX+side*10.92,z=front-.24,yaw=-side*.18;
   a.box('stone',x,.47,z,7.15,.92,.8,yaw);
   a.box('red',x,2.35,z,7.15,2.88,.67,yaw);
   a.box('brick',x,3.87,z,7.25,.18,.83,yaw);
   a.roof(x,3.96,z,7.45,1.1,.56,{hip:false,mat:'gateTile',yaw});
   // Circular brick medallion framed in the angled screen, as on the street.
   const faceX=x+Math.sin(yaw)*.355,faceZ=z+Math.cos(yaw)*.355;
   const medallion=new T.CylinderGeometry(.81,.81,.16,24);
   medallion.rotateX(Math.PI/2);a.add(medallion,'stone',[faceX,2.35,faceZ],[1,1,1],yaw,true);medallion.dispose();
   const ring=new T.TorusGeometry(.68,.065,5,24);
   a.add(ring,'brick',[faceX+Math.sin(yaw)*.1,2.35,faceZ+Math.cos(yaw)*.1],[1,1,1],yaw,true);ring.dispose();
   // Paired fish relief on the roundel; retain a shallow profile in raking light.
   for(const facing of [-1,1]){
     const fish=new T.Shape();
     fish.moveTo(.05,.43);fish.bezierCurveTo(-.26,.29,-.29,-.02,-.06,-.21);
     fish.lineTo(-.14,-.41);fish.lineTo(.08,-.32);fish.lineTo(.17,-.4);
     fish.lineTo(.1,-.18);fish.bezierCurveTo(.28,.06,.24,.29,.05,.43);
     const relief=new T.ExtrudeGeometry(fish,{depth:.055,bevelEnabled:false,curveSegments:6});
     relief.scale(.76,1,1);relief.rotateZ(facing*.33);
     a.add(relief,'brick',[faceX+facing*.22*Math.cos(yaw)+.14*Math.sin(yaw),2.35,faceZ-facing*.22*Math.sin(yaw)+.14*Math.cos(yaw)],[1,1,1],yaw,true);relief.dispose();
   }
 }
 addChenghuangMountainGate(a);
 // The performance face looks north into the court. Its central passage runs
 // beneath the stage deck, between the bell/drum towers on the two sides.
 templeVault(a,0,stage,16,8.4,3.65,1.63,1.42);
 const platform=3.78,eaves=7.36;
 a.box('stone',0,platform-.12,stage,16.75,.25,8.8);
 for(const dz of [-4.08,4.08])for(const x of [-7.9,-2.65,2.65,7.9]){
   a.column(x,platform,stage+dz,eaves-platform,.25,'gateWood');
   a.box('stone',x,platform+.23,stage+dz,.72,.46,.72);
   for(let tier=0;tier<3;tier++)a.box('paint',x,eaves-.58+tier*.18,stage+dz,.47+tier*.46,.17,.58+tier*.33,0,true);
 }
 // The lower roof slopes up to the walls of the upper storey on all four
 // sides. A complete hip roof here would pierce the upper windows and ridge.
 const stripPositions=[];
 for(let edge=0;edge<4;edge++){
   const ringPoint=(corner,rise)=>{
     const sx=[-1,1,1,-1][corner%4],sz=[-1,-1,1,1][corner%4];
     const scale=rise*rise*.45+rise*.55;
     return [sx*(9.3-2.85*rise),eaves+1.32*scale,stage+sz*(5.8-2.53*rise)];
   };
   for(let k=0;k<4;k++){
     const p1=ringPoint(edge,k/4),p2=ringPoint(edge+1,k/4),p3=ringPoint(edge+1,(k+1)/4),p4=ringPoint(edge,(k+1)/4);
     stripPositions.push(...p1,...p4,...p2,...p2,...p4,...p3);
   }
 }
 const skirt=new T.BufferGeometry();
 skirt.setAttribute('position',new T.Float32BufferAttribute(stripPositions,3));skirt.computeVertexNormals();a.add(skirt,'gateTile');skirt.dispose();
 for(const s of [-1,1]){
   a.box('gateWood',0,eaves-.16,stage+s*4.1,16.5,.38,.39);
   a.box('paint',0,eaves-.17,stage+s*4.32,16.3,.19,.06,0,true);
   a.box('green',0,eaves,stage+s*5.78,18.65,.13,.16);
 }
 a.box('gateWood',0,8.96,stage,12.8,.85,6.48);
 for(let x=-5.7;x<6;x+=1.27)a.box('paint',x,8.97,stage-3.27,.86,.45,.09,0,true);
 a.roof(0,9.39,stage,15.8,8.65,2.45,{mat:'gateTile'});
 a.box('red',0,5.51,stage+2.75,14.8,3.45,.27);
 for(let panel=-3;panel<=3;panel++){
   const x=panel*1.59;
   a.box('wood',x,5.22,stage+2.54,1.44,2.67,.15);
   a.box('gateWood',x,4.50,stage+2.42,1.13,.82,.08,0,true);
   a.box('paint',x,5.79,stage+2.44,1.20,1.22,.07);
   for(let l=-1;l<=1;l++)a.box('gateWood',x+l*.3,5.79,stage+2.37,.05,1.16,.06,0,true);
   for(const yy of [5.56,5.95])a.box('gateWood',x,yy,stage+2.37,1.21,.05,.06,0,true);
 }
 a.plaque('敢入',0,3.85,stage+4.47,2.4,.85);
 for(const s of [-1,1]){
   a.rail(s*2.3,stage-4.62,s*7.3,stage-4.62,3.86,'wood');
   const x=s*15.5;
   templeVault(a,x,stage,5.7,5.2,4.05,1.08,1.45);
   a.hall({x,z:stage,w:4,d:3.9,h:2.55,base:4.2,bays:1,open:true,hip:true,mat:'gateTile'});
   if(s<0){
     const bell=new T.LatheGeometry([[.61,0],[.72,.12],[.54,.26],[.48,1.13],[.34,1.38],[.12,1.48]].map(p=>new T.Vector2(...p)),12);
     a.add(bell,'bronze',[x,4.72,stage]);bell.dispose();
   }else{
     const drum=new T.CylinderGeometry(.65,.65,1.12,14);drum.rotateX(Math.PI/2);
     a.add(drum,'wood',[x,5.43,stage]);drum.dispose();
   }
 }
 // Broad, open offering hall and its projecting porch share a raised terrace.
 a.hall({z:-5,w:19.8,d:8,h:4.7,base:1.02,bays:5,open:true,through:true,painted:true,mat:'gateTile'});
 a.roof(0,5.48,1.1,6.2,7.8,2.23,{mat:'gateTile',yaw:Math.PI/2});
 for(const s of [-1,1]){
   a.column(s*3.05,1.02,3.15,4.43,.22,'gateWood');
   a.box('stone',s*5.75,.5,2.18,3.95,.98,4.5);
   a.rail(s*3.9,4.3,s*7.55,4.3,1.04,'stone');
   a.lamp(s*6.5,4.75,-.65,.82);
 }
 a.hall({z:-18,w:22.8,d:10.5,h:5.7,bays:5,through:true,painted:true,mat:'gold'});
 a.plaque('城隍殿',0,5.15,-12.27,3.8,1.02);
 // Green trim frames the contrasting glazed field of the main roof.
 for(const s of [-1,1])a.box('green',0,6.38,-18+s*6.15,24.8,.19,.42);
 const rear=-half+12;
 for(const x of [-6.8,0,6.8])templeVault(a,x,rear,6.8,7.5,4.85,1.43,1.58);
 a.hall({z:rear,w:19.6,d:7.9,h:3.5,base:5.05,bays:5});
 a.plaque('寢殿',0,7.88,rear+4.15,3.4,.9);
 for(const s of [-1,1]){
   a.rail(s*1.8,rear+4.04,s*9.7,rear+4.04,5.05);
   for(const z of [8,-37])a.hall({x:s*(w/2-7.3),z,w:17.7,d:5.7,h:3.55,bays:5,yaw:-s*Math.PI/2});
   a.tree(s*7.7,40,6.35,1.8);a.tree(s*11.8,14,5.8,1.55);
 }
 a.path(0,0,3.2,d-5);a.burner(-4.5,9,.12);
}

function qingxuStreetGate(a,w,z){
 // Normalized to the existing surveyed parcel opening. Ratios come from
 // the nearly frontal June 2025 image; the 2013 oblique view shows depth.
 const post=2.73,wallZ=z-.20,top=7.43;
 a.box('stone',0,.10,z+.20,6.35,.20,1.64);
 for(const side of [-1,1]){
   const wallWidth=(w-5)/2-2.89,x=side*(2.89+wallWidth/2);
   a.box('qingxuPlaster',x,2.03,wallZ+.23,wallWidth,3.88,.26);
   a.box('red',x,.23,wallZ+.26,wallWidth,.27,.25);
   a.box('brick',x,4.03,wallZ+.24,wallWidth,.17,.35);
   a.box('red',x,3.88,wallZ+.32,wallWidth,.14,.33);
   // The dark open leaves are seen on edge as deep reveals in the older
   // oblique photograph. Their positions and the passage match the newer view.
   a.box('wood',side*1.78,2.12,z-.08,1.49,3.90,.26);
   a.box('dark',side*1.05,2.12,z+.060,.058,3.90,.048,0,true);
   a.box('gateWood',side*post,3.02,z,.38,5.70,.42);
   for(const fore of [-1,1]){
     a.beam([side*post,.16,z+fore*1.22],[side*post,5.81,z+fore*.10],.225,'gateWood',false);
   }
   const base=side*(post-.14);
   a.box('stone',base,1.06,z+.26,.38,1.76,.48);
   a.box('stone',base,1.98,z+.26,.32,.15,.41);
   a.box('earth',base,.84,z+.53,.15,.14,.08,0,true);
 }
 // Three cloud-shaped spacers leave the slot under the principal board
 // open. The two end pieces finish at the posts, as in both photographs.
 const cloud=new T.Shape();
 cloud.moveTo(-.50,.03);cloud.quadraticCurveTo(-.49,.19,-.30,.19);
 cloud.quadraticCurveTo(-.26,.39,-.08,.27);cloud.quadraticCurveTo(.04,.39,.21,.28);
 cloud.quadraticCurveTo(.43,.32,.46,.16);cloud.quadraticCurveTo(.60,.10,.43,-.03);
 cloud.quadraticCurveTo(.30,-.16,.17,-.08);cloud.lineTo(.11,-.20);
 cloud.lineTo(-.09,-.20);cloud.lineTo(-.19,-.09);cloud.quadraticCurveTo(-.43,-.17,-.50,.03);
 const carving=new T.ExtrudeGeometry(cloud,{depth:.10,bevelEnabled:false,curveSegments:5});
 for(const face of [-1,1]){
   for(const [x,scale] of [[-2.16,.53],[-1.06,.70],[0,.76],[1.06,.70],[2.16,.53]]){
     a.add(carving,'gateWood',[x,4.35,z+face*.13],[scale,.53,1],face>0?0:Math.PI,true);
     a.beam([x-.10,4.34,z+face*.244],[x+.07,4.39,z+face*.244],.028,'earth');
   }
 }
 carving.dispose();
 a.box('wood',0,4.095,z,5.53,.15,.38);
 a.box('wood',0,4.595,z,5.55,.14,.43);
 a.box('gateWood',0,5.19,z,5.46,1.13,.33);
 a.box('wood',0,5.91,z,5.97,.35,.48);
 for(const side of [-1,1]){
   for(const wall of [-1,1]){
     a.box('gatePaint',side*2.02,5.20,z+wall*.19,.55,.86,.055);
     for(const dy of [-.21,.03,.29])a.box('gateWood',side*2.02,5.20+dy,z+wall*.225,.51,.019,.023,0,true);
   }
 }
 a.plaque('清虛仙跡',0,5.20,z+.257,3.17,.89);
 a.plaque('古陶勝境',0,5.20,z-.257,3.17,.89,Math.PI);
 // Each stack carries the overhanging eaves in both directions. The
 // raised ends on these short arms leave daylight between adjacent stacks.
 const arm=new T.Shape();
 arm.moveTo(-.50,.78);arm.lineTo(-.50,1);arm.lineTo(.50,1);arm.lineTo(.50,.78);
 arm.lineTo(.42,.76);arm.quadraticCurveTo(.38,.31,.22,.35);
 arm.lineTo(.12,.35);arm.lineTo(.10,0);arm.lineTo(-.10,0);arm.lineTo(-.12,.35);
 arm.lineTo(-.22,.35);arm.quadraticCurveTo(-.38,.31,-.42,.76);arm.closePath();
 const bracket=new T.ExtrudeGeometry(arm,{depth:1,bevelEnabled:false,curveSegments:4});bracket.translate(0,0,-.5);
 for(const column of [-2,-1,0,1,2]){
   const x=column*1.36;
   a.box('wood',x,6.11,z,.40,.24,.50);
   for(let level=0;level<5;level++){
     const y=6.17+level*.245,reach=.34+level*.28,span=.82+level*.21;
     a.add(bracket,'wood',[x,y,z],[reach*2+.19,.31,.22],Math.PI/2);
     for(const side of [-1,1]){
       a.add(bracket,'gateWood',[x,y+.055,z+side*reach],[span,.285,.20]);
       a.box('wood',x,y+.325,z+side*reach,.26,.095,.27,0,true);
     }
   }
 }
 bracket.dispose();
 for(const side of [-1,1])a.box('wood',0,top-.13,z+side*1.68,8.52,.24,.29);
 const roofW=10.12,roofD=3.94,rise=1.32;
 a.roof(0,top,z,roofW,roofD,rise,{mat:'tile'});
 // Projecting round rafter ends below the eave line, visible looking up.
 for(const s of [-1,1])for(let i=-24;i<=24;i++){
   const u=i/24,x=u*4.86,eave=top+.24*Math.abs(u)**8;
   a.beam([x,eave-.17,z+s*1.56],[x,eave-.09,z+s*1.99],.106,'gateWood');
 }
 a.box('stone',0,top+rise+.18,z,6.48,.32,.34);
 const points=[[-.19,-.20],[-.24,.02],[-.12,.21]];
 for(let i=0;i<=19;i++){
   const t=i/19,ang=.62*Math.PI+t*1.81*Math.PI,r=.31*(1-t*.86);
   points.push([.11+r*Math.cos(ang),.43+r*Math.sin(ang)]);
 }
 const scroll=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,y,0))),34,.07,7,false);
 for(const s of [-1,1]){
   a.add(scroll,'stone',[s*3.10,top+rise+.19,z],[1,.97,1],s>0?0:Math.PI);
   for(const fore of [-1,1])a.add(scroll,'tile',[s*4.50,top+.27,z+fore*1.60],[.48,.55,.65],s>0?0:Math.PI,true);
 }
 scroll.dispose();
 // A separate stone monument stands against the right wall on the street.
 const sx=8.32,sz=wallZ+.57;
 a.box('stone',sx,.20,sz,2.75,.26,.70);
 a.box('stone',sx,.62,sz,2.43,.60,.60);
 a.box('stone',sx,.99,sz,2.76,.18,.76);
 a.plaque('清虚观文保碑',sx,1.83,sz+.10,2.23,1.40,0,'stone');
}

function qingxuCompound(a,w,d){
 const half=d/2,front=half-2.48;
 a.courtyard(w-5,d-5,5.8);
 qingxuStreetGate(a,w,front+.37);
 a.hall({z:43,w:31,d:6,h:3.95,bays:5,through:true,wall:'red'});
 // Both dated photos show green glazed diamonds set into the grey rolls of
 // the roof just behind the wall. Follow the curved plane of this hall.
 const slope=(x,t)=>[x,4.62+1.74*(.5*t+.5*t*t)+.25*(Math.abs(x)/16.5)**8*(1-t)**3+.055,47-4*t];
 for(const side of [-1,1])for(let row=-3;row<=3;row++)for(let col=-6;col<=6;col++){
   const band=Math.abs(row)/3+Math.abs(col)/6;
   if(band>1.04||band<.75&&band>.36||(row+col)%2)continue;
   const x=side*8.3+col*.28,t=.46+row*.071;
   a.beam(slope(x,t-.034),slope(x,t+.034),.105,'gateTile');
 }
 a.hall({z:26,w:22,d:8.8,h:4.8,bays:5,hip:true,open:true,through:true,mat:'gateTile'});
 a.plaque('太平興國觀',0,4.85,30.68,4.4,.92);
 for(const s of [-1,1]){
   a.box('red',s*6.55,2.66,25.85,8.95,4.33,.48);
   a.box('brick',s*10.82,2.66,26,.4,4.33,8.7);
   a.rail(s*2.92,30.27,s*10.65,30.27,.52,'wood');
   a.tree(s*9.3,35.15,6.2,1.55);
   a.hall({x:s*(w/2-7.1),z:4,w:22.2,d:5.7,h:3.5,bays:7,yaw:-s*Math.PI/2});
   a.stele(s*7.2,8.1,1.95);
 }
 // One projecting porch, a three-bay offering hall and the five-bay main hall
 // step back in width. Their eaves almost meet across the narrow gap.
 const main=-18,offering=-5.6;
 a.hall({z:main,w:22.7,d:11.4,h:6.1,base:.65,bays:5,hip:true,through:true});
 a.plaque('三清殿',0,5.75,main+5.99,4,.9);
 a.hall({z:offering,w:15,d:9.2,h:4.72,base:.65,bays:3,open:true,through:true});
 a.roof(0,4.7,1.22,6.1,7.5,2.2,{mat:'tile',yaw:Math.PI/2});
 for(const s of [-1,1]){
   a.column(s*2.66,.12,3.35,4.45,.21,'stone');
   a.box('stone',s*2.66,.32,3.35,.65,.42,.65);
   a.box('wood',s*2.66,2.77,3.5,.28,3.16,.09,0,true);
   for(let tier=0;tier<4;tier++){
     a.box('gateWood',s*2.66,4.06+tier*.16,3.29,.46+tier*.29,.15,.57+tier*.22);
     a.box('paint',s*2.66,4.13+tier*.16,3.33,.24,.12,.66+tier*.22,0,true);
   }
   a.rail(s*3.55,1.1,s*6.85,1.1,.67,'wood');
   a.tree(s*9.1,-33.5,6.2,1.65);
 }
 a.box('wood',0,4.36,3.23,5.9,.42,.32);
 a.plaque('純陽宮',0,4.13,3.47,2.65,.75);
 // The courtyard photograph frames the porch between two upright cypresses,
 // with low clipped beds on either side of the stone approach.
 const cypress=new T.LatheGeometry([[.10,0],[.74,.09],[1,.28],[.89,.53],[.61,.74],[.29,.90],[.025,1]].map(p=>new T.Vector2(...p)),11);
 const shrub=new T.IcosahedronGeometry(1,1);
 for(const s of [-1,1]){
   const x=s*8.9,z=7.7;
   a.column(x,.10,z,1.5,.17,'gateWood');
   a.add(cypress,'evergreen',[x,.64,z],[1.03,6.65,1.06]);
   for(const [dx,dz,h] of [[.34,.18,3.93],[-.35,-.14,4.36]])
     a.add(cypress,'evergreen',[x+dx,1.07,z+dz],[.66,h,.63]);
   const bedX=s*6.15;
   a.box('stone',bedX,.20,7.75,4.55,.31,1.53);
   a.box('earth',bedX,.38,7.75,4.35,.08,1.34);
   for(let j=-3;j<=3;j++)a.add(shrub,'evergreen',[bedX+j*.56,.68,7.75+.07*Math.cos(j)],[.75,.44,.64]);
 }
 cypress.dispose();shrub.dispose();
 // The surviving Jade Emperor Pavilion base has three recessed vaulted rooms.
 const rear=-half+10;
 for(const x of [-6.15,0,6.15]){
   templeVault(a,x,rear,6.15,7.4,5.85,1.8,1.66);
   a.box('plaster',x,2.12,rear-3.54,4.1,4.08,.23);
   a.box('wood',x,1.70,rear-3.37,2.1,3.15,.18);
   for(const dx of [-.47,.47]){
     a.box('gateWood',x+dx,1.01,rear-3.23,.77,1.36,.08);
     a.box('dark',x+dx,2.34,rear-3.22,.77,.96,.08);
     for(const mullion of [-.21,0,.21])a.box('gateWood',x+dx+mullion,2.34,rear-3.15,.05,.94,.05,0,true);
   }
 }
 a.box('brick',0,5.99,rear,18.7,.2,7.8);
 a.path(0,0,3.2,d-5);a.burner(3.9,5.75,.14);
}

// Site boundaries follow traced imagery. Individual bays, roof heights and
// furniture are intentionally approximate; no people or replacement sculptures.
export function createHeritageTemple(materials,record){
 const a=createArchitecture(materials,{enclosedGables:true}),{w,d}=record.site;
 if(!record.site.outside){
   if(record.id==='chenghuang')chenghuangCompound(a,w,d);
   else qingxuCompound(a,w,d);
   const compound=a.finish();
   if(record.id==='chenghuang'){
    batchTempleColours(compound,materials,['gateWood','paint','earth']);
    addChenghuangGateStairs(compound,materials);
   }
   if(record.id==='qingxu')batchTempleColours(compound,materials,['gateWood','gatePaint','dark']);
   compound.userData.heritage.approximate=true;return compound;
 }
 // Plank soffits close the triangular strips between the last rafter and
 // the raised eave. Leave the rafter tails visible below the thin boarding.
 const shell={...a,hall(spec){
  a.hall(spec);
  const {x=0,z,w,d,h,base=.55,yaw=0}=spec;
  a.box('gateWood',x,base+h+.088,z,w+1.81,.09,d+1.8,yaw);
  for(const sign of [-1,1]){
   const dx=sign*(w/2+.62);
   a.box('gateWood',x+dx*Math.cos(yaw),base+h+.204,z-dx*Math.sin(yaw),.6,.21,d+1.86,yaw);
  }
 }};
 const features=record.id==='shuanglin'?shuanglinCompound(shell,w,d):zhenguoCompound(shell,w,d);
 const root=a.finish(),report=root.userData.heritage;
 report.approximate=true;report.templeFeatures=features;
 if(features.wanfo)report.halls.push(features.wanfo);
 batchTempleColours(root,materials);
 if(record.site.outside){
   const surround=createArchitecture(materials),roads=createRoadClearance(citySurfaceRoads);
   const toLocal=([x,z])=>{x-=record.position[0];z-=record.position[1];return [x*Math.cos(record.rotation)-z*Math.sin(record.rotation),x*Math.sin(record.rotation)+z*Math.cos(record.rotation)];};
   for(const zone of record.site.context){
     const ring=zone.ring.map(toLocal);surround.groundPolygon(ring,zone.kind,.04);
     const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
     if(zone.kind!=='grass')continue;
     for(let z=Math.min(...zs)+3;z<Math.max(...zs)-2;z+=9)for(let x=Math.min(...xs)+3;x<Math.max(...xs)-2;x+=9){
       const zz=z+Math.sin(x)*1.2,xx=x+Math.cos(z)*1.2;
       if(!pointInRing(xx,zz,ring))continue;
       const [wx,,wz]=heritageWorld(record,xx,0,zz);if(!roads.clear(clearanceRect(wx,wz,4.6,4.6)))continue;
       surround.tree(xx,zz,5.6+((Math.abs(xx+zz)*13)%3),1.7);
     }
   }
   const context=surround.finish();context.name='寺院周边绿化';context.userData.heritageContext=true;root.add(context);
   root.userData.heritage.surroundingTrees=context.userData.heritage.trees;
 }
 return root;
}

// Merge only opaque, untextured parts with identical lighting behaviour. The
// window groups, night-lit timber, foliage and glazed finishes stay separate.
// The manager owns the shared material and disposes it with its other colours.
function batchTempleColours(root,materials,colours=['stone','earth','red','plaster','courtBlue','bronze','dark','gateWood','ivory']){
 const palette=new Set(colours.map(k=>materials[k]));
 materials.templeColours??=new T.MeshStandardMaterial({vertexColors:true,roughness:materials.stone.roughness});
 for(const group of [root,root.userData.detail]){
  const parts=group.children.filter(m=>m.isMesh&&palette.has(m.material));
  if(parts.length<2)continue;
  const count=parts.reduce((n,m)=>n+m.geometry.attributes.position.count,0);
  const geo=new T.BufferGeometry(),colours=new Float32Array(count*3);
  for(const [key,size] of [['position',3],['normal',3],['uv',2]]){
   const buffer=new Float32Array(count*size);
   let offset=0;
   for(const part of parts){
    const src=part.geometry.attributes[key].array;
    buffer.set(src,offset);offset+=src.length;
   }
   geo.setAttribute(key,new T.BufferAttribute(buffer,size));
  }
  let i=0;
  for(const part of parts){
   const rgb=part.material.color;
   for(let j=0;j<part.geometry.attributes.position.count;j++)rgb.toArray(colours,3*i++);
   part.removeFromParent();part.geometry.dispose();
  }
  geo.setAttribute('color',new T.BufferAttribute(colours,3));geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,materials.templeColours);mesh.castShadow=true;mesh.receiveShadow=true;
  mesh.name='寺院木石构件';group.add(mesh);
 }
}

// Shared carved stonework. Each pair is modelled as seated lions with stepped
// plinths, a mane, muzzle and front paws. Ornament is confined to the near LOD.
function templeLions(a,axis,z,spacing){
 const stone=new T.IcosahedronGeometry(1,1),curl=new T.IcosahedronGeometry(1,0);
 for(const side of [-1,1]){
  const x=axis+side*spacing;
  for(const [y,w,h] of [[.2,1.55,.34],[.69,1.28,.66],[1.1,1.51,.2]])
   a.box('stone',x,y,z,w,h,w*1.08);
  const lump=(dx,y,dz,w,h,d,fine=false)=>a.add(fine?curl:stone,'stone',[x+dx,y,z+dz],[w,h,d],0,fine);
  lump(0,1.72,-.04,.55,.64,.57);lump(-side*.07,2.38,.15,.53,.55,.49);
  lump(-side*.08,2.27,.53,.33,.22,.22);
  for(const sign of [-1,1]){
   lump(sign*.29,1.44,.42,.17,.31,.22);lump(sign*.3,1.27,.54,.21,.12,.24);
   lump(sign*.38,2.69,.12,.21,.2,.14,true);
   a.box('dark',x+sign*.18-side*.08,2.47,z+.59,.1,.055,.065,0,true);
  }
  for(let i=0;i<9;i++)lump(Math.cos(i*.39)*.51-side*.07,2.35+Math.sin(i*.39)*.52,.22,.15,.16,.19,true);
 }
 stone.dispose();curl.dispose();
}

function templeRidge(a,x,y,z,length){
 a.box('green',x,y,z,length,.34,.36);
 for(const side of [-1,1]){
  const end=x+side*(length/2-.18);
  a.beam([end,y,z],[end+side*.31,y+.73,z],.36,'green',false);
  a.beam([end+side*.31,y+.73,z],[end+side*.01,y+.9,z],.25,'gold');
 }
 for(let i=1;i<length;i+=.8)a.box('gold',x-length/2+i,y,z+.19,.28,.16,.04,0,true);
 a.box('green',x,y+.32,z,.56,.54,.52);a.column(x,y+.58,z,.63,.14,'gold');
}

function templeSteps(a,x,front,w,height,n){
 for(let i=0;i<n;i++){
  const h=height*(i+1)/n;
  a.box('stone',x,h/2,front+(n-i-.5)*.33,w,h,.34);
 }
 for(const side of [-1,1])a.beam([x+side*w/2,height,front],[x+side*w/2,.16,front+n*.33],.28,'stone',false);
}

// The east service court occupies a narrower strip. The west shrine axis
// follows the photographed gate, with the side halls facing into each yard.
function shuanglinCompound(a,w,d){
 const axis=-10,front=d/2-2.5,edge=w/2-2.5;
 a.courtyard(w-5,d-5,16,axis,.1);
 a.path(axis,0,3.35,d-5);
 // High brick perimeter with a broad wall walk, interrupted at the entrance.
 for(const side of [-1,1]){
  const x=side*(edge-.84);
  a.box('brick',x,2.14,0,1.94,4.27,2*front);
  a.box('stone',x,4.31,0,2.07,.13,2*front);
  for(let z=-front+1;z<front;z+=2.1)a.box('brick',side*edge,4.8,z,1,.92,1.3);
  const l=side<0?-edge:axis+8,r=side<0?axis-8:edge;
  a.box('red',(l+r)/2,2.01,front-.16,r-l,3.98,1.45);
  a.box('brick',(l+r)/2,.49,front+.6,r-l,.88,.27);
  a.box('tile',(l+r)/2,4.07,front-.17,r-l,.22,2.11);
  for(let x=l+.83;x<r;x+=2.1)a.box('brick',x,4.55,front-.48,1.3,.85,.74);
  const panel=axis+side*12.3;
  a.box('gold',panel,2.38,front+.61,6.3,2.36,.14);
  a.box('plaster',panel,2.38,front+.7,6.06,2.14,.08);
  a.box('brick',side*(edge/2),2.16,-front,edge,4.3,1.6);
 }
 for(let x=-edge+1;x<edge;x+=2.1)a.box('brick',x,4.77,-front,1.3,.97,.78);
 // Four columns and three independently roofed bays. Layered blue-green
 // painted tie beams carry gold roundels as in the entrance photographs.
 const gate=front-.65;
 templePaifang(a,axis,gate,[4.65,6.7,4.65],[5.8,7.73,5.8],'tile','red','雙林寺');
 const roundel=new T.CylinderGeometry(.26,.26,.09,10);roundel.rotateX(Math.PI/2);
 for(const [offset,span,h] of [[-5.67,4.65,5.8],[0,6.7,7.73],[5.67,4.65,5.8]]){
  const x=axis+offset;
  for(const dy of [.22,1.57]){
   a.box('courtBlue',x,h-dy,gate+.35,span-.32,.42,.16);
   for(const side of [-1,1])a.box('gold',x,h-dy+side*.18,gate+.45,span-.45,.036,.04,0,true);
   for(let i=-2;i<=2;i++)a.add(roundel,i%2?'green':'gold',[x+i*span*.18,h-dy,gate+.47],[.7,.58,1],0,true);
  }
  for(let i=-2;i<=2;i++)for(let tier=0;tier<3;tier++)
   a.box(tier===1?'courtBlue':'paint',x+i*span*.182,h-.53+tier*.21,gate+.54+tier*.1,.36+tier*.22,.16,.44,0,true);
  if(offset)a.lamp(x+Math.sign(offset)*2.49,h-.48,gate+1.23,.86);
 }
 roundel.dispose();
 templeLions(a,axis,front+1.16,3.17);
 // Narrow iron grilles flank the open centre bay below a vertical board.
 const king=43;
 a.hall({x:axis,z:king,w:23,d:9,h:5.25,base:.89,bays:5,through:true,open:true});
 for(const side of [-1,1]){
  a.box('brick',axis+side*11.26,3.49,king,.47,5.2,8.9);
  a.box('brick',axis+side*6.5,3.45,king-4.22,10,5.12,.47);
  a.box('wood',axis+side*6.89,2.09,47.36,9,.13,.16);
  for(let k=0;k<33;k++)a.box('gateWood',axis+side*(2.48+k*.271),3.02,47.33,.047,4.21,.06,0,true);
  const urn=new T.LatheGeometry([[.41,0],[.68,.36],[.78,.86],[.78,.94],[.69,.94],[.65,.74],[.38,.13]].map(p=>new T.Vector2(...p)),16);
  a.add(urn,'red',[axis+side*7.45,.12,50.32]);urn.dispose();
 }
 templeRidge(a,axis,8.97,king,25);
 a.box('green',axis,6.24,48.49,25,.13,.21);
 a.plaque('天竺勝境',axis,5.24,47.98,1.12,1.72);
 templeSteps(a,axis,47.98,8.41,.89,5);
 a.hall({x:axis,z:14,w:20.4,d:10,h:5.23,bays:5,through:true});
 a.plaque('釋迦殿',axis,5.04,19.32,3.61,1.02);
 templeRidge(a,axis,8.72,14,22.4);
 a.hall({x:axis,z:-33,w:27,d:14,h:6.75,base:1.12,bays:5,hip:true,through:true,painted:true});
 a.plaque('大雄寶殿',axis,7.06,-25.52,4.55,1.14);
 templeRidge(a,axis,12.08,-33,17.98);
 templeSteps(a,axis,-25.52,9.85,1.12,6);
 for(const side of [-1,1]){
  a.box('stone',axis+side*7.98,.55,-24.6,5.8,1.1,2);
  a.rail(axis+side*5.15,-23.69,axis+side*10.84,-23.69,1.12);
  for(let i=0;i<5;i++){
   const x=axis+side*(1.44+i*2.64);
   a.beam([x,6.83,-26.15],[x,7.7,-25.18],.32,'gateWood');
   a.box('paint',x,7.51,-25.46,1.06,.16,.58,0,true);
  }
 }
 a.hall({x:axis,z:-58,w:21,d:9,h:4.9,bays:5,through:true});
 a.plaque('娘娘殿',axis,4.8,-53.22,3.55,.91);
 a.hall({x:7.25,z:-58,w:9.6,d:7.4,h:3.34,bays:3});
 for(const side of [-1,1]){
  for(const [z,span,depth,bays] of [[29,14.7,6.2,3],[-7,27.5,7.23,5]]){
   a.hall({x:axis+side*20.4,z,w:span,d:depth,h:bays===3?3.64:4.52,bays,yaw:-side*Math.PI/2});
  }
  a.tree(axis+side*7.8,30,6.6,1.86);a.tree(axis+side*10.9,-14,7.87,2.36);
  a.stele(axis+side*10.45,54,2.12);
  a.box('earth',axis+side*11.2, .16,1,4.4,.16,8.6);
  a.box('grass',axis+side*11.2,.26,1,4.13,.07,8.3);
  a.tree(axis+side*11.2,1.23,6.44,1.65);
 }
 // The east annex has independent cross walls with offset openings.
 for(const [z,len] of [[-42,43],[6,37],[49,29]])a.box('brick',16.45,1.65,z,.62,3.2,len);
 for(const z of [-51,-10,30]){
  a.hall({x:26,z,w:15.2,d:6.6,h:3.28,bays:5});
  a.tree(30,z+9,5.2,1.57);a.path(24,z+10,2.3,12);
 }
 a.burner(axis+4.25,-18,.14);
 return {paintedGate:gate,screenedBays:4,axis,westCourts:3,eastAnnex:true};
}

// The near-square Five Dynasties hall has no interior columns. Its wall line,
// roof and projecting seven-part bracket sets are modelled independently.
// Dimensions follow the published plan and proportions, not a modern survey.
function wanfoHall(a){
 const w=11.6,d=10.8,base=.63,wallTop=3.9,eaves=6.02;
 a.box('stone',0,.31,0,w+2.37,.62,d+2.36);
 for(const side of [-1,1]){
  a.box('red',side*w/2,(base+wallTop)/2,0,.54,wallTop-base,d+.36);
  for(const face of [-1,1]){
   const x=side*3.65,z=face*d/2;
   a.box('red',x,1.17,z,4.51,1.1,.55);
   a.box('red',x,3.59,z,4.51,.67,.55);
   a.box('red',side*1.81,2.49,z,.84,1.6,.55);
   a.box('red',side*5.37,2.49,z,1.02,1.6,.55);
   a.box('dark',side*3.54,2.48,z,2.65,1.6,.19);
   for(let j=-4;j<=4;j++)a.box('gateWood',side*3.54+j*.29,2.48,z+face*.17,.058,1.56,.08,0,true);
   for(const dy of [-.77,0,.77])a.box('gateWood',side*3.54,2.48+dy,z+face*.17,2.7,.095,.16);
   a.box('wood',side*1.38,2.23,z,.21,3.18,.8);
   a.box('gateWood',side*1.39,2.18,z-face*.84,.16,2.96,1.3);
  }
  a.box('wood',0,3.71,side*d/2,3,.45,.62);
  for(const y of [3.82,4.13,5.7]){
   a.box('gateWood',0,y,side*d/2,w+.6,.26,.43);
   a.box('gateWood',side*w/2,y,0,.45,.26,d+.52);
  }
  // Exposed tie beams spanning front to rear above the central passage.
  a.box('gateWood',side*2,4.54,0,.46,.48,d+1.85);
  a.box('wood',side*2,5.65,0,.34,.37,d*.78);
  for(const z of [-3.64,3.64])a.box('gateWood',side*2,5.06,z,.53,.76,.55);
 }
 templeSteps(a,0,d/2+1.18,4.05,base,4);
 const bracket=(x,z,angle,major)=>{
  const along=(dx,y,dz)=>[x+dx*Math.cos(angle)+dz*Math.sin(angle),y,z-dx*Math.sin(angle)+dz*Math.cos(angle)];
  const block=(mat,y,push,width,h,depth,fine=true)=>{
   const p=along(0,y,push);a.box(mat,...p,width,h,depth,angle,fine);
  };
  if(major){
   a.column(x,base,z,3.16,.24,'gateWood');
   block('stone',.79,0,.73,.32,.66,false);
  }
  block('gateWood',4.04,0,.68,.47,.68,false);
  const steps=major?4:2;
  for(let j=0;j<steps;j++){
   const reach=.41+j*.46,y=4.29+j*.37;
   block('wood',y,reach*.45,.27,.28,reach+1.02,j>0);
   block('gateWood',y+.18,reach,.44,.21,.51);
   if(j%2||!major)block('gateWood',y+.29,reach,1.52+j*.22,.19,.3,false);
   if(j>=2)a.beam(along(0,y+.38,-.43),along(0,y-.2,reach+.28),.31,'gateWood');
   for(const sign of [-1,1])a.beam(along(sign*.12,y,reach),along(sign*(.56+.15*j),y+.32,reach),.21,'gateWood');
  }
 };
 for(const side of [-1,1]){
  for(const x of [-5.8,-2,2,5.8])bracket(x,side*5.4,side>0?0:Math.PI,true);
  for(const x of [-3.89,0,3.89])bracket(x,side*5.4,side>0?0:Math.PI,false);
  for(const z of [-1.8,1.8])bracket(side*5.8,z,side*Math.PI/2,true);
  for(const z of [-3.6,0,3.6])bracket(side*5.8,z,side*Math.PI/2,false);
  for(const end of [-1,1]){
   a.beam([side*5.8,4.46,end*5.4],[side*7.98,5.94,end*7.61],.43,'gateWood',false);
   a.beam([side*5.8,5.27,end*5.4],[side*8.43,6.1,end*8.05],.26,'wood',false);
  }
  a.box('gateWood',0,5.88,side*7.36,15.8,.26,.34);
  a.box('gateWood',side*7.81,5.88,0,.34,.26,14.9);
  for(let i=-21;i<=21;i++){
   const t=i/21;
   a.beam([t*7.92,5.89,side*7.18],[t*8.43,6.02+.21*t**8,side*8.1],.153,'gateWood');
   a.beam([side*7.34,5.89,t*7.36],[side*8.55,6.02+.21*t**8,t*7.93],.153,'gateWood');
  }
 }
 a.roof(0,eaves+.12,0,17.32,16.36,3.33,{hip:true});
 a.plaque('萬佛殿',0,4.04,6.44,2.52,.8);
 return {x:0,z:0,w,d,h:eaves-base,base,yaw:0,through:true,open:false,bays:3,overhang:2.86};
}

function templeMoonGate(a,x,z){
 const face=new T.Shape();
 face.moveTo(-2.65,0);face.lineTo(-2.65,3.85);face.lineTo(2.65,3.85);face.lineTo(2.65,0);
 face.lineTo(.85,0);const t=Math.atan2(-1.28,.85);
 face.absarc(0,1.28,Math.hypot(1.28,.85),t,Math.PI-t,false);face.lineTo(-2.65,0);
 const geo=new T.ExtrudeGeometry(face,{depth:.68,bevelEnabled:false,curveSegments:18});
 a.add(geo,'red',[x,.1,z-.34]);geo.dispose();
 a.box('tile',x,4.02,z,5.42,.23,1.12);
}

function zhenguoCompound(a,w,d){
 const front=d/2-2.5;
 a.courtyard(w-5,d-5,w-5.2,0,.1);a.path(0,0,3.3,d-5);
 a.box('brick',0,1.71,-front,.55,3.39,.62);
 // Red gatehouse, lower side openings and two distinct raised towers.
 a.hall({z:34,w:13.8,d:8.35,h:4.2,bays:3,base:.56,wall:'red',open:true,through:true});
 a.plaque('鎮國寺',0,4.02,38.64,3.04,.93);
 templeRidge(a,0,7.38,34,15.8);
 for(const side of [-1,1]){
  a.box('red',side*4.15,2.46,38.17,5.56,3.91,.47);
  a.box('red',side*4.15,2.46,29.9,5.56,3.91,.47);
  a.box('red',side*6.7,2.46,34,.5,3.91,8.34);
  a.box('wood',side*1.45,2.11,38.42,.21,3.12,.5);
  a.box('wood',side*1.45,2.11,29.77,.21,3.12,.5);
  a.box('green',0,4.91,34+side*5.16,15.65,.16,.21);
  a.lamp(side*5.23,3.56,38.7,.82);
  templeMoonGate(a,side*9.55,37.77);
  const x=side*16;
  a.box('red',side*21.31,1.92,37.77,18.28,3.78,.74);
  a.box('tile',side*21.31,3.89,37.77,18.28,.22,1.2);
  a.box('brick',x,1.94,33.8,6.8,3.83,6.8);
  a.hall({x,z:33.8,w:5.78,d:5.63,h:3.7,base:3.97,bays:1,open:true});
  a.rail(x-2.81,36.71,x+2.81,36.71,3.97,'gateWood');
  if(side>0){
   const bell=new T.LatheGeometry([[.77,0],[.81,.12],[.67,.26],[.61,1.46],[.43,1.78],[.12,1.87]].map(p=>new T.Vector2(...p)),16);
   a.add(bell,'bronze',[x,4.83,33.8]);bell.dispose();
   a.column(x,6.69,33.8,.82,.065,'bronze');
  }else{
   const drum=new T.CylinderGeometry(.82,.82,1.42,16);drum.rotateX(Math.PI/2);
   a.add(drum,'red',[x,5.57,33.8]);drum.dispose();
   const skin=new T.CircleGeometry(.76,16);a.add(skin,'ivory',[x,5.57,34.52]);skin.dispose();
   for(const dx of [-.58,.58])a.box('wood',x+dx,4.5,33.8,.21,1.08,1.62);
  }
 }
 templeLions(a,0,39.58,4.32);
 const wanfo=wanfoHall(a);
 // Distinct old locusts: an open fork to the east and a low, gnarled bole
 // with a second young stem to the west. The crowns use seasonal leaf batches.
 const crown=new T.IcosahedronGeometry(1,1);
 for(const side of [-1,1]){
  const x=side*8.12,z=20.58;
  a.box('stone',x,.21,z,3.28,.33,3.18);a.box('earth',x,.41,z,2.91,.12,2.8);
  a.column(x,.45,z,side>0?3.9:2.23,.58,'gateWood');
  for(let i=0;i<5;i++){
   const dx=Math.cos(i*2.4)*2.56,dz=Math.sin(i*2.4)*2.34,top=side>0?7.6+i*.54:5.33+i*.6;
   const elbow=[x+dx*.55,top*.57,z+dz*.51],end=[x+dx,top,z+dz];
   a.beam([x,side>0?3.16:1.8,z],elbow,.55,'gateWood',false);
   a.beam(elbow,end,.34,'gateWood',false);
   a.add(crown,'leaves',end,[2.79,1.88,2.45]);
  }
  if(side<0)a.tree(x-1.55,z+.36,8.6,1.95);
  a.hall({x:side*23,z:16,w:21,d:6.56,h:3.72,bays:5,yaw:-side*Math.PI/2});
  a.hall({x:side*22.78,z:-15,w:23,d:7.82,h:4.26,bays:5,yaw:-side*Math.PI/2});
  a.tree(side*12.75,-14.3,6.7,1.86);
  a.stele(side*14.7,8.36,2.3);
  a.box('red',side*15.67,1.81,0,5.91,3.52,.54);
  a.box('tile',side*15.67,3.66,0,6.25,.2,.92);
  templeMoonGate(a,side*10.07,0);
  a.box('red',side*6.71,1.81,0,1.48,3.52,.54);
  for(const z of [-17,-10])a.box('stone',side*7.4,.17,z,6.9,.16,1.13);
 }
 crown.dispose();
 // Sanfo Lou: the three brick vaults are the load-bearing lower storey.
 // A lean-to roof covers the gallery without crossing the upstairs windows.
 const rear=-33.28;
 for(const x of [-6.18,0,6.18]){
  templeVault(a,x,rear,6.18,8.1,5.19,1.85,1.88);
  if(x!==0){
   a.box('wood',x,1.93,rear+2.9,3.76,3.68,.23);
   for(const side of [-1,1]){
    a.box('gateWood',x+side*.83,1.08,rear+3.06,1.49,1.64,.13);
    a.box('dark',x+side*.83,2.56,rear+3.06,1.47,1.19,.11);
    for(let dx=-.54;dx<.63;dx+=.27)a.box('gateWood',x+side*.83+dx,2.56,rear+3.14,.055,1.2,.07,0,true);
   }
  }
 }
 a.box('stone',0,5.34,rear,19.25,.21,8.74);
 a.hall({z:rear,w:17.85,d:7.5,h:4.25,base:5.48,bays:3});
 a.plaque('三佛樓',0,9.02,rear+4.11,3.72,.91);
 for(const x of [-9.27,-3.09,3.09,9.27]){
  a.column(x,.14,rear+5.61,4.15,.24,'gateWood');
  a.box('stone',x,.31,rear+5.61,.7,.5,.7);
  for(let k=0;k<3;k++)a.box('wood',x,3.86+k*.18,rear+5.61,.62+k*.35,.17,.68+k*.19,0,true);
 }
 a.box('wood',0,4.29,rear+5.61,19.37,.27,.31);
 const canopy=new T.BoxGeometry(20.12,.18,3.17);canopy.rotateX(.31);
 a.add(canopy,'tile',[0,4.9,rear+5.05]);canopy.dispose();
 for(let i=-20;i<=20;i++)a.beam([i*.48,5.49,rear+3.59],[i*.48,4.54,rear+6.58],.105,'tile');
 for(const side of [-1,1]){
  a.lamp(side*5.81,3.47,rear+5.64,.92);
  a.rail(side*3.3,rear+5.58,side*9.1,rear+5.58,.16,'gateWood');
 }
 a.burner(3.65,10.25,.11);
 return {wanfo,rearVaults:3,moonGates:4,bellTower:'east',drumTower:'west',locusts:2};
}
