import * as T from 'three';

// The street photographs show only the front elevations. Dimensions, door
// hardware and the small fittings on the roofs are inferred at model scale.
export function townSchoolGate(id,{batch,group,pos,put,sign,tube,items}){
 const ninggu=id==='ninggu';
 const steel='#acb9ba',dark='#4d5859';
 // Both photographs show a telescopic leaf parked on the viewer's left.
 // Keep its carriage and the swept-back frames outside the 11 m passage.
 const start=-7.54,step=.226;
 for(let i=0;i<8;i++){
  const x=start+i*step;
  for(const z of [-1.42,-.72]){
   put(steel,x,1.01,z,.055,1.53,.06);
   if(i<7){
    tube(pos(x,.42,z),pos(x+step,1.57,z),.025,steel);
    tube(pos(x,1.57,z),pos(x+step,.42,z),.025,steel);
   }
   put(dark,x,.27,z,.12,.19,.11);
  }
  put(steel,x,1.8,-1.07,.075,.075,.8);
  put(dark,x,.4,-1.07,.07,.1,.8);
 }
 put(dark,-5.775,1.07,-1.07,.42,1.65,.91);
 put(steel,-5.775,1.55,-.603,.37,.53,.04);
 put('#455053',-5.775,1.55,-.575,.31,.3,.03);
 for(const z of [-1.43,-.72])put('#303a3b',-5.775,.255,z,.21,.23,.13);
 items.features.push({kind:'left-retracted-gate',clearWidth:11});
 if(!ninggu){
  // The eastern opening is a passage between two old shop wings. Its right
  // wall has a projecting band of windows and a shallow sheet-metal eave.
  for(const side of [-1,1]){
   put('#b8b3a1',side*7.56,1.93,-4.5,.44,3.86,9);
   put('#756f62',side*7.51,.46,-4.5,.49,.92,9.04);
   put('#676b63',side*7.5,3.94,-4.5,.57,.17,9.15);
  }
  put('#505a55',7.24,2.05,-4.42,.23,1.95,6.95);
  for(let i=0;i<6;i++){
   const z=-7.22+i*1.12;
   batch.window(i%2?'#557376':'#4b686e',...pos(7.08,2.05,z),.14,1.7,1.05);
   put('#d8d6c8',6.985,2,z-.55,.095,1.8,.065);
  }
  for(const y of [1.15,2.57,2.95])put('#e1dbcb',6.98,y,-4.42,.105,.065,6.83);
  put('#a5a796',7.12,1.08,-4.42,.66,.115,7.1);
  put('#737f80',7.03,3.12,-4.42,.91,.115,7.35);
  items.features.push({kind:'yuebi-windowed-passage'});
  return;
 }
 const stone='#713b36',metal='#c9b37a';
 for(const side of [-1,1]){
  const x=side*7;
  put(stone,x,2.23,0,1.43,4.46,1.1);
  put('#593639',x,.28,0,1.53,.56,1.18);
  put('#884e42',x,4.49,0,1.54,.12,1.24);
  for(let i=0;i<7;i++)put('#58393a',x,.61+i*.56,.558,1.42,.018,.024);
  put('#816349',x,4.64,0,.43,.19,.43);
  batch.part('lantern','#ffe3a6',...pos(x,5,0),.67,.67,.67);
  const text=side>0?'宁固初级中学':'宁固镇第一中心小学';
  const plaque=sign('',x,2.47,.58,.9,3.62,stone,metal);
  const canvas=plaque.material.map.image;canvas.width=256;canvas.height=1152;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#f1cf82';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold '+Math.min(182,Math.floor(1060/text.length))+'px "Kaiti SC",STKaiti,KaiTi,serif';
  [...text].forEach((letter,i)=>ctx.fillText(letter,128,46+(i+.5)*1060/text.length,235));
  plaque.name=text+' · 竖排金字';plaque.material.transparent=true;plaque.material.alphaTest=.24;
  plaque.material.map.needsUpdate=true;group.add(plaque);
 }
 // A sagging wire carries the row of red lanterns. The fittings and tassels
 // are instanced with the gateway rather than independent local lights.
 const wire=x=>4.14+.39*(x/7)**2;
 for(let i=-14;i<14;i++)tube(pos(i/2,wire(i/2),0),pos((i+1)/2,wire((i+1)/2),0),.016,dark);
 for(const x of [-5.4,-3.6,-1.8,0,1.8,3.6,5.4]){
  const y=wire(x)-.39;
  tube(pos(x,wire(x),0),pos(x,y+.25,0),.018,dark);
  batch.part('lantern','#c43327',...pos(x,y,0),.67,.51,.67);
  for(const side of [-1,1])batch.part('stem','#dbac52',...pos(x,y+side*.239,0),.275,.062,.275);
  batch.part('stem','#c14925',...pos(x,y-.36,0),.062,.21,.062);
 }
 items.features.push({kind:'ninggu-twin-stone-piers'},{kind:'ninggu-lantern-wire',count:7});
}

export function townSchoolFront(s,b,{group,items,pos,put,pipe,angle}){
 const ninggu=b.name==='拱廊教学楼',z=b.d/2,h=b.h,w=b.w,storey=h/b.levels;
 const frame=ninggu?'#ede3d5':'#c1b69f',brick=ninggu?'#b94b42':'#804834';
 const glass=(x,y,off,width,height)=>s.glass('#4a666e',...pos(x,y,z+off),width,height,.08,angle);
 function opening(x,y,width,height,off=.15){
  put('#3d4140',x,y,z+off-.065,width+.22,height+.2,.12);
  glass(x,y,off,width,height);
  for(const side of [-1,1]){
   put(frame,x+side*(width/2+.035),y,z+off+.07,.075,height+.14,.105);
   put(frame,x,y+side*(height/2+.035),z+off+.07,width+.14,.075,.105);
  }
  put(frame,x,y,z+off+.09,.05,height,.09);
  put(frame,x,y+height*.24,z+off+.09,width,.055,.09);
  put(frame,x,y-height/2-.115,z+off+.1,width+.32,.09,.35);
 }
 // A shallow raised entrance landing and three broad steps.
 const landing=ninggu?9:5.4;
 for(let j=0;j<3;j++){
  const depth=2.6-j*.37;
  put('#a69e8b',0,.1+j*.145,z+depth/2,landing-j*.27,.17,depth);
  put('#ddd2bd',0,.181+j*.145,z+depth-.04,landing-j*.27,.04,.15);
 }
 const entranceWidth=ninggu?5.45:3.8;
 put('#523d31',0,1.82,z+.16,entranceWidth+.3,2.8,.25);
 glass(0,1.82,.34,entranceWidth,2.63);
 for(let i=-2;i<=2;i++)put(frame,i*entranceWidth/4,1.82,z+.41,.068,2.7,.085);
 put(frame,0,2.68,z+.41,entranceWidth,.075,.085);
 for(const side of [-1,1])pipe([side*.135,1.32,z+.5],[side*.135,1.89,z+.5],.027,'#e2e0d8');
 put(frame,0,3.38,z+1.02,landing+.3,.18,2.05);
 for(const side of [-1,1])put(brick,side*(landing/2-.55),1.86,z+1.66,.22,2.86,.22);
 items.entrances.push({building:b.id,position:pos(0,1.82,z+.41),side:1});
 if(ninggu){
  // Four continuous rose-coloured arches rise above the flat parapet. The
  // taller pair in the centre and the shorter end arches share five piers.
  const bay=Math.min(3.9,w*.102),radius=bay/2,depth=.55;
  const arch=new T.Shape();
  arch.absarc(0,0,radius+.14,0,Math.PI,false);
  arch.absarc(0,0,radius-.14,Math.PI,0,true);arch.closePath();
  const geometry=new T.ExtrudeGeometry(arch,{depth,bevelEnabled:false,curveSegments:18});
  const material=new T.MeshStandardMaterial({color:brick,roughness:.82});
  const spring=h+.53;
  for(let i=0;i<4;i++){
   const x=(i-1.5)*bay,rise=i===0||i===3?0:.78;
   const frameMesh=new T.Mesh(geometry,material);
   frameMesh.position.set(...pos(x,spring+rise,z+.46));frameMesh.rotation.y=angle;
   frameMesh.castShadow=frameMesh.receiveShadow=true;frameMesh.name='宁固教学楼红色拱框';group.add(frameMesh);
   opening(x,storey*1.51,bay*.66,2.05);
   if(i===0||i===3)opening(x,1.97,bay*.65,1.91);
  }
  for(let i=-2;i<=2;i++){
   const top=spring+(Math.abs(i)===2?0:.78),bottom=i===0?3.45:.12;
   put(brick,i*bay,(top+bottom)/2,z+.735,.28,top-bottom,depth);
  }
  for(const side of [-1,1]){
   const span=w/2-2*bay,count=Math.max(2,Math.round(span/3.35));
   for(let i=0;i<count;i++){
    const x=side*(2*bay+(i+.5)*span/count);
    for(const y of [1.95,storey*1.52])opening(x,y,span/count*.64,1.95);
   }
   put('#f4dfce',side*(w/2-.33),h*.5,z+.17,.46,h,.26);
  }
  put('#f1dfcd',0,h+.54,z+.05,w+.12,.19,.39);
  put('#b44035',0,3.77,z+1.85,landing+.25,.68,.33);
  put('#efce9e',0,4.12,z+1.85,landing+.36,.07,.4);
  // The banner lettering cannot be read reliably in the reference image.
  items.features.push({kind:'ninggu-four-arches',building:b.id,bays:4});
 }else{
  const bay=w/5.55;
  for(let col=-2;col<=2;col++){
   const x=bay*col;
   put('#8e513c',x,h/2,z+.065,bay-.09,h,.09);
   for(let floor=0;floor<3;floor++){
    if(!floor&&Math.abs(col)<2)continue;
    opening(x,storey*(floor+.54),bay*.65,storey*.67,.23);
   }
  }
  for(let i=-2.5;i<=2.5;i++){
   const bottom=Math.abs(i)<1?3.48:0;
   put(brick,i*bay,(bottom+h)/2,z+.24,.2,h-bottom,.43);
  }
  put('#693d31',0,h+.41,z+.19,w+.1,.57,.56);
  put('#d8caba',0,h+.77,z+.19,w+.24,.17,.78);
  // Individual roof letters flank a circular badge. Its internal motif
  // is indistinct in the photograph and is left undecorated here.
  for(const x of [-2,-1,0,1,2])put('#60675e',x*bay,h+1.67,z-.04,.085,1.9,.085);
  put('#635f55',0,h+1.09,z-.04,4.55*bay,.08,.09);
  const letters=s.sign('',...pos(0,h+1.96,z+.13),bay*5,2.02,angle);
  const canvas=letters.material.map.image;canvas.width=1600;canvas.height=288;
  const ctx=canvas.getContext('2d');ctx.font='bold 248px "Kaiti SC",STKaiti,KaiTi,serif';
  ctx.fillStyle='#b22f22';ctx.textAlign='center';ctx.textBaseline='middle';
  [...'岳壁一中'].forEach((letter,i)=>ctx.fillText(letter,[160,480,1120,1440][i],150,284));
  for(const [radius,color] of [[132,'#af3c30'],[116,'#e1d7a8'],[107,'#a33627']]){
   ctx.beginPath();ctx.arc(800,141,radius,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  }
  letters.name='岳壁一中 · 屋顶校名与圆徽';letters.material.transparent=true;letters.material.alphaTest=.2;
  letters.material.side=T.DoubleSide;letters.material.map.needsUpdate=true;group.add(letters);
  items.features.push({kind:'yuebi-five-bay-school-crest',building:b.id,bays:5});
 }
}
