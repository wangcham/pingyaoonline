import {createCarModel} from './car-models.js';
import {utilitySedanSpec} from './utility-sedan.js';

// Body dimensions, axle spacing and cabin breakpoints in local metres.
// Positive Z runs from the front axle toward the tailgate.
const shapes={
  compact:   [4.08,1.75,1.47,2.51,.321,.91,-1.21,-.55,.61,1.43,0xa6c4bb],
  classic:   [4.59,1.81,1.51,2.68,.337,.94,-1.02,-.57,.67,1.17,0x752f38],
  fastback:  [4.76,1.91,1.34,2.84,.365,.88,-1.29,-.34,.28,1.98,0x395d84],
  executive: [5.14,1.93,1.49,3.14,.363,.96,-1.23,-.56,.86,1.61,0x343b4c],
  suv:       [4.79,1.99,1.83,2.85,.409,1.14,-1.28,-.65,1.72,2.19,0x5b715b],
  pickup:    [5.22,1.98,1.84,3.18,.411,1.18,-1.34,-.72,.70,.87,0xb96e37],
  sport:     [4.43,1.99,1.21,2.62,.363,.80,-1.10,-.18,.38,1.24,0xe7911c]
};
export function roadModel(id,color){
  if(id==='sedan')return createCarModel('sedan',null,null,{spec:{...utilitySedanSpec,paint:color??utilitySedanSpec.paint}});
  const [length,width,height,wheelbase,radius,belt,start,front,end,back,base]=shapes[id];
  const spec={length,width,height,wheelbase,radius,belt,start,front,end,back,label:id,
    paint:color??base,frontAxle:-wheelbase/2,halfTrack:width/2-.115,caliper:0xcf572b};
  return createCarModel('sedan',null,null,{spec,build:coachwork});
}

function coachwork(spec,parts){
  const {label:id,length,width,height,wheelbase,radius:r,belt,start,front,end,back,paint}=spec;
  const {root,body,glass,detail,head,tail,box,line,surface,oval,series}=parts;
  root.name=id;
  const truck=id==='pickup',suv=id==='suv',tall=truck||suv,classic=id==='classic',sport=id==='sport';
  const chrome=0xc9ced0,black=0x19212a,trim=classic||id==='executive'?chrome:black;
  const l=length/2,w=width/2,ax=wheelbase/2,base=tall?.28:.165;
  const lerp=(a,b,t)=>a+(b-a)*t;
  const widthAt=z=>w*(1-(classic?.055:.115)*Math.pow(Math.abs(z/l),6));
  const top=z=>belt-(z<0?(sport?.23:tall?.11:.17):tall?.005:.055)*Math.pow(Math.abs(z/l),4);
  const arch=z=>Math.max(base,r+Math.sqrt(Math.max(0,(r+.043)**2-(Math.abs(z)-ax)**2)));
  const sill=z=>Math.abs(Math.abs(z)-ax)<r+.043?arch(z):base;
  const sideX=(z,v)=>widthAt(z)*(.965+.035*Math.sin(Math.PI*v));
  const roofW=w*(tall?.85:sport?.7:.77);
  const screen=0x284454;
  const bodyEnd=truck?back:l;
  // Bend the whole nose around the corners, including lenses and bumper trim.
  // Ease the setback out before the wheel arch so the axle spacing stays fixed.
  const round=classic?.065:tall?.123:sport?.215:.17;
  const panelZ=(z,q)=>z+round*q**4*Math.max(0,1-(z+l)/.39)**1.45;
  const panelY=(z,q)=>top(z)+.04*(1-q*q);
  // Bonnet, boot, wheel-arch cutouts, sills and the contoured door skins.
  surface(52,30,(u,v)=>{
    const z=lerp(-l,bodyEnd,u),x=v*2-1;
    return [x*widthAt(z)*.965,panelY(z,x),panelZ(z,x)];
  },paint,body);
  box(0,base+.095,.09,width-.32,.18,length-.33,black);
  for(const s of [-1,1]){
    line(series(15,t=>{
      const z=lerp(-l+.035,start-.04,t),q=s*lerp(.49,.68,t);
      return [q*widthAt(z)*.965,panelY(z,q)+.001,panelZ(z,q)];
    }),tall?.013:.008,paint,body);
    surface(140,10,(u,v)=>{
      const z=lerp(-l,l,u);
      return [s*sideX(z,v),lerp(sill(z),top(z),v),panelZ(z,1)];
    },paint,body);
    for(const center of [-ax,ax]){
      const arc=series(28,t=>[s*(widthAt(center+Math.cos(t*Math.PI)*(r+.043))-.015),
        r+Math.sin(t*Math.PI)*(r+.043),center+Math.cos(t*Math.PI)*(r+.043)]);
      line(arc,tall?.042:.021,tall?black:paint);
      for(const edge of [-1,1]){
        const z=center+edge*(r+.043);
        line([[s*widthAt(z)*.98,base,z],[s*widthAt(z)*.98,r,z]],.018,black);
      }
    }
    box(s*(w-.025),base+.05,0,.074,.09,wheelbase-2*r-.1,tall?black:paint);
    if(tall)box(s*w,base+.013,0,.18,.055,wheelbase-2*r-.18,chrome);
    const post=(x0,y0,z0,x1,y1,z1,size,color)=>line([[s*x0,y0,z0],[s*x1,y1,z1]],size,color);
    const shoulder=z=>widthAt(z)*.921;
    const roofY=height-.05;
    const side=(u,v)=>{
      const z=lerp(lerp(start,back,u),lerp(front,end,u),v);
      return [s*lerp(shoulder(z),roofW,v),lerp(top(z)+.025,roofY,v),z];
    };
    surface(26,8,side,screen,glass);
    line(series(20,t=>side(t,0)),.023,trim);
    line(series(20,t=>side(t,1)),.039,paint);
    for(const u of [0,1])line(series(8,v=>side(u,v)),u?.061:.043,paint);
    for(const u of sport?[.73]:suv?[.42,.76]:[.52]){
      line(series(6,v=>side(u,v)),.048,black);
      const z=side(u,0)[2];
      if(!sport&&z<ax-r)post(widthAt(z)*.975,belt,z,widthAt(z)*.975,base+.11,z-.05,.008,0x464745);
    }
    for(const u of sport?[.65]:[.37,.78]){
      const z=lerp(start,back,u);
      box(s*widthAt(z),belt-.13,z,.036,.033,.18,chrome);
    }
    post(w*.88,belt+.065,start+.21,w*1.066,belt+.13,start+.27,.025,black);
    oval(s*w*1.08,belt+.136,start+.29,.111,.064,.086,paint,body);
    if(suv)line([[s*roofW*.85,height,front+.04],[s*roofW*.85,height+.065,front+.21],
      [s*roofW*.85,height+.065,end-.15],[s*roofW*.85,height,end]],.032,chrome);
    if(truck){
      box(s*(w-.074),belt-.28,(l+back)/2,.125,.56,l-back,paint,body);
      box(s*(w-.074),belt+.01,(l+back)/2,.141,.035,l-back,black);
    }
    if(sport)box(s*(w-.02),.497,.69,.046,.18,.44,black);
  }
  for(const [lo,hi] of [[start,front],[back,end]]){
    const point=(x,v)=>{
      const z=lerp(lo,hi,v);
      return [x*lerp(widthAt(z)*.921,roofW,v),lerp(top(lo)+.025,height-.05,v)+.034*(1-x*x),z];
    };
    if(lo===start)parts.screenPoint=point;
    surface(20,10,(u,v)=>point(2*u-1,v),screen,glass);
    line(series(12,t=>[(t*2-1)*roofW,height-.05+.034*(1-(t*2-1)**2),hi]),.034,paint);
  }
  surface(16,20,(u,v)=>{
    const x=2*v-1;
    return [x*roofW,height-.05+.034*(1-x*x)+.016*Math.sin(u*Math.PI),lerp(front,end,u)];
  },id==='fastback'||sport?black:paint,body);
  if(truck){
    box(0,belt-.5,(l+back)/2,width-.21,.07,l-back,black);
    box(0,belt-.25,back,width-.12,.55,.09,paint,body);
    for(let i=-5;i<=5;i++)box(i*.13,belt-.452,(l+back)/2,.045,.022,l-back,0x43494a);
  }
  if(sport){
    for(const s of [-1,1])box(s*.5,belt+.11,l-.22,.046,.19,.11,black);
    box(0,belt+.21,l-.2,1.73,.037,.21,black);
  }
  // Front grille, individual optics, tailgate, plate recess and bumpers.
  for(const s of [-1,1]){
    const z=s*l,y=top(z),half=widthAt(z);
    const face=(q,h,depth=0)=>[q*sideX(z,(h-base)/(panelY(z,q)-base)),h,panelZ(z,q)+s*depth];
    surface(36,10,(u,v)=>face(u*2-1,lerp(base,panelY(z,u*2-1),v)),paint,body);
    function band(left,right,h,thickness,col,depth,mat=detail,slope=0){
      surface(24,3,(u,v)=>face(lerp(left,right,u),h+slope*u+thickness*(v-.5),depth),col,mat);
    }
    band(-1,1,base+.079,.13,black,.012);
    band(-.97,.97,base+.044,.028,tall||classic?chrome:paint,.019);
    box(0,base+.199,z+s*.047,.38,.101,.015,0x21456e);
    for(const k of [-1,1]){
      const x=k*half*.72;
      if(classic&&s<0){
        for(const q of [.607,.824]){
          const point=face(k*q,y-.14,.033);
          oval(...point,.094,.094,.043,chrome);
          oval(...point,.079,.079,.052,0xfff4da,head);
        }
      }else if(s<0){
        const slope=truck?0:sport?.108:suv?.021:.061,h=y-(sport?.133:.143);
        band(k*.48,k*.972,h,tall?.177:.121,black,.014,detail,slope);
        band(k*.505,k*.94,h+.028,.033,0xfff4e3,.025,head,slope);
        band(k*.79,k*.94,h-.033+slope*.62,.019,0xffb055,.026,detail,slope*.33);
        if(suv||truck)band(k*.875,k*.936,h-.055+slope,.142,0xfff4e3,.027,head);
        const vent=base+(tall?.255:sport?.168:.224);
        band(k*.56,k*.87,vent,tall?.143:sport?.074:.107,black,.016,detail,.016);
        if(tall)band(k*.655,k*.82,vent,.041,chrome,.022);
      }else{
        const vertical=s>0&&tall;
        box(x,y-(vertical?.224:.125),z+s*.016,vertical?.16:half*.435,vertical?.38:sport?.05:.096,.042,
          s<0?0xfff2d2:0xef3027,s<0?head:tail);
        box(x,y-.205,z+s*.016,.23,.025,.036,0xef9933);
      }
    }
    if(s<0){
      const grille=id==='executive'?.38:tall?.36:sport?.091:.215;
      const middle=y-grille/2-.057;
      band(-.481,.481,middle,grille+.046,classic||tall||id==='executive'?chrome:paint,.017);
      band(-.46,.46,middle,grille,black,.023);
      if(truck||sport||id==='compact'){
        for(const offset of [-.27,0,.27])band(-.44,.44,middle+grille*offset,truck?.028:.008,truck?chrome:0x52606b,.03);
      }else if(id==='fastback'){
        band(-.46,.46,y-.115,.022,0xfff4e3,.03,head);
      }else for(let j=-5;j<=5;j++)band(j*.08-.012,j*.08+.012,middle,grille*.95,chrome,.03);
    }else if(id==='fastback'||sport)box(0,y-.123,z+.031,1.25,.041,.028,0xef3027,tail);
    else box(0,y-.139,z+.029,.56,.028,.02,chrome);
  }
}
