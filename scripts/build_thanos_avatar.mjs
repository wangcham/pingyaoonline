import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {readFile,writeFile} from 'node:fs/promises';

// Preserve the traveller's stride, stance pivots and jump timing. Only the
// shoulder span, arm length, hip width and upper-body height change on this rig.
const avatarDir=new URL('../dist/avatar/',import.meta.url);
const figure=await readFile(new URL('figure.glb',avatarDir));
const {scene,animations}=await new GLTFLoader().parseAsync(figure.buffer.slice(figure.byteOffset,figure.byteOffset+figure.byteLength),'');
const root=scene.getObjectByName('PingyaoTraveller');
const original=root.getObjectByProperty('isSkinnedMesh',true);
const bones=original.skeleton.bones;
original.removeFromParent();
root.name='ThanosCharacter';
const joint=name=>root.getObjectByName(name);
const hips=joint('Hips'),spine=joint('Spine'),head=joint('Head');
head.position.set(0,.706,-.001);
const limbs=[-1,1].map(side=>{
  const suffix=side<0?'L':'R';
  const arm=joint('Shoulder'+suffix),elbow=joint('Elbow'+suffix),hip=joint('Hip'+suffix);
  arm.position.set(side*.287,.539,0);
  elbow.position.y=-.279;
  hip.position.x=side*.116;
  return {side,arm,elbow,hip,knee:joint('Knee'+suffix),foot:joint('Foot'+suffix)};
});
root.updateMatrixWorld(true);

const purple='#846792',cheek='#94749e',shadow='#57435f',ink='#392d40';
const blue='#253549',navy='#192839',blueEdge='#3c4856',fabric='#29282e',leather='#362f31',sole='#242226';
const bronze='#876033',gold='#c8994e',lightGold='#e3bf75',darkGold='#624727';
const positions=[],normals=[],colors=[],indices=[],weights=[],triangles=[];
const origins=new Map(bones.map(b=>[b,b.getWorldPosition(new T.Vector3())]));
function append(bone,geometry,shade,blend){
  const origin=origins.get(bone),offset=positions.length/3;
  const pos=geometry.getAttribute('position'),normal=geometry.getAttribute('normal');
  const tint=new T.Color(),boneIndex=bones.indexOf(bone);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    positions.push(x+origin.x,y+origin.y,z+origin.z);
    const nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i);
    if(nx===0&&ny===0&&nz===0)normals.push(0,0,1); // collapsed eyelid corners
    else normals.push(nx,ny,nz);
    tint.set(typeof shade==='function'?shade(x,y,z):shade);
    colors.push(...tint.toArray().map(channel=>Math.round(channel*255)));
    const influence=blend?Math.round(255*blend.weight(y)):0;
    indices.push(boneIndex,blend?bones.indexOf(blend.to):0,0,0);
    weights.push(255-influence,influence,0,0);
  }
  if(geometry.index)for(const i of geometry.index.array)triangles.push(offset+i);
  else for(let i=0;i<pos.count;i++)triangles.push(offset+i);
}
const tau=2*Math.PI;
const lerp=T.MathUtils.lerp;
const clamp=T.MathUtils.clamp;
function profile(rows,y){
  const end=rows.findIndex(row=>row[0]>=y);
  if(end<=0)return (end<0?rows.at(-1):rows[0]).slice(1);
  const a=rows[end-1],b=rows[end],t=(y-a[0])/(b[0]-a[0]);
  return a.slice(1).map((value,i)=>lerp(value,b[i+1],t));
}
function makeGrid(n,m,sample,{wrap=false,reverse=false}={}){
  const p=[],index=[],stride=wrap?n:n+1;
  for(let r=0;r<=m;r++)for(let c=0;c<stride;c++)p.push(...sample(c/n,r/m));
  for(let r=0;r<m;r++)for(let c=0;c<n;c++){
    const a=r*stride+c,b=r*stride+(c+1)%stride,d=a+stride,e=b+stride;
    if(reverse)index.push(a,d,b,b,d,e);
    else index.push(a,b,d,b,e,d);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}
const signedPow=(v,p)=>Math.sign(v)*Math.abs(v)**p;
// Cross sections are [height, half-width, half-depth, centre Z]. An exponent
// above two gives the boots, jaw and armour their softly squared-off corners.
function rings(bone,rows,shade,{sides=28,exponent=2,shift=0,warp,blend}={}){
  append(bone,makeGrid(sides,rows.length-1,(u,v)=>{
    const [y,w,d,z=0]=rows[Math.round(v*(rows.length-1))],a=tau*u;
    const point=[shift+w*signedPow(Math.sin(a),2/exponent),y,z+d*signedPow(Math.cos(a),2/exponent)];
    return warp?warp(point,a):point;
  },{wrap:true}),shade,blend);
}
function ellipsoid(bone,center,radii,shade,rotation=[0,0,0],sides=20){
  const g=new T.SphereGeometry(1,sides,12);
  g.scale(...radii);
  g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rotation)));
  g.translate(...center);
  append(bone,g,shade);
}
function stroke(bone,points,radius,shade){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  append(bone,new T.TubeGeometry(curve,Math.max(4,points.length*2),radius,6),shade);
}
// Place a strip or plate on the curved skin instead of on a flat decal plane.
function plate(bone,outline,depth,shade,facing=1){
  const shape=outline.map(([x,y])=>new T.Vector2(x,y));
  const faces=T.ShapeUtils.triangulateShape(shape,[]);
  const vertices=outline.map(([x,y])=>[x,y,depth(x,y)]);
  const coords=[];
  for(const face of faces){
    const [a,b,c]=face.map(i=>vertices[i]);
    if(((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))*facing<0)coords.push(...a,...c,...b);
    else coords.push(...a,...b,...c);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  g.computeVertexNormals();append(bone,g,shade);
}
function surface(rows,x,y,exponent=2,front=1){
  const [w,d,z=0]=profile(rows,y);
  return z+front*d*(Math.max(0,1-Math.abs(x/w)**exponent))**(1/exponent);
}

// The sleeveless jerkin tapers from broad lats to a high, close-fitting belt.
const vest=[[-.057,.159,.114],[-.025,.192,.126],[.092,.190,.136],[.201,.211,.154],
  [.300,.247,.167],[.396,.270,.166],[.468,.271,.147],[.509,.244,.142],[.549,.209,.132],
  [.574,.177,.122],[.602,.140,.110],[.620,.106,.092]];
rings(spine,vest,blue,{exponent:2.45,sides:44});
rings(hips,[[.803,.146,.108],[.836,.193,.131],[.902,.195,.133],[.965,.177,.118]],fabric,{exponent:2.5});
// A continuous gorget climbs from the sternum over the trapezius and laps
// the back of the neck. Its opening is fitted to the actual neck section.
function collarPoint(angle,v,raised=0){
  const c=Math.cos(angle),s=Math.sin(angle);
  const outer=.526-(c>0?.142:.105)*Math.abs(c)**2.6;
  const inner=.618-(c>0?.020:.012)*Math.abs(c)**1.6;
  const y=lerp(outer,inner,v);
  const [w,d]=profile(vest,y);
  const lift=.005+.005*Math.sin(Math.PI*v)+raised;
  return [(w+lift)*signedPow(s,2/2.45),y,(d+lift)*signedPow(c,2/2.45)];
}
append(spine,makeGrid(80,8,(u,v)=>collarPoint(tau*u,v),{wrap:true}),gold);
for(const [v,r,tint] of [[.01,.0045,bronze],[.055,.0025,lightGold],[.975,.0055,darkGold]]){
  const path=Array.from({length:81},(_,i)=>collarPoint(tau*i/80,v,.002));
  stroke(spine,path,r,tint);
}
for(const a of [-2.45,-1.35,-.68,.68,1.35,2.45]){
  const path=Array.from({length:9},(_,i)=>collarPoint(a+.08*Math.sin(i/8*Math.PI),i/8,.002));
  stroke(spine,path,.0036,bronze);
}
for(const side of [-1,1]){
  // Dark leather inserts over the shoulders separate the individual plates.
  for(const [start,end] of [[.96,1.27],[1.85,2.16]]){
    append(spine,makeGrid(7,9,(u,v)=>{
      const a=side*(lerp(start,end,u)+.09*(1-v));
      return collarPoint(a,lerp(.04,.95,v),.0038);
    },{reverse:side<0}),'#3e3733');
  }
  for(const v of [.29,.33]){
    const etch=Array.from({length:14},(_,i)=>{
      const u=i/13;
      return collarPoint(side*lerp(.22,.81,u),v+.12*u,.004);
    });
    stroke(spine,etch,.0019,v>.3?lightGold:bronze);
  }
}
for(const front of [1,-1]){
  const vestZ=(x,y,lift=0)=>surface(vest,x,y,2.45,front)+front*lift;
  for(const side of [-1,1]){
    const chestLine=[[.008,.227],[.062,.240],[.118,.271],[.183,.283],[.221,.297],[.244,.323]];
    stroke(spine,chestLine.map(([x,y])=>[side*x,y,vestZ(side*x,y,.002)]),.006,navy);
    const sidePanel=[[.240,.448],[.256,.451],[.260,.406],[.236,.352],[.215,.329],[.218,.358]];
    plate(spine,sidePanel.map(([x,y])=>[side*x,y]),(x,y)=>vestZ(x,y,.005),blueEdge,front);
    const ribs=[[.051,.220],[.114,.235],[.169,.252],[.211,.289],[.197,.257],[.144,.229],[.074,.213]];
    plate(spine,ribs.map(([x,y])=>[side*x,y]),(x,y)=>vestZ(x,y,.003),'#303e4d',front);
  }
  const stem=front>0?[[0,.210],[.022,.214],[.025,.325],[.034,.384],[.020,.522],[0,.535],[-.020,.522],[-.034,.384],[-.025,.325],[-.022,.214]]
    :[[0,.383],[.032,.411],[.022,.468],[0,.478],[-.022,.468],[-.032,.411]];
  plate(spine,stem,(x,y)=>vestZ(x,y,.014),bronze,front);
  if(front>0)plate(spine,[[-.013,.223],[.012,.223],[.017,.334],[.024,.388],[.012,.512],[0,.522],[-.010,.510],[-.022,.387],[-.016,.328]],
    (x,y)=>vestZ(x,y,.017),gold);
}
rings(hips,[[.896,.194,.133],[.908,.199,.138],[.955,.196,.135],[.963,.187,.127]],darkGold,{exponent:2.8});
rings(hips,[[.908,.198,.138],[.916,.201,.140],[.950,.199,.138],[.955,.194,.136]],leather,{exponent:2.8});
for(const side of [-1,1]){
  const belt=[[.008,.916],[.075,.915],[.147,.903],[.171,.914],[.145,.931],[.075,.930],[.022,.940],
    [.092,.945],[.153,.943],[.165,.954],[.100,.958],[.038,.954],[.004,.946]];
  plate(hips,belt.map(([x,y])=>[side*x,y]),(x)=>.142*(1-(Math.abs(x)/.203)**2.8)**(1/2.8)+.004,lightGold);
}

// Thick neck and an angular, bald head. The grooves in the chin are cut
// into the surface, taper at the lip and wrap continuously round the jaw.
rings(head,[[-.17,.139,.110],[-.135,.118,.100],[-.105,.100,.090],[-.073,.104,.096],[-.036,.103,.091]],purple);
const skull=[[-.081,.048,.053,.027],[-.074,.090,.084,.027],[-.058,.114,.101,.022],[-.035,.127,.113,.018],
  [-.007,.133,.125,.010],[.015,.135,.131,.006],[.043,.137,.128,.004],[.069,.141,.123,.004],
  [.090,.148,.128,.001],[.115,.148,.133,-.002],[.151,.148,.138,-.005],[.180,.141,.135,-.007],
  [.207,.124,.123,-.008],[.228,.095,.095,-.006],[.242,.056,.057,-.005],[.246,.001,.001,-.004]];
const skullP=2.65;
function groove(x,y,z){
  const chin=T.MathUtils.smoothstep(y,-.077,-.056)*(1-T.MathUtils.smoothstep(y,-.011,.016));
  const angle=Math.atan2(x,z-.013);
  return chin*Math.max(0,Math.cos(8.5*Math.PI*angle))**5*T.MathUtils.smoothstep(z,.018,.070);
}
function skullSection(y){
  // Hermite interpolation keeps the crown and cheekbones round between slices.
  const j=skull.findIndex(row=>row[0]>=y);
  if(j<=0)return (j<0?skull.at(-1):skull[0]).slice(1);
  const a=skull[j-1],b=skull[j],p=skull[Math.max(0,j-2)],q=skull[Math.min(skull.length-1,j+1)];
  const span=b[0]-a[0],t=(y-a[0])/span;
  return a.slice(1).map((value,k)=>{
    const i=k+1,left=span*(b[i]-p[i])/(b[0]-p[0]),right=span*(q[i]-a[i])/(q[0]-a[0]);
    return (2*t**3-3*t*t+1)*value+(t**3-2*t*t+t)*left+(-2*t**3+3*t*t)*b[i]+(t**3-t*t)*right;
  });
}
const bell=(x,y,rx,ry)=>Math.exp(-.5*((x/rx)**2+(y/ry)**2));
const mouthY=x=>.0145+.004*Math.exp(-(x*x)/.00043)-.0045*(x/.060)**2;
const lipMask=x=>Math.exp(-((Math.abs(x)/.062)**6));
const browY=x=>.101+.13*x+.005*Math.exp(-((x-.064)**2)/.00075);
const foldX=y=>.041+.049*T.MathUtils.smoothstep(.052-y,0,.058);
function faceRelief(x,y){
  const a=Math.abs(x),m=y-mouthY(x);
  // The brow, nose, lips and cheek folds displace the same surface as the
  // forehead. Their roots stay continuous in profile and in three-quarter view.
  return .031*bell(a-.061,y-browY(a),.048,.013)
    +.008*bell(a-.015,y-.132,.012,.022)
    -.003*bell(a-(.012+.36*(y-.122)),y-.139,.0038,.014)
    -.013*bell(a-.064,y-.084,.042,.014)
    +.016*bell(a-.094,y-.061,.033,.021)
    +.031*bell(x,y-.087,.017,.034)
    +.047*bell(x,y-.059,.020,.013)
    +.025*bell(a-.029,y-.053,.011,.009)
    -.012*bell(a-.021,y-.047,.006,.0036)
    -.004*bell(a-foldX(y),y-.027,.005,.023)
    +.006*bell(a-.016,y-.031,.011,.014)
    +lipMask(x)*(.010*bell(0,m-.006,1,.0045)+.012*bell(0,m+.008,1,.005)-.005*bell(0,m,1,.0024));
}
function faceZ(x,y){
  const [w,d,z]=skullSection(y);
  return z+d*(Math.max(0,1-(Math.abs(x)/w)**skullP))**(1/skullP)+faceRelief(x,y);
}
const chinColor=new T.Color(cheek),grooveColor=new T.Color(shadow);
append(head,makeGrid(152,146,(u,v)=>{
  const y=lerp(skull[0][0],skull.at(-1)[0],v),[w,d,center]=skullSection(y);
  const a=tau*u,c=Math.cos(a),x=w*Math.sin(a);
  let z=center+d*Math.sign(c)*(Math.max(0,1-(Math.abs(x)/w)**skullP))**(1/skullP);
  const cut=.006*groove(x,y,z);
  z+=T.MathUtils.smoothstep(c,0,.45)*faceRelief(x,y)-cut;
  return [x*(1-2.8*cut),y,z];
},{wrap:true}),(x,y,z)=>{
  if(z<.050)return cheek;
  const a=Math.abs(x);
  const mouth=lipMask(x)*Math.exp(-((y-mouthY(x))**2)/.000008);
  const shadowAmount=.46*groove(x,y,z)+.72*mouth+.52*bell(a-.021,y-.047,.006,.0035)
    +.12*bell(a-foldX(y),y-.027,.005,.021)+.19*bell(a-.060,y-.086,.041,.012);
  return chinColor.clone().lerp(grooveColor,Math.min(.9,shadowAmount));
});
for(const side of [-1,1]){
  ellipsoid(head,[side*.140,.073,-.015],[.025,.048,.026],purple,[.08,0,side*-.03]);
  ellipsoid(head,[side*.159,.073,-.012],[.006,.026,.014],shadow);
  const cx=side*.063,cy=.086,rx=.032;
  const eyeY=x=>cy+side*.12*(x-cx);
  const eyeWidth=x=>Math.max(0,1-((x-cx)/rx)**2);
  const sclera=new T.Color('#a89ba9'),iris=new T.Color('#695c50'),pupil=new T.Color(ink);
  append(head,makeGrid(36,12,(u,v)=>{
    const x=cx+rx*(2*u-1),opening=eyeWidth(x);
    const y=eyeY(x)+lerp(-.0065,.0095,v)*opening;
    return [x,y,faceZ(x,y)+.0008+.007*opening*Math.sin(Math.PI*v)];
  }),(x,y)=>{
    const radius=Math.hypot(x-cx,y-cy-.0015);
    return sclera.clone().lerp(iris,1-T.MathUtils.smoothstep(radius,.008,.010))
      .lerp(pupil,1-T.MathUtils.smoothstep(radius,.003,.0045));
  });
}

for(const {side,arm,elbow,hip,knee,foot} of limbs){
  // A single weighted surface flows from the deltoid through the elbow to
  // the wrist. The angular lobes shape the biceps without separate spheres.
  const armProfile=[[-.513,.042,.042],[-.484,.048,.050],[-.439,.057,.060],[-.393,.071,.072],[-.354,.078,.075],
    [-.305,.066,.064],[-.278,.059,.061],[-.252,.065,.067],[-.211,.076,.079],[-.163,.083,.090],
    [-.122,.088,.097],[-.091,.088,.098],[-.067,.098,.105],[-.038,.104,.106],[-.006,.100,.099],
    [.027,.088,.088],[.054,.064,.064],[.069,.038,.038],[.075,.002,.002]];
  const armRows=Array.from({length:50},(_,i)=>{
    const y=lerp(-.513,.075,i/49);
    return [y,...profile(armProfile,y)];
  });
  rings(arm,armRows,(x,y,z)=>chinColor.clone().lerp(new T.Color(purple),.26+.14*Math.cos(y*19)),{
    sides:36,blend:{to:elbow,weight:y=>1-T.MathUtils.smoothstep(y,-.302,-.235)},
    warp:([x,y,z],a)=>{
      const outward=side*Math.sin(a),front=Math.cos(a);
      const biceps=.016*bell(outward-.10,y+.163,.68,.060)*Math.max(0,front);
      const triceps=.013*bell(outward-.46,y+.165,.60,.067)*Math.min(0,front);
      const deltoid=Math.exp(-((y+.037)**2)/.0048);
      return [x+side*.012*deltoid,y,z+biceps+triceps];
    },
  });
  // Facing +Z, this rig's positive X is the wearer's anatomical left.
  const gauntlet=side>0;
  const hand=gauntlet?gold:purple,highlight=gauntlet?lightGold:cheek;
  if(gauntlet){
    const bracer=[[-.223,.055,.056],[-.211,.069,.068],[-.180,.070,.073],[-.145,.068,.070],
      [-.099,.072,.074],[-.052,.084,.085],[-.035,.086,.084],[-.021,.075,.075]];
    rings(elbow,bracer,gold,{exponent:2.55});
    for(const [y,w,d] of [[-.208,.070,.070],[-.184,.072,.074],[-.055,.086,.087],[-.042,.087,.086]]){
      rings(elbow,[[y-.005,w-.002,d-.002],[y,w,d],[y+.004,w-.001,d-.001]],y<-.19?bronze:lightGold,{exponent:2.55});
    }
    for(const a of [-.76,.62,1.57,2.36,-2.25]){
      const path=bracer.slice(2,-1).map(([y,w,d])=>[(w+.002)*signedPow(Math.sin(a),2/2.55),y,(d+.002)*signedPow(Math.cos(a),2/2.55)]);
      stroke(elbow,path,.0032,bronze);
    }
  }
  ellipsoid(elbow,[0,-.242,.004],[gauntlet?.065:.053,.065,gauntlet?.053:.045],hand);
  for(let f=0;f<4;f++){
    const x=(f-1.5)*.025;
    const len=.030+.005*(1-Math.abs(f-1.5));
    ellipsoid(elbow,[x,-.275,.031],[.015,len,.024],highlight,[-.32,0,0],14);
    ellipsoid(elbow,[x,-.285,.009],[.015,.022,.023],hand,[.30,0,0],14);
  }
  ellipsoid(elbow,[-side*.045,-.249,.038],[.020,.033,.024],hand,[-.39,0,side*-.44]);
  if(gauntlet){
    // Jewel settings angle toward the outer/front of the fist. Four stones
    // span the knuckles, the larger Mind Stone sits centrally, the sixth caps the thumb.
    const gemstones=[[-.041,-.264,.048,.010,'#ef903f'],[-.017,-.271,.054,.010,'#e64a44'],
      [.009,-.272,.055,.010,'#428bff'],[.035,-.265,.050,.010,'#9760ed'],
      [.021,-.227,.055,.016,'#f7d858'],[-.052,-.241,.048,.009,'#47c665']];
    for(const [x,y,z,r,shade] of gemstones){
      ellipsoid(elbow,[x,y,z],[r*1.30,r*1.50,.008],bronze);
      ellipsoid(elbow,[x,y,z+.004],[r,r*1.23,.007],shade,[0,0,0],12);
    }
  }
  const thigh=[[-.419,.069,.074],[-.374,.073,.080],[-.276,.086,.094],[-.170,.096,.105],
    [-.055,.107,.115],[.027,.104,.119],[.057,.083,.096]];
  rings(hip,thigh,fabric,{exponent:2.25});
  const seam=[[-.01,-.050],[.052,-.072],[.069,-.119],[.060,-.194],[.049,-.286],[.043,-.358]];
  stroke(hip,seam.map(([x,y])=>[side*x,y,surface(thigh,x,y,2.25)+.0008]),.0025,'#3b363b');
  rings(knee,[[-.377,.055,.063],[-.283,.063,.067],[-.186,.079,.084],[-.086,.080,.083],
    [-.014,.074,.077],[.039,.074,.078]],fabric);
  // High black boots with inset leather panels and framed, elongated knee plates.
  const boot=[[-.406,.063,.071],[-.367,.065,.073],[-.270,.068,.075],[-.180,.082,.087],
    [-.104,.085,.091],[-.083,.077,.084]];
  rings(knee,boot,leather,{exponent:2.35});
  const shin=[[0,-.167],[.047,-.140],[.041,-.242],[.030,-.311],[.014,-.353],[-.018,-.340],[-.034,-.259],[-.042,-.182]];
  plate(knee,shin,(x,y)=>surface(boot,x,y,2.35)+.0035,'#454046');
  const guard=[[-.157,.038,.081,.005],[-.124,.050,.095,.007],[-.064,.068,.099,.005],
    [-.003,.077,.098,.004],[.034,.071,.088,.003],[.048,.050,.078,.003]];
  const tip=[[0,.035],[.065,.011],[.065,-.032],[.041,-.093],[.025,-.141],[0,-.157],[-.025,-.141],[-.041,-.093],[-.065,-.032],[-.065,.011]];
  const guardZ=(x,y)=>surface(guard,x,y,2.6)+.009;
  plate(knee,tip,(x,y)=>guardZ(x,y),gold);
  plate(knee,tip.map(([x,y])=>[x*.78,-.036+(y+.036)*.81]),(x,y)=>guardZ(x,y)+.004,darkGold);
  plate(knee,[[0,.008],[.044,-.009],[.036,-.043],[.017,-.103],[0,-.129],[-.015,-.103],[-.036,-.043],[-.044,-.009]],
    (x,y)=>guardZ(x,y)+.007,blueEdge);
  for(const sideTrim of [-1,1])stroke(knee,[[sideTrim*.068,-.073,.043],[sideTrim*.059,-.145,.060],[sideTrim*.046,-.221,.063],[sideTrim*.036,-.255,.066]],.006,bronze);
  // Keep the established heel/toe contact coordinates used by the IK clips.
  const heel=.037-.114*Math.cos(Math.PI/8),toe=.037+.114*Math.cos(Math.PI/8);
  const shoe=[[-.070,.071,(toe-heel)/2,.037],[-.059,.080,.130,.040],[-.040,.081,.134,.043],
    [-.014,.078,.126,.037],[.014,.071,.102,.023],[.046,.063,.076,.005],[.066,.059,.071,0]];
  rings(foot,shoe,(x,y)=>y<-.045?sole:leather,{exponent:2.6});
  const bottom=new T.CircleGeometry(1,32).rotateX(Math.PI/2);
  bottom.scale(.071,1,(toe-heel)/2).translate(0,-.070,.037);
  append(foot,bottom,sole);
  for(const y of [.005,.027])stroke(foot,[[-.050,y+.005,.070],[-.025,y,.110],[.014,y-.001,.115],[.045,y+.003,.083]],.005,sole);
}

const geometry=new T.BufferGeometry();
geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
geometry.setAttribute('color',new T.Uint8BufferAttribute(colors,3,true));
geometry.setAttribute('skinIndex',new T.Uint8BufferAttribute(indices,4));
geometry.setAttribute('skinWeight',new T.Uint8BufferAttribute(weights,4,true));
geometry.setIndex(triangles);
const mesh=new T.SkinnedMesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.64,metalness:.12}));
mesh.name='ThanosAvatar';root.add(mesh);
mesh.bind(new T.Skeleton(bones),new T.Matrix4());
globalThis.FileReader=class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend();}
};
const binary=await new GLTFExporter().parseAsync(root,{binary:true,animations});
await writeFile(new URL('thanos.glb',avatarDir),Buffer.from(binary));
