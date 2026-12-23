import * as T from 'three';
import {townSchoolGate,townSchoolFront} from './town-school-facades.js';
import {setWindowNight} from './building-lighting.js';
import {createUrbanBatch} from './urban-batch.js';
import {clearanceRect,clearancePolygonsOverlap} from './road-clearance.js';
import {pointInRing} from './geography.js';
import {stableDetailVisibility} from './render-stability.js';

// Photo-informed construction details. Dimensions and unphotographed fittings
// remain explicit approximations; this module never changes a surveyed footprint.
export function createCampusRefinement(s,survey){
 const group=new T.Group();group.name='校园近景建筑细部';s.root.add(group);
 const batch=createUrbanBatch(group),items={buildings:[],entrances:[],features:[],facilities:[]};
 const box=(...args)=>batch.box(...args),parts=[];
 const tube=(a,b,r=.035,color='#82918a')=>parts.push({a,b,r,color});
 function vocationalGate(pos,put,sign){
  // Front elevation traced in proportion to the north-gate photo. The back and
  // absolute dimensions are estimated. All x values are across the entrance.
  const stone='#30383e',tiles=['#374047','#394249','#363e45','#384149','#3a434a'];
  function clad(left,right,bottom,top,front,depth,columns){
   const height=top-bottom;
   const width=right-left,center=(left+right)/2;
   put(stone,center,bottom+height/2,front-depth/2,width,height,depth);
   const rows=Math.round(height/.48),rowHeight=height/rows,tileWidth=width/columns;
   for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
    put(tiles[(row*3+col*2)%tiles.length],left+(col+.5)*tileWidth,bottom+(row+.5)*rowHeight,front+.012,tileWidth-.014,rowHeight-.014,.034);
   }
   put('#50575b',center,top-.028,front-depth/2,width+.04,.055,depth+.055);
  }
  clad(-22,-11.35,0,3.48,.32,.88,8);
  clad(-11.4,-9.28,0,10,.36,1.25,2);
  clad(-9.9,-5.65,0,3.55,.55,1.45,4);
  clad(-9.9,-6.72,3.55,4.93,.55,1.45,3);
  // The louvers fill a rectangular recess above the side wing.
  put('#343d42',-5.75,4.24,.09,.2,1.38,.85);
  for(let i=0;i<6;i++)put('#818c90',-6.22,3.66+i*.242,.43,1.02,.09,.29);
  put('#242b30',-7.78,.16,.57,4.22,.32,.13);

  function letterPanel(name,content,x,y,w,h,{background=null,ink='#cdd3d1',font='Kaiti SC, STKaiti, KaiTi, serif',emblem=false}={}){
   const mesh=sign('',x,y,w,h,'#ffffff',ink);
   const canvas=document.createElement('canvas');canvas.width=192;canvas.height=Math.round(192*h/w);
   const ctx=canvas.getContext('2d');
   if(background){ctx.fillStyle=background;ctx.fillRect(0,0,canvas.width,canvas.height);}
   else {mesh.material.transparent=true;mesh.material.alphaTest=.1;}
   ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';
   if(emblem){ctx.beginPath();ctx.arc(96,86,58,0,Math.PI*2);ctx.fill();}
   const chars=[...content],top=emblem?166:38,step=(canvas.height-top-38)/chars.length;
   ctx.font=`600 ${Math.min(155,step*.9)}px ${font}`;
   chars.forEach((char,i)=>ctx.fillText(char,96,top+(i+.5)*step));
   mesh.name=name;mesh.material.map.image=canvas;mesh.material.map.needsUpdate=true;group.add(mesh);
  }
  letterPanel('职中北门竖向校名',survey.mapName,-10.62,6.55,.64,4.94);
  letterPanel('北门山西省竖字','山西省',-9.87,7.35,.46,1.84);
  for(const x of [-10.95,-10.62,-10.29])put('#b6c0c3',x,2.17,.406,.065,3.18,.055);
  for(const [i,width] of [.76,.62,.45].entries())put('#b8c4c9',-10.03,9.23-i*.142,.414,width,.091,.063);
  put('#9ca7ae',-10.03,9.84,.47,.066,1.83,.065);
  letterPanel('北门左竖牌','平遥开放大学',-9.3,2.1,.57,2.45,{background:'#d5d9db',ink:'#30383e'});
  // The small red inscription is unresolved in the source. Reproduce its color and spacing.
  put('#d1d6d9',-8.37,2.1,.58,.5,2.45,.04);
  for(let i=0;i<14;i++)put('#9d5559',-8.37,3.1-i*.153,.61,.108+(i%2)*.025,.042,.009);
  letterPanel('北门右竖牌','平遥现代工程技术学校',-7.53,2.1,.56,2.45,{background:'#d5d9db',ink:'#435063',emblem:true});

  // A recognizable silver retractable leaf is parked at the right edge.
  const metal='#b4bdbd',rail='#838d8e';
  for(let i=0;i<10;i++){
   const x=6.05+i*.34;
   for(const z of [-.42,.42]){
    put(metal,x,.93,z,.045,1.54,.06);
    put(metal,x,1.7,0,.05,.065,.86);
    if(i<9){tube(pos(x,.39,z),pos(x+.34,1.42,z),.022,metal);tube(pos(x,1.42,z),pos(x+.34,.39,z),.022,metal);}
   }
   put(rail,x,.25,0,.11,.14,.81);
  }
  put('#8b989c',9.52,.93,0,.53,1.62,1.01);
  for(const z of [-.53,.53])put('#565d5b',9.52,.215,z,.26,.26,.08);
  items.features.push({kind:'dark-vertical-gate-tower',height:10,clearWidth:11},{kind:'north-gate-stepped-stone-wing'},{kind:'north-gate-retracted-silver-leaf'});
 }
 function building(b,p){
  if(p.neighbour)return;
  const angle=p.rotation??0,c=Math.cos(angle),sn=Math.sin(angle);
  const pos=(x,y,z)=>[b.u+x*c+z*sn,b.base+y,b.v-x*sn+z*c];
  const put=(col,x,y,z,w,h,d,a=0)=>box(col,...pos(x,y,z),w,h,d,a+angle);
  const pipe=(a,z,r,col)=>tube(pos(...a),pos(...z),r,col);
  const h=b.h,storey=h/b.levels;
  items.buildings.push(b.id);
  // Metal roofs have real standing seams and edge flashing.
  if(p.type==='shed'){
   for(let x=-b.w/2+.7;x<b.w/2;x+=1.35)put('#91a7af',x,h+.72,0,.045,.08,b.d-.25);
   for(const side of [-1,1])put('#465d6a',0,h+.72,side*(b.d/2-.12),b.w,.16,.16);
   return;
  }
  if((survey.id==='ninggu'&&p.name==='拱廊教学楼')||(survey.id==='yuebi'&&p.name==='校徽楼')){
   townSchoolFront(s,b,{group,items,pos,put,pipe,angle});
   return;
  }
  // A distinct glazed doorway stays visible over the ground-floor window grid.
  const entrySide=p.entrySide??(survey.id==='second-school'?-1:1),ez=entrySide*(b.d/2+.82);
  put('#4c605b',0,1.45,ez,3.4,2.9,.22);
  put('#55727a',0,1.45,ez+entrySide*.14,3.1,2.65,.08);
  for(const x of [-1.6,0,1.6])put('#dedfd2',x,1.45,ez+entrySide*.2,.08,2.9,.12);
  for(const x of [-.16,.16])put('#bec7ba',x,1.4,ez+entrySide*.3,.035,.5,.08);
  put('#c5c2b0',0,3.03,ez+entrySide*.3,4.4,.2,1.25);
  put('#a7a596',0,.07,ez+entrySide*.45,4,.14,1.1);
  items.entrances.push({building:b.id,position:pos(0,1.45,ez),side:entrySide});
  for(const side of [-1,1]){
   const z=side*(b.d/2+.42);
   for(const x of [-b.w/2+.65,b.w/2-.65]){
    pipe([x,.3,z],[x,h-.1,z],.045,'#a1aaa2');
    for(let y=1;y<h;y+=3)put('#e4e0d2',x,y,z,.19,.08,.17);
    put('#74867d',x,h-.1,z,.28,.27,.28);
   }
   // Small wall-mounted air conditioners, support brackets and louvres.
   for(let x=-b.w/2+5;x<b.w/2-3;x+=11)for(let f=1;f<b.levels;f+=2){
    const y=f*storey+.55;put('#bfc3b9',x,y,z,.85,.55,.4);
    for(let k=0;k<5;k++)put('#79857e',x,y-.18+k*.09,z+side*.22,.66,.025,.025);
    for(const dx of [-.32,.32])put('#69786e',x+dx,y-.35,z,.06,.15,.47);
   }
  }
  // Roof drains, skylights, vent caps and a short access ladder, all inside roof.
  for(let x=-b.w/2+3;x<b.w/2-2;x+=14){
   put('#92998f',x,h+.35,0,1.5,.35,1.2);
   put('#687f87',x,h+.57,0,1.38,.09,1.08);
   put('#d1d5c8',x,h+.62,0,.06,.04,1.1);
  }
  const lx=-b.w*.25,lz=-b.d*.15+1.52;
  for(const dx of [-.26,.26])pipe([lx+dx,h+.25,lz],[lx+dx,h+1.9,lz],.035);
  for(let y=h+.4;y<h+1.9;y+=.3)pipe([lx-.28,y,lz],[lx+.28,y,lz],.025);
  // School-specific façade articulation from the public photographs.
  if(survey.id==='vocational'&&p.galleryFace===0){
   for(const side of [1])for(let f=1;f<b.levels;f++){
    const z=side*(b.d/2+.8),y=f*storey;
    // Projecting slabs, opaque parapets and piers give the photographed galleries depth.
    put('#e5e3d8',0,y,z,b.w-.6,.22,1.6);
    put('#efeee5',0,y+.6,z+side*.7,b.w-.6,.95,.18);
    put('#c4c5b9',0,y+1.12,z+side*.7,b.w-.5,.1,.26);
    for(let x=-b.w/2+1.2;x<b.w/2;x+=3.8)put('#e9e8df',x,y+storey/2,z+side*.68,.22,storey,.22);
   }
   items.features.push({kind:'projecting-pale-galleries',building:b.id,depth:1.6});
  }
  if(survey.id==='experimental'){
   for(const side of [-1,1]){
    const z=side*(b.d/2+.36);
    for(let f=1;f<b.levels;f++)put('#ede5d4',0,f*storey,z,b.w,.16,.16);
    put('#cdbb98',0,h-.45,z,b.w,.8,.14);
    for(let x=-b.w/2+.5;x<b.w/2;x+=7.4)put('#e6dbc8',x,h/2,z,.32,h,.18);
   }
   items.features.push({kind:'red-brick-cream-bands',building:b.id});
  }
  if(survey.id==='pingyao-third-school'){
   for(const side of [-1,1])for(let x=-b.w/2+1;x<b.w/2;x+=Math.max(9,b.w/4))put('#b87554',x,h/2,side*(b.d/2+.22),.65,h,.24);
   items.features.push({kind:'ochre-red-piers',building:b.id});
  }
  if(survey.id==='gutao-second'&&p.name==='南教学主楼'){
   const z=b.d/2+.38;
   put('#b78658',0,h/2,z,7,h,.45);
   for(const x of [-3.2,3.2])put('#f0e9d5',x,h/2+1,z+.28,.26,h+2,.24);
   for(let f=0;f<b.levels;f++){
    put('#49656c',0,f*storey+storey*.6,z+.28,5.8,storey*.48,.1);
    for(const x of [-1.8,0,1.8])put('#c6d0ca',x,f*storey+storey*.6,z+.36,.06,storey*.48,.08);
   }
   put('#8c623e',0,h+.5,z,7,1,.6);
   const clock=s.sign('',...pos(0,h+.75,z+.5),1.6,1.6,angle,'#d9ddd0','#263a38');
   const ctx=clock.material.map.image.getContext('2d');ctx.fillStyle='#e4e7dc';ctx.fillRect(0,0,1024,192);
   ctx.strokeStyle='#52635e';ctx.lineWidth=8;ctx.beginPath();ctx.ellipse(512,96,82,82,0,0,Math.PI*2);ctx.stroke();
   for(let i=0;i<12;i++){const a=i*Math.PI/6;ctx.beginPath();ctx.moveTo(512+Math.sin(a)*67,96-Math.cos(a)*67);ctx.lineTo(512+Math.sin(a)*77,96-Math.cos(a)*77);ctx.stroke();}
   ctx.beginPath();ctx.moveTo(512,43);ctx.lineTo(512,96);ctx.lineTo(552,116);ctx.stroke();
   // A square canvas avoids stretching the analogue dial into an ellipse.
   const canvas=document.createElement('canvas');canvas.width=canvas.height=192;canvas.getContext('2d').drawImage(clock.material.map.image,416,0,192,192,0,0,192,192);clock.material.map.image=canvas;clock.material.map.needsUpdate=true;
   items.features.push({kind:'clock-frontispiece',building:b.id});
  }
  if(survey.id==='second-school'&&p.pale&&p.id==='central-north'){
   const z=-b.d/2-.31;
   for(const x of [-9,-4.5,0,4.5,9]){
    put('#a85d43',x,h/2,z,1,h,.32);
    for(let f=1;f<b.levels;f++)put('#d2aa7c',x,f*storey,z-.14,1.25,.18,.18);
   }
   put('#a2613e',0,3.5,z-1.1,13,.35,2.4);
   put('#d1ad6f',0,3.7,z-2.27,13.2,.12,.15);
   items.features.push({kind:'red-entry-piers',building:b.id});
  }
 }
 function hechengFrontage(put,sign){
  // The frontal photograph measures 268:126 in pixels. The height, world
  // scale and unphotographed back are estimates. Grade at this frontage is .17.
  const left=-14.25,right=-8.55,middle=(left+right)/2,width=right-left,grade=.17;
  const h=2.68,plinth=.80,depth=1.50,front=.60,cheek=.24,red='#bc6958';
  const bottom=grade+plinth,ledge=grade+h-.27;
  for(const z of [front-cheek/2,front-depth+cheek/2]){
   put('#77766b',middle,grade+plinth/2,z,width,plinth,cheek);
   put(red,middle,(grade+h+bottom)/2,z,width,h-plinth,cheek);
  }
  put(red,middle,ledge+.135,front-depth/2,width,.27,depth-2*cheek);
  put(red,left+.12,(grade+ledge)/2,front-depth/2,.24,ledge-grade,depth-2*cheek);
  put('#ede7d8',(left-18.05)/2,grade+1.385,-.13,left+18.05,2.77,.36);
  put('#f2ebdc',(left-18.05)/2,grade+2.81,-.13,left+18.12,.12,.51);

  // Draw the visible dressed-stone faces as three staggered courses. The
  // tonal variation follows the grey mottling in the photos, not a photo decal.
  const stone=sign('',middle,grade+plinth/2,front+.004,width,plinth,'#ffffff','#555555');
  const tile=document.createElement('canvas');tile.width=1024;tile.height=144;
  const ctx=tile.getContext('2d');ctx.fillStyle='#969287';ctx.fillRect(0,0,1024,144);
  let seed=531;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let row=0;row<3;row++){
   let x=row%2?-54:0;const top=row*48;
   while(x<1024){
    const w=Math.round(77+rand()*62),tone=Math.round(102+rand()*44);
    ctx.fillStyle='rgb('+[tone+1,tone,tone-6].join(',')+')';ctx.fillRect(x+1,top+1,w-2,46);
    ctx.save();ctx.beginPath();ctx.rect(x+1,top+1,w-2,46);ctx.clip();
    for(let spot=0;spot<105;spot++){
     ctx.fillStyle=rand()<.45?'rgba(239,234,216,.23)':'rgba(51,54,47,.18)';
     ctx.fillRect(x+rand()*w,top+rand()*48,1+rand()*12,1+rand()*5);
    }
    ctx.restore();x+=w;
   }
  }
  stone.material.map.image=tile;stone.material.map.needsUpdate=true;stone.material.emissive.set(0);stone.name='和诚中学 · 错缝灰石基座';group.add(stone);
  const letters=sign('',middle,grade+1.91,front+.026,4.72,.92,'#ffffff','#ceaa69');
  const panel=document.createElement('canvas');panel.width=1024;panel.height=200;
  const ink=panel.getContext('2d');ink.textAlign='center';ink.textBaseline='middle';ink.font='bold 184px "STXingkai","KaiTi","STKaiti",serif';
  const text='平遥和诚中学',step=167;
  for(const [i,char] of [...text].entries()){
   const x=95+i*step;
   ink.fillStyle='#685233';ink.fillText(char,x+3,106,162);
   ink.fillStyle='#ad8145';ink.fillText(char,x+1,103,162);
   ink.fillStyle='#dfbb73';ink.fillText(char,x,101,162);
  }
  letters.material.map.image=panel;letters.material.map.needsUpdate=true;letters.material.transparent=true;letters.material.alphaTest=.1;letters.material.emissive.set(0);
  letters.name='和诚中学 · 金色题字';group.add(letters);
  // Show the straight dark slatted leaf abutting the right-hand return in
  // both dated and undated exterior photographs. Its extension varies.
  const end=-5.68,gateZ=front-depth/2,span=end-right+.25,mid=end-span/2;
  for(const y of [.20,.31,1.84,1.98])put('#37403e',mid,grade+y,gateZ,span,.085,.16);
  const bars=Math.round(span/.185);
  for(let i=0;i<=bars;i++)put('#464c48',end-i*span/bars,grade+1.08,gateZ,.045,1.57,.075);
  put('#393f3d',end,grade+1.1,gateZ,.12,1.98,.19);
  items.features.push({kind:'hecheng-red-stone-name-wall',width,height:h,plinth,depth,clearWidth:11},{kind:'hecheng-frontage-slats'});
 }
 function gate(gu,gv,a){
  const c=Math.cos(a),sn=Math.sin(a),base=s.ground(gu,gv);
  const pos=(x,y,z)=>{if(survey.id==='experimental')x=-x;return [gu+x*c+z*sn,base+y,gv-x*sn+z*c];};
  const put=(col,x,y,z,w,h,d)=>box(col,...pos(x,y,z),w,h,d,a);
  const sign=(text,x,y,z,w,h,bg,ink)=>s.sign(text,...pos(x,y,z),w,h,a,bg,ink);
  if(survey.id==='ninggu'||survey.id==='yuebi'){
   townSchoolGate(survey.id,{batch,group,pos,put,sign,tube,items});
   return;
  }
  if(survey.id==='vocational'){
   vocationalGate(pos,put,(text,x,y,w,h,bg,ink)=>sign(text,x,y,.626,w,h,bg,ink));
   return;
  }
  const verticalSign=(text,x,y,z,w,h,bg,ink)=>{
   const mesh=sign('',x,y,z,w,h,bg,ink),canvas=document.createElement('canvas');canvas.width=192;canvas.height=1536;
   const ctx=canvas.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,192,1536);ctx.fillStyle=ink;ctx.font='bold 112px "PingFang SC",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
   [...text].forEach((char,i)=>ctx.fillText(char,96,80+(i+.5)*1376/text.length));mesh.material.map.image=canvas;mesh.material.map.needsUpdate=true;
  };
  // Gate leaves are folded at the edge; retain the central eleven metre passage.
  if(survey.id!=='hecheng')for(let x=5.9;x<7.4;x+=.24){
   tube(pos(x,.4,0),pos(x+.2,1.7,0),.025);tube(pos(x+.2,.4,0),pos(x,1.7,0),.025);
   put('#76847b',x,.21,0,.13,.24,.18);
  }
  if(survey.id==='experimental'){
   // Swept, asymmetric canopy: high at the paired columns, low over the gatehouse.
   const roofY=x=>5.9+1.8*Math.sin((x+12)/23*Math.PI*.83)+.12*x;
   for(const z of [-.7,.7])batch.part('stem','#a8aaa1',...pos(7.5,roofY(7.5)/2,z),.52,roofY(7.5),.52);
   const canopyVertices=[],quad=(a,b,c,d)=>{for(const p of [a,b,c,a,c,d])canopyVertices.push(...p);};
   for(let x=-15;x<10;x+=.25){
    const a=x,b=x+.25,ya=roofY(a),yb=roofY(b);
    for(const z of [-1.8,1.8])quad(pos(a,ya-.12,z),pos(b,yb-.12,z),pos(b,yb+.16,z),pos(a,ya+.16,z));
    for(const h of [-.12,.16])quad(pos(a,ya+h,-1.8),pos(b,yb+h,-1.8),pos(b,yb+h,1.8),pos(a,ya+h,1.8));
   }
   for(const x of [-15,10]){const y=roofY(x);quad(pos(x,y-.12,-1.8),pos(x,y+.16,-1.8),pos(x,y+.16,1.8),pos(x,y-.12,1.8));}
   const canopyGeometry=new T.BufferGeometry();canopyGeometry.setAttribute('position',new T.Float32BufferAttribute(canopyVertices,3));canopyGeometry.computeVertexNormals();
   const canopy=new T.Mesh(canopyGeometry,new T.MeshStandardMaterial({color:'#586666',roughness:.7,side:T.DoubleSide}));canopy.name='实验中学连续弧形雨棚';canopy.castShadow=true;canopy.receiveShadow=true;group.add(canopy);
   put('#d3cdbf',-12,1.8,-2.5,6,3.6,5);
   put('#774637',-12,2.05,.04,4.3,2.1,.16);put('#526b73',-12,2.05,.14,4,1.85,.08);
   for(const x of [-13,-11])put('#864f3d',x,2.05,.22,.08,1.9,.08);
   for(let y=.45;y<3.6;y+=.5)put('#b0ac9f',-12,y,.05,6,.018,.02);
   put('#ece6d6',-12,3.7,-2.5,6.3,.2,5.3);
   for(let x=-14.5;x<-9;x+=.65)put('#b0ac9f',x,1.8,.055,.018,3.6,.02);
   for(let x=-17.5;x<-15.1;x+=.24)put('#9c7052',x,2,-.2,.12,4,.3);
   verticalSign('平遥县实验初级中学校',-9.65,1.9,.25,.48,3.25,'#deddd1','#292e2c');
   for(const x of [-6.4,6.4])for(const z of [-4,-7]){put('#343a35',x,.52,z,.22,.85,.22);put('#dbb74f',x,.65,z,.24,.16,.24);}
   items.features.push({kind:'asymmetric-entrance-canopy',span:25,clearWidth:11},{kind:'stone-gatehouse-vertical-plaque'});
  }else if(survey.id==='hecheng'){
   hechengFrontage(put,sign);
   put('#a45b4c',10,1.8,-1.8,6.2,3.6,4.8);put('#737970',10,.45,.64,6.25,.9,.1);
   put('#d0c7b6',10,3.7,-1.8,6.5,.18,5.1);
   for(const x of [8.2,10.7]){put('#343f40',x,2,.66,2,1.65,.14);put('#638087',x,2,.76,1.8,1.47,.07);put('#8e978d',x,2,.81,.06,1.5,.06);}
   for(let y=1.05;y<3.5;y+=.3)put('#bd8270',10,y,.67,6.2,.018,.02);
   // Raised barrier and folded leaves keep the entrance traversable.
   put('#d2a340',6.05,.65,-2,.4,1.3,.4);put('#d8ba61',6.05,2.6,-2,.1,3.5,.1);
   batch.part('stem','#bfc4b9',...pos(-14.70,3.17,-1.40),.075,6,.075);
   put('#bb392e',-14.40,5.45,-1.40,.62,1.10,.035);
   items.features.push({kind:'hecheng-brick-gatehouse'});
  }else{
   for(const side of [-1,1]){put('#b8b5a6',side*8,1.8,0,1.05,3.6,1.1);put('#dbd6c7',side*8,3.65,0,1.3,.16,1.35);}
   const black=survey.id==='gutao-second';
   const wall=black?'#1b2024':'#adae99';
   put(wall,-16,1.6,-.2,13,3.2,.65);
   if(!black)for(let y=.25;y<3.2;y+=.32)put('#b0afa3',-16,y,.14,13,.018,.018);
   if(black){
    const plaque=sign(survey.mapName,-16,1.72,.2,12.5,2.48,wall,'#efd28e');
    plaque.name=survey.mapName+' · 黑石校名墙';
    const ctx=plaque.material.map.image.getContext('2d');
    ctx.fillStyle=wall;ctx.fillRect(0,0,1024,192);
    ctx.font='bold 116px "STKaiti","KaiTi","Songti SC",serif';ctx.fillStyle='#e9c683';
    [...survey.mapName].forEach((ch,i)=>ctx.fillText(ch,122+156*i,99));
   }else sign(survey.name,-16,1.9,.2,11.7,1,wall,'#cfaa58');
   items.features.push({kind:black?'black-name-wall':'school-name-wall'});
  }
 }
 function facilities(boundary,buildings,occupied,gatePass){
  const solids=buildings.map(b=>clearanceRect(b.u,b.v,b.w+.8,b.d+.8,b.rotation??0));
  function reserve(kind,u,v,w,d){const ring=clearanceRect(u,v,w,d);if(!ring.every(p=>pointInRing(...p,boundary))||[...solids,...occupied,...(gatePass?[gatePass]:[])].some(r=>clearancePolygonsOverlap(ring,r)))return false;occupied.push(ring);items.facilities.push({kind,ring});return true;}
  // Small study/notice facilities fill only verified clear pockets beside wings.
  for(const b of buildings){
   for(const side of [-1,1]){
    const u=b.u+b.w/2+3.6,v=b.v+side*(b.d/2+3);
    if(reserve('notice-cabinet',u,v,3.2,1.2)){
     const y=s.ground(u,v);for(const dx of [-1.2,1.2])box('#586c64',u+dx,y+1.1,v,.08,2.2,.1);
     box('#c3c8b8',u,y+1.7,v,2.9,1.3,.15);box('#407477',u,y+1.7,v+.09,2.7,1.12,.04);
     for(let i=0;i<4;i++){box('#ded9c3',u-1+i*.65,y+1.75,v+.13,.48,.72,.02);for(let k=0;k<4;k++)box('#8d9a90',u-1+i*.65,y+1.9-k*.12,v+.15,.35,.02,.01);}
     box('#6c7f78',u,y+2.43,v,3.2,.12,.65);
    }
   }
  }
 }
 function finish(){
  const fittings=batch.finish();
  if(parts.length){
   const geo=new T.CylinderGeometry(1,1,1,6),mat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.75}),mesh=new T.InstancedMesh(geo,mat,parts.length),o=new T.Object3D(),up=new T.Vector3(0,1,0),color=new T.Color();
   parts.forEach((p,i)=>{const a=new T.Vector3(...p.a),b=new T.Vector3(...p.b),d=b.clone().sub(a);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(up,d.clone().normalize());o.scale.set(p.r,d.length(),p.r);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,color.set(p.color));});mesh.castShadow=true;mesh.computeBoundingSphere();group.add(mesh);
  }
  s.root.userData.campusRefinement={...items,approximate:true};
  return {setNight(value){setWindowNight(fittings,value);},update(camera){const distance=Math.hypot(camera.position.x-survey.origin[0],camera.position.z-survey.origin[1]);group.visible=stableDetailVisibility(group.visible,distance,900,1000)&&camera.position.y<(group.visible?700:600);}};
 }
 return {building,gate,facilities,finish};
}
