import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {mkdir,writeFile} from 'node:fs/promises';
import {makeNaiWaAnimations} from './naiwa-animation.mjs';

// Keep identical scale, skinning and face targets in the walking client.
const mobile=process.argv.includes('--mobile');

// A single continuous pear-shaped torso and head, with an animated face drawn
// on the curved surface. Dimensions are in metres, with the face towards +Z.
globalThis.FileReader=class {
  async readAsArrayBuffer(blob){
    this.result=await blob.arrayBuffer();
    this.onloadend();
  }
};
const root=new T.Group(),bones=[];
root.name='NaiWaCharacter';
function joint(parent,name,x,y,z){
  const bone=new T.Bone();
  bone.name=name;
  bone.position.set(x,y,z);
  parent.add(bone);
  bones.push(bone);
  return bone;
}
const body=joint(root,'Hips',0,0,0);
const torso=joint(body,'Spine',0,.66,0);
const head=joint(torso,'Head',0,.70,.008);
const limbs=[-1,1].map(side=>{
  const suffix=side<0?'L':'R';
  const arm=joint(torso,'Shoulder'+suffix,side*.315,.515,.020);
  const elbow=joint(arm,'Elbow'+suffix,0,-.275,0);
  const wrist=joint(elbow,'Wrist'+suffix,0,-.240,0);
  const fingers=joint(wrist,'Fingers'+suffix,0,-.075,.003);
  const fingertips=joint(fingers,'Fingertips'+suffix,0,-.044,.004);
  const thumb=joint(wrist,'Thumb'+suffix,side*.045,-.027,.012);
  const hip=joint(body,'Hip'+suffix,side*.205,.61,0);
  const knee=joint(hip,'Knee'+suffix,0,-.30,0);
  const foot=joint(knee,'Foot'+suffix,0,-.245,0);
  return {side,arm,elbow,wrist,fingers,fingertips,thumb,hip,knee,foot};
});
root.updateMatrixWorld(true);
const position=[],target=[],color=[],skinIndex=[],skinWeight=[],triangles=[];
const white=new T.Color('#fff3d9'), ink=new T.Color('#21100c');
const brown=new T.Color('#51412a'), golden=new T.Color('#f2b828'), yellow=new T.Color('#ffdb46');
const cream=new T.Color('#f7dfac');
const smooth=T.MathUtils.smoothstep;
const mix=T.MathUtils.lerp;
function vertex(point,shade,bone,second=bone,weight=0,laughPoint=point){
  position.push(...point);
  target.push(laughPoint[0]-point[0],laughPoint[1]-point[1],laughPoint[2]-point[2]);
  color.push(...shade.toArray().map(n=>Math.round(255*n)));
  skinIndex.push(bones.indexOf(bone),bones.indexOf(second),0,0);
  const secondWeight=Math.round(255*weight);
  skinWeight.push(255-secondWeight,secondWeight,0,0);
}
function grid(segments,rows,sample,wrap=true,flip=false){
  if(mobile){
    segments=Math.max(8,Math.ceil(segments/2));
    rows=Math.max(3,Math.ceil(rows/2));
  }
  const offset=position.length/3;
  const width=wrap?segments:segments+1;
  for(let row=0;row<=rows;row++){
    for(let col=0;col<width;col++)sample(col/segments,row/rows);
  }
  for(let row=0;row<rows;row++){
    for(let col=0;col<segments;col++){
      const next=(col+1)%width;
      const a=offset+row*width+col,b=offset+row*width+next,c=b+width,d=a+width;
      if(flip)triangles.push(a,d,b,b,d,c);
      else triangles.push(a,b,d,b,c,d);
    }
  }
}
// Cubic interpolation is limited at each end so that the dome and underside
// taper smoothly without folding back on themselves.
function profile(rows,y){
  const j=rows.findIndex(row=>row[0]>=y);
  if(j<=0)return (j<0?rows.at(-1):rows[0]).slice(1);
  const a=rows[j-1],b=rows[j],prev=rows[Math.max(0,j-2)],next=rows[Math.min(rows.length-1,j+1)];
  const span=b[0]-a[0],t=(y-a[0])/span;
  return a.slice(1).map((v,k)=>{
    const i=k+1;
    const left=span*(b[i]-prev[i])/(b[0]-prev[0]);
    const right=span*(next[i]-a[i])/(next[0]-a[0]);
    return (2*t**3-3*t*t+1)*v+(t**3-2*t*t+t)*left+
      (-2*t**3+3*t*t)*b[i]+(t**3-t*t)*right;
  });
}
// Height, half width, half depth, fore/aft centre. The small face projects
// forward from the sloping shoulders and the pelvis rounds under the belly.
const pear=[
  [.433,.0005,.0005,-.009],[.451,.119,.114,-.008],[.482,.229,.190,-.005],
  [.550,.315,.253,0],[.650,.376,.304,.010],[.770,.400,.331,.018],
  [.865,.397,.336,.027],[.965,.379,.318,.026],[1.075,.347,.284,.016],
  [1.175,.307,.244,-.002],[1.242,.265,.210,-.007],[1.309,.222,.179,.002],
  [1.375,.187,.153,.023],[1.442,.166,.138,.044],[1.500,.157,.134,.061],
  [1.553,.151,.131,.072],[1.597,.138,.119,.072],[1.632,.113,.096,.071],
  [1.659,.081,.067,.070],[1.674,.046,.037,.069],[1.680,.0005,.0005,.069],
];
function muzzleDepth(x,y,front){
  const width=x/.108,height=(y-1.483)/.036;
  return .018*Math.exp(-width*width-height*height)*Math.max(0,front)**2;
}
function bodyWeights(y){
  if(y<.85)return [body,torso,smooth(y,.54,.85)];
  return [torso,head,smooth(y,1.19,1.405)];
}
// The poles need closely spaced rings to keep the crown and belly round in profile.
// Paint the cream patch on this skin so its edge bends with the belly.
grid(80,128,(u,v)=>{
  const y=mix(pear[0][0],pear.at(-1)[0],.5-.5*Math.cos(v*Math.PI));
  const angle=(u-.5)*2*Math.PI,front=Math.cos(angle);
  const [w,d,z]=profile(pear,y),x=w*Math.sin(angle);
  const bibY=(y-.922)/.255;
  const bibRadius=Math.hypot(bibY,angle/(1.29*(1-.08*bibY)));
  const bellyColor=cream.clone().lerp(golden,.18*(1-smooth(y,.66,1.03)));
  const shade=golden.clone().lerp(yellow,smooth(y,.57,1.44))
    .lerp(bellyColor,1-smooth(bibRadius,.93,1.045));
  vertex([x,y,z+d*front+muzzleDepth(x,y,front)],shade,...bodyWeights(y));
});

function skinOnChain(y,chain){
  for(const [center,span,low,high] of chain){
    if(y<=center+span)return [low,high,smooth(y,center-span,center+span)];
  }
  return [chain.at(-1)[3],chain.at(-1)[3],0];
}
// Limb profiles run in world Y. Each line gives Y, radii, X and Z offsets.
function limbShape(origin,rows,chain,shade,segments=22){
  grid(segments,(rows.length-1)*3,(u,v)=>{
    const y=mix(rows[0][0],rows.at(-1)[0],v),a=2*Math.PI*u;
    const [xRadius,zRadius,xOffset,zOffset]=profile(rows,y);
    vertex([origin+xOffset+xRadius*Math.sin(a),y,zOffset+zRadius*Math.cos(a)],
      shade(y),...skinOnChain(y,chain));
  });
}
function ellipsoid(center,radii,shade,weights){
  grid(16,10,(u,v)=>{
    const a=2*Math.PI*u,lat=Math.PI*(v-.5),c=Math.cos(lat);
    const p=[center[0]+radii[0]*c*Math.sin(a),center[1]+radii[1]*Math.sin(lat),center[2]+radii[2]*c*Math.cos(a)];
    vertex(p,shade,...weights(p[1]));
  });
}
const palmUmber=new T.Color('#72552f'),palmGold=new T.Color('#937145'),tipUmber=new T.Color('#564228');
function digitField(points,radius){
  const line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  const radii=[1.23,1.14,1.02,.95,.97,.88,.86,.81,.77];
  const knots=line.getPoints(radii.length-1);
  return knots.slice(1).map((b,i)=>{
    const a=knots[i],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
    return {x:a.x,y:a.y,z:a.z,dx,dy,dz,inv:1/(dx*dx+dy*dy+dz*dz),
      r:radius*radii[i],dr:radius*(radii[i+1]-radii[i])};
  });
}
function distanceToDigit(x,y,z,path){
  let distance=Infinity;
  for(const s of path){
    const px=x-s.x,py=y-s.y,pz=z-s.z;
    const t=T.MathUtils.clamp((px*s.dx+py*s.dy+pz*s.dz)*s.inv,0,1);
    const ex=px-s.dx*t,ey=py-s.dy*t,ez=pz-s.dz*t;
    distance=Math.min(distance,Math.sqrt(ex*ex+ey*ey+ez*ez)-s.r-s.dr*t);
  }
  return distance;
}
function smoothUnion(a,b,width){
  const h=Math.max(0,1-Math.abs(a-b)/width);
  return Math.min(a,b)-width*.25*h*h;
}

// Surface nets make the palm, finger webs, thumb pad and arm one skin. Every
// intersected cell contributes one vertex at the mean of its edge crossings.
// Finer slices across the short fingers preserve their silhouette.
function netSurface(xs,ys,zs,field,emit){
  const nx=xs.length,ny=ys.length,nz=zs.length,slab=nx*ny;
  const values=new Float32Array(nx*ny*nz);
  const scales=ys.map(y=>1+1.65*smooth(y,.690,.805));
  for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
    values[x+nx*y+slab*z]=field(xs[x]*scales[y],ys[y],zs[z]*scales[y]);
  }
  const cells=new Int32Array(values.length).fill(-1);
  const steps=[1,nx,slab],corners=[0,1,nx,nx+1,slab,slab+1,slab+nx,slab+nx+1];
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
    const id=x+nx*y+slab*z,base=values[id]<0;
    if(corners.every(offset=>(values[id+offset]<0)===base))continue;
    let sx=0,sy=0,sz=0,count=0;
    for(let c=0;c<8;c++){
      const ca=values[id+corners[c]];
      for(let axis=0;axis<3;axis++){
        if(c&(1<<axis))continue;
        const cb=values[id+corners[c]+steps[axis]];
        if((ca<0)===(cb<0))continue;
        const t=ca/(ca-cb);
        sx+=(c&1)+(axis===0?t:0);
        sy+=((c>>1)&1)+(axis===1?t:0);
        sz+=((c>>2)&1)+(axis===2?t:0);
        count++;
      }
    }
    cells[id]=position.length/3;
    const scale=mix(scales[y],scales[y+1],sy/count);
    emit(mix(xs[x],xs[x+1],sx/count)*scale,mix(ys[y],ys[y+1],sy/count),mix(zs[z],zs[z+1],sz/count)*scale);
    for(let axis=0;axis<3;axis++){
      if(base===(values[id+steps[axis]]<0))continue;
      const j=steps[(axis+1)%3],k=steps[(axis+2)%3];
      const a=cells[id],b=cells[id-j],c=cells[id-j-k],d=cells[id-k];
      if(!(b>=0&&c>=0&&d>=0))continue;
      if(base)triangles.push(a,b,c,a,c,d);
      else triangles.push(a,d,c,a,c,b);
    }
  }
}
for(const {side,arm,elbow,wrist,fingers,fingertips,thumb,hip,knee,foot} of limbs){
  const armX=side*.315,legX=side*.205;
  const armChain=[[.582,.018,fingers,wrist],[.667,.035,wrist,elbow],
    [.900,.082,elbow,arm],[1.173,.076,arm,torso]];
  // The palm, heel and forearm belong to one surface: the wrist narrows and
  // gradually warms to yellow, with no cuff or separate sphere at the joint.
  const armRows=[
    [.552,.011,.008,0,.023],[.559,.045,.018,0,.023],[.575,.064,.024,0,.022],
    [.594,.072,.029,side*.002,.022],[.612,.071,.031,side*.005,.022],
    [.630,.062,.032,side*.004,.021],[.648,.051,.033,side*.001,.021],
    [.664,.047,.038,0,.020],[.681,.052,.044,0,.020],[.71,.066,.060,0,.019],
    [.79,.080,.070,side*.008,.018],[.875,.087,.083,side*.009,.017],
    [.95,.095,.088,side*.005,.011],[1.047,.095,.089,0,.006],
    [1.13,.096,.090,-side*.005,.009],[1.18,.082,.080,-side*.022,.015],
    [1.219,.065,.060,-side*.049,.014],[1.253,.034,.035,-side*.079,.007],
    [1.261,.003,.005,-side*.089,.005],
  ];
  const fingerWeights=(_,y)=>skinOnChain(y,[[.540,.013,fingertips,fingers],[.585,.015,fingers,wrist]]);
  const roots=[.046,.015,-.016,-.046],ends=[.058,.020,-.018,-.057];
  const tips=[.500,.488,.499,.520],widths=[.0165,.0175,.0170,.015];
  const digits=roots.map((x,i)=>{
    const tip=ends[i],end=tips[i];
    return digitField([[side*x,.605,.021],[side*mix(x,tip,.24),.572,.022],
      [side*mix(x,tip,.66),mix(.574,end,.55),.026],[side*tip,end,.035]],widths[i]);
  });
  const thumbPath=digitField([[side*.030,.630,.031],[side*.055,.618,.038],
    [side*.079,.607,.044],[side*.099,.585,.044]],.022);
  const slices=new Map();
  function palmDistance(x,y,z){
    const lo=armRows[0][0],hi=armRows.at(-1)[0];
    if(y<lo||y>hi){
      const row=y<lo?armRows[0]:armRows.at(-1);
      return Math.hypot((x-row[3])*.72,(y-row[0]),z-row[4])-.0001;
    }
    let slice=slices.get(y);
    if(!slice){slice=profile(armRows,y);slices.set(y,slice);}
    const [w,d,cx,cz]=slice;
    const lateral=x-cx,front=z-cz;
    let depth=d;
    if(y<.677){
      const thenar=Math.exp(-((lateral*side-.031)**2)/.00053-((y-.620)**2)/.00048);
      const outer=Math.exp(-((lateral*side+.040)**2)/.00033-((y-.610)**2)/.00069);
      const knuckles=Math.exp(-((y-.582)**2)/.00014)*
        (.5+.5*Math.cos((lateral*side-.015)/.031*2*Math.PI));
      depth+=front>0?.015*thenar+.006*outer:.005*knuckles;
    }
    const exponent=2+.45*(1-smooth(y,.630,.685));
    return ((Math.abs(lateral/w)**exponent+Math.abs(front/depth)**exponent)**(1/exponent)-1)*Math.min(w,depth);
  }
  function palmAndFingers(x,y,z){
    let distance=palmDistance(x,y,z);
    if(y>.67)return distance;
    for(const digit of digits)distance=smoothUnion(distance,distanceToDigit(x,y,z,digit),.009);
    return distance;
  }
  function handDistance(x,y,z){
    const distance=palmAndFingers(x,y,z);
    if(y>.67)return distance;
    return smoothUnion(distance,distanceToDigit(x,y,z,thumbPath),.023);
  }
  const steps=(a,b,n)=>{
    if(mobile)n=Math.ceil(n/2);
    return Array.from({length:n+1},(_,i)=>mix(a,b,i/n));
  };
  const ys=[...steps(.458,.704,43),...steps(.704,1.285,29).slice(1)];
  netSurface(steps(-.150,.150,47),ys,steps(-.117,.136,41),handDistance,(x,y,z)=>{
    const thenar=Math.exp(-((x*side-.033)**2)/.00050-((y-.615)**2)/.00058);
    const shade=tipUmber.clone().lerp(palmUmber,.38+.62*smooth(y,.480,.584))
      .lerp(palmGold,.12+.26*thenar+.11*smooth(z,.023,.054)).lerp(yellow,smooth(y,.640,.730));
    const base=y<.590?fingerWeights(0,y):skinOnChain(y,armChain);
    vertex([armX+x,y,z],shade,...base);
    if(y>.656||x*side<.033)return;
    const digit=distanceToDigit(x,y,z,thumbPath),palm=palmAndFingers(x,y,z);
    const influence=smooth(x*side,.036,.081)*smooth(palm-digit,-.021,.017);
    const index=skinWeight.length-4;
    const weight=Math.round(255*influence);
    skinIndex[index+2]=bones.indexOf(thumb);
    skinWeight[index]=Math.min(255-weight,Math.round(skinWeight[index]*(1-influence)));
    skinWeight[index+1]=255-weight-skinWeight[index];
    skinWeight[index+2]=weight;
  });
  const legChain=[[.069,.033,foot,knee],[.31,.067,knee,hip]];
  const legRows=[
    [.046,.036,.034,0,0],[.072,.045,.045,0,-.003],[.112,.047,.050,0,-.007],
    [.173,.058,.064,0,-.009],[.240,.080,.078,0,-.010],[.315,.094,.096,0,-.005],
    [.392,.105,.109,0,.003],[.480,.123,.129,-side*.001,.010],
    [.556,.125,.142,-side*.004,.012],[.617,.104,.116,-side*.008,.005],
    [.660,.055,.057,-side*.010,.001],[.674,.005,.005,-side*.013,0],
  ];
  limbShape(legX,legRows,legChain,y=>brown.clone().lerp(golden,smooth(y,.051,.210)));
  const footRows=[
    [0,.0002,.0002,0,.029],[.004,.056,.104,0,.033],[.008,.065,.123,0,.041],[.022,.068,.140,0,.044],
    [.040,.065,.135,0,.039],[.058,.055,.101,0,.024],[.074,.042,.068,0,.011],[.084,.024,.036,0,.002],
  ];
  limbShape(legX,footRows,[[.070,.030,foot,foot]],()=>brown);
  for(let toe=0;toe<3;toe++){
    ellipsoid([legX+(toe-1)*.034,.022,.147-.011*Math.abs(toe-1)],
      [.022,.019,.045],brown,()=>[foot,foot,0]);
  }
}

// Facial details follow the head in both the neutral and laugh poses.
function face(x,y,depth=0){
  const [w,d,z]=profile(pear,y);
  const sin=T.MathUtils.clamp(x/w,-.99,.99),cos=Math.sqrt(1-sin*sin);
  return [x+sin*depth,y,z+d*cos+cos*depth+muzzleDepth(x,y,cos)];
}
function faceVertex(p,q,shade){vertex(p,shade,head,head,0,q);}
const pupil=new T.Color('#151d10'),iris=new T.Color('#83b559'),irisRim=new T.Color('#658441');
const eyeSocket=new T.Color('#e5c351'),glint=new T.Color('#e9f1bb');
for(const side of [-1,1]){
  const cx=side*.092,cy=1.557,rx=.046,ry=.049;
  const centreZ=face(cx,cy)[2]+.019;
  // Give both irises the same forward-facing dome. Only its rim follows the
  // cheek; wrapping the coloured iris around the cheek hides it when the head turns.
  function eyePoint(dx,dy){
    const r=Math.hypot(dx/rx,dy/ry);
    const cheek=face(cx+dx,cy+dy);
    const domeZ=centreZ-side*.17*dx+.013*(1-r*r);
    return [cx+dx,cy+dy,mix(domeZ,cheek[2]-.002,smooth(r,.78,1))];
  }
  grid(48,28,(u,r)=>{
    const a=-2*Math.PI*u,dx=rx*r*Math.cos(a),dy=ry*r*Math.sin(a);
    const shade=pupil.clone().lerp(iris,smooth(r,.44,.48))
      .lerp(irisRim,smooth(r,.70,.82)).lerp(eyeSocket,smooth(r,.81,.90));
    const closed=face(cx+dx*.90,cy+.002-.007*(dx/rx)**2+dy*.025,-.012);
    faceVertex(eyePoint(dx,dy),closed,shade);
  });
  grid(16,3,(u,r)=>{
    const a=-2*Math.PI*u;
    const p=eyePoint(-.007+.0032*r*Math.cos(a),.010+.0032*r*Math.sin(a));
    p[2]+=.0008;
    faceVertex(p,face(cx-.007,cy,-.013),glint);
  });
  grid(22,3,(u,v)=>{
    const t=2*u-1,curve=.011*(1-t*t)+side*.004*t;
    const y=cy+curve+(v-.5)*.008*Math.sqrt(Math.max(0,1-t*t));
    faceVertex(face(cx+.046*t,cy+.044+curve+(v-.5)*.002,-.009),face(cx+.046*t,y,.004),ink);
  },false);
}
// Mouth, upper teeth and tongue inflate together. In neutral the coloured
// interior lies under the surface and only a slim upturned mouth is visible.
function lips(t,v,open){
  const shape=Math.max(0,1-t*t);
  if(!open)return face(t*.084,1.483+.010*t*t+(v-.5)*.008*Math.sqrt(shape),.0028);
  const upper=1.491+.013*t*t+.005*shape;
  const lower=1.496-.132*shape**.77;
  return face(t*.102,mix(lower,upper,v),.010);
}
grid(44,12,(u,v)=>{
  const t=2*u-1;
  faceVertex(lips(t,v,false),lips(t,v,true),ink.clone().lerp(new T.Color('#371617'),.25*(1-v)));
},false);
grid(32,4,(u,v)=>{
  const t=(2*u-1)*.865,edge=Math.max(0,1-(t/.865)**2);
  const p=lips(t,v,false),q=lips(t,mix(.97-.17*edge,.982,v),true);
  p[2]-=.014;q[2]+=.003;
  faceVertex(p,q,white);
},false);
grid(34,6,(u,v)=>{
  const t=(2*u-1)*.70,edge=Math.max(0,1-(t/.70)**2);
  const p=lips(t,v,false),q=lips(t,mix(.022,.022+.187*edge,v),true);
  p[2]-=.012;q[2]+=.003;
  faceVertex(p,q,new T.Color('#bf7479'));
},false);

const geometry=new T.BufferGeometry();
geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));
geometry.setAttribute('color',new T.Uint8BufferAttribute(color,3,true));
geometry.setAttribute('skinIndex',new T.Uint8BufferAttribute(skinIndex,4));
geometry.setAttribute('skinWeight',new T.Uint8BufferAttribute(skinWeight,4,true));
geometry.setIndex(triangles);
geometry.computeVertexNormals();
const normals=geometry.attributes.normal;
for(let i=0;i<normals.count;i++){
  // At a collapsed disk centre the duplicate pole has no incident area.
  if(normals.getX(i)===0&&normals.getY(i)===0&&normals.getZ(i)===0)normals.setXYZ(i,0,0,1);
}
const laugh=new T.Float32BufferAttribute(target,3);
laugh.name='Laugh';
geometry.morphTargetsRelative=true;
geometry.morphAttributes.position=[laugh];
const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.84});
const mesh=new T.SkinnedMesh(geometry,material);
mesh.name='NaiWaAvatar';
root.add(mesh);
mesh.bind(new T.Skeleton(bones),new T.Matrix4());
const clips=makeNaiWaAnimations({body,torso,head,limbs,mesh});
const binary=await new GLTFExporter().parseAsync(root,{binary:true,animations:clips});
const targetDir=new URL('../dist/avatar/',import.meta.url);
await mkdir(targetDir,{recursive:true});
await writeFile(new URL(mobile?'naiwa-mobile.glb':'naiwa.glb',targetDir),Buffer.from(binary));
