import * as T from 'three';

// Static scenery. One opaque, vertex-coloured mesh per vehicle lets the
// pavement sampler keep separate bounds, including gaps between bumpers.
// Local X runs from the nose to the boot, +Y is up. Dimensions in metres.
const shapes={
 crossover:[4.53,1.84,1.67,.347,.97,.433,.296],
 saloon:[4.61,1.82,1.46,.315,.884,.364,.303],
 estate:[4.72,1.86,1.62,.338,.95,.449,.315],
 hatch:[3.89,1.74,1.47,.305,.902,.46,.31]
};
const glass='#26363f',rubber='#24272a',trim='#363c40',rim='#c3c5c2';
function buildCar({model,paint}){
 const [length,width,roof,r,waist,tail,axle]=shapes[model];
 const half=width/2,high=model==='crossover'||model==='estate',sedan=model==='saloon';
 const positions=[],colors=[],tone=new T.Color();
 function triangle(col,a,b,c){
  tone.set(col);positions.push(...a,...b,...c);
  for(let i=0;i<3;i++)colors.push(tone.r,tone.g,tone.b);
 }
 function face(col,a,b,c,d){triangle(col,a,b,c);triangle(col,c,d,a);}
 function strip(col,a,b){
  for(let i=1;i<a.length;i++)face(col,a[i-1],a[i],b[i],b[i-1]);
 }
 function box(col,x,y,z,w,h,d){
  const ring=s=>[[x-w/2,y-h/2,z+s*d/2],[x+w/2,y-h/2,z+s*d/2],
   [x+w/2,y+h/2,z+s*d/2],[x-w/2,y+h/2,z+s*d/2]];
  const a=ring(-1),b=ring(1);
  face(col,...a);face(col,...b);strip(col,[...a,a[0]],[...b,b[0]]);
 }
 // Bevelled bumper corners, a narrow sill below the doors, and a bonnet
 // with a crease just inboard of each headlamp.
 const sections=[[-.5,.73,.81],[-.475,.92,.88],[-.389,.99,.956],[-.255,1,1],[.31,1,1],[.451,.964,.989],[.5,.793,.93]];
 function section([f,b,h]){
  const x=length*f,z=half*b,y=h*waist;
  const side=s=>[[x,.18,z*.908*s],[x,.32,z*.983*s],[x,y-.117,z*s],[x,y-.042,z*.977*s],[x,y,z*.847*s]];
  return [...side(-1),[x,y+.012,0],...side(1).reverse()];
 }
 for(let i=1;i<sections.length;i++){
  const a=section(sections[i-1]),b=section(sections[i]);
  for(let j=1;j<a.length;j++)face(j===1||j===10?trim:paint,a[j-1],a[j],b[j],b[j-1]);
 }
 for(const s of [-1,1]){
  const a=section(sections[s<0?0:sections.length-1]);
  for(let i=1;i<5;i++)face(paint,a[i-1],a[i],a[10-i],a[11-i]);
  triangle(paint,a[4],a[5],a[6]);
  const x=length*.5*s;
  box(trim,x+s*.013,.313,0,.042,.133,1.23);
  box(rim,x+s*.022,.503,0,.027,.166,.471);
  box('#30629b',x+s*.042,.503,0,.019,.138,.443);
  for(let i=-2;i<=2;i++)box('#d7e3dc',x+s*.055,.512,i*.068,.009,.053,.036);
 }
 box(trim,-length*.5-.011,.634,0,.035,.129,.783);
 for(let i=-1;i<=1;i++)box('#858f92',-length*.5-.031,.636+i*.038,0,.016,.011,.73);
 for(const s of [-1,1]){
  const lamp=(front,col,low,h,offset)=>{
   const k=front?-1:1,x=k*(length*.5+offset),z=s*(half+offset),end=front?.748:.805;
   const band=t=>[[x,low+t,z*.438],[x,low+t,z*end],[x*(front?.951:.903),low+t+.046,z*(front?.929:.969)],[x*.791,low+t*.55+.127,z*1.003]];
   strip(col,band(0),band(h));
  };
  lamp(true,'#464c50',.558,.155,.009);lamp(true,'#c4d5dd',.584,.099,.014);
  lamp(true,'#f4edcd',.592,.025,.02);
  lamp(false,'#ab302c',.578,.156,.012);lamp(false,'#ffb888',.655,.025,.017);
  box('#a7352c',length*.501,.367,s*.576,.041,.055,.158);
 }
 // Crown of the roof, raked windscreens, dark pillars and four side panes.
 const end=sedan?.205:tail-.081;
 const topL=-length*.087,topR=length*end,lowL=-length*.286,lowR=length*tail;
 const base=waist-.032,top=roof-.053,upper=half*.763,lower=half*.939;
 function roofStrip(x,y,z){return [[x,y,-z],[x,y+.041,0],[x,y,z]];}
 const crownA=roofStrip(topL,top,upper),crownB=roofStrip(topR,top,upper);
 strip(paint,crownA,crownB);
 strip('#40525b',roofStrip(lowL,base,lower),crownA);
 strip('#303f4a',crownB,roofStrip(lowR,base,lower));
 // Follow both halves of the sloped glass for the wipers and heater lines.
 const pane=(rear,s,t,f)=>{
  const l=rear?lowR:lowL,h=rear?topR:topL;
  return [l+(h-l)*t+(rear?.012:-.012),base+(top-base)*t+.041*(1-f),s*f*(lower+(upper-lower)*t)];
 };
 for(const s of [-1,1]){
  face('#202b32',pane(false,s,.114,.045),pane(false,s,.165,.839),pane(false,s,.195,.839),pane(false,s,.144,.045));
  for(let i=0;i<6;i++){
   const t=.21+i*.093;
   face('#596066',pane(true,s,t,0),pane(true,s,t,.897),pane(true,s,t+.009,.897),pane(true,s,t+.009,0));
  }
 }
 for(const s of [-1,1]){
  const u=(x,y)=>[x,y,(lower+(upper-lower)*(y-base)/(top-base))*s];
  const left=u(lowL,base),right=u(lowR,base),a=u(topL,top),b=u(topR,top);
  face(trim,left,right,b,a);
  const point=(x,y)=>{const p=u(x,y);p[2]+=.009*s;return p;};
  const y0=base+.034,y1=top-.046,mid=.087;
  for(const [l,r1,l2,r2] of [[lowL+.14,mid,topL+.046,mid],[mid+.081,lowR-.146,mid+.081,topR-.055]]){
   face(glass,point(l,y0),point(r1,y0),point(r2,y1),point(l2,y1));
   face('#45545b',point(l,y0),point(r1,y0),point(r1,.72*y0+.28*y1),point(.72*l+.28*l2,.72*y0+.28*y1));
  }
  const edge=(x,y)=>{const p=u(x,y);p[2]+=.021*s;return p;};
  for(const [p,q] of [[lowL,topL],[lowR,topR]]){
   const w=p<0?.074:-.082;
   face(paint,edge(p,base),edge(p+w,base),edge(q+w,top),edge(q,top));
  }
  box(rim,(lowL+lowR)/2,base+.003,s*(lower+.014),lowR-lowL,.019,.027);
  for(const x of [mid-.172,length*.195]){
   box(trim,x,waist-.156,s*(half+.003),.178,.035,.018);
   box(paint,x,waist-.135,s*(half+.019),.149,.028,.027);
  }
  face('#20272d',edge(mid,base),edge(mid+.08,base),edge(mid+.08,top),edge(mid,top));
  box(trim,mid+.042,.562,s*(half-.008),.013,.469,.025);
  box(rim,0,.295,s*half,1.87,.031,.018);
  box(trim,lowL+.25,waist+.067,s*(half-.019),.145,.077,.303);
  box(paint,lowL+.256,waist+.131,s*(half+.108),.179,.111,.208);
  box('#93a5ac',lowL+.353,waist+.133,s*(half+.109),.021,.085,.166);
  if(high){
   for(const x of [topL+.197,topR-.14])box(trim,x,roof-.011,.565*s,.155,.095,.066);
   box('#939995',(topL+topR)/2,roof+.049,.565*s,topR-topL,.048,.061);
  }
 }
 if(!sedan)box(paint,topR+.014,roof-.032,0,.202,.055,1.32);
 // Faceted tyres, recessed discs and five raised spokes on each wheel.
 for(const end of [-1,1])for(const side of [-1,1]){
  const cx=end*axle*length,cz=half*side;
  const polar=(a,radius,z)=>[cx+Math.cos(a)*r*radius,r+Math.sin(a)*r*radius,cz+z*side];
  const circle=(radius,z,n=20)=>Array.from({length:n+1},(_,i)=>polar(Math.PI*2*i/n,radius,z));
  strip(rubber,circle(1,-.163),circle(1,.021));
  strip('#34363a',circle(1,.021),circle(.925,.05));
  strip(rubber,circle(.925,.05),circle(.673,.051));
  strip(rim,circle(.673,.051),circle(.592,.055));
  strip(trim,circle(.592,.055),circle(0,.04));
  for(let i=0;i<5;i++){
   const a=i*Math.PI*2/5+.17;
   face(rim,polar(a-.394,.154,.073),polar(a-.134,.636,.061),polar(a+.126,.636,.061),polar(a+.394,.154,.073));
  }
  strip('#9a9f9e',circle(.189,.074,10),circle(0,.087,10));
  for(let i=0;i<5;i++){
   const a=i*Math.PI*2/5+.17;
   face(trim,polar(a-.188,.083,.09),polar(a-.188,.152,.09),polar(a+.188,.152,.09),polar(a+.188,.083,.09));
  }
  const lip=(radius,z)=>Array.from({length:13},(_,i)=>polar(Math.PI*i/12,radius,z));
  strip(high?trim:paint,lip(1.128,.012),lip(1,.033));
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.computeVertexNormals();geometry.computeBoundingSphere();
 return geometry;
}

export function addKerbsideCars(root,placements,height){
 const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.49,metalness:.18});
 return placements.map(p=>{
  const mesh=new T.Mesh(buildCar(p),material);
  mesh.name=p.label;mesh.rotation.y=p.angle;
  mesh.position.set(p.u,height,p.v);mesh.castShadow=mesh.receiveShadow=true;
  root.add(mesh);
  return mesh;
 });
}
