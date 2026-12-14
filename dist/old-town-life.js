import {parkedBike} from './bike-parking.js';
import * as T from 'three';

// All street furniture shares the existing spatial batches and their near-view LOD.
export function oldTownLifeShapes(){
 const profile=[[0,-.5],[.28,-.5],[.44,-.34],[.5,.1],[.45,.32],[.31,.42],[.34,.5],[.27,.5],[.26,.38],[0,.32]];
 return {wheel:new T.TorusGeometry(.47,.03,4,16),pot:new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),9),bud:new T.IcosahedronGeometry(.5,0)};
}

export function addOldTownApron(yard,p,x,z,width,depth,angle=p.angle){
 yard.part('paving',(p.lifeSeed??0)%3?'#eeebe2':'#d9dad6',x,.112,z,width,.11,depth,angle);
}

export function createOldTownLife({a,at,skin,yard,report,labelRows}){
 const wood='#603e2a',bamboo='#ad7540',gold='#dfb36b',iron='#323937',stone='#898983',brick='#646968';
 const cloth=['#753a35','#ab7241','#385668','#a6a487','#613f57','#9b5045','#557771'];
 report.streetLife={};report.apronStones=0;report.timberColumns=0;
 return p=>{
  const front=p.d/2,seed=p.lifeSeed??0,fit=p.fitting;
  const part=(shape,color,x,y,z,w,h,d,pitch=0,roll=0)=>a.part(shape,color,...at(p,x,y,z),w,h,d,p.angle,pitch,roll);
  const bar=(color,...args)=>part('box',color,...args);
  const quad=(type,color,pts)=>skin.quad(type,color,pts.map(q=>at(p,...q)));
  // Exposed brick apron between the stone threshold and the street drain.
  const [apronX,,apronZ]=at(p,0,0,front+1.04);
  addOldTownApron(yard,p,apronX,apronZ,p.w+.58,2.12);
  if(p.entranceType==='courtyard'){
   const back=-front+.24;
   quad('roof','#7c8585',[[-p.w/2,3.95,back],[p.w/2,3.95,back],[p.w/2,3.32,back+1.65],[-p.w/2,3.32,back+1.65]]);
   bar(brick,0,3.94,back,p.w,.17,.25);
   bar(wood,0,3.26,back+1.55,p.w-.5,.14,.16);
   if(p.streetProfile!=='街巷民居'||seed%4===0){
    const sign=seed%2?1:-1,post=sign*2.62;
    // A vine over one of the two side benches leaves the gate-to-house axis clear.
    for(const dz of [-1.7,.57]){
     for(const dx of [-.77,.77])bar(wood,post+dx,1.416,dz,.077,2.5,.077);
     bar(bamboo,post,2.65,dz,1.9,.092,.083);
    }
    for(let i=-2;i<=2;i++){
     const x=post+i*.39,z=-.55+Math.sin(i*1.9)*.71;
     bar(wood,x,2.73,-.54,.055,.062,2.78);
     for(const offset of [-.41,.32])part('foliage',i%2?'#718347':'#587240',x,2.788,z+offset,.87,.36,1.215);
     for(let j=0;j<3;j++)part('bud','#51435b',x+.06*(j-1),2.547-j*.081,z,.165-j*.031,.169,.151);
    }
    const x=-post;
    for(let i=-1;i<=1;i++){
     const dx=x+i*.31;
     part('pot',i===0?'#775037':'#ae7952',dx,.814,-.65,.274,.268,.274);
     for(let j=-1;j<=1;j++)part('bud',j===0?'#829055':'#586d37',dx+.065*j,1.041,-.65,.123,.343,.112,0,-j*.49);
     part('bud',i===0?'#b93a31':'#e3ae4e',dx,1.219,-.65,.155,.136,.15);
    }
   }
   for(const s of [-1,1]){
    bar(brick,s*(p.w/4+.6),.43,front+.04,p.w/2-1.2,.5,.14);
    if(seed%4!==0){
     bar('#9b3424',s*1.27,1.91,front+.105,.2,2.03,.018);
     for(let i=0;i<5;i++)bar('#d6a45c',s*1.27,1.23+i*.34,front+.119,.082,.082,.01,0,.785);
    }
   }
  }else if(p.primary&&seed%3===0&&p.height>5){
   // Trade pennants are legible from both directions along the shopfront.
   const x=-p.w/2+.56,y=p.height-.86,z=front+1.06;
   bar(wood,x,y+.93,front+.75,.083,.086,1.65);
   bar(gold,x,y+.93,front+1.57,.13,.13,.12);
   for(const s of [-1,1])labelRows.push({text:['牛肉','漆器','布庄','陈醋','面食','茶','客栈'][p.variant],position:at(p,x+s*.018,y,z),angle:p.angle+s*Math.PI/2,w:.79,h:1.78,bg:cloth[p.variant],ink:'#f5dfac',vertical:true});
   bar(bamboo,x,y-.89,z,.065,.06,.93);
   for(let j=-2;j<=2;j++)bar('#bb7239',x,y-1.02,z+j*.17,.04,.25,.035);
  }
  // Three stone profiles: drum, square hitching block and low round cap.
  for(const {u,v,style} of p.apronStones??[]){
   const face=['#88877f','#797d7b','#aaa393','#77756d'][seed%4];
   const cap=['#b6af9e','#99998f','#a5a399'][style],h=.36+(seed%6)*.035;
   bar('#666863',u,.225,v,.51,.12,.51);
   if(style===1){
    bar(face,u,.28+h/2,v,.34,h,.34);
    bar(cap,u,.31+h,v,.43,.09,.43);
    part('wheel',iron,u,.21+h,v+.19,.13,.15,.39);
    bar(iron,u,.28+h,v+.17,.055,.055,.09);
   }else{
    part('stem',face,u,.28+h/2,v,.44,h,.44);
    part('stem',cap,u,.285+h,v,.47,.085,.47);
    if(style===0){
     part('stem',stone,u,.36+h,v,.33,.085,.33);
     part('bud',cap,u,.47+h,v,.32,.23,.32);
    }else part('globe',face,u,.32+h,v,.43,.19,.43);
   }
   report.apronStones++;
  }
  if(p.apronStones&&p.entranceType!=='courtyard'){
   const red=['#663a2a','#813d31','#55372a','#854838'][seed%4];
   for(const side of [-1,1]){
    const x=side*(p.w/2-.33),z=front+.49;
    bar('#787a74',x,.405,z,.43,.16,.43);
    part('stem','#a49d8b',x,.55,z,.39,.16,.39);
    part('stem','#615d54',x,.655,z,.315,.065,.315);
    part('stem',red,x,1.85,z,.236,2.36,.236);
    for(const y of [.75,2.91])part('stem',seed%3?iron:gold,x,y,z,.25,.045,.25);
    bar(wood,x,3.06,z,.34,.13,.42);
    bar(red,x-side*.16,3.18,z,.67,.12,.44);
    bar('#ad8449',x-side*.16,3.19,z+.228,.49,.036,.018);
    bar(wood,x-side*.21,2.94,z,.58,.09,.12,0,-side*.62);
    report.timberColumns++;
   }
  }
  if(!fit)return;
  const {kind,u,v}=fit;
  report.streetLife[kind]=(report.streetLife[kind]??0)+1;
  const box=(c,x,y,z,...size)=>bar(c,u+x,y,v+z,...size);
  const shape=(type,c,x,y,z,...size)=>part(type,c,u+x,y,v+z,...size);
  const beam=(c,x1,y1,x2,y2,z,d=.035)=>box(c,(x1+x2)/2,(y1+y2)/2,z,Math.hypot(x2-x1,y2-y1),d,d,0,Math.atan2(y2-y1,x2-x1));
  function wheel(x,y,z,d){
   shape('wheel',iron,x,y,z,d,d,d);
   shape('wheel','#bab7a2',x,y,z,d*.91,d*.91,d*.48);
   for(let i=0;i<5;i++)box('#99988d',x,y,z,d*.88,.012,.012,0,i*Math.PI/5);
   box(iron,x,y,z,.078,.078,.14);
  }
  function stand(x,h,w,d){
   for(const s of [-1,1]){
    box(wood,x+s*(w/2-.09),(.17+h)/2,0,.105,h-.17,d-.12);
    box(bamboo,x,h-.12,s*(d/2-.05),w-.04,.08,.06);
   }
   box('#906238',x,h-.04,0,w,.08,d);
  }
  function fruit(x,y,size,index){
   shape('stem','#af7238',x,y+.072,0,size,.14,size,Math.PI);
   shape('stem','#e0b26a',x,y+.138,0,size+.03,.055,size+.03);
   for(let i=0;i<12;i++){
    const r=size*.096*Math.sqrt(i),angle=i*2.4;
    shape('bud',['#983329','#da9334','#ad5731','#80924a'][index%4],x+Math.sin(angle)*r,y+.24-i*.006,Math.cos(angle)*r,.132,.126,.132);
   }
  }
  if(kind==='cycle'){
   const frame=seed%3?'#274c46':'#76382f';
   const slot=parkedBike('bicycle',...at(p,u,.17,v),p.angle-Math.PI/2,frame);
   slot.label=p.street;
   a.trackBike(slot);
   for(const x of [-.58,.58])wheel(x,.52,0,.69);
   for(const [x1,y1,x2,y2] of [[-.58,.52,-.19,1.01],[-.58,.52,.02,.47],[-.21,1.08,.02,.47],[.02,.47,.43,.97],[-.15,.94,.41,.99],[.58,.52,.36,1.2]])beam(frame,x1,y1,x2,y2,0,.049);
   box(iron,-.22,1.09,0,.31,.079,.15);
   box(iron,-.63,.92,0,.54,.037,.2);
   box(iron,.36,1.2,0,.048,.047,.54);
   for(const s of [-1,1])box('#775237',.28,1.21,s*.24,.18,.052,.048);
   shape('stem','#967051',.65,1.05,0,.36,.24,.37,Math.PI);
   shape('stem',wood,.65,1.177,0,.355,.014,.36);
   shape('wheel',iron,0,.47,.09,.22,.22,.45);
   box(iron,0,.346,.15,.036,.34,.04,-.47);
   a.trackBike(null);
  }else if(kind==='cart'){
   const shade=seed%2?'#9e4531':'#446462';
   for(const s of [-1,1]){
    wheel(-.21,.5,s*.335,.65);
    box(wood,.15,.77,s*.24,2.16,.082,.085);
    box(wood,-.16,.945,s*.289,1.54,.22,.053);
    box(bamboo,-.16,1.065,s*.289,1.58,.034,.068);
    box(wood,.49,.485,s*.21,.076,.63,.076);
    box(wood,-.16+s*.71,1.61,-.24,.066,1.55,.066);
    box(bamboo,-.16+s*.71,2.298,0,.06,.055,.825,.2);
   }
   box(wood,-.16,.823,0,1.54,.11,.6);
   for(let i=0;i<3;i++)fruit(-.64+i*.48,.94,.423,seed+i);
   for(let i=0;i<9;i++){
    const x=u-1.06+i*.2,c=i%2?shade:'#ddc592';
    quad('fabric',c,[[x,2.42,v-.4],[x+.202,2.42,v-.4],[x+.202,2.23,v+.4],[x,2.23,v+.4]]);
    box(c,x-u+.1,2.158,.39,.2,.15,.029);
   }
  }else if(kind==='silks'){
   for(const s of [-1,1]){
    box(wood,s*.86,1.09,0,.068,1.84,.068);
    box(wood,s*.86,.209,0,.11,.085,.69);
   }
   box(bamboo,0,1.95,0,1.97,.066,.09);
   for(let i=0;i<6;i++){
    const x=-.685+.274*i,h=1.09+((seed+i)%3)*.14;
    box(cloth[(i+seed)%7],x,1.98-h/2,.047,.254,h,.064);
    for(const dy of [.057,.122])box(gold,x,1.98-h+dy,.083,.251,.023,.013);
    for(const dx of [-.08,0,.08])box('#d2ae76',x+dx,1.94-h,.043,.024,.107,.017);
   }
  }else if(kind==='lacquer'){
   stand(0,.87,1.89,.66);
   for(let i=-1;i<=1;i++)for(let j=0;j<(i===0?3:2);j++){
    const x=.59*i,y=.98+.227*j,w=.53-.074*j;
    box((i+j)%2?'#8d231d':'#30201f',x,y,0,w,.216,w);
    box(gold,x,y+.062,0,w+.018,.017,w+.018);
    box('#d9ab54',x,y-.009,w/2,.074,.07,.023);
    for(const s of [-1,1])box('#c98949',x+s*w*.31,y-.026,w/2,.064,.064,.015,0,.78);
   }
  }else if(kind==='basket'){
   stand(0,.64,1.99,.69);
   for(let i=0;i<3;i++)fruit(-.65+i*.65,.64,.59,i+seed);
  }else if(kind==='table'||kind==='bench'){
   if(kind==='bench'){
    stand(0,.615,1.83,.47);
    if(seed%2)for(const s of [-1,1]){
     box(wood,s*.76,.765,-.197,.075,.68,.067);
     box('#896345',0,.934+s*.088,-.19,1.83,.129,.054);
    }
   }else{
    stand(0,.86,1.03,.75);
    for(const s of [-1,1]){
     stand(s*.797,.58,.39,.38);
     shape('pot','#dcd5bb',s*.315,.924,.13,.135,.134,.135);
    }
    shape('pot','#8c482c',0,.99,-.046,.32,.26,.32);
    shape('wheel',wood,-.16,1,-.046,.195,.195,.51);
    beam('#833f29',.11,.99,.24,1.115,-.045,.065);
    shape('bud',wood,0,1.148,-.046,.07,.075,.07);
   }
  }else if(kind==='hitch'){
   box(stone,0,.299,0,.48,.26,.47);
   box('#97968a',0,.954,0,.307,1.25,.307);
   for(const y of [.51,1.49,1.602])box(brick,0,y,0,.37,.074,.37);
   shape('bud',stone,0,1.764,0,.34,.35,.335);
   shape('wheel',iron,0,1.35,.207,.19,.215,.49);
  }else if(kind==='jars'||kind==='vat'){
   const jars=kind==='jars';
   for(const i of jars?[-1,0,1]:[0]){
    const w=jars?.59:.8,h=(i?.74:.91),x=i*.65;
    shape('pot',jars?'#573a2c':'#454c47',x,.17+h/2,0,w,h,w);
    shape('stem',jars?'#9b3126':'#536f72',x,.17+h-(jars?0:.057),0,w*.641,jars?.1:.014,w*.641);
    if(jars){
     shape('stem',gold,x,.14+h,0,.426,.021,.426);
     box('#b63523',x,.17+h*.54,w*.493,.213,.213,.019,0,.785);
     box(gold,x,.17+h*.54,w*.516,.065,.065,.013,0,.785);
    }
   }
  }else if(kind==='planter'){
   for(const i of [-1,1]){
    const x=i*.339,h=i>0?.42:.61;
    shape('pot',seed%3?'#896041':'#585d59',x,.17+h/2,0,h,h,h);
    for(let j=-2;j<=2;j++){
     const y=h+.51-Math.abs(j)*.069,z=(j%2)*.094;
     shape('bud',j%2?'#567544':'#738741',x+j*.104,y-.11,z,.196,.549,.227,0,-j*.35);
     if(seed%3!==1)shape('bud',seed%2?'#b94634':'#e6ae46',x+j*.172,y+.067,z,.126,.135,.13);
    }
   }
  }
 };
}
