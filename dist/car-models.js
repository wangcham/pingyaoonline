import * as T from 'three';

// Locally modelled silhouettes in metres. The origin is the centre of the
// footprint, with the road at y=0 and the front bumper facing negative Z.
export function createCarModel(id){
  // Length, width, height, wheelbase, rolling radius, paint, glazing limits
  // (base front, roof front, roof rear, base rear), number of alloy spokes.
  const profiles={
    su7:   [5.00,1.96,1.45,3.00,.354,0x2ca8bb,[-1.18,-.36,.58,1.94],5],
    yu7:   [5.00,2.00,1.61,3.00,.383,0x8b2339,[-1.16,-.33,.88,2.08],7],
    i6:    [4.95,1.94,1.66,3.00,.375,0x647e76,[-1.47,-.51,1.03,2.16],6],
    l9:    [5.22,2.00,1.80,3.10,.39,0x393d50,[-1.34,-.58,1.74,2.34],10],
    model3:[4.72,1.85,1.44,2.88,.337,0xf4f6f9,[-1.31,-.42,.48,1.80],9],
    modely:[4.79,1.92,1.62,2.89,.36,0x555c63,[-1.40,-.45,.79,2.02],5],
    '330i':[4.73,1.83,1.44,2.85,.334,0x2457a4,[-1.03,-.30,.85,1.63],8],
  };
  const [length,width,h,wb,r,paint,[a,b,c,d],spokes]=profiles[id];
  const w=width/2,l=length/2,axle=wb/2,suv=h>1.5,li=id==='i6'||id==='l9',bmw=id==='330i';
  const mi=id==='su7'||id==='yu7',tesla=id==='model3'||id==='modely';
  const root=new T.Group(),windows=new T.Group(),cockpit=new T.Group(),wheel=new T.Group();
  root.name=id;
  root.add(windows,cockpit);cockpit.add(wheel);cockpit.visible=false;
  const trim=0x151a20,black=0x080b10,chrome=0xbcc9d0,smoke=0x203441,leather=0x313340;
  const standard=(roughness,metalness)=>new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness,metalness});
  const body=standard(.28,.27),detail=standard(.56,.14),glass=standard(.14,.24);
  const led=(color)=>new T.MeshStandardMaterial({color,emissive:color,vertexColors:true,side:T.DoubleSide});
  const head=led(0xdbf4ff),tail=led(0xff1225),display=new T.MeshBasicMaterial({vertexColors:true});
  const lerp=T.MathUtils.lerp,clamp=T.MathUtils.clamp;
  // Batch the stationary panels, trim and lamps by draw material. Each rotating
  // wheel uses the same local geometry, with its own steering pivot.
  const batches=new Map();
  function add(g,color,material=detail,group=root){
    if(!batches.has(group))batches.set(group,new Map());
    const table=batches.get(group);
    if(!table.has(material))table.set(material,{positions:[],normals:[],colors:[],indices:[]});
    const {positions,normals,colors,indices}=table.get(material);
    const {position,normal}=g.attributes,base=positions.length/3,tint=new T.Color(color);
    for(let i=0;i<position.count;i++){
      positions.push(position.getX(i),position.getY(i),position.getZ(i));
      normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
      colors.push(tint.r,tint.g,tint.b);
    }
    for(let i=0;i<(g.index?.count??position.count);i++)indices.push(base+(g.index?g.index.getX(i):i));
    g.dispose();
  }
  function box(x,y,z,sx,sy,sz,col,mat,group,angle=0){
    add(new T.BoxGeometry(sx,sy,sz).rotateX(angle).translate(x,y,z),col,mat,group);
  }
  function oval(x,y,z,sx,sy,sz,col,mat,group){
    add(new T.SphereGeometry(1,16,10).scale(sx,sy,sz).translate(x,y,z),col,mat,group);
  }
  function line(points,radius,col,mat,group){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    add(new T.TubeGeometry(path,Math.max(2,points.length*2),radius,6,false),col,mat,group);
  }
  function surface(nx,ny,point,col,mat,group){
    const coords=[],indices=[];
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      coords.push(...point(i/nx,j/ny));
      const k=j*(nx+1)+i;
      if(i&&j)indices.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    g.setIndex(indices);g.computeVertexNormals();add(g,col,mat,group);
  }
  const series=(n,point)=>Array.from({length:n+1},(_,i)=>point(i/n));
  const belt=.55*h+.106,clearance=suv?.19:.14;
  const shoulder=z=>belt+.035*z-.19*Math.pow(Math.max(0,-z/l),6)-.04*Math.pow(Math.max(0,z/l),8);
  const flank=z=>w*(1-.225*Math.pow(Math.abs(z/l),16)-.019*Math.cos(Math.PI*z/axle)**2*(Math.abs(z)<axle/2?1:0));
  const well=r+.041;
  function sill(z){
    const dist=Math.abs(Math.abs(z)-axle);
    return dist>=well?clearance:r+Math.sqrt(well*well-dist*dist);
  }
  // Sills and fenders use the same circular cut-outs as the wheel arch trim.
  const sections=series(70,t=>lerp(-l,l,t));
  for(const s of [-1,1])for(const edge of [-1,1]){
    const z=s*axle+edge*well;
    sections.push(z+edge*.001,z-edge*.001);
  }
  sections.sort((x,y)=>x-y);
  function section(z){
    const outer=flank(z),bottom=sill(z),top=shoulder(z),height=top-bottom;
    return [[-.97*outer,bottom],[ -outer,bottom+height*.62],[-outer*.984,top-.04],
      [-outer*.939,top],[-outer*.76,top+.025],[0,top+.045],
      [outer*.76,top+.025],[outer*.939,top],[outer*.984,top-.04],
      [outer,bottom+height*.62],[outer*.97,bottom]].map(([x,y])=>[x,y,z]);
  }
  const rows=sections.map(section);
  // Hide the painted deck under the cabin together with the opaque glass
  // from the driver's seat, leaving the bonnet and side panels intact.
  const cabinStart=sections.findIndex(z=>z>=a),cabinEnd=sections.findIndex(z=>z>=d);
  for(const [start,end,left,right,group] of [
    [0,cabinStart,0,10,root],[cabinEnd,rows.length-1,0,10,root],
    [cabinStart,cabinEnd,0,3,root],[cabinStart,cabinEnd,7,10,root],
    [cabinStart,cabinEnd,3,7,windows],
  ]){
    surface(right-left,end-start,(u,v)=>rows[start+Math.round(v*(end-start))][left+Math.round(u*(right-left))],paint,body,group);
  }
  for(const s of [-1,1]){
    const end=section(s*l);
    surface(10,10,(u,v)=>{
      const [x,y,z]=end[Math.round(u*10)];
      return [x,lerp(clearance,y,v),z];
    },paint,body);
    box(s*(w-.065),clearance+.026,0,.087,.105,wb-2*well,trim);
    line([[-1.01,.02],[0,0],[1.01,.04]].map(([z,dy])=>[s*(flank(z)-.014),clearance+.094+dy,z]),.015,suv?chrome:paint,body);
    for(const az of [-axle,axle]){
      const arc=series(20,t=>{
        const z=az+Math.cos(t*Math.PI)*well;
        return [s*(flank(z)-.012),r+Math.sin(t*Math.PI)*well,z];
      });
      arc.unshift([arc[0][0],clearance,arc[0][2]]);
      arc.push([arc.at(-1)[0],clearance,arc.at(-1)[2]]);
      line(arc,suv?.028:.018,suv?trim:paint,body);
    }
  }
  box(0,clearance+.035,0,width-.56,.14,length-.22,black);

  // Each pane runs between a curved belt line and a narrower roof rail.
  const railWidth=w*(id==='l9'?.83:.735);
  function pane(s,t,v){
    const z0=lerp(a,d,t),z1=lerp(b,c,t);
    const arc=Math.sin(v*Math.PI);
    return [s*(lerp(.929*flank(z0),railWidth,v)+.025*arc),
      lerp(shoulder(z0),h-.078,v)+.042*arc+.041*v*Math.sin(t*Math.PI),lerp(z0,z1,v)];
  }
  for(const s of [-1,1]){
    surface(18,8,(t,v)=>pane(s,t,v),smoke,glass,windows);
    line(series(16,t=>pane(s,t,0)),.018,bmw||li?chrome:trim);
    line(series(8,t=>pane(s,t,1)),.039,paint,body);
    for(const t of [0,1])line(series(8,v=>pane(s,t,v)),t?.061:.036,paint,body);
    for(const t of [li?.43:.456,.79]){
      line(series(8,v=>pane(s,t,v)),t>.7&&!suv?.058:.039,t>.7&&!suv?paint:trim);
    }
    for(const z of [-1.02,.15,1.07]){
      line([[s*flank(z)*.936,shoulder(z),z],[s*flank(z)*.998,shoulder(z)-.17,z],
        [s*flank(z)*.99,.41,z-.028],[s*flank(z)*.98,clearance+.09,z-.095]],.005,trim);
    }
    for(const z of [-.045,.906])oval(s*flank(z),shoulder(z)-.13,z,.011,.016,.098,bmw?chrome:trim);
    const mz=a+.29;
    line([[s*.887*w,shoulder(mz),mz],[s*(w+.09),belt+.076,mz]],.028,trim);
    oval(s*(w+.085),belt+.103,mz,.127,.063,.105,paint,body);
    oval(s*(w+.088),belt+.103,mz+.053,.105,.051,.058,trim);
  }
  function screen(t,u,v){
    const [,y,z]=pane(1,t,v),x=2*u-1;
    return [pane(1,t,v)[0]*x,y+(1-x*x)*.047,z+(2*t-1)*.094*(1-x*x)];
  }
  for(const t of [0,1]){
    surface(16,6,(u,v)=>screen(t,u,v),0x30485c,glass,windows);
    line(series(12,u=>screen(t,u,1)),.028,paint,body);
    line(series(12,u=>screen(t,u,0)),.015,trim);
  }
  surface(18,8,(u,v)=>{
    const [x,y,z]=screen(0,u,1);
    return [x,y+.041*Math.sin(Math.PI*v),lerp(z,screen(1,u,1)[2],v)];
  },bmw?paint:0x162533,body);
  if(li||mi)oval(0,h-.002,b+.16,.149,.048,.108,trim);
  if(id==='l9'||id==='yu7')box(0,h-.042,c+.081,width*.79,.045,.186,trim);

  // Distinct lighting signatures and bumpers. The outer tips wrap around
  // the same end taper as the bodywork.
  function face(side,x,y,distance=.017){
    const k=clamp((1-Math.abs(x)/w)/.225,0,1);
    return [x,y,side*(l*Math.pow(k,1/16)+distance)];
  }
  function strip(side,from,to,y,thick,mat,up=0){
    line(series(20,t=>face(side,lerp(from,to,t),y+up*t*t)),thick,0xffffff,mat);
  }
  const frontY=shoulder(-l)-.074,rearY=shoulder(l)-.1;
  oval(0,clearance+.129,-l-.006,.609,.107,.039,black);
  for(const s of [-1,1]){
    box(0,clearance+.008,s*l,1.48,.064,.071,trim);
    box(0,clearance+.231,s*(l+.044),.456,.142,.016,black);
    box(0,clearance+.231,s*(l+.055),.442,.13,.01,bmw?0x1858ad:0x66be86);
    for(let j=-3;j<=3;j++)box(j*.053,clearance+.231,s*(l+.064),.024,.074,.009,0x222831);
    if(mi||li)strip(1,0,s*w*.904,rearY,.021,tail,.016);
    if(mi)strip(1,0,s*w*.87,rearY-.058,.012,tail,.023);
    if(li||id==='modely')strip(-1,0,s*w*.889,frontY,.019,head,.01);
    if(li){
      box(s*w*.683,frontY-.19,-l-.017,.159,.14,.028,black);
      for(const off of [0,.055])box(s*w*.683,frontY-.222+off,-l-.036,.111,.024,.014,0xffffff,head);
    }else if(id!=='modely'){
      const tip=mi?.105:bmw?.019:.084;
      const path=series(8,t=>face(-1,s*w*lerp(.47,.92,t),frontY+tip*t*t,.029));
      line(path,.053,black);line(path.map(([x,y,z])=>[x,y,z-.046]),.019,0xffffff,head);
      if(mi)line(series(10,t=>face(-1,s*w*lerp(.47,.92,t),frontY+.11*t*t-.051*Math.sin(t*Math.PI),.055)),.014,0xffffff,head);
      if(bmw)for(const n of [.516,.695])box(s*w*n,frontY+.019,-l-.084,.024,.064,.01,0xffffff,head);
    }
    if(tesla||bmw){
      const lamp=[face(1,s*w*.39,rearY-.038),face(1,s*w*.72,rearY-.038),face(1,s*w*.901,rearY+.009)];
      line(lamp,.057,trim);line(lamp.map(([x,y,z])=>[x,y,z+.05]),.022,0xffffff,tail);
      if(bmw)line([lamp[0],face(1,s*w*.49,rearY+.025,.064),face(1,s*w*.72,rearY+.025,.064)],.018,0xffffff,tail);
    }
    if(bmw){
      oval(s*.166,frontY-.047,-l-.012,.158,.109,.046,chrome);
      oval(s*.166,frontY-.047,-l-.02,.146,.096,.051,black);
      for(let j=-2;j<=2;j++)box(s*.166+j*.04,frontY-.047,-l-.069,.011,.147,.01,chrome);
    }
    oval(s*.63,clearance+.109,l+.014,.097,.019,.018,0xbb1524);
    if(mi||bmw)oval(s*.639,clearance+.174,-l-.012,.063,.109,.04,trim);
  }
  if(id==='modely')strip(1,-w*.73,w*.73,rearY+.045,.017,tail);
  if(mi||!suv)line(series(12,t=>[lerp(-w*.81,w*.81,t),shoulder(l)+.046,l-.066]),.025,mi?trim:paint,body);
  oval(0,rearY+(mi||li?-.13:.015),l+.014,.055,.025,.011,chrome);
  box(0,clearance+.05,l,.985,.115,.063,trim);
  for(const s of [-1,1]){
    line([face(1,.269*s,clearance+.229,.006),face(1,.47*s,clearance+.235,.006),face(1,.757*s,clearance+.325,.006)],.007,trim);
    if(bmw)oval(.515*s,clearance+.039,l+.036,.083,.05,.022,chrome);
  }

  const tire=new T.Group(),wheels=[];
  function disc(radius,depth,x,color){
    add(new T.CylinderGeometry(radius,radius,depth,32).rotateZ(Math.PI/2).translate(x,0,0),color,detail,tire);
  }
  disc(r-.019,.221,0,0x14171a);
  disc(r*.717,.232,0,0x687077);
  disc(r*.657,.237,0,0x252931);
  disc(r*.21,.268,0,trim);
  for(const s of [-1,1]){
    add(new T.TorusGeometry(r-.045,.045,8,32).rotateY(Math.PI/2).translate(s*.08,0,0),0x191c1e,detail,tire);
    for(let i=0;i<spokes;i++){
      const spoke=new T.BoxGeometry(.019,r*.543,r*(spokes<7?.167:.085));
      spoke.rotateX(.21*s).translate(s*.124,r*.4,0).rotateX(i*2*Math.PI/spokes);
      add(spoke,chrome,detail,tire);
    }
  }
  for(const s of [-1,1])for(const front of [true,false]){
    const pivot=new T.Group();
    pivot.position.set(s*(w-.129),r,front?-axle:axle);
    root.add(pivot);wheels.push({pivot,front});
  }

  // Camera and dashboard share the driver's local coordinate frame.
  const eye=new T.Vector3(-w*.414,h-.239,.065),dx=eye.x,dy=eye.y;
  box(0,dy-.436,(a-.55)/2,width*.945,.406,-a-.46,trim,detail,cockpit);
  box(0,dy-.71,-.61,width*.94,.48,.19,trim,detail,cockpit);
  for(const s of [-1,1]){
    box(s*w*.91,dy-.61,.06,.11,.57,2.2,leather,detail,cockpit);
    box(s*w*.86,dy-.39,.06,.03,.018,2.15,chrome,detail,cockpit);
  }
  box(0,dy-.536,-.55,width*.932,.436,.12,trim,detail,cockpit);
  box(0,dy-.278,-.478,width*.922,.071,.018,leather,detail,cockpit);
  box(0,dy-.244,-.463,width*.912,.004,.01,mi?0x75daf2:0xc0baa2,display,cockpit);
  box(dx,dy-.23,-.707,.383,.143,.077,black,detail,cockpit);
  for(let j=-6;j<=6;j++)box(dx+j*.023,dy-.195,-.665,.014,.005,.003,j<4?0x61bde5:0xf18663,display,cockpit);
  const mid=li?.14:.015;
  box(mid,dy-.227,-.546,li?.59:.358,.214,.036,black,detail,cockpit);
  box(mid,dy-.227,-.526,li?.567:.337,.192,.005,0x132337,display,cockpit);
  for(const j of [-1,0,1]){
    box(mid+j*.093,dy-.227,-.52,.004,.171,.004,0x44576a,display,cockpit);
    box(mid,dy-.227+j*.054,-.52,.307,.004,.004,0x44576a,display,cockpit);
  }
  line([[mid-.09,dy-.303,-.515],[mid-.09,dy-.228,-.515],[mid+.005,dy-.225,-.515],[mid+.009,dy-.155,-.515]],.004,0x47caaa,display,cockpit);
  wheel.position.set(dx,dy-.298,-.396);
  add(new T.TorusGeometry(.171,.018,8,36),trim,detail,wheel);
  oval(0,0,0,.082,.063,.043,leather,detail,wheel);
  for(const s of [-1,1])box(s*.109,0,0,.105,.034,.023,leather,detail,wheel);
  box(0,-.097,0,.039,.129,.021,chrome,detail,wheel);
  oval(0,0,.044,.023,.012,.006,chrome,detail,wheel);
  for(const [group,table] of batches)for(const [material,{positions,normals,colors,indices}] of table){
    // Curve all the bumper layers together so the light trims stay flush.
    if(group===root||group===windows)for(let i=0;i<positions.length;i+=3){
      const x=positions[i],y=positions[i+1],z=positions[i+2];
      const end=clamp((Math.abs(z)-l+.47)/.47,0,1);
      const crown=(y-.41)/(z<0?.41:.61);
      positions[i+2]-=Math.sign(z)*end*end*(.066*crown*crown+.099*x*x);
    }
    const geometry=new T.BufferGeometry();
    for(const [key,values] of [['position',positions],['normal',normals],['color',colors]]){
      geometry.setAttribute(key,new T.Float32BufferAttribute(values,3));
    }
    geometry.setIndex(indices);
    const mesh=new T.Mesh(geometry,material);
    // Only these batches have their vertices directly in body coordinates.
    mesh.userData.carPanel=group===root||group===windows;
    mesh.receiveShadow=true;group.add(mesh);
  }
  for(const unit of wheels){
    unit.tire=tire.clone();unit.pivot.add(unit.tire);
  }
  const shadowGeometry=new T.PlaneGeometry(2.46,length+.55,16,32).rotateX(-Math.PI/2);
  const shadowVertices=shadowGeometry.attributes.position,opacity=[];
  for(let i=0;i<shadowVertices.count;i++){
    const u=shadowVertices.getX(i)/1.23,v=shadowVertices.getZ(i)/(l+.275);
    opacity.push(0,0,0,.43*Math.max(0,1-u**4-v**6));
  }
  shadowGeometry.setAttribute('color',new T.Float32BufferAttribute(opacity,4));
  const shadow=new T.Mesh(shadowGeometry,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));
  shadow.position.y=.035;root.add(shadow);
  function update(speed,steer,braking,dt,night){
    for(const unit of wheels){
      if(unit.front)unit.pivot.rotation.y=steer;
      unit.tire.rotation.x-=speed*dt/r;
    }
    wheel.rotation.z=steer*2.2;
    head.emissiveIntensity=root.userData.wrecked?0:night?3.5:.61;
    tail.emissiveIntensity=root.userData.wrecked?0:braking?3.8:night?1.53:.31;
  }
  update(0,0,false,0,false);
  return {root,eye,halfWidth:w,halfLength:l,update,setCockpit(enabled){
    windows.visible=!enabled;cockpit.visible=enabled;
  }};
}
