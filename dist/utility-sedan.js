import {carFinish,carProfile} from './car-surfaces.js';
import {buildSedanFascias,fairSedanLampWing} from './sedan-fascias.js';

export const utilitySedanSpec={
  label:'轿车',length:4.946,width:1.966,height:1.385,wheelbase:2.89,frontAxle:-1.5025,
  halfTrack:.818,radius:.365,paint:0xcbd1d2,caliper:0xd8ac2c,
};

export function buildUtilityBody(spec,parts){
  const lerp=(a,b,t)=>a+(b-a)*t;
  const unit=t=>Math.max(0,Math.min(1,t));
  function ease(t){t=unit(t);return t*t*(3-2*t);}
  const circle=t=>1-Math.sqrt(Math.max(0,1-t*t));
  const {windows,body,glass,detail,paint,box,oval,line,surface,series}=parts;
  const ink=0x161b1f,black=0x272d31,seam=0x565f61;
  const windshield=carFinish(body,glass);
  windshield.transparent=true;
  windshield.opacity=.94;
  windshield.depthWrite=true;
  const pane=0x28343e;
  const half=spec.length/2,front=-half,rear=half,wheelY=spec.radius;
  const axles=[spec.frontAxle,spec.frontAxle+spec.wheelbase];
  const width=carProfile([[front,.942],[-2.16,.961],[-1.54,.976],[-1.04,.959],
    [-.57,.946],[.20,.939],[.70,.950],[1.29,.982],[1.58,.981],[1.98,.974],[rear,.951]]);
  const shoulder=carProfile([[front,.692],[-2.23,.727],[-1.94,.773],[-1.51,.812],
    [-1.12,.832],[-.81,.848],[-.31,.863],[.46,.881],[.93,.902],[1.40,.931],
    [1.78,.932],[2.10,.919],[rear,.925]]);
  const roll=carProfile([[front,.006],[-2.17,.054],[-1.66,.089],[-1.38,.101],
    [-.94,.067],[-.55,.058],[.33,.063],[.89,.080],[1.39,.094],[1.76,.079],[2.12,.047],[rear,.018]]);
  const deck=carProfile([[front,.640],[-2.23,.659],[-1.86,.704],[-1.52,.754],
    [-1.16,.859],[-.93,.922],[-.50,.941],[.71,.955],[1.58,1.005],[1.88,.978],[2.13,.936],[rear,.939]]);
  const sill=carProfile([[front,.151],[-2.01,.152],[-1.01,.145],[.52,.149],
    [1.67,.162],[2.08,.184],[rear,.225]]);

  function upperHeight(z,u){
    const a=Math.abs(u),r=roll(z);
    const bonnet=ease((z+2.46)/.41)*(1-ease((z+1.08)/.31));
    const crown=.016*bonnet*Math.exp(-(((a-(.36+.105*ease((z+2.35)/1.27)))/.091)**2));
    return lerp(deck(z),shoulder(z)+r,ease((a-.25)/.56))-r*circle(unit((a-.81)/.19))+crown;
  }
  function sideWidth(z,y){
    const h=unit((y-sill(z))/(shoulder(z)-sill(z)));
    const door=Math.exp(-(((z-.05)/1.19)**4));
    const waist=.405+.09*Math.sin((z+.28)*.96);
    const bumper=ease((Math.abs(z)-1.67)/.59);
    return width(z)-(.072+.060*bumper)*(1-h)**2.4-.006*h**8
      -door*.059*Math.exp(-(((y-waist)/.143)**2));
  }
  // The plan-view radius continues through the deck, bumper and quarter. Mapping
  // all three sheets this way preserves their common edge as the corner turns.
  function station(z,u,y,lift=0){
    const sign=Math.sign(u),a=Math.abs(u),end=Math.sign(z);
    const start=end<0?1.74:1.76,v=unit((Math.abs(z)-start)/(half-start));
    const w=sideWidth(z,y);
    if(!v)return [u*(w+lift),y,z];
    const core=end<0?.46:.49,section=unit((a*w-core)/(w-core));
    const top=upperHeight(z,u),floor=sill(z);
    const upperCore=top-(end<0?.116:.071),lowerCore=floor+.118;
    const dy=y>upperCore?y-upperCore:y<lowerCore?y-lowerCore:0;
    const h=unit(dy<0?-dy/(lowerCore-floor):dy/(top-upperCore));
    // Spherified box coordinates. Along a shared diagonal the end cap and
    // side have the same ellipse tangent, including below the tail lamp.
    const pivot=lerp(floor,top,end<0?.48:.58);
    const crown=unit(y>pivot?(y-pivot)/(top-pivot):(pivot-y)/(pivot-floor));
    const a2=section*section,v2=v*v,h2=.52*h*h+.48*crown*crown;
    const fx=Math.sqrt(1-v2/2-v2*h2/6);
    const fy=Math.sqrt(1-v2/2-v2*a2/6);
    const roundZ=end<0?.37:.27;
    const fz=Math.sqrt(1-a2/2-roundZ*h2+(2/3)*roundZ*a2*h2);
    const x=a*w-Math.max(0,a*w-core)*(1-fx);
    const planSetback=(end<0?.023:.011)*a*a*v*v;
    // Carry the front wings out to the shoulder of the lamp, then tuck the
    // painted corner back in below the air curtain. All adjoining skins use it.
    const wing=end<0?.128*ease((a-.45)/.54)*v*v*ease((y-floor)/.38):0;
    const point=[sign*(x+wing+lift),y+dy*(fy-1),end*(start+(Math.abs(z)-start)*fz-planSetback)];
    return end<0?fairSedanLampWing(point,z,u):point;
  }
  const upper=(z,u)=>station(z,u,upperHeight(z,u));
  const flank=(s,z,y,lift=0)=>station(z,s,y,lift);
  function endFace(z,u,t,lift=0){
    const p=station(z,u,lerp(sill(z),upperHeight(z,u),t));
    p[0]+=Math.sign(u)*lift*Math.abs(u)**5*.84;
    p[2]+=Math.sign(z)*lift*(1-.64*Math.abs(u)**5);
    return p;
  }
  buildSedanFascias(spec,parts,{upper,flank,
    front:(u,t,lift)=>endFace(front,u,t,lift),rear:(u,t,lift)=>endFace(rear,u,t,lift)});

  const cut=wheelY+.032;
  const noseJoin=-1.86,frontFoot=-1.09,rearFoot=1.94;
  const stations=series(86,t=>lerp(front,rear,t));
  stations.push(noseJoin,frontFoot,rearFoot);
  for(const axle of axles){
    stations.push(axle-cut-.0002,axle+cut+.0002);
    for(let i=0;i<=40;i++)stations.push(axle+cut*Math.cos(Math.PI*i/40));
  }
  stations.sort((a,b)=>a-b);
  function lowerEdge(z){
    for(const axle of axles){
      const dz=z-axle;
      if(Math.abs(dz)<=cut+1e-8)return wheelY+Math.sqrt(Math.max(0,cut*cut-dz*dz));
    }
    return sill(z);
  }
  for(const side of [-1,1]){
    surface(stations.length-1,21,(a,b)=>{
      const z=stations[Math.round(a*(stations.length-1))];
      return flank(side,z,lerp(lowerEdge(z),shoulder(z),b));
    },paint,body);
    for(const axle of axles){
      const arch=series(40,t=>{
        const a=t*Math.PI;
        return flank(side,axle+cut*Math.cos(a),wheelY+cut*Math.sin(a));
      });
      arch.unshift(flank(side,axle+cut,sill(axle+cut)));
      arch.push(flank(side,axle-cut,sill(axle-cut)));
      surface(arch.length-1,2,(a,b)=>{
        const [x,y,z]=arch[Math.round(a*(arch.length-1))];
        return [x-side*.025*b,y-.008*b,z];
      },paint,body);
      surface(arch.length-1,2,(a,b)=>{
        const [x,y,z]=arch[Math.round(a*(arch.length-1))];
        return [lerp(x-side*.025,side*.618,b),y-.008,z];
      },ink);
      surface(40,2,(a,b)=>{
        const rad=a*Math.PI,z=axle+cut*Math.cos(rad);
        return [side*.618,lerp(sill(z),wheelY+cut*Math.sin(rad),b),z];
      },ink);
    }
    // The dark lower valance returns around both bumpers before the tyre opening.
    for(const [start,end,frontEnd] of [[front,axles[0]-cut,true],[axles[1]+cut,rear,false]]){
      surface(30,5,(u,v)=>{
        const z=lerp(start,end,u),endWeight=frontEnd?1-u:u;
        const depth=(frontEnd?.018:.021)+(frontEnd?.018:.055)*ease(endWeight);
        return flank(side,z,sill(z)+v*depth,.0015);
      },black);
    }
    // The lower blade emerges from the door scallop and rises ahead of the rear tyre.
    surface(44,7,(u,v)=>{
      const z=lerp(axles[0]+cut+.001,axles[1]-cut-.001,u);
      const y=lerp(sill(z)+.001,.224+.013*Math.sin(Math.PI*u)+.087*u**4,v);
      return flank(side,z,y,.005+.020*Math.sin(Math.PI*v));
    },black);
    surface(36,5,(u,v)=>{
      const z=lerp(-1.096,.985,u),y=.219+.014*Math.sin(Math.PI*u)+.085*u**4+.033*v;
      return flank(side,z,y,.003+.012*Math.sin((.25+.75*v)*Math.PI));
    },paint,body);
  }
  surface(24,44,(u,v)=>{
    const z=lerp(front,rear,v);
    return station(z,2*u-1,sill(z));
  },ink);

  // The glasshouse has a bowed cowl line and upper rails narrower than its
  // feet. The roof, door frames and quarter windows share these sections.
  const base=.864,header=-.215,backHeader=.796;
  const bow=q=>q<0?.169*Math.exp(-(((q-frontFoot)/.49)**2)):-.171*Math.exp(-(((q-rearFoot)/.53)**2));
  function coverZ(q,u){
    const a=Math.abs(u);
    const edge=a<=base?(a/base)**2:(1-ease((a-base)/(1-base)));
    return q+bow(q)*edge;
  }
  const cover=(q,u)=>upper(coverZ(q,u),u);
  // Fade the bowed lower edge into the regular hood stations at the panel joins.
  function endDeck(a,b,nose){
    const rows=stations.filter(z=>z>=a&&z<=b),count=rows.length-1;
    surface(nose?64:88,count,(u,v)=>{
      const q=rows[Math.round(v*count)],x=nose?Math.sin((u-.5)*Math.PI):lerp(Math.sin((u-.5)*Math.PI),2*u-1,ease(v));
      const z=lerp(q,coverZ(q,x),nose?ease(v):1-ease(v));
      return upper(z,x);
    },paint,body);
  }
  endDeck(noseJoin,frontFoot,true);
  endDeck(rearFoot,rear,false);
  for(const side of [-1,1]){
    const strip=stations.filter(z=>z>=frontFoot&&z<=rearFoot),count=strip.length-1;
    surface(15,count,(u,v)=>cover(strip[Math.round(v*count)],side*lerp(base,1,Math.sin(Math.PI*u/2))),paint,body);
  }
  const roof=carProfile([[frontFoot,deck(frontFoot)],[-.91,.972],[-.73,1.091],
    [-.48,1.226],[header,1.323],[.04,1.372],[.28,spec.height],[.49,1.378],
    [.79,1.346],[1.07,1.288],[1.36,1.202],[1.65,1.082],[rearFoot,deck(rearFoot)]]);
  const rail=carProfile([[frontFoot,Math.abs(cover(frontFoot,base)[0])],[-.81,.781],[-.52,.735],
    [header,.684],[.23,.659],[.64,.661],[.94,.677],[1.25,.715],[1.57,.767],
    [rearFoot,Math.abs(cover(rearFoot,base)[0])]]);
  function cap(q,u){
    const a=Math.abs(u),baseP=cover(q,base*u);
    const blend=ease((q-frontFoot)/.35)*ease((rearFoot-q)/.34);
    const curvature=.043+.023*Math.sin(Math.PI*unit((q-frontFoot)/(rearFoot-frontFoot)));
    // The perimeter delta allows the lower edges of both screens to inherit
    // the fender shape without flattening the centre section of the windscreen.
    const endShape=(baseP[1]-deck(q))*(1-blend);
    const y=roof(q)-curvature*a*a*blend+endShape;
    return [lerp(baseP[0],u*rail(q),blend),y,baseP[2]];
  }
  function sail(s,q,v,lift=0){
    const foot=cover(q,s*base),top=cap(q,s);
    const bulge=.012*Math.sin(Math.PI*v)*ease((q-frontFoot)/.32)*ease((rearFoot-q)/.3);
    return [lerp(foot[0],top[0],v)+s*(bulge+lift),lerp(foot[1],top[1],v),foot[2]];
  }
  parts.screenPoint=(x,v)=>cap(lerp(frontFoot,header,v),x);
  for(const [start,end,color,mat] of [
    [frontFoot,header,pane,windshield],[header,backHeader,paint,body],[backHeader,rearFoot,pane,windshield]
  ])surface(42,29,(u,v)=>cap(lerp(start,end,v),2*u-1),color,mat,windows);
  for(const q of [frontFoot,header,backHeader,rearFoot]){
    line(series(32,u=>cap(q,2*u-1)),.0045,ink,detail,windows);
  }

  const windowStart=-.918,windowEnd=1.31;
  function aperture(q){
    const lo=ease((q-windowStart)/.14);
    const tail=unit((windowEnd-q)/.39);
    const hi=Math.sqrt(Math.max(0,1-(1-tail)**2));
    const span=lo*hi,baseLine=.065+.027*ease((q-.5)/.7);
    const shut=.34+.09*ease((q-.69)/.42);
    return [lerp(shut,baseLine,span),lerp(shut,.893-.050*ease((q-.61)/.73),span)];
  }
  for(const s of [-1,1]){
    const sidePanel=(a,b,low,high,color,mat,rows)=>surface(rows,10,(u,v)=>{
      const q=lerp(a,b,u);
      return sail(s,q,lerp(low(q),high(q),v));
    },color,mat,windows);
    const low=q=>aperture(q)[0],high=q=>aperture(q)[1];
    sidePanel(frontFoot,windowStart,()=>0,()=>1,paint,body,10);
    sidePanel(windowStart,windowEnd,()=>0,low,paint,body,62);
    sidePanel(windowStart,windowEnd,high,()=>1,paint,body,62);
    sidePanel(windowStart,windowEnd,low,high,pane,windshield,62);
    sidePanel(windowEnd,rearFoot,()=>0,()=>1,paint,body,32);
    for(const edge of [low,high])line(series(56,t=>{
      const q=lerp(windowStart,windowEnd,t);
      return sail(s,q,edge(q),.001);
    }),.0055,ink,detail,windows);
    for(const [bottom,top,span] of [[.157,.293,.078],[.985,1.102,.028]]){
      surface(5,18,(u,v)=>{
        const q=lerp(bottom,top,v)+span*(u-.5);
        return sail(s,q,lerp(low(q),high(q),v),.003);
      },ink,detail,windows);
    }
    // The body-coloured longitudinal edge of the screens forms each A/C pillar.
    for(const [a,b] of [[frontFoot,header],[backHeader,rearFoot]]){
      surface(5,22,(u,v)=>{
        const q=lerp(a,b,v),p=cap(q,s*(1-.058*u));
        p[1]+=.0015;
        return p;
      },paint,body,windows);
    }

    function doorPath(path){
      const points=[];
      for(let i=0;i<path.length-1;i++){
        const a=path[Math.max(0,i-1)],b=path[i],c=path[i+1],d=path[Math.min(path.length-1,i+2)];
        for(let j=0;j<6;j++){
          const t=j/6;
          const xy=b.map((value,k)=>.5*((2*value)+(-a[k]+c[k])*t+
            (2*a[k]-5*value+4*c[k]-d[k])*t*t+(-a[k]+3*value-3*c[k]+d[k])*t*t*t));
          points.push(flank(s,xy[0],xy[1],.0021));
        }
      }
      points.push(flank(s,...path.at(-1),.0021));
      line(points,.0029,seam);
    }
    doorPath([[-.838,.846],[-.905,.72],[-.957,.525],[-.937,.343],[-.88,.277],[-.71,.258],
      [-.25,.256],[.126,.261]]);
    doorPath([[.16,.871],[.159,.77],[.147,.58],[.13,.382],[.126,.261],[.36,.259],[.65,.266],[.781,.286]]);
    doorPath([[1.206,.918],[1.246,.854],[1.214,.795],[1.087,.69],[.977,.534],[.866,.361],[.781,.286]]);
    for(const [z,qTop,qBottom] of [[-.838,windowStart,-.838],[.16,.157,.16],[1.206,windowEnd,1.206]]){
      line(series(13,t=>{
        const q=lerp(z,qBottom,t),u=s*lerp(1,base,t),p=cover(q,u);
        p[1]+=.0015;
        return p;
      }),.0025,seam);
      if(qTop!==qBottom){
        line(series(12,t=>{
          const q=lerp(qBottom,qTop,t),p=sail(s,q,t*low(q),.0008);
          return p;
        }),.0025,seam,detail,windows);
      }
    }
    for(const z of [.035,1.035]){
      const y=shoulder(z)-.029;
      // A recessed capsule and a flush painted plate share the door curvature.
      function handle(sz,sy,lift,color){
        surface(24,2,(u,v)=>{
          const a=u*2*Math.PI,c=Math.cos(a),ss=Math.sin(a);
          return flank(s,z+sz*Math.sign(c)*Math.abs(c)**.53*v,y+sy*Math.sign(ss)*Math.abs(ss)**.72*v,lift);
        },color);
      }
      handle(.076,.012,.0022,black);
      handle(.071,.008,.0044,paint);
    }
    // The charge flap and horizontal outlet sit directly behind the front arch.
    const flap=series(32,t=>{
      const a=2*Math.PI*t,c=Math.cos(a),sn=Math.sin(a);
      return flank(s,-1.063+.116*Math.sign(c)*Math.abs(c)**.46,
        .752+.070*Math.sign(sn)*Math.abs(sn)**.52,.0015);
    });
    line(flap,.0023,seam);
    surface(20,4,(u,v)=>{
      const z=lerp(-1.111,-.859,u),taper=Math.sin(u*Math.PI)**.55;
      return flank(s,z,.657+.006*u+.012*taper*(2*v-1),.002);
    },black);
    line(series(14,t=>flank(s,lerp(-1.084,-.889,t),.656+.004*t,.0035)),.0027,0x656f72);
    const bonnetSeam=series(6,t=>endFace(front,s*lerp(.503,.508,t),lerp(.872,1,t),.0016));
    bonnetSeam.push(...series(48,t=>{
      const z=lerp(front,-.943,t),u=s*lerp(.508,.73,.58*ease(t)+.42*t);
      const p=upper(z,u);p[1]+=.0016;
      return p;
    }).slice(1));
    line(bonnetSeam,.0025,seam);
    // A tapered arm carries a painted tear-shaped housing with a separate rear lens.
    line([[s*.836,.908,-.635],[s*.903,.935,-.587],[s*.962,.967,-.595]],.018,black);
    const mirror=(a,v)=>{
      const theta=v*Math.PI,rad=Math.sin(theta),cs=Math.cos(a),sn=Math.sin(a);
      const x=s*(.970+.101*Math.sign(cs)*Math.abs(cs)**.82*rad);
      const y=.989+.052*Math.sign(sn)*Math.abs(sn)**.82*rad;
      return [x,y,-.637-.105*Math.cos(theta)+.042*v];
    };
    for(const [from,to,tint,material] of [[-.10,1.10,paint,body],[1.10,1.90,black,detail]]){
      surface(18,10,(u,v)=>mirror(Math.PI*lerp(from,to,u),.61*v),tint,material);
    }
    surface(30,5,(u,v)=>mirror(2*Math.PI*u,lerp(.61,.67,v)),black);
    surface(30,4,(u,v)=>{
      const p=mirror(2*Math.PI*u,.67);
      return [lerp(p[0],s*.970,v),lerp(p[1],.989,v),p[2]+.003*v];
    },0x84919b,glass);
  }
  line(series(30,t=>{
    const u=lerp(-.503,.503,t),h=.853+.019*(u/.503)**2;
    return endFace(front,u,h,.0016);
  }),.0021,seam);
  surface(22,20,(u,v)=>{
    const p=cap(lerp(header,backHeader,v),2*u-1);
    return [p[0]*.985,p[1]-.018,p[2]];
  },ink,detail,windows);
  // External cabin silhouettes remain batched with the body glass and trim.
  box(0,.803,-.65,1.44,.082,.39,black,detail,windows);
  for(const s of [-1,1]){
    oval(s*.373,.706,.11,.233,.284,.153,black,detail,windows);
    oval(s*.373,.980,.149,.117,.113,.089,ink,detail,windows);
    oval(s*.375,.767,1.05,.27,.169,.125,black,detail,windows);
    oval(s*.375,.909,1.09,.106,.092,.073,ink,detail,windows);
  }
  box(0,.901,1.50,1.42,.044,.36,black,detail,windows);
}
