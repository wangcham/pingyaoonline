import {buildUtilityWheelFace} from './sedan-trim.js';

// The tread, brakes and hub are built around a 357 mm reference radius.
// The pivot carries the caliper, while the wheel spins about its local X.
export function addCarWheels({T,add,detail,root,wheels,spec}){
  const {radius,frontAxle,wheelbase,halfTrack,caliper}=spec;
  const outerScale=radius/.357;
  const tire=new T.Group();
  tire.name=spec.label+' · 轮组';
  tire.scale.set(1,outerScale,outerScale);
  const black=0x101317,graphite=0x353c42,edge=0xb7c1c8,metal=0xa5a6a4;
  const tau=2*Math.PI;

  function revolve(profile,color){
    const points=profile.map(([x,r])=>new T.Vector2(r,x));
    add(new T.LatheGeometry(points,48).rotateZ(-Math.PI/2),color,detail,tire);
  }
  function cylinder(x,radius,depth,color,segments=40,y=0,z=0){
    const geometry=new T.CylinderGeometry(radius,radius,depth,segments);
    geometry.rotateZ(-Math.PI/2).translate(x,y,z);
    add(geometry,color,detail,tire);
  }
  function ring(x,inside,outside,color){
    add(new T.RingGeometry(inside,outside,48).rotateY(Math.PI/2).translate(x,0,0),color,detail,tire);
  }
  // Each pair of points describes one cross section of a swept wheel face.
  // Separate strips keep the polished cuts crisp at the edges of the casting.
  function strip(s,rows,color){
    const vertices=[],indices=[];
    for(const row of rows){
      const i=vertices.length/3;
      for(const [r,a,x] of row)vertices.push(s*x,r*Math.cos(a),r*Math.sin(a));
      if(i)indices.push(i-2,i-1,i,i-1,i+1,i);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setIndex(indices);g.computeVertexNormals();
    add(g,color,detail,tire);
  }
  // The crown is almost flat between the two rounded shoulders. Recessed
  // circumferential channels run between the angled outer tread cuts.
  const outside=[[.016,.357],[.021,.352],[.026,.357],[.063,.356],[.068,.351],
    [.073,.356],[.099,.354],[.114,.348],[.125,.336],[.132,.307],[.128,.28],[.119,.267]];
  revolve([...outside.map(([x,r])=>[-x,r]).reverse(),...outside],0x212326);
  revolve([[-.116,.268],[-.09,.246],[.09,.246],[.116,.268]],black);
  cylinder(0,.245,.014,0x101216);
  cylinder(0,.191,.094,0x626465);
  cylinder(0,.089,.109,graphite);
  cylinder(0,.079,.151,black);

  for(const s of [-1,1]){
    ring(.0475*s,.093,.187,metal);
    ring(.048*s,.181,.184,0x838383);
    ring(.048*s,.095,.101,0x838383);
    cylinder(.092*s,.066,.049,graphite);
    cylinder(.118*s,.029,.006,0x13161a,24);
    ring(.122*s,.026,.028,edge);
    ring(.120*s,.244,.274,graphite);
    ring(.121*s,.266,.27,black);
    ring(.122*s,.271,.274,black);
    ring(.1322*s,.302,.304,0x313337);
    ring(.1322*s,.308,.31,0x16181a);
    const grooves=[],cuts=[];
    for(let i=0;i<40;i++){
      const angle=i*tau/40;
      const base=grooves.length/3;
      for(const [x,r,skew] of [[.081,.3566,0],[.099,.355,.016],[.114,.349,.03],[.125,.337,.047]]){
        for(const a of [angle+skew,angle+skew+.011])grooves.push(s*x,r*Math.cos(a),r*Math.sin(a));
      }
      for(let j=base;j<base+6;j+=2)cuts.push(j,j+1,j+2,j+1,j+3,j+2);
    }
    const tread=new T.BufferGeometry();
    tread.setAttribute('position',new T.Float32BufferAttribute(grooves,3));
    tread.setIndex(cuts);
    tread.computeVertexNormals();
    add(tread,black,detail,tire);

    buildUtilityWheelFace({s,strip,ring,cylinder,add,T,detail,tire});
  }

  // The brake follows steering but does not spin with the rotor.
  for(const s of [-1,1])for(const front of [true,false]){
    const pivot=new T.Group();
    pivot.position.set(s*halfTrack,radius,front?frontAxle:frontAxle+wheelbase);
    const scale=front?1:.82;
    const z=(front?1:-1)*.164*outerScale;
    const pad=new T.BoxGeometry(.041,.149*scale,.061*scale);
    add(pad.translate(s*.072,0,z),caliper,detail,pivot);
    for(const end of [-1,1]){
      const capRadius=.031*scale;
      const cap=new T.CylinderGeometry(capRadius,capRadius,.041,12);
      cap.rotateZ(Math.PI/2).translate(s*.072,end*.074*scale,z);
      add(cap,caliper,detail,pivot);
    }
    const bridge=new T.BoxGeometry(.008,.113*scale,.048*scale);
    add(bridge.translate(s*.094,0,z),caliper,detail,pivot);
    root.add(pivot);
    wheels.push({pivot,front});
  }
  return tire;
}
