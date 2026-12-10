import {carProfile} from './car-surfaces.js';

// The last part of the wing rolls into the face of the lamp instead of
// continuing up the bonnet. Use the same placement for the carrier, cover,
// painted aperture and side cheek so their edges stay together.
function sedanOpticalPlane(x,y){
  const dx=x-.68;
  return -2.289+.49*dx+.52*(y-.648)+dx*dx;
}
export function fairSedanLampWing(point,stationZ,lateral){
  if(stationZ>=-1.89||Math.abs(lateral)<=.15)return point;
  const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
  const [x,y,z]=point;
  const corner=smooth((-stationZ-1.89)/.45)*smooth((Math.abs(lateral)-.15)/.57);
  const band=smooth((y-.19)/.39)*(1-smooth((y-.69)/.21));
  const weight=corner*band;
  const mid=.022*weight*smooth((Math.abs(lateral)-.73)/.25)*Math.exp(-(((y-.653)/.060)**2));
  const width=Math.abs(x)+mid;
  const offset=sedanOpticalPlane(width,y)-z;
  return [Math.sign(x)*width,y,z+.86*weight*.13*Math.tanh(offset/.13)];
}

// The cap extends onto the bonnet so the optical wells straddle the crown
// of each wing. All stations share the exterior model's bumper and hood maps.
export function buildSedanFascias(spec,parts,{front,rear,upper,flank}){
  const {surface,series,line,body,detail,head,lowBeam,lampCover,tail,paint}=parts;
  const half=spec.length/2,bonnetJoin=-1.86;
  const ink=0x11161b,graphite=0x252b30;
  const wine=0x491022;
  const lerp=(a,b,t)=>a+(b-a)*t;
  const clamp=(t,a,b)=>Math.max(a,Math.min(b,t));
  function frontSkin(u,h){
    return h<=1?front(u,h):upper(lerp(-half,bonnetJoin,h-1),u);
  }
  function nose(u,h,d=0){
    const p=frontSkin(u,h);
    if(!d)return p;
    // Offsets are measured normal to the local skin, also across the top roll.
    const du0=frontSkin(clamp(u-.0005,-1,1),h),du1=frontSkin(clamp(u+.0005,-1,1),h);
    const dh0=frontSkin(u,clamp(h-.0005,0,2)),dh1=frontSkin(u,clamp(h+.0005,0,2));
    const ax=du1[0]-du0[0],ay=du1[1]-du0[1],az=du1[2]-du0[2];
    const bx=dh1[0]-dh0[0],by=dh1[1]-dh0[1],bz=dh1[2]-dh0[2];
    const nx=by*az-bz*ay,ny=bz*ax-bx*az,nz=bx*ay-by*ax;
    const scale=d/Math.max(1e-12,Math.hypot(nx,ny,nz));
    return [p[0]+nx*scale,p[1]+ny*scale,p[2]+nz*scale];
  }
  // Each horizontal section of the lamp opening continues into the narrow
  // outer air curtain. The raised bumper wraps between the two branches.
  const lampSections=[
    [.264,.900,.900],[.277,.880,.919],[.32,.866,.935],[.48,.866,.947],
    [.68,.878,.968],[.779,.883,.982],[.808,.866,.988],[.822,.795,.991],
    [.836,.674,.992],[.85,.557,.992],[.872,.503,.992],[.91,.513,.992],
    [.97,.541,.991],[1.025,.566,.989],[1.075,.599,.985],[1.125,.641,.978],
    [1.163,.677,.969],[1.194,.720,.955],[1.213,.767,.934],[1.224,.817,.903],
    [1.229,.858,.858]
  ];
  const inner=carProfile(lampSections.map(([h,u])=>[h,u]));
  const outer=carProfile(lampSections.map(([h,,u])=>[h,u]));
  const grilleSections=[[.028,0],[.032,.59],[.047,.837],[.077,.905],
    [.133,.916],[.192,.900],[.246,.853],[.30,.767],[.365,.680],[.405,.53],[.416,0]];
  const grille=carProfile(grilleSections);
  const stations=[...new Set([0,1,2,...grilleSections.map(([h])=>h),...lampSections.map(([h])=>h)])].sort((a,b)=>a-b);
  const rows=[0];
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i],n=Math.ceil((b-a)/.032);
    for(let j=1;j<n;j++)rows.push(lerp(a,b,j/n));
    rows.push(b);
  }
  const inRange=(start,end)=>rows.filter(h=>h>=start&&h<=end);
  for(const sign of [-1,1]){
    const p=(u,h,d=0)=>nose(sign*u,h,d);

    // The painted sheet is partitioned at openings, with real tunnel walls.
    // The incoming air has clear passages beneath and outboard of the lamps.
    const grilleStart=grilleSections[0][0],grilleEnd=grilleSections.at(-1)[0];
    const airTip=lampSections[0][0],lampTop=lampSections.at(-1)[0];
    const heights=[0,grilleStart,airTip,grilleEnd,1,lampTop,2];
    function panel(start,end,left,right){
      const strip=inRange(start,end),bonnet=end===2;
      surface(bonnet?32:28,strip.length-1,(u,v)=>{
        const h=strip[Math.round(v*(strip.length-1))];
        // Match the curved wing's sampling at the bonnet joint.
        const across=bonnet?lerp(u,Math.sin(u*Math.PI/2),v):u;
        return p(lerp(left(h),right(h),across),h);
      },paint,body);
    }
    for(let i=1;i<heights.length;i++){
      const a=heights[i-1],b=heights[i],h=(a+b)/2;
      const left=h>grilleStart&&h<grilleEnd?grille:()=>0;
      if(h>airTip&&h<lampTop){
        panel(a,b,left,inner);
        panel(a,b,outer,()=>1);
      }else panel(a,b,left,()=>1);
    }
    // Black louver box in the bumper. The lower shelf and two dividers turn
    // outward; the radiator and its fins sit behind them at different depths.
    const ductRows=inRange(grilleStart,grilleEnd);
    const ductHeight=v=>ductRows[Math.round(v*(ductRows.length-1))];
    surface(22,ductRows.length-1,(u,v)=>{
      const h=ductHeight(v);
      return p(grille(h)*u,h,-.078);
    },ink);
    surface(4,ductRows.length-1,(u,v)=>{
      const h=ductHeight(v);
      return p(grille(h)*(1-.047*u),h,-.078*u);
    },graphite);
    for(let j=0;j<5;j++){
      const h=.09+j*.063;
      surface(15,2,(u,v)=>p(.310*u,h+.007*v,-.064-.007*v),0x252a2d);
      surface(14,2,(u,v)=>p(lerp(.372,grille(h)*.97,u),h+.009*v,-.061-.007*v),0x212529);
    }
    for(const wall of [0,1]){
      surface(3,16,(u,v)=>p(.301+.038*v+.043*wall,.038+.368*v,-.065+.067*u),0x1d2225);
    }
    surface(5,16,(u,v)=>p(.301+.038*v+.043*u,.038+.368*v,.002),graphite);
    surface(36,4,(u,v)=>p(.975*u,.036+.022*u*u+.018*v,.004+.014*Math.sin(v*Math.PI)),graphite);

    // A forward-facing matrix cassette sits inside the opening in the wing.
    // Its crystal guides and projector share a carrier. The inboard triangular
    // insert and the vertical air duct remain outside the clear cover.
    const lipH=.822;
    const tip=p(.503,.872),outside=p(.986,.90);
    const aperture=sign*(outside[0]-tip[0]);
    const xIn=sign*tip[0]+.207*aperture,xOut=sign*outside[0]-.010;
    const height=.109,bottom=.591;
    const faceZ=sedanOpticalPlane;
    const optical=(x,y,d=0)=>{
      const X=lerp(xIn,xOut,x),Y=bottom+height*y+.008*x;
      return [sign*X,Y,faceZ(X,Y)+.008+d];
    };
    const recess=(u,h)=>{
      const q=p(u,h);
      q[2]=Math.max(q[2]+.040,faceZ(sign*q[0],q[1])+.068);
      return q;
    };
    for(const [a,b] of [[airTip,lipH],[lipH,lampTop]]){
      const strip=inRange(a,b);
      const hAt=v=>strip[Math.round(v*(strip.length-1))];
      for(const edge of [inner,outer]){
        surface(3,strip.length-1,(u,v)=>{
          const h=hAt(v),wall=edge(h),skin=p(wall,h),back=recess(wall,h);
          return [skin[0],skin[1],lerp(skin[2],back[2],u)];
        },edge===inner?0x21272c:0x141b20);
      }
      surface(14,strip.length-1,(u,v)=>{
        const h=hAt(v);
        return recess(lerp(inner(h),outer(h),u),h);
      },b===lipH?0x0e1418:0x17232b);
    }
    // The turning vane in the air curtain is recessed, with a rolled outer edge.
    surface(8,17,(u,v)=>{
      const h=lerp(.316,lipH,v),r=lerp(inner(h),outer(h),.57+.37*u);
      const q=p(r,h);
      q[2]+=.050-.031*u+.009*Math.sin(v*Math.PI);
      return q;
    },0x354047);

    // The perimeter is taken across the cassette from its inner wedge to
    // the tall, rounded outboard corner. Coordinates are fractions of the lens.
    const contour=[[0,.42,.42],[.024,.28,.54],[.085,.15,.70],[.19,.077,.845],
      [.36,.036,.957],[.57,.015,.986],[.77,.015,.996],[.90,.052,.966],
      [.965,.131,.89],[.992,.26,.74],[1,.49,.49]];
    const lower=carProfile(contour.map(([x,lo])=>[x,lo]));
    const upperRim=carProfile(contour.map(([x,,hi])=>[x,hi]));
    const atLens=(u,v,d=0,inset=0)=>{
      const x=.5+(u-.5)*(1-inset),y=.5+(lerp(lower(u),upperRim(u),v)-.5)*(1-inset);
      return optical(x,y,d);
    };
    surface(32,8,(u,v)=>atLens(u,v,.039),0x111a24);
    for(const side of [0,1]){
      surface(38,4,(u,v)=>atLens(u,side,lerp(.000,.041,v),.045*v),0x1b232b);
      surface(38,3,(u,v)=>atLens(u,side,lerp(.002,-.001,v),.018*v),0x222c32);
    }
    // The reflector's two shelves follow the stacked optical decks. The
    // scallops flank the central projection lens, with a satin machined edge.
    for(const upperTier of [false,true]){
      const rail=x=>{
        const wing=clamp((Math.abs(x-.5)-.12)/.10,0,1);
        return upperTier?.75-.19*wing:.28+.13*wing;
      };
      surface(42,4,(u,v)=>{
        const x=lerp(.085,.976,u);
        return optical(x,rail(x)-.062+.062*v,.032-.023*v);
      },0x283039);
      surface(42,3,(u,v)=>{
        const x=lerp(.085,.976,u);
        return optical(x,rail(x)+.018*v,.009+.008*v);
      },0x697982);
    }

    // Each guide has a sloped sapphire-coloured sidewall, a bevel and a flat
    // luminous exit face. The ends are clipped in opposite directions.
    function lightGuide(cx,cy,hand,upperTier){
      const span=.302,rise=.145;
      const centre=optical(cx,cy);
      const index=(upperTier?2:0)+(cx>.5?1:0);
      lampCover.userData.guides[index].set(Math.abs(centre[0]),centre[1],(xOut-xIn)*span*.5,height*rise*.5);
      const guide=(u,v,d=0,scale=1)=>{
        const y=(v-.5)*scale;
        const cut=.047*Math.abs(2*v-1)**4;
        const x=((u-.5)*(1-2*cut)*span+hand*y*.062)*scale;
        return optical(cx+x,cy+y*rise+.025*(u-.5),d);
      };
      const stage=(from,to,loD,hiD,tint,mat)=>{
        for(const v of [0,1])surface(9,2,(u,t)=>guide(u,v,lerp(loD,hiD,t),lerp(from,to,t)),tint,mat);
        for(const u of [0,1])surface(2,7,(t,v)=>guide(u,v,lerp(loD,hiD,t),lerp(from,to,t)),tint,mat);
      };
      stage(1.12,1.03,.024,.013,0x495962,detail);
      stage(1.03,.96,.013,.008,0x86a5b8,head);
      const facet=(v0,v1,d0,d1,tint)=>surface(10,2,(u,t)=>{
        const v=lerp(v0,v1,t);
        return guide(u,v,lerp(d0,d1,t),.96);
      },tint,head);
      facet(0,.17,.008,.006,0xacccdd);
      facet(.17,.79,.006,.0056,0xeef8ff);
      facet(.79,1,.0056,.008,0xcadce5);
      // Cast optical flutes along the recessed bottom edge of the crystal.
      for(let j=0;j<13;j++){
        const u=(j+.5)/13;
        surface(1,2,(a,b)=>guide(u+.012*a,upperTier?.98:.02,.014+.005*b,1.06),0x96b0c2);
      }
    }
    for(const upperTier of [false,true]){
      const y=upperTier?.796:.246;
      lightGuide(.276,y,upperTier?1:-1,upperTier);
      lightGuide(.790,y+.010,upperTier?-1:1,upperTier);
    }
    // Convex projection lens and its stepped, metallised reflector cup.
    // This separate emitter is energised by the low-beam state at night.
    const ring=(r0,r1,z0,z1,tint,mat)=>{
      surface(36,4,(u,v)=>{
        const a=2*Math.PI*u,r=lerp(r0,r1,v);
        return optical(.519+.145*r*Math.cos(a),.515+.270*r*Math.sin(a),lerp(z0,z1,v));
      },tint,mat);
    };
    ring(.82,1.01,.025,.033,0x3a4650,detail);
    ring(.76,.84,.027,.020,0x202936,detail);
    surface(32,7,(u,v)=>{
      const a=u*2*Math.PI;
      return optical(.519+.104*v*Math.cos(a),.515+.195*v*Math.sin(a),.014+.009*v*v);
    },0x9ebbc9,lowBeam);
    // A separately glazed crown stands clear of the optics at every angle.
    surface(38,16,(u,v)=>{
      const arch=Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
      return atLens(u,v,-.002-.009*arch);
    },0xf4faff,lampCover);

    // One full-width, inset optical strip under the integral deck spoiler.
    // The ribbon, the transparent jewel below it and the bumper have different
    // section depths. A short return carries the ribbon onto each quarter.
    const back=(u,h,d=0)=>rear(sign*u,h,d);
    const beltY=u=>back(0,.879)[1]-.010*u**3;
    const rimLower=u=>-.050+.016*u**5,rimUpper=u=>.022-.009*u**5;
    function solveHeight(sample,y,min,max){
      for(let i=0;i<12;i++){
        const m=(min+max)/2;
        if(sample(m)[1]<y)min=m;else max=m;
      }
      return (min+max)/2;
    }
    const atBelt=(u,dy)=>solveHeight(t=>back(u,t),beltY(u)+dy,0,1);
    const beltBottom=u=>atBelt(u,rimLower(u)),beltTop=u=>atBelt(u,rimUpper(u));
    const valance=carProfile([[0,.371],[.48,.372],[.61,.348],[.688,.293],[.77,.161],[.85,.103],[1,.107]]);
    const rearPanel=(bottom,top,depth,color,mat,rows)=>{
      surface(44,rows,(u,v)=>back(u,lerp(bottom(u),top(u),v),depth(u,v)),color,mat);
    };
    rearPanel(()=>0,valance,(u,v)=>-.011-.010*Math.sin(Math.PI*v),graphite,detail,14);
    rearPanel(valance,beltBottom,()=>0,paint,body,18);
    rearPanel(beltTop,()=>1,()=>0,paint,body,7);
    surface(44,3,(u,v)=>back(u,valance(u),-.012*v),ink);
    for(const [edge,d] of [[beltBottom,-.020],[beltTop,-.020]]){
      surface(44,3,(u,v)=>back(u,edge(u),d*v),ink);
    }
    rearPanel(beltBottom,beltTop,u=>-.019+.022*u**8,wine,detail,6);
    rearPanel(u=>atBelt(u,-.007),u=>atBelt(u,.012),(u,v)=>-.002+.007*u**8-.002*Math.cos(Math.PI*v),0xff4451,tail,4);
    rearPanel(u=>atBelt(u,rimLower(u)+.009),u=>atBelt(u,rimLower(u)+.012),u=>-.014+.017*u**8,0x9c3640,detail,2);
    for(let i=0;i<5;i++){
      const h=.136+i*.04;
      surface(23,2,(u,v)=>back(lerp(.265,.64,u),h+.011*v,-.010+.008*v),0x3e4147);
    }
    surface(16,3,(u,v)=>back(lerp(.365,.594,u),.302+.018*v,-.003),0x881e29);
    rearPanel(()=>.053,u=>.092+.028*u*u,(u,v)=>-.003+.015*Math.sin(v*Math.PI),ink,detail,4);

    // A thin return around the corner lies on the quarter skin. The body
    // coordinates at the seam are taken directly from the bumper.
    const from=half,to=half-.44;
    function returnPoint(u,lift,height){
      const z=lerp(from,to,u);
      const y=beltY(1)-.009*u*u+height*(1-.97*u**3);
      const sidePoint=(z,y)=>flank(sign,z,solveHeight(t=>flank(sign,z,t),y,.30,1.02),lift);
      const q=sidePoint(z,y);
      const q0=sidePoint(from,beltY(1)+height),seam=back(1,atBelt(1,height),lift);
      for(let i=0;i<3;i++)q[i]+=(1-u)**4*(seam[i]-q0[i]);
      return q;
    }
    surface(28,5,(u,v)=>returnPoint(u,.003,lerp(rimLower(1),rimUpper(1),v)),wine,detail);
    surface(28,3,(u,v)=>returnPoint(u,.005-.002*Math.cos(Math.PI*v),lerp(-.007,.012,v)),0xff4451,tail);
    line(series(26,t=>back(.685-.10*t,.775-.29*t*t,.001)),.0027,0x677079);
    line(series(20,t=>back(.585*t,.485-.004*Math.sin(Math.PI*t),.001)),.0027,0x677079);
  }
}
