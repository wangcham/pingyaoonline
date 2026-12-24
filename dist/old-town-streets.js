import {createOldTownLife,oldTownLifeShapes,addOldTownApron} from './old-town-life.js';
import * as T from 'three';
import {setWindowNight,createLanternLighting,createSilkLanternShade} from './building-lighting.js';
import {oldTownFrontages,oldTownStreetRoutes,wuTemple,oldTownStreetProfiles} from './old-town-streets-data.js';
import {createCommerceMaterials} from './local-commerce-materials.js';
import {createUrbanBatch} from './urban-batch.js';
import {createPavingMaterial} from './paving.js';
import {createArchitecture,createHeritageMaterials} from './landmarks/architecture.js';
import {createMijiaCourtyard} from './mijia-courtyard.js';
import {createWenmiaoStreetScreen} from './landmarks/WenmiaoStreetScreen.js';
import {addYingxunInnerLane} from './yingxun-inner-lane.js';
import {addChangshengWinery} from './changshengyuan-winery.js';
import {southwestSegmentId} from './southwest-passage.js';
import {segments} from './geography.js';
import {visibleGateRoadRuns} from './gate-approaches.js';
import {oldTownStonePavingRuns} from './street-survey.js';
import {marketRoadSegments,addMarketTowerPaving} from './market-tower-road.js';
import {moatBridgeSurface} from './moat-data.js';
import {stableDetailVisibility} from './render-stability.js';

export function addOldTownStreetDetails(scene,{courtyardLanterns=[],frontages=oldTownFrontages,routes=oldTownStreetRoutes}={}){
 const root=new T.Group();root.name='古城实景参考街巷';scene.add(root);
 const shell=createCommerceMaterials(root,{chunkSize:160}),fineRoot=new T.Group();root.add(fineRoot);
 const shade=createSilkLanternShade();
 const skin=createCommerceMaterials(fineRoot,{chunkSize:160}),a=createUrbanBatch(fineRoot,{chunkSize:160,shapes:oldTownLifeShapes()}),lanternBatch=createUrbanBatch(root,{chunkSize:160,shapes:{shade}}),windowBatch=createUrbanBatch(root,{chunkSize:160});
 const lanternPositions=[...courtyardLanterns];
 const pavement=createUrbanBatch(root,{paving:createPavingMaterial(),chunkSize:160});
 const yard=createUrbanBatch(root,{paving:createPavingMaterial('yard'),chunkSize:160});
 const labelRows=[],lampMaterials=[],controllers=[],heritageMaterials=createHeritageMaterials();
 const report={approximate:true,frontages:frontages.length,businesses:[],streets:{},refinedStreets:{},courtyardEntrances:[],gatePiers:[0,0,0],courtyardDetails:[],characterFronts:{},latticePanels:0,latticeStyles:[0,0,0,0],doorStyles:[0,0,0,0],lanterns:0,drains:0,mingqingDisplays:[],hangingBoards:0,awnings:0,people:0};
 report.yingxunInnerLane=addYingxunInnerLane(shell,a);
 root.userData.heightRecords=[report.yingxunInnerLane.sideBuilding];
 function at(p,u,y,v){const c=Math.cos(p.angle),s=Math.sin(p.angle);return [p.x+u*c+v*s,y,p.z-u*s+v*c];}
 function block(batch,p,kind,color,u,y,v,w,h,d){batch.box(kind,color,...at(p,u,y,v),w,h,d,p.angle);}
 function timber(p,color,u,y,v,w,h,d){a.box(color,...at(p,u,y,v),w,h,d,p.angle);}
 function board(p,text,u,y,v,w,h,bg='#302a24',ink='#d4b575'){
  labelRows.push({text,position:at(p,u,y,v),angle:p.angle,w,h,bg,ink});
  timber(p,'#4a3528',u,y,v-.09,w+.14,h+.13,.12);
 }
 function lantern(p,u,y,v,yellow=false){
  const color=yellow?'#e1b64a':'#c33722';
  lanternPositions.push(new T.Vector3(...at(p,u,y,v)));
  lanternBatch.part('shade',color,...at(p,u,y,v),.53,.71,.53,p.angle);
  const fitting=(color,dx,dy,w,h,d)=>a.lampFitting('box',color,...at(p,u+dx,y+dy,v),w,h,d,p.angle);
  for(const dy of [-.34,.34])fitting('#c09a4a',0,dy,.29,.065,.29);
  fitting('#604531',0,.59,.035,.48,.035);fitting('#b44b22',0,-.58,.075,.42,.075);
  if(p.primary){
   for(const dy of [-.31,.31])a.lampFitting('stem','#dbad54',...at(p,u,y+dy,v),.377,.041,.377);
   a.lampFitting('stem','#d8aa59',...at(p,u,y-.487,v),.127,.12,.127);
   for(const dx of [-.061,.061])fitting('#cf6a30',dx,-.651,.021,.26,.026);
  }
  // Refined streets use the luminous lantern body, without a bright rectangular
  // patch floating on the curved shade at night.
  if(!p.streetProfile)block(skin,p,'lamp',color,u,y,v+.255,.15,.42,.03);report.lanterns++;
 }
 function lattice(p,u,y,v,w,h){
  timber(p,'#282922',u,y,v,w,h,.09);
  windowBatch.window('#c7bfa2',...at(p,u,y,v+.052),w-.09,h-.08,.008,p.angle);
  for(const side of [-1,1]){timber(p,'#775c45',u+side*w/2,y,v+.055,.075,h+.12,.09);timber(p,'#8d7152',u,y+side*h/2,v+.06,w,.075,.1);}
  // Pair the two windows of a bay. Upper storeys may use a lighter grille.
  const pattern=p.business?0:((p.lifeSeed>>>(y>3?16:11))&3);
  report.latticeStyles[pattern]++;
  const stain=['#775b40','#603e2c','#754635','#516052'][pattern];
  function rail(x1,y1,x2,y2,thick=.035){
    a.box(stain,...at(p,u+(x1+x2)/2,y+(y1+y2)/2,v+.074),
      Math.hypot(x2-x1,y2-y1),thick,.05,p.angle,0,Math.atan2(y2-y1,x2-x1));
  }
  const X=w/2,Y=h/2;
  if(pattern===0){
   for(let x=-X+.16;x<X;x+=p.primary?.23:.38)rail(x,-Y,x,Y);
   for(let dy=-Y+.16;dy<Y;dy+=p.primary?.25:.4)rail(-X,dy,X,dy);
  }else if(pattern===1){
   // Diagonal bars clipped against the glazed opening, in both directions.
   for(const sign of [-1,1])for(let k=-3;k<=3;k++){
    const offset=k*(X+Y)/4,lo=Math.max(-X,-Y-offset),hi=Math.min(X,Y-offset);
    rail(lo,sign*(lo+offset),hi,sign*(hi+offset));
   }
  }else if(pattern===2){
   for(const sign of [-1,1]){
    rail(-X,sign*Y*.68,X,sign*Y*.68,.048);
    rail(sign*X*.76,-Y,sign*X*.76,Y,.048);
    for(let k=-2;k<=2;k++)rail(k*X/4,sign*.68*Y,k*X/4,sign*Y);
   }
   for(const k of [-1,0,1])rail(k*X*.38,-Y*.68,k*X*.38,Y*.68);
  }else{
   // A central rotated square with crossbars stopping at its four corners.
   const r=Math.min(X,Y)*.52;
   for(const sign of [-1,1]){
    rail(sign*r,0,sign*X,0,.05);rail(0,sign*r,0,sign*Y,.05);
    rail(-r,0,0,sign*r);rail(r,0,0,sign*r);
    rail(sign*X*.81,-Y,sign*X*.81,Y);rail(-X,sign*Y*.81,X,sign*Y*.81);
   }
  }
  timber(p,'#aea28b',u,y-h/2-.12,v+.12,w+.2,.12,.32);report.latticePanels++;
 }
 const life=createOldTownLife({a,at,skin,yard,report,labelRows});
 const trades=['平遥牛肉','推光漆器','手工布鞋','山西陈醋','传统面食','茶','客栈'];
 function mingqingShop(p){
  const front=p.d/2,v=p.variant,palette=['#a66b4e','#813a31','#456b76','#b79961','#8f493d','#536959','#ac7454'];
  // All goods remain within the existing 1.05 m shop apron. The centre door is
  // kept open; the mapped street, historic roofs and landmark parcels are intact.
  for(const side of [-1,1]){
   const u=side*2.65,w=2.25,z=front+.61;
   report.mingqingDisplays.push({x:at(p,u,0,z)[0],z:at(p,u,0,z)[2],w,d:.68,angle:p.angle,trade:trades[v],street:p.street});
   block(skin,p,'glass','#7d7660',u,1.82,front+.29,w,2.27,.045);
   timber(p,'#74543b',u,.56,z,w,.86,.66);timber(p,'#b99b6f',u,1.02,z,w+.08,.09,.70);
   // Select shopfronts have short canvas awnings and scalloped valances.
   if(v!==1&&v!==5){
    skin.quad('fabric',palette[v],[[-w/2,3.15,.23],[w/2,3.15,.23],[w/2,2.94,.98],[-w/2,2.94,.98]].map(([x,y,d])=>at(p,u+x,y,front+d)));
    for(let j=0;j<9;j++)timber(p,palette[v],u-w/2+(j+.5)*w/9,2.88,front+.98,w/9-.018,.16,.035);
    report.awnings++;
   }
   if(v===0){
    // Food counter: glass cover, trays and packets; no invented shop identity.
    block(skin,p,'glass','#728c87',u,1.39,z+.30,w-.12,.67,.035);
    for(let j=0;j<7;j++){const x=u-.9+j*.29;timber(p,'#b39163',x,1.15,z,.25,.055,.46);a.part('globe',j%2?'#a66f42':'#7e4c32',...at(p,x,1.31,z),.23,.18,.34);timber(p,'#c5ad73',x,1.63,front+.36,.22,.32,.075);}
    board(p,'平遥特产',u,2.35,front+.35,1.65,.35,'#6b3929','#e6c997');
   }else if(v===1){
    for(let row=0;row<3;row++){
     const y=1.15+row*.48;timber(p,'#9b8057',u,y,front+.52,w-.15,.07,.40);
     for(let j=0;j<3;j++){const x=u-.72+j*.72;timber(p,(row+j)%2?'#7b2824':'#292c27',x,y+.17,front+.56,.53,.27,.29);timber(p,'#bb9b58',x,y+.19,front+.715,.46,.027,.018);timber(p,'#c3a45c',x,y+.30,front+.56,.55,.035,.31);}
    }
   }else if(v===2){
    timber(p,'#7b6246',u,2.64,front+.47,w-.05,.055,.07);
    for(let j=0;j<6;j++){const x=u-.9+j*.36;timber(p,'#a89b7b',x,2.51,front+.47,.035,.25,.035);block(skin,p,'fabric',['#8d404e','#a49a68','#536f90','#c296a5','#8872a0','#bf8054'][j],x,1.98,front+.50,.29,.97,.05);timber(p,'#d3b984',x,1.61,front+.54,.22,.045,.035);}
    for(let j=0;j<4;j++){const x=u-.8+j*.52;timber(p,j%2?'#913b42':'#333c3e',x,1.16,z,.38,.17,.22);timber(p,'#d0b17c',x,1.08,z,.43,.04,.24);}
   }else if(v===3){
    for(let j=0;j<4;j++){const x=u-.82+j*.55;a.part('globe',j%2?'#73543b':'#4d4437',...at(p,x,1.4,z),.46,.65,.43);a.part('stem','#ad8759',...at(p,x,1.75,z),.25,.075,.25);board(p,p.business?.kind==='wine'?'酒':'醋',x,1.39,z+.224,.20,.22,'#b9a16a','#48392a');}
    board(p,p.business?.kind==='wine'?'晋酒':'山西老陈醋',u,2.35,front+.34,1.85,.36,'#b59c64','#43392c');
   }else if(v===4){
    for(const dx of [-.67,0,.67])for(let k=0;k<3;k++){a.part('stem','#ad8754',...at(p,u+dx,1.16+k*.17,z),.55,.16,.55);a.part('stem','#d1b77e',...at(p,u+dx,1.24+k*.17,z),.56,.027,.56);}
    for(let j=0;j<4;j++)a.part('globe','#dbc7a2',...at(p,u-.85+j*.53,1.08,z+.25),.23,.12,.22);
    board(p,'手工面食',u,2.35,front+.34,1.75,.37,'#9f8055','#302b22');
   }else if(v===5){
    for(const y of [1.17,1.68,2.19]){timber(p,'#9b8057',u,y,front+.51,w-.15,.065,.38);for(let j=0;j<6;j++){const x=u-.92+j*.36;a.part('stem',j%2?'#596e5a':'#b79b65',...at(p,x,y+.17,front+.53),.23,.27,.23);a.part('stem','#c5b589',...at(p,x,y+.32,front+.53),.25,.035,.25);}}
   }else{
    // Travel keepsakes, framed paper cuts and small baskets below the inn sign.
    for(let j=0;j<4;j++){const x=u-.83+j*.54;timber(p,'#6d4934',x,1.58,front+.48,.43,.60,.07);timber(p,'#dcc292',x,1.58,front+.525,.35,.52,.025);timber(p,'#9d3932',x,1.58,front+.545,.22,.30,.018);a.part('stem','#b79966',...at(p,x,1.16,z),.38,.23,.32);}
   }
   // A few displayed folding fans add recognizable craft silhouettes.
   if(side===-1&&(v===1||v===2||v===6))for(const dx of [-.65,.65]){
    const cy=2.62,r=.39;for(let k=0;k<7;k++){const aa=k*Math.PI/7,bb=(k+1)*Math.PI/7;skin.quad('fabric',k%2?'#b85b64':'#d0b37d',[[u+dx,cy,front+.35],[u+dx+r*Math.cos(aa),cy+r*Math.sin(aa),front+.35],[u+dx+r*Math.cos(bb),cy+r*Math.sin(bb),front+.35],[u+dx,cy,front+.35]].map(q=>at(p,...q)));}
    timber(p,'#a48050',u+dx,cy-.12,front+.35,.04,.28,.035);
   }
  }
  const text=p.business?.kind==='wine'?'酒坊':['牛肉','漆器','布艺','陈醋','面食','茶','客栈'][v];
  const u=p.w/2-.52,z=front+1.40,y=3.12+(p.lifeSeed%4)*.065;
  a.box('#755334',...at(p,u,y+.81,front+.91),.08,.08,1.82,p.angle);
  a.box('#755334',...at(p,u,y,z),.078,1.51,.636,p.angle);
  for(const side of [-1,1]){
   labelRows.push({text,position:at(p,u+side*.045,y,z),angle:p.angle+side*Math.PI/2,w:.587,h:1.46,bg:v%2?'#bba774':'#713c2d',ink:v%2?'#40382c':'#e2c391',vertical:true});
  }
  report.hangingBoards++;
  if(p.height>5)for(const side of [-1,1]){
   const u=side*p.w*.39,z=front+.67;block(skin,p,'lamp','#b59862',u,4.88,z,.30,.50,.30);
   for(const dx of [-.20,.20])for(const dz of [-.20,.20])timber(p,'#643e2c',u+dx,4.88,z+dz,.045,.68,.045);
   for(const dy of [-.35,.35])timber(p,'#865238',u,4.88+dy,z,.50,.09,.50);report.lanterns++;
  }
 }
 function courtyardEntrance(p,profile){
  const {w,d,height:h,detailSeed:seed}=p,front=d/2,wood=profile.wood[seed%3],wall=profile.walls[seed%3];
  // A real central opening and visible courtyard replace the solid shop cube.
  for(const side of [-1,1]){
   block(shell,p,'brick',wall,side*(w/2-.22),1.8,0,.44,3.6,d);
   block(shell,p,'brick',wall,side*(w/4+.57),1.72,front-.22,(w-2.28)/2,3.44,.44);
   block(shell,p,'stone',profile.roof[seed%3],side*(w/4+.57),3.49,front-.22,(w-2.28)/2+.06,.18,.66);
   block(shell,p,'stone',profile.roof[seed%3],side*(w/2-.22),3.66,0,.58,.16,d);
   // Keep carved gate stones inside the original jamb footprint.
   const style=(seed>>>3)%3,u=side*1.25,stone=['#aca694','#928f83','#aaa18a'][style];
   report.gatePiers[style]++;
   block(skin,p,'stone',stone,u,.11,front+.16,.46,.22,.7);
   block(skin,p,'stone','#78766e',u,.245,front+.16,.39,.05,.62);
   block(skin,p,'stone',stone,u,.46,front+.16,.38,.38,.6);
   block(skin,p,'stone',stone,u,.68,front+.16,.46,.08,.69);
   const crest=(radius,z,color)=>skin.quad('stone',color,[
    [u-radius,.46],[u,.46+radius],[u+radius,.46],[u,.46-radius]
   ].map(([x,y])=>at(p,x,y,front+z)));
   crest(.155,.464,'#64635b');
   crest(.106,.469,'#c8beaa');
   if(style===1){
    for(const dx of [-.12,0,.12])block(skin,p,'stone',stone,u+dx,.78,front+.16,.1,dx===0?.21:.12,.54);
   }else if(style===2){
    block(skin,p,'stone','#817d71',u,.75,front+.16,.29,.06,.46);
    block(skin,p,'stone',stone,u,.84,front+.16,.21,.13,.32);
   }
   // Projecting wooden pegs under the decorated lintel.
   for(const offset of (seed%2?[.42,.82]:[.62])){
    timber(p,wood,side*offset,3.04,front+.31,.14,.15,.21);
    timber(p,'#bb9660',side*offset,3.04,front+.425,.095,.105,.025);
   }
   timber(p,wood,side*1.13,1.6,front-.34,.13,2.9,.85);
   for(let j=0;j<6;j++)timber(p,'#b49b6c',side*1.21,.7+j*.32,front-.30,.045,.055,.075);
   lantern(p,side*1.73,2.65,front+.60,seed%3===0);
   lattice(p,side*w*.34,1.95,front+.03,1.24,1.18);
   block(skin,p,'stone','#b1a48b',side*2.65,.22,0,1.2,.28,d-1.1);
   timber(p,wood,side*2.65,.62,-.6,1.2,.12,1.6);
   for(const dz of [-1.18,-.05])timber(p,wood,side*2.65,.36,dz,.8,.45,.12);
  }
  block(shell,p,'brick',wall,0,1.8,-front+.2,w,3.6,.4);
  lattice(p,0,2.1,-front+.43,2.8,1.6);
  yard.part('paving','#ded4bd',...at(p,0,.13,0),w-.5,.1,d-.4,p.angle);
  block(skin,p,'stone','#c7b99d',0,.19,front+.35,2.15,.15,.85);
  timber(p,wood,0,3.04,front,2.62,.24,.52);
  block(shell,p,'brick',wall,0,3.61,front-.18,3,.92,.48);
  for(let row=0;row<3;row++)for(let j=0;j<7;j++)timber(p,row%2?'#b3a68b':'#d2bea0',-.99+j*.33,3.3+row*.23,front+.085,.24,.10,.05);
  for(const side of [-1,1]){
   shell.quad('roof',profile.roof[seed%3],[[-1.8,h,front+side*.9],[1.8,h,front+side*.9],[1.8,h+.66,front],[-1.8,h+.66,front]].map(q=>at(p,...q)));
   shell.quad('brick',wall,[[side*1.5,h,front-.7],[side*1.5,h,front+.7],[side*1.5,h+.57,front],[side*1.5,h,front-.7]].map(q=>at(p,...q)));
   timber(p,wood,0,h-.04,front+side*.65,3.25,.22,.18);
  }
  timber(p,'#6b776a',0,h+.72,front,3.8,.14,.22);
  for(const u of [-w/2+.15,w/2-.15]){
   a.part('stem','#927c58',...at(p,u,.36,front+.55),.50,.54,.50);
   a.part('foliage','#77965b',...at(p,u,.86,front+.55),.65,.68,.65);
  }
  if(profile.character&&(p.streetProfile!=='街巷民居'||seed%3===0))smallCourtyard(p,profile);
  // Empty decorative lintel, not a fabricated household name or business.
  if(p.business)board(p,p.business.name,0,3.6,front+.36,Math.min(w*.64,4.6),.62,p.business.board,p.business.ink);
  else timber(p,wood,0,3.45,front+.14,1.55,.42,.10);
  report.courtyardEntrances.push({x:p.x,z:p.z,w:p.w,d:p.d,angle:p.angle,street:p.street});
 }
 // Photo-inspired domestic details stay behind the gate and off the walking axis.
 function smallCourtyard(p,profile){
  const {w,d,detailSeed:seed}=p,wood=profile.wood[seed%3],side=seed%2?1:-1,u=side*(w/2-1.15);
  for(let z=-d/2+.8;z<d/2-.5;z+=.68){
   block(skin,p,'stone',z>0?'#c4baa4':'#b5ae9b',0,.205,z,1.54,.045,.63);
   for(const x of [-.88,.88])timber(p,'#9e9c88',x,.19,z,.065,.04,.63);
  }
  // Inlaid brick border around an offset planting bed; never a screen across entry.
  block(skin,p,'stone','#b1a58d',u,.27,-1.95,1.36,.24,1.2);
  timber(p,'#776a4c',u,.405,-1.95,1.12,.035,.96);
  a.part('stem','#7b6346',...at(p,u,1.2,-1.95),.14,1.6,.14);
  for(const [dx,dy,dz] of [[0,2.15,0],[-.3,1.95,.15],[.26,2.03,-.2]])a.part('foliage',seed%2?'#879967':'#6f8a58',...at(p,u+dx,dy,-1.95+dz),.82,.93,.82);
  const jarU=-side*(w/2-1.12),jarZ=1.2;
  a.part('globe','#76644f',...at(p,jarU,.65,jarZ),.86,1.0,.86);
  a.part('stem','#af9670',...at(p,jarU,1.12,jarZ),.65,.12,.65);
  a.part('stem','#394f4b',...at(p,jarU,1.19,jarZ),.51,.025,.51);
  // A shallow geometric brick panel, with a small ledge, on the rear side wall.
  const panelU=-side*(w/2-1.4),back=-d/2+.45;
  timber(p,'#a6987c',panelU,2.05,back,1.48,1.14,.07);
  for(const dx of [-.61,.61])timber(p,'#d1c2a4',panelU+dx,2.05,back+.05,.06,.92,.05);
  for(const dy of [-.46,.46])timber(p,'#d1c2a4',panelU,2.05+dy,back+.05,1.28,.06,.05);
  for(let j=0;j<3;j++)timber(p,wood,panelU+(j-1)*.34,2.05,back+.08,.12,.53,.06);
  block(skin,p,'stone','#b9ad93',panelU,1.36,back+.16,1.6,.12,.32);
  report.courtyardDetails.push({street:p.street,x:p.x,z:p.z,character:profile.character});
 }
 function characterFront(p,profile){
  if(!profile.character)return;
  const {w,d,detailSeed:seed}=p,front=d/2,wood=profile.wood[seed%3];
  report.characterFronts[p.street]=(report.characterFronts[p.street]??0)+1;
  // Paper-backed transoms and interlocking rectangular joinery, without added text.
  for(const side of [-1,1]){
   const u=side*w*.3;
   windowBatch.window('#d1c6a7',...at(p,u,2.12,front+.235),1.44,.86,.035,p.angle);
   for(let j=0;j<4;j++){
    const x=u-.54+j*.36;
    for(const dx of [-.13,.13])timber(p,wood,x+dx,2.12,front+.27,.035,.78,.035);
    for(const y of [1.84,2.12,2.40])timber(p,wood,x,y,front+.28,.28,.035,.035);
   }
  }
  if(profile.character==='merchant'){
   for(let x=-w/2+.65;x<w/2-.4;x+=.40)timber(p,seed%2?'#526b5b':'#7b654e',x,3.20,front+.45,.22,.25,.035);
   for(const side of [-1,1])for(let j=0;j<3;j++)timber(p,'#b5a17d',side*(w/2-.39),.6+j*.23,front+.39,.24,.07,.04);
  }else if(profile.character==='temple'){
   for(const side of [-1,1]){
    timber(p,'#875442',side*(w/2-.33),1.9,front+.24,.18,3.2,.22);
    for(let k=0;k<5;k++)timber(p,'#668575',side*(w/2-.33),3.45+k*.10,front+.26,.26+k*.12,.065,.26);
   }
  }else if(profile.character==='scholar'){
   // Closed stitched books and rolled paper, set on the existing side counters.
   for(const side of [-1,1])for(let j=0;j<4;j++){
    const x=side*2.65-.65+j*.42;
    timber(p,j%2?'#536b71':'#8b7654',x,1.12,front+.61,.32,.13,.46);
    timber(p,'#d9cfb3',x,1.19,front+.61,.29,.035,.41);
    for(let k=0;k<3;k++)timber(p,'#c4b892',x-.1+k*.065,1.22,front+.61,.018,.012,.34);
   }
  }else if(profile.character==='residential'){
   for(const side of [-1,1]){
    const x=side*(w/2-.75);
    block(skin,p,'stone','#b9ae96',x,.39,front+.6,.87,.18,.47);
    for(const dx of [-.28,.28])block(skin,p,'stone','#9c9987',x+dx,.20,front+.6,.15,.3,.38);
   }
  }
 }
 function streetJoinery(p,profile){
  const {w,d,height:h,detailSeed:seed}=p,front=d/2,wood=profile.wood[seed%3];
  for(const side of [-1,1]){
   // Folded shutters, carved stone piers and rainwater pipes stop short of the door.
   for(let j=0;j<4;j++)timber(p,j%2?wood:'#9d7c56',side*(w/2-.55-j*.10),1.64,front+.31+j*.04,.075,2.7,.16);
   block(skin,p,'stone','#b7aa90',side*(w/2-.24),.61,front+.16,.35,1.08,.38);
   for(let y=.30;y<.95;y+=.22)timber(p,'#8f8a78',side*(w/2-.24),y,front+.365,.23,.04,.025);
   timber(p,'#807a65',side*(w/2-.12),h/2,front+.15,.065,h,.065);
   // Stepped gable caps add different silhouettes without expanding footprints.
   for(let k=0;k<7;k++){const z=-d/2+(k+.5)*d/7;block(shell,p,'stone',profile.roof[seed%3],side*(w/2-.08),h+.29+p.roofRise*(1-Math.abs(z)/(d/2+.65)),z,.20,.24,d/7+.05);}
   if(seed%3===0){
    const u=side*(w/2-.42);a.part('stem','#a38a61',...at(p,u,.35,front+.61),.48,.55,.48);
    a.part('foliage',side===1?'#7d985b':'#839e68',...at(p,u,.88,front+.61),.62,.68,.62);
   }
  }
  // Panelled frieze and small diamond inserts read clearly at street height.
  for(let u=-w/2+.7;u<w/2-.5;u+=.9){
   timber(p,wood,u,3.17,front+.39,.76,.32,.05);
   skin.quad('stone','#c3b184',[[u-.14,3.17,front+.425],[u,3.29,front+.425],[u+.14,3.17,front+.425],[u,3.05,front+.425]].map(q=>at(p,...q)));
  }
  if(h>5){
   for(let u=-w/2+.3;u<w/2;u+=.28)timber(p,wood,u,4.34,front+.55,.045,.55,.045);
   for(const y of [4.06,4.64])timber(p,wood,0,y,front+.55,w-.3,.08,.09);
  }
 }
 function businessInterior(p){
  const b=p.business,front=p.d/2;
  // Open central aisle, with recessed goods and furniture behind the street face.
  yard.part('paving','#c6bda7',...at(p,0,.13,0),p.w-.45,.08,p.d-.45,p.angle);
  for(const side of [-1,1]){
   const u=side*p.w*.29,z=front-2.6;
   if(b.kind==='restaurant'){
    timber(p,'#805335',u,.83,z,1.45,.13,1.25);
    for(const dx of [-.53,.53])for(const dz of [-.43,.43])timber(p,'#593f2c',u+dx,.43,z+dz,.09,.75,.09);
    for(const dz of [-1,1]){timber(p,'#795333',u,.46,z+dz,1.3,.13,.32);for(const dx of [-.48,.48])timber(p,'#573e2b',u+dx,.25,z+dz,.09,.44,.24);}
    for(const dx of [-.4,.4])a.part('stem','#ded2ae',...at(p,u+dx,.94,z),.29,.07,.29);
    board(p,'晋菜 · 面食',u,2.4,-front+.39,2.1,.50,b.board,b.ink);
   }else{
    for(const y of [.65,1.3,1.95]){
     timber(p,'#62452e',u,y,front-1.55,2.1,.09,.6);
     for(let j=0;j<4;j++){
      const x=u-.78+j*.52;
      if(b.kind==='wine'){a.part('stem','#637466',...at(p,x,y+.25,front-1.55),.22,.40,.22);a.part('stem','#b89b64',...at(p,x,y+.49,front-1.55),.10,.13,.10);}
      else{timber(p,j%2?'#862e27':'#202622',x,y+.16,front-1.55,.41,.26,.33);timber(p,'#c9a651',x,y+.17,front-1.375,.32,.045,.025);}
     }
    }
   }
  }
  if(b.kind==='lacquer'){
   // Red/black panels and gilded rectangular inlays observed on Yonglonghao's facade.
   for(const side of [-1,1]){
    const u=side*p.w*.30;
    for(const dx of [-.93,.93])timber(p,'#b99b55',u+dx,1.9,front+.33,.045,2.35,.04);
    for(const y of [.74,3.06])timber(p,'#b99b55',u,y,front+.33,1.9,.045,.04);
    for(const dx of [-.79,.79])timber(p,'#8b3428',u+dx,1.9,front+.34,.06,2.15,.05);
   }
  }
 }
 function wumiaoRestaurantFront(p){
  const front=p.d/2,wood='#89674e',trim='#634634',span=p.w-.44,bay=span/3;
  for(let i=0;i<=3;i++)timber(p,wood,-span/2+i*bay,2.19,front+.07,.14,4.12,.18);
  // Three bays and four tall glazed upper sashes per bay are visible in the
  // mapped storefront photograph. Dimensions are fitted to this existing lot.
  for(const center of [-bay,0,bay]){
   for(let i=0;i<4;i++){
    const w=bay/4-.047,x=center-bay/2+(i+.5)*bay/4;
    windowBatch.window('#899493',...at(p,x,3.57,front+.03),w,1.03,.04,p.angle);
    for(const side of [-1,1])timber(p,trim,x+side*w/2,3.57,front+.075,.048,1.13,.071);
    for(const y of [3.03,3.42,3.81,4.12])timber(p,wood,x,y,front+.087,w,.044,.075);
   }
   timber(p,wood,center,2.66,front+.095,bay-.14,.48,.15);
   for(const side of [-1,1]){
    const hinge=center+side*(bay/2-.11),angle=side*.87,c=Math.cos(angle),s=Math.sin(angle);
    const leaf=(color,u,y,z,w,h,d)=>{
     const along=u-side*.25;
     a.box(color,...at(p,hinge+along*c+z*s,y,front+.1-along*s+z*c),w,h,d,p.angle+angle);
    };
    leaf(wood,0,.66,0,.47,.9,.11);
    leaf('#a58868',0,.69,.07,.36,.57,.037);
    for(const edge of [-1,1])leaf(wood,edge*.23,1.79,0,.045,1.36,.10);
    for(const y of [1.12,1.45,2.08,2.45])leaf(wood,0,y,0,.49,.043,.10);
    for(const offset of [-.14,.14])leaf(trim,offset,1.76,0,.025,1.16,.08);
   }
  }
  for(const x of [-bay,bay])block(skin,p,'glass','#596360',x,1.36,front-.26,bay-.93,2.2,.04);
  // Two pale food-photo sheets on the right-hand glazing. Their small
  // photographs are represented by coloured plates rather than invented text.
  for(const x of [bay-.43,bay+.43]){
   timber(p,'#e2ded5',x,1.72,front-.19,.66,1.12,.024);
   for(let row=0;row<4;row++)for(let col=0;col<2;col++){
    const u=x+(col-.5)*.29,y=2.12-row*.25;
    a.part('globe','#bab9b4',...at(p,u,y,front-.16),.245,.16,.035,p.angle);
    a.part('globe',['#8d5944','#807347','#a97c4c','#ac955f'][(row+col)%4],...at(p,u,y,front-.138),.18,.10,.023,p.angle);
   }
  }
  for(const side of [-1,1])lantern(p,side*bay/2,3.95,front+.47);
  block(skin,p,'stone','#a29c91',0,.185,front+.15,span,.11,.58);
  board(p,p.business.name,0,2.67,front+.24,bay*.66,.41,p.business.board,p.business.ink);
 }
 for(const p of frontages){
  const {w,d,height:h,variant:v}=p,front=d/2,profile=oldTownStreetProfiles[p.streetProfile??p.street],wood=p.business?.kind==='lacquer'?'#62352c':profile?profile.wood[p.detailSeed%3]:['#844e35','#8e4839','#6e5840','#985b3f'][v%4];
  const photoFront=p.business?.id==='B0FFH5S24N';
  if(!photoFront&&!p.winery)life(p);
  if(p.business)report.businesses.push({id:p.business.id,name:p.business.name,kind:p.business.kind,x:p.x,z:p.z,source:p.business.source,positionMethod:p.business.positionMethod});
  report.streets[p.street]=(report.streets[p.street]??0)+1;
  if(profile){report.refinedStreets[p.street]=(report.refinedStreets[p.street]??0)+1;if(p.entranceType==='courtyard'){courtyardEntrance(p,profile);continue;}}
  if(p.winery){
   const shop=addChangshengWinery(root);controllers.push(shop);report.lanterns+=shop.root.userData.lanternCount;
   continue;
  }
  const wallColor=profile?profile.walls[p.detailSeed%3]:['#c3b197','#b5b9a1','#d0bea0','#b3afa1'][v%4];
  if(p.business){
   for(const side of [-1,1])block(shell,p,'brick',wallColor,side*(w/2-.16),h/2+.22,0,.32,h,d);
   block(shell,p,'brick',wallColor,0,h/2+.22,-front+.16,w,h,.32);
   const lintel=photoFront?4.15:3.1;
   block(shell,p,'brick',wallColor,0,(h+lintel)/2+.22,0,w,h-lintel,d);
   if(!photoFront)for(const side of [-1,1])block(shell,p,'stone','#676b67',side*(w/4+.5),.4,front-.1,w/2-1,.7,.25);
  }else{
   block(shell,p,'brick',wallColor,0,h/2+.22,0,w,h,d);
   block(shell,p,'stone','#676b67',0,.4,0,w+.05,.7,d+.05);
  }
  if(photoFront)wumiaoRestaurantFront(p);
  else{
  // Recessed dark shop interior, separate door leaves, transoms and stone thresholds.
  if(!p.business){
   timber(p,'#242720',0,1.64,front+.03,w-.85,2.72,.06);
   // Street-facing door carpentry varies independently of the sign and trade.
   const doorStyle=(p.lifeSeed>>>22)&3;
   report.doorStyles[doorStyle]++;
   const panelWood=['#513c2b','#753f30','#414e46','#634830'][doorStyle];
   for(const side of [-1,1]){
    const x=side*.45;
    timber(p,wood,x,1.7,front+.098,.798,2.58,.065);
    timber(p,panelWood,x,.88,front+.143,.64,.694,.04);
    if(doorStyle===1){
     for(const dy of [-.21,.21])for(const dx of [-.19,0,.19])
      a.part('bud','#bc9860',...at(p,x+dx,.88+dy,front+.177),.054,.054,.035);
    }else if(doorStyle===2){
     for(const sign of [-1,1]){
      timber(p,'#967958',x+sign*.235,.88,front+.177,.025,.52,.028);
      timber(p,'#967958',x,.88+sign*.25,front+.177,.49,.025,.028);
     }
     a.box('#a5895c',...at(p,x,.88,front+.185),.21,.21,.027,p.angle,0,Math.PI/4);
    }else if(doorStyle===3){
     for(let k=-2;k<=2;k++)timber(p,'#422e23',x+k*.116,.88,front+.17,.018,.66,.02);
     for(const dy of [-.22,.22])timber(p,'#252d2b',x+side*.12,.88+dy,front+.19,.39,.052,.035);
    }
    windowBatch.window('#aa9a76',...at(p,x,2.19,front+.143),.646,1.27,.02,p.angle);
    for(let i=-1;i<=1;i++)timber(p,wood,x+i*.16,2.19,front+.18,.028,1.29,.04);
    for(const y of [1.76,2.57])timber(p,wood,x,y,front+.185,.66,.045,.038);
    timber(p,'#bd9653',side*.184,1.435,front+.154,.105,.098,.058);
    if(p.primary)a.part('wheel','#b89154',...at(p,side*.184,1.358,front+.204),.14,.159,.423,p.angle);
   }
  }
  for(const u of (p.business?[-w/2+.28,w/2-.28]:[-w/2+.28,0,w/2-.28]))timber(p,wood,u,1.82,front+.19,.16,3.35,.22);
  for(const side of [-1,1]){
   lattice(p,side*w*.3,2.05,front+.13,1.65,1.3);
   timber(p,wood,side*w*.3,.82,front+.15,1.68,.95,.18);
   timber(p,'#957c5c',side*w*.3,.82,front+.255,1.37,.65,.035);
   timber(p,'#463c2c',side*.94,1.5,front+.3,.16,2.6,.62);
  }
  block(skin,p,'stone','#9d9c8f',0,.22,front+.55,w-.35,.22,1.05);
  block(skin,p,'stone','#c0b7a2',0,.36,front+.22,1.8,.13,.55);
  timber(p,wood,0,3.16,front+.22,w-.4,.2,.34);
  const signStyle=p.business?0:(p.lifeSeed>>>7)&3;
  const bw=w*[.67,.51,.6,.56][signStyle],bh=[.62,.72,.55,.66][signStyle];
  board(p,p.business?.name??trades[v],0,3.65,front+.35,bw,bh,
   p.business?.board??['#292e2b','#6a3127','#314b43','#563b2d'][signStyle],
   p.business?.ink??['#d4b575','#efcf87','#e5dabb','#dec49a'][signStyle]);
  if(signStyle===1||signStyle===3)for(const sign of [-1,1]){
   timber(p,'#bc9658',0,3.65+sign*(bh/2+.034),front+.334,bw+.12,.021,.016);
   timber(p,'#bc9658',sign*(bw/2+.032),3.65,front+.334,.021,bh+.068,.016);
  }
  }
  // Painted beam panels and exposed rafter tails below projecting gray tile eaves.
  for(let u=-w/2+.45;u<w/2;u+=.56){
   timber(p,'#504132',u,h-.06,front+.25,.085,.13,1.4);
   block(skin,p,'stone','#99978a',u,h+.13,front+.7,.23,.11,.3);
  }
  for(let u=-w/2+.7;u<w/2;u+=1.15){
   timber(p,'#477768',u,h-.43,front+.2,.87,.3,.12);
   timber(p,'#b4a67a',u,h-.43,front+.27,.65,.055,.035);
  }
  if(!photoFront)for(const side of [-1,1]){
   const u=side*(p.primary?1.37:w*.36),y=2.88+(p.lifeSeed%3)*.085;
   timber(p,wood,u,y+.81,front+.6,.079,.083,1.21);
   lantern(p,u,y,front+1.1);
  }
  if(h>5){for(const u of [-2.6,0,2.6])lattice(p,u,profile?h-.98:4.97,front+.08,1.85,1.25);timber(p,wood,0,4.13,front+.23,w,.19,.26);}
  // Roof planes have independent metre-scaled tile UVs and actual raised tile rolls.
  const roofY=h+.25,roofH=p.roofRise??1.45,half=d/2+.65;
  for(const side of [-1,1]){
   const pts=[[-w/2-.3,roofY,side*half],[w/2+.3,roofY,side*half],[w/2+.3,roofY+roofH,0],[-w/2-.3,roofY+roofH,0]].map(q=>at(p,...q));
   shell.quad('roof',profile?profile.roof[p.detailSeed%3]:['#92998a','#89938a','#9d9786'][v%3],pts);
   // Sloped cap tiles follow the roof plane. Close the previously hollow
   // end gables so a side street cannot see the sky through the roof.
   const pitch=side*Math.atan2(roofH,half);
   for(let u=-w/2;u<=w/2;u+=p.primary?.28:.56){
    a.box('#686e69',...at(p,u,roofY+roofH*.5+.04,side*half*.5),.085,.092,Math.hypot(half,roofH)+.08,p.angle,pitch);
   }
   const gable=side*w/2;
   shell.quad('brick',wallColor,[[gable,h+.16,-d/2],[gable,h+.16,d/2],[gable,roofY+roofH,0],[gable,roofY+roofH,0]].map(q=>at(p,...q)));
  }
  timber(p,'#68706a',0,roofY+roofH+.1,0,w+.7,.2,.28);
  for(const side of [-1,1])timber(p,'#59625c',side*w/2,roofY+roofH+.3,0,.18,.5,.25);
  // Small street-side displays stay on the apron, clear of the road and doorway.
  if(!photoFront)mingqingShop(p);
  if(p.business)businessInterior(p);
  if(profile&&!photoFront){streetJoinery(p,profile);characterFront(p,profile);}
 }
 // Real jointed paving continues along the mapped polylines; thin gutter channels
 // and intermittent grates replace the former featureless road margins.
 const southShopfronts=frontages.filter(p=>p.street==='南大街'),marketSurface=[];
 for(const [,layoutWidth,name,path] of routes)for(const original of segments(path))
 for(const [a0,b0,width] of oldTownStonePavingRuns(name,original,layoutWidth))
 for(const [a1,b1] of visibleGateRoadRuns({start:a0,end:b0,length:Math.hypot(b0[0]-a0[0],b0[1]-a0[1])},layoutWidth,moatBridgeSurface))
 for(const [start,end,byTower] of marketRoadSegments(name,a1,b1)){
  const line={start,end,length:Math.hypot(end[0]-start[0],end[1]-start[1])};
  const dx=(line.end[0]-line.start[0])/line.length,dz=(line.end[1]-line.start[1])/line.length,angle=-Math.atan2(dz,dx);
  if(byTower)marketSurface.push([start,end,width]);
  else pavement.part('paving','#d2cec1',(line.start[0]+line.end[0])/2,.164,(line.start[1]+line.end[1])/2,line.length,.025,width,angle);
  if(width<layoutWidth&&name==='南大街'){
   const depth=(layoutWidth-width)/2,offset=(layoutWidth+width)/4;
   for(const side of [-1,1]){
    const aprons=[];
    for(const p of southShopfronts){
     // Match the actual outer edge of the existing brick apron to this street leg.
     const [edgeX,,edgeZ]=at(p,0,0,p.d/2+2.1);
     const across=(edgeZ-start[1])*dx-(edgeX-start[0])*dz;
     if(Math.abs(across-side*layoutWidth/2)>.01||Math.abs(Math.cos(p.angle)*dx-Math.sin(p.angle)*dz)<.99999)continue;
     const along=(edgeX-start[0])*dx+(edgeZ-start[1])*dz,radius=(p.w+.58)/2;
     const lo=Math.max(0,along-radius),hi=Math.min(line.length,along+radius);
     if(hi>lo)aprons.push({p,lo,hi});
    }
    aprons.sort((a,b)=>a.lo-b.lo);
    for(let i=1;i<aprons.length;i++){
     const prev=aprons[i-1],next=aprons[i];
     if(next.lo-prev.hi<.30)prev.hi=next.lo=(prev.hi+next.lo)/2;
    }
    for(const {p,lo,hi} of aprons){
     const t=(lo+hi)/2;
     addOldTownApron(yard,p,start[0]+dx*t-dz*side*offset,start[1]+dz*t+dx*side*offset,hi-lo,depth,angle);
    }
   }
  }
  if(!byTower&&oldTownStreetProfiles[name])for(const side of [-1,1]){
   const x=(line.start[0]+line.end[0])/2-dz*side*(width/2-.54),z=(line.start[1]+line.end[1])/2+dx*side*(width/2-.54);
   pavement.part('paving',name==='东大街'?'#c3b79b':'#d5c9ad',x,.182,z,line.length,.018,.43,angle);
  }
  if(southwestSegmentId(original.start,original.end)===751432144)continue;
  for(const side of [-1,1])for(let t=.55;t<line.length-.5;t+=1.1){
   const x=line.start[0]+dx*t-dz*side*(width/2-.18),z=line.start[1]+dz*t+dx*side*(width/2-.18);
   a.box('#737970',x,.185,z,1.075,.065,.24,angle);
   if(!byTower&&Math.round(t*10)%33===6){
    a.box('#333c37',x,.224,z,.65,.02,.28,angle);
    for(let j=-3;j<=3;j++)a.box('#7d847b',x+dx*j*.08,.242,z+dz*j*.08,.025,.025,.28,angle);
    report.drains++;
   }
  }
 }
 addMarketTowerPaving(root,marketSurface);
 // Repaired Wu Temple gate: three stepped glazed roofs, dark timber posts,
 // blue/green painted brackets and yellow lanterns, as visible in the 2022 photos.
 const wp={x:wuTemple.position[0],z:wuTemple.position[1],angle:wuTemple.angle},wa=createArchitecture(heritageMaterials,{enclosedGables:true});
 wa.courtyard(26,96,18.3,0,5.5);
 // The theatre faces its audience across the court. The elevated platform has
 // side aisles, a low stone balustrade and a recessed timber backdrop.
 wa.box('brick',0,.96,25,15.6,1.9,8.6);
 wa.hall({z:25,w:15.3,d:8.3,h:4.15,base:2.02,bays:3,open:true,hip:true,yaw:Math.PI,mat:'green',painted:true});
 wa.box('wood',0,4.0,27.6,14.6,3.86,.28);
 for(let panel=-3;panel<=3;panel++){
   wa.box('dark',panel*1.75,4.15,27.37,1.57,2.9,.12);
   wa.box('gateWood',panel*1.75,3.27,27.28,1.25,.86,.08);
   for(const dx of [-.43,0,.43])wa.box('ivory',panel*1.75+dx,4.68,27.27,.065,1.12,.08,0,true);
 }
 for(const side of [-1,1]){
   wa.rail(side*.36,20.68,side*7.47,20.68,1.98,'stone');
   lantern(wp,side*3.55,5.42,20.62,true);
 }
 // Three sides of the offering porch are open. Its transverse glazed roof,
 // lanterns and raised stone approach are clearly visible from the courtyard.
 wa.hall({z:-7,w:16.7,d:9.6,h:4.8,base:.88,bays:5,open:true,through:true,hip:true,mat:'green',painted:true});
 wa.roof(0,5.57,.32,6.7,8.9,2.35,{yaw:Math.PI/2,mat:'green'});
 wa.box('stone',0,.42,.5,7.4,.82,5.55);
 for(let step=0;step<5;step++)wa.box('stone',0,.09*(step+1),5.25-step*.46,5.15,.18*(step+1),.48);
 for(const side of [-1,1]){
   wa.column(side*3.35,.88,2.65,4.75,.27,'gateWood');
   wa.rail(side*3.62,-1.8,side*3.62,2.9,.86,'stone');
   wa.beam([side*2.75,.39,5.43],[side*2.75,1.51,3.18],.21,'stone');
   lantern(wp,side*3.32,4.62,3.13,true);
   wa.tree(side*8.4,6.3,6.25,1.4);
 }
 wa.hall({z:-33,w:18.8,d:10,h:5.65,base:.85,bays:5,hip:true,through:true,mat:'green',wall:'red',painted:true});
 for(const side of [-1,1])for(const z of [11,-20])wa.hall({x:side*10.45,z,w:15.3,d:4.2,h:3.4,bays:5,yaw:-side*Math.PI/2});
 // Cast-bronze pagoda burner photographed in the forecourt. The open tiers
 // stand on a round belly and three feet, with the stair approach clear.
 const burnerX=-3.6,burnerZ=9.8;
 const bowl=new T.LatheGeometry([[.4,0],[.64,.13],[.84,.54],[.8,.89],[.68,1.12]].map(p=>new T.Vector2(...p)),16);
 wa.add(bowl,'bronze',[burnerX,.43,burnerZ]);bowl.dispose();
 for(let k=0;k<3;k++)wa.column(burnerX+Math.sin(k*Math.PI*2/3)*.42,.08,burnerZ+Math.cos(k*Math.PI*2/3)*.42,.51,.12,'bronze');
 for(let level=0;level<3;level++){
   const r=.78-level*.16,y=1.52+level*.86;
   for(let k=0;k<6;k++)wa.column(burnerX+Math.sin(k*Math.PI/3)*r,y,burnerZ+Math.cos(k*Math.PI/3)*r,.69,.055,'bronze');
   const cap=new T.CylinderGeometry(r*.4,r*1.34,.23,6);
   wa.add(cap,'bronze',[burnerX,y+.75,burnerZ]);cap.dispose();
 }
 wa.column(burnerX,4.14,burnerZ,.36,.073,'bronze');
 for(const [x,y,w]of [[0,6,6.6],[-6,4.6,5.7],[6,4.6,5.7]]){
  wa.roof(x,y,45,w,4.4,1.55,{mat:'green',hip:true});
  for(const side of [-1,1]){wa.column(x+side*(w/2-.5),.35,46.2,y-.35,.21,'wood');wa.box('stone',x+side*(w/2-.5),.35,46.2,.7,.6,.7);}
  for(let u=x-w/2+.6;u<x+w/2;u+=.62)for(let tier=0;tier<3;tier++){
   const [xx,yy,zz]=at(wp,u,y-.15-tier*.22,46.7);
   a.box(tier%2?'#467d85':'#36576d',xx,yy,zz,.65-tier*.12,.12,.6,wp.angle);
  }
 }
 const templeRoot=wa.finish();templeRoot.name='武庙 · 实景参考建筑';templeRoot.position.set(wp.x,0,wp.z);templeRoot.rotation.y=wp.angle;root.add(templeRoot);
 const mijiaRoot=createMijiaCourtyard(heritageMaterials),wenmiaoScreen=createWenmiaoStreetScreen(heritageMaterials);
 root.add(mijiaRoot,wenmiaoScreen);
 board(wp,'威靈震疊',0,4.8,47,5.2,.9,'#294d6c','#e1bf6a');
 board(wp,'平遥武庙',-7.2,2,47,2.3,.65,'#514535','#dfc27f');
 for(const side of [-1,1]){lantern(wp,side*1.8,4.05,47,true);for(let u=4;u<8.4;u+=.34)timber(wp,'#554c40',side*u,1.65,47,.1,2.6,.14);}
 // One sign atlas and one merged mesh per spatial cell, never one texture per shop.
 const atlas=document.createElement('canvas');atlas.width=2048;const ctx=atlas.getContext('2d');
 const labelKey=p=>`${p.text}|${p.bg}|${p.ink}|${p.vertical?'v':'h'}`;
 const unique=[...new Set(labelRows.map(labelKey))],columns=4,cellW=512,cellH=128;
 const atlasRows=2**Math.ceil(Math.log2(Math.max(16,Math.ceil(unique.length/columns))));atlas.height=atlasRows*cellH;
 if(atlas.height>8192)throw new Error('Ancient-street sign atlas capacity exceeded');
 unique.forEach((key,i)=>{const [text,bg,ink,orientation]=key.split('|'),x=i%columns*cellW,y=Math.floor(i/columns)*cellH;ctx.fillStyle=bg;ctx.fillRect(x,y,cellW,cellH);ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.strokeRect(x+9,y+9,494,110);ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';
  if(orientation==='v'){ctx.save();ctx.translate(x,y);ctx.scale(10,1);ctx.font='bold 35px "Songti SC",serif';[...text].forEach((ch,j)=>ctx.fillText(ch,256/10,128*(j+1)/(text.length+1)));ctx.restore();}
  else{ctx.font='bold 64px "Songti SC",serif';ctx.fillText(text,x+256,y+66,470);}
 });
 const texture=new T.CanvasTexture(atlas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 const signMaterial=new T.MeshStandardMaterial({map:texture,roughness:.8,emissive:'#f5d8a1',emissiveMap:texture,emissiveIntensity:0,side:T.DoubleSide});lampMaterials.push(signMaterial);
 const labels=new Map();
 for(const p of labelRows){
  const index=unique.indexOf(labelKey(p)),x=index%columns/4,y=Math.floor(index/columns)/atlasRows;
  const key=`${Math.floor(p.position[0]/160)}:${Math.floor(p.position[2]/160)}`;if(!labels.has(key))labels.set(key,{p:[],uv:[]});const b=labels.get(key),c=Math.cos(p.angle),s=Math.sin(p.angle);
  const points=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[p.position[0]+u*p.w/2*c,p.position[1]+v*p.h/2,p.position[2]-u*p.w/2*s]);
  const uv=[[x,1-y-1/atlasRows],[x+1/4,1-y-1/atlasRows],[x+1/4,1-y],[x,1-y]];
  for(const i of [0,1,2,0,2,3]){b.p.push(...points[i]);b.uv.push(...uv[i]);}
 }
 for(const b of labels.values()){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.computeVertexNormals();g.computeBoundingSphere();const mesh=new T.Mesh(g,signMaterial);mesh.name='古城木匾文字';fineRoot.add(mesh);}
 const frontage=shell.finish();
 controllers.push(frontage,skin.finish());
 // Warm bounce from shop lights along the original brickwork and eaves.
 const wash=new Map();
 for(const mesh of frontage.meshes){
  const kind=mesh.name.split('-')[1].split(':')[0];
  const level={brick:.058,roof:.095,wood:.125,stone:.052}[kind];
  if(level){mesh.material.emissive.set('#ffaf40');wash.set(mesh.material,level);}
 }
 a.finish();pavement.finish();yard.finish();
 const windows=windowBatch.finish();windows.name='古城花窗与院落透光';
 windows.traverse(o=>{if(o.material)o.material.emissive.set('#ffca7b');});
 const lanternLighting=createLanternLighting(root,lanternPositions);
 report.windowLightPanes=windows.children.reduce((n,m)=>n+m.count,0);report.nearbyLightBudget=4;
 // Keep a luminous silhouette when the lantern ribs are too small to see.
 const distantShade=new T.IcosahedronGeometry(.5,0);
 const lanternGroup=lanternBatch.finish();lanternGroup.name='古城发光灯笼';
 for(const mesh of lanternGroup.children){mesh.material.emissive.set('#ff852a');mesh.material.emissiveIntensity=0;lampMaterials.push(mesh.material);}
 root.userData.streetDetailReport=report;
 const fineMeshes=[];fineRoot.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingSphere();fineMeshes.push(o);}});
 const center=new T.Vector3(),lastDetailCamera=new T.Vector3(Infinity,Infinity,Infinity);
 return {root,report,setNight(value){controllers.forEach(c=>c.setNight(value));for(const [mat,level] of wash)mat.emissiveIntensity=value?level:0;lampMaterials.forEach(m=>m.emissiveIntensity=value?(m===signMaterial?.75:1.65):0);setWindowNight(root,value);lanternLighting.setNight(value);},
  update(camera,now=performance.now()){lanternLighting.update(camera,now);if(camera.position.distanceToSquared(lastDetailCamera)<.25)return false;lastDetailCamera.copy(camera.position);let changed=false;
    for(const mesh of lanternGroup.children){
      const sphere=mesh.boundingSphere;
      const distance=camera.position.distanceTo(sphere.center)-sphere.radius;
      const detailed=stableDetailVisibility(mesh.geometry===shade,distance,180,225);
      mesh.geometry=detailed?shade:distantShade;
    }
    for(const m of fineMeshes){const sphere=m.isInstancedMesh?m.boundingSphere:m.geometry.boundingSphere;center.copy(sphere.center).applyMatrix4(m.matrixWorld);const distance=camera.position.distanceTo(center)-sphere.radius,visible=stableDetailVisibility(m.visible,distance,150,190);if(visible!==m.visible){m.visible=visible;changed=true;}}for(const site of [templeRoot,mijiaRoot,wenmiaoScreen]){const detail=site.userData.detail,visible=stableDetailVisibility(detail.visible,camera.position.distanceTo(site.position),220,260);if(visible!==detail.visible){detail.visible=visible;changed=true;}}return changed;},
  dispose(){const geos=new Set([shade,distantShade]),mats=new Set(),maps=new Set();root.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)mats.add(o.material);});Object.values(heritageMaterials).forEach(m=>mats.add(m));for(const m of mats){for(const k of ['map','bumpMap','emissiveMap'])if(m[k])maps.add(m[k]);m.dispose();}maps.forEach(t=>t.dispose());geos.forEach(g=>g.dispose());root.removeFromParent();},
 };
}
