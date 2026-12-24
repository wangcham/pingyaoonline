import {townShopPlots,townStreetAxis} from './town-school-data.js';
import {schoolLocal,schoolWorld,schoolClearance} from './school-sites-data.js';
import {addTownSchoolVillages} from './town-school-villages.js';
import {clearanceRect,clearancePolygonsOverlap} from './road-clearance.js';
import {addParkedScooters} from './street-scooters.js';

// The same local frame runs along each frontage, with the campus at negative v.
// Only the Amap matches in town-school-pois.json receive named shop signs.
export function addTownSchoolStreets(s,survey,surfaces){
 const ninggu=survey.id==='ninggu',axis=u=>townStreetAxis(survey.id,u),half=ninggu?6.3:4.5;
 const [gu,gv]=survey.gate,from=ninggu?-350:-65,to=ninggu?350:210;
 const street={shops:[],scooters:[],lamps:[],stops:[],trees:[],grounds:[]};
 s.root.userData.townStreet=street;
 const box=(col,u,y,v,w,h,d,a=0)=>s.box(col,u,s.ground(u,v)+y,v,w,h,d,a);
 const pad=(u,v,w,d,color,y,kind='paving')=>surfaces.polygon(clearanceRect(u,v,w,d),color,y,kind);
 const strip=(u1,u2,offset,width,col,y,kind='asphalt')=>surfaces.strip([u1,axis(u1)+offset],[u2,axis(u2)+offset],width,col,y,kind);
 const inRoad=r=>!schoolClearance.clear(r.map(p=>schoolWorld(survey,...p)));
 const cross=ninggu?-120:-67;
 // Pingmeng Road is already in the county road network. Follow its centreline;
 // the separate Ninggu intersection lies beyond that network's western edge.
 if(ninggu){
  surfaces.strip([cross,-275],[cross,94],6.4,'#85847a',.142,'asphalt');
  surfaces.strip([143,-73],[143,56],3.2,'#b1a184',.141,'soil');
  surfaces.strip([135,50],[330,63],3,'#ac9c83',.144,'soil');
 }else{
  surfaces.strip([cross,-320],[cross,59],6.1,'#777973',.146,'asphalt');
  surfaces.strip([-64,-45],[75,-45],3.5,'#a59d8b',.147,'ground');
 }
 strip(from,to,0,half*2,'#626966',.163);
 for(const side of [-1,1]){
  for(const [a,b] of ninggu&&side===1?[[from,cross-4],[cross+4,to]]:[[from,to]]){
   const foot=ninggu?(side===1?14:12.5):7.6;
   strip(a,b,-side*(half+foot/2),foot,'#bab3a5',.19,'paving');
   strip(a,b,-side*(half-.28),.115,'#e6e1cc',.182);
   for(const [l,r] of side===1&&a<gu&&b>gu?[[a,gu-7.8],[gu+7.8,b]]:[[a,b]]){
    s.line('#c7c3b2',[l,axis(l)-side*(half+.13)],[r,axis(r)-side*(half+.13)],.23,.17,.23);
   }
  }
 }
 for(let u=from+2;u<to-4;u+=7.5)if(Math.abs(u-cross)>6&&Math.abs(u-gu)>6)strip(u,u+3.7,0,.14,'#d8b967',.183);
 for(let i=0;i<6;i++){
  const u=gu+(i-2.5)*.84;
  pad(u,axis(u),.42,2*half-1.6,'#e9e4d6',.188,'stone');
 }
 pad(gu,(gv+axis(gu)-half)/2,15.4,axis(gu)-half-gv,'#b8b5a9',.216);
 // Shallow tiled shop houses with real recessed doors, shutters, glazing and
 // projecting metal awnings. Local photographs guide the palette of named bays.
 const occupied=survey.buildings.map(b=>clearanceRect(b.u,b.v,b.w,b.d));
 for(const [i,p] of townShopPlots(survey).entries()){
  const {u,v,w,d,face,side,levels,name,gateSide}=p,ring=clearanceRect(u,v,w,d);
  if(inRoad(ring)||occupied.some(r=>clearancePolygonsOverlap(ring,r)))continue;
  occupied.push(ring);street.shops.push(p);
  const a=side>0?0:Math.PI,base=s.ground(u,v);
  const wall=gateSide?(ninggu?'#e1dfd2':'#9e9d90'):['#b49e84','#c2bbac','#bfac91','#9c9d92','#cdc3b0'][i%5];
  const b=s.building({...p,name:name??'沿街门面',heightSource:'street-photo-and-image-estimate',confidence:.3,neighbour:true,type:'commercial',color:wall,trimColor:'#b4afa2',roofColor:['#72796f','#696f68','#707e80'][i%3],storeyHeight:3.55},{windows:false,photoLevels:true});
  const put=(c,x,y,z,width,h,depth)=>box(c,u+side*x,y,face+side*z,width,h,depth);
  const pane=(x,y,z,width,h)=>s.glass('#466069',u+side*x,base+y,face+side*z,width,h,.08);
  const ink=p.ink,bg=p.bg??['#74847d','#927663','#647880','#8f6556'][i%4],shutter=!name&&i%3===1;
  put('#736c5f',0,.34,.05,w,.48,.16);
  put('#cdc7b7',0,.22,.46,w-.32,.19,.9);
  if(gateSide&&ninggu){
   for(let x=-w/2+.32;x<w/2;x+=.32)put('#bdbcb4',x,4,.015,.014,7.4,.022);
   for(let y=.5;y<b.h;y+=.33)put('#bdbcb4',0,y,.021,w,.014,.025);
  }
  if(shutter){
   put('#888c86',0,1.61,.13,w-.75,2.57,.11);
   for(let j=0;j<19;j++)put('#a4a9a0',0,.42+.13*j,.21,w-.85,.026,.04);
  }else{
   put('#354340',0,1.64,.09,w-.68,2.67,.14);
   for(const j of [-1,1]){
    pane(j*(w/4+.34),1.78,.19,w/2-1.45,2.05);
    pane(j*.45,1.64,.24,.84,2.49);
    put('#cec6af',j*.09,1.62,.32,.045,.49,.07);
    for(const dx of [.9,w/2-.35])put('#d1cebf',j*dx,1.63,.27,.08,2.63,.08);
    put('#c2c7bc',j*(w/4+.34),2.38,.27,w/2-1.42,.055,.055);
    if(name)for(let k=0;k<5;k++)put(['#b65d43','#e6c88a','#8d9c7d','#d4d6cd'][(i+k)%4],j*(1.12+k*(w/2-1.7)/5),.94,.3,.32,.35+.09*(k%3),.09);
   }
  }
  put(bg,0,3.53,.21,w-.08,1.16,.36);
  put('#d6cfbe',0,4.16,.26,w,.095,.59);
  if(name){
   const sign=s.sign(name,u,base+3.55,face+side*.407,Math.min(w-.4,[...name].length*1.24+1.1),1.08,a,bg,ink);
   sign.name=survey.name+'沿街 · '+name;
   const canvas=sign.material.map.image,ctx=canvas.getContext('2d');
   canvas.width=Math.round(sign.geometry.parameters.width*132);canvas.height=144;
   ctx.fillStyle=bg;ctx.fillRect(0,0,canvas.width,144);ctx.fillStyle=ink;ctx.font='bold 108px "PingFang SC",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(name,canvas.width/2,76,canvas.width-24);sign.material.map.needsUpdate=true;
  }
  if(levels===2){
   for(let j=-2;j<=2;j++){
    const x=j*(w-.9)/5;
    put('#ddd9ca',x,5.64,.08,(w-.9)/5,1.88,.17);
    pane(x,5.64,.19,(w-.9)/5-.1,1.72);
    put('#c7c6ba',x,6.02,.25,(w-.9)/5,.048,.06);
   }
   put('#aaa99d',0,4.67,.2,w-.62,.09,.45);
   put('#d3cfc2',0,b.h+.17,.13,w,.15,.44);
  }
  if(i%3===0||name==='文渊书店'||name==='艾尚美学'){
   put(name==='文渊书店'?'#426487':bg,0,2.99,.72,w-.26,.11,1.45);
   for(const x of [-1,1])put('#525b54',x*(w/2-.41),3.06,.67,.065,.15,1.31);
  }
  if(name==='文渊书店')for(const dx of [-1,1]){
   const x=u+dx*(w/2-.84);
   s.part('globe','#bd392c',x,base+2.63,face+1.1,.52,.56,.52);
   box('#d4a54b',x,2.21,face+1.1,.05,.34,.05);
  }
 }
 function lamp(u,side){
  const v=axis(u)-side*(half+1.08);
  if(inRoad(clearanceRect(u,v,.6,.6)))return;
  box('#606863',u,.49,v,.39,.79,.39);box('#747e7d',u,3.88,v,.125,7.5,.125);
  box('#87928d',u,7.54,v-side*.18,.16,.14,1.68);box('#384e60',u,7.82,v-side*.76,1.24,.12,.93);
  box('#d0d3c9',u,7.45,v+side*.73,.45,.17,.92);s.lampGlass('#e1d3a1',u,s.ground(u,v)+7.36,v+side*.73,.41,.08,.82);
  street.lamps.push([u,v]);
 }
 const bus=ninggu?-99:145;
 for(const side of [1,-1])for(let u=ninggu?-190:-52;u<(ninggu?174:198);u+=10){
  if(Math.abs(u-gu)<10||Math.abs(u-cross)<7||side===1&&Math.abs(u-bus)<8)continue;
  if((u-from+side*10)%30===0||!ninggu&&(u+52)%30===0){lamp(u,side);continue;}
  const v=axis(u)-side*(half+1.58);
  if(inRoad(clearanceRect(u,v,2.1,2.1)))continue;
  pad(u,v,1.68,1.68,'#786a54',.22,'soil');
  for(const j of [-1,1]){box('#b4b19f',u+j*.86,.28,v,.09,.18,1.82);box('#b4b19f',u,.28,v+j*.86,1.66,.18,.09);}
  s.trees.tree({x:u,z:v,base:.23,height:4.6+Math.abs(u%3)*.48,crown:3.1},4000+u+side);
  street.trees.push([u,v]);
 }
 for(const p of street.shops.filter(p=>p.name&&Math.abs(p.u-gu)>9&&Math.abs(p.u-bus)>5)){
  if(street.scooters.length>=30)break;
  for(let j=0;j<3;j++)street.scooters.push({u:p.u+j*1.02-1.02,v:p.face+p.side*(3.1+(j%2)*.18),angle:(p.side>0?0:Math.PI)+.18*j-.12});
 }
 addParkedScooters(s.root,street.scooters,(u,v)=>s.ground(u,v)+.19);
 const v=axis(bus)-half-1.83,stop=ninggu?'宁固镇政府':'岳壁乡',route=ninggu?'平遥17路':'平遥202路';
 for(const x of [-2.5,2.5])box('#47645c',bus+x,1.56,v,.1,2.84,.13);
 box('#427068',bus,3.03,v,5.65,.16,1.78);box('#d5d6c9',bus,2.86,v+.74,5.56,.21,.16);
 box('#5c7873',bus,1.81,v-.21,5.11,1.98,.16);
 s.sign(stop+'  '+route,bus,s.ground(bus,v)+2.36,v-.11,4.9,.75,0,'#21675e','#f2ebd1').name=stop+'站牌';
 for(let j=0;j<3;j++){box('#d8d6c4',bus+j*1.5-1.5,1.44,v-.11,1.32,.92,.04);for(let k=0;k<5;k++)box('#778a80',bus+j*1.5-1.5,1.15+k*.13,v-.078,1.09,.025,.023);}
 for(const x of [-1.8,1.8])box('#4c5450',bus+x,.43,v+.48,.11,.52,.45);
 box('#996c4c',bus,.74,v+.48,4.38,.1,.48);street.stops.push({u:bus,v,stop,route});
 // Retain the earthen field and the two paved activity areas visible from above.
 // Draw only modest practice markings, without implying a regulation stadium.
 const center=schoolLocal(survey,ninggu?[876,486]:[735,494]),[x,z]=center;
 const w=ninggu?72:12,d=ninggu?40:24;
 for(const j of [-1,1]){
  s.line('#ddd5b5',[x-w/2,z+j*d/2],[x+w/2,z+j*d/2],.095,.016,.35);
  s.line('#ddd5b5',[x+j*w/2,z-d/2],[x+j*w/2,z+d/2],.095,.016,.35);
 }
 if(ninggu){
  // Sparse, worn grass inside the hard-packed perimeter.
  for(let j=-4;j<=4;j++){
   const t=z+j*4.32;
   pad(x,t,71.7,4.31,j%2?'#929367':'#989568',.336,'ground');
  }
  for(let i=0;i<40;i++){
   const p=a=>[x+5.8*Math.cos(a),z+5.8*Math.sin(a)];
   s.line('#ddd5b5',p(i*Math.PI/20),p((i+1)*Math.PI/20),.095,.015,.35);
  }
  s.line('#ddd5b5',[x,z-d/2],[x,z+d/2],.1,.016,.35);
  for(const side of [-1,1]){
   const u=x+side*w/2;
   for(const k of [-1,1]){
    box('#e1dfcb',u,1.54,z+k*2.65,.1,2.4,.1);
    box('#acb3a4',u+side*.77,.4,z+k*2.65,1.6,.095,.09);
   }
   box('#e1dfcb',u,2.75,z,.11,.1,5.4);
   for(let j=-8;j<=8;j++)box('#b4bbab',u+side*1.54,1.43,z+j*.325,.025,2.14,.025);
   for(let j=0;j<=8;j++)box('#b4bbab',u+side*1.54,.38+j*.26,z,.025,.024,5.31);
   for(const k of [-1,1]){
    box('#a6aea0',u+side*.77,2.48,z+k*2.65,1.63,.07,.07);
    box('#a6aea0',u+side*1.54,1.44,z+k*2.65,.07,2.15,.07);
   }
   box('#a6aea0',u+side*1.54,2.48,z,.08,.07,5.38);
  }
 }else{
  for(const j of [-1,1])box('#547367',x+j*6.25,1.62,z,.092,2.56,.092);
  for(let i=0;i<9;i++)box('#605f51',x,1.83+i*.117,z,12.46,.017,.017);
  for(let i=-32;i<=32;i++)box('#696856',x+i*.19,2.3,z,.014,.96,.014);
  box('#f0ecd9',x,2.8,z,12.55,.065,.042);
 }
 street.grounds.push({x,z,w,d});
 addTownSchoolVillages(s,survey,surfaces);
}
