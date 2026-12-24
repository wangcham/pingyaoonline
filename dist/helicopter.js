import * as T from 'three';

// Local -Z is the nose. The main shaft is above the footprint origin, with
// the underside of the two skid shoes resting on the y=0 plane.
export function createHelicopter(paint=0xb54330){
  const root=new T.Group(),eye=new T.Vector3(-.36,1.628,-.305);
  root.name='直升机';
  const shell=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.16,roughness:.45});
  const glazing=new T.MeshStandardMaterial({color:0x9ec4c1,transparent:true,opacity:.32,
    side:T.DoubleSide,depthWrite:false,metalness:.08,roughness:.2});
  const lamp=new T.MeshStandardMaterial({vertexColors:true,emissive:0xffe9c0});
  const red=paint,ivory=0xdfdfc8,ochre=0xd9a150,ink=0x233538,
    gray=0x596568,metal=0xbac3bb,linen=0xa4957a,teal=0x296461;
  const up=new T.Vector3(0,1,0),tau=Math.PI*2;
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  const batches=new Map();
  function group(parent,name,x=0,y=0,z=0){
    const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;
  }
  function add(g,color,parent=root,material=shell){
    if(!batches.has(parent))batches.set(parent,new Map());
    const materials=batches.get(parent);
    if(!materials.has(material))materials.set(material,{position:[],normal:[],color:[],index:[]});
    const data=materials.get(material),p=g.attributes.position,n=g.attributes.normal,base=data.position.length/3;
    const c=new T.Color(color);
    for(let i=0;i<p.count;i++){
      data.position.push(p.getX(i),p.getY(i),p.getZ(i));
      data.normal.push(n.getX(i),n.getY(i),n.getZ(i));
      data.color.push(c.r,c.g,c.b);
    }
    for(let i=0;i<(g.index?.count??p.count);i++)data.index.push(base+(g.index?g.index.getX(i):i));
    g.dispose();
  }
  function egg(x,y,z,rx,ry,rz,color,parent=root,material=shell){
    add(new T.SphereGeometry(1,24,16).scale(rx,ry,rz).translate(x,y,z),color,parent,material);
  }
  function box(x,y,z,w,h,d,color,parent=root,pitch=0){
    add(new T.BoxGeometry(w,h,d).rotateX(pitch).translate(x,y,z),color,parent);
  }
  function strut(a,b,r1,r2,color,parent=root,n=12){
    const start=v(...a),end=v(...b),axis=end.clone().sub(start),midpoint=start.lerp(end,.5);
    const orient=new T.Quaternion().setFromUnitVectors(up,axis.clone().normalize());
    add(new T.CylinderGeometry(r2,r1,axis.length(),n).applyQuaternion(orient)
      .translate(midpoint.x,midpoint.y,midpoint.z),color,parent);
  }
  function tube(points,r,color,parent=root){
    const path=new T.CatmullRomCurve3(points.map(p=>v(...p)));
    add(new T.TubeGeometry(path,Math.max(8,points.length*4),r,8,false),color,parent);
  }
  function patch(rows,cols,point,color,parent=root,mat=shell){
    const positions=[],indices=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      positions.push(...point(i/cols,j/rows));
      const a=j*(cols+1)+i;
      if(i&&j)indices.push(a-cols-2,a-1,a,a-cols-2,a,a-cols-1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);
    g.computeVertexNormals();add(g,color,parent,mat);
  }
  // Horizontal cross sections of the cabin and tapering transmission tunnel.
  // Rows are z, section half-width, lower/upper joint height, lower and upper radii.
  const stations=[
    [-2.02,.035,1.07,.025,.035],[-1.91,.35,1.10,.15,.22],[-1.65,.61,1.13,.34,.54],
    [-1.25,.765,1.15,.48,.79],[-.76,.83,1.16,.55,.92],[-.1,.845,1.17,.57,.95],
    [.48,.79,1.20,.53,.88],[.98,.67,1.26,.47,.72],[1.43,.49,1.36,.36,.53],
    [1.73,.32,1.43,.24,.31],[1.97,.16,1.48,.13,.15]
  ];
  function skin(z,theta,lift=0){
    let i=0;while(i<stations.length-2&&z>stations[i+1][0])i++;
    const a=stations[i],b=stations[i+1],t=T.MathUtils.clamp((z-a[0])/(b[0]-a[0]),0,1);
    const prev=stations[Math.max(0,i-1)],next=stations[Math.min(stations.length-1,i+2)];
    function sample(k){
      const d=b[0]-a[0];
      const m=(b[k]-prev[k])/(b[0]-prev[0])*d,n=(next[k]-a[k])/(next[0]-a[0])*d;
      return T.MathUtils.lerp(a[k],b[k],t*t*(3-2*t))+t*(1-t)*((1-t)*m-t*n);
    }
    const sin=Math.sin(theta),w=sample(1),cy=sample(2),h=sample(sin<0?3:4);
    return [(w+lift)*Math.cos(theta),cy+(h+lift)*sin,z];
  }
  const glass=group(root,'helicopter-glass');
  function section(start,end,theta0,theta1,color,parent=root,mat=shell,rows=22){
    patch(rows,28,(u,t)=>skin(T.MathUtils.lerp(start,end,t),T.MathUtils.lerp(theta0,theta1,u)),color,parent,mat);
  }
  section(-2.02,1.97,-Math.PI,-.34,ivory);
  section(-2.02,1.97,-.34,-.17,teal);
  section(-2.02,1.97,-.17,0,ivory);
  section(-2.02,.42,0,Math.PI,0xffffff,glass,glazing);
  section(.42,1.97,0,Math.PI,red);
  // The nose cap and the low sill wrap the transparent panorama to meet the doors.
  egg(0,1.07,-2.016,.037,.029,.014,ivory);
  const overRoof=group(root,'helicopter-cabin-roof');
  patch(24,18,(u,t)=>skin(-.79+1.218*t,Math.PI*(.22+.56*u),.007),ivory,overRoof);
  for(const s of [-1,1]){
    const sideAngle=t=>s===1?t:Math.PI-t;
    const at=(z,a,lift=.013)=>skin(z,sideAngle(a),lift);
    const along=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
    tube(along(26,t=>at(-1.96+2.40*t,.012)),.017,ink);
    tube(along(21,t=>at(-1.62+.83*t,.02+.67*t)),.024,ink);
    tube(along(18,t=>at(-.66+.18*t,.015+.67*t)),.022,ivory);
    tube(along(20,t=>at(.42,.015+1.56*t)),.021,ink);
    tube(along(23,t=>at(-.79+1.21*t,.69)),.018,ivory);
    // Door shut line below the glazed split, with a recessed pull.
    tube([at(-1.62,0),at(-1.37,-.52),at(-.92,-.78),at(-.21,-.75),
      at(.25,-.51),at(.411,0)],.007,gray);
    tube([at(.12,-.14,.02),at(.21,-.14,.027),at(.29,-.14,.02)],.015,ink);
    // The sill stripe continues along both sides and narrows into the tailcone.
    patch(28,2,(u,t)=>at(-1.81+3.62*t,-.38+u*.077+.12*t,.004),teal);
    for(const z of [.67,.87,1.07,1.27])tube([at(z,.22),at(z+.025,.38),at(z+.038,.46)],.017,ink);
    egg(s*.79,1.19,-.06,.037,.034,.075,s<0?0xc7433b:0x399b72);
    // A curved toe on each skid prevents the rail from appearing as a flat board.
    tube([[s*1.00,.249,-1.69],[s*.997,.11,-1.54],[s*.995,.055,-1.37],[s*.995,.045,-1.24]],.045,gray);
    strut([s*.995,.045,-1.24],[s*.995,.045,1.23],.045,.045,gray);
    tube([[s*.995,.045,1.23],[s*.995,.048,1.33],[s*.988,.086,1.56]],.045,gray);
    for(const z of [-.90,.85]){
      tube([[s*.48,.705,z],[s*.68,.52,z+.02],[s*.849,.24,z+.027],[s*.992,.08,z+.025]],.044,metal);
      strut([s*.49,.639,z+.20],[s*.83,.26,z+.06],.023,.022,gray);
    }
    tube([[s*.58,.798,-.73],[s*.76,.484,-.73],[s*.952,.391,-.702],
      [s*.952,.391,-.19],[s*.76,.484,-.16],[s*.58,.765,-.16]],.021,gray);
  }
  // Overhead gearbox fairing and the sectioned, swept tail boom.
  egg(0,1.995,.51,.404,.306,.71,red);
  for(const s of [-1,1]){
    egg(s*.19,2.15,.9,.132,.124,.28,ink);
    egg(s*.19,2.155,1.11,.099,.091,.083,gray);
  }
  strut([0,1.47,1.76],[0,1.79,4.68],.268,.115,ivory,root,24);
  strut([0,1.51,2.12],[0,1.59,2.80],.225,.193,teal,root,24);
  // Tapered fin in the YZ plane.
  const tailOutline=[[1.65,4.27],[2.44,4.56],[2.57,4.81],[2.54,4.94],
    [1.78,4.73],[1.32,4.77],[1.31,4.67],[1.61,4.48]];
  patch(1,tailOutline.length,(u,t)=>{
    const [y,z]=tailOutline[Math.round(u*tailOutline.length)%tailOutline.length];
    return [(t-.5)*.096,y,z];
  },red);
  for(const s of [-1,1]){
    patch(1,tailOutline.length,(u,t)=>{
      const [y,z]=tailOutline[Math.round(u*tailOutline.length)%tailOutline.length];
      return [s*.048,T.MathUtils.lerp(1.78,y,t),T.MathUtils.lerp(4.58,z,t)];
    },red);
    patch(2,12,(u,t)=>[s*(.08+.80*u),1.676+.04*u+.025*Math.sin(t*Math.PI),
      3.54+.24*u+t*(.41-.12*u)],teal);
  }
  // Drive mast, swashplate and articulated three-blade main rotor.
  strut([0,2.13,.05],[0,2.71,.05],.072,.055,gray);
  strut([0,2.37,.05],[0,2.41,.05],.15,.15,metal);
  const rotor=group(root,'helicopter-main-rotor',0,2.68,.05);
  const antiTorque=group(root,'helicopter-tail-rotor',-.195,1.80,4.68);
  function rotorBlade(parent,length,angle){
    const blade=group(parent,'helicopter-blade');
    blade.rotation.y=angle;
    strut([.03,0,0],[length*.16,0,0],length*.019,length*.012,metal,blade,10);
    const sections=[[.13,.021,.0],[.22,.055,.008],[.77,.048,.020],[.94,.042,.048],[1,.023,.066]];
    for(let k=1;k<sections.length;k++){
      const [a,ca,ta]=sections[k-1],[b,cb,tb]=sections[k];
      patch(1,6,(t,u)=>{
        const fraction=T.MathUtils.lerp(a,b,u),c=length*T.MathUtils.lerp(ca,cb,u);
        const phi=t*tau;
        return [fraction*length,c*.116*Math.sin(phi)+.018*length*fraction*fraction,
          length*T.MathUtils.lerp(ta,tb,u)+c*Math.cos(phi)];
      },k===sections.length-1?ochre:ink,blade);
    }
  }
  for(let i=0;i<3;i++){
    rotorBlade(rotor,3.42,tau*i/3);
    const a=tau*i/3;
    strut([.11*Math.cos(a),2.40,.05+.11*Math.sin(a)],
      [.16*Math.cos(a+.18),2.66,.05+.16*Math.sin(a+.18)],.012,.012,metal);
  }
  egg(0,.006,0,.18,.068,.18,gray,rotor);
  strut([-.026,1.80,4.68],[-.25,1.80,4.68],.087,.046,gray);
  const tailBlades=group(antiTorque,'helicopter-tail-blades');
  tailBlades.rotation.z=Math.PI/2;
  for(let i=0;i<3;i++)rotorBlade(tailBlades,.58,i*tau/3);
  egg(-.03,0,0,.054,.074,.074,metal,antiTorque);

  // Interior floor, front seats, controls and two primary flight instruments.
  box(0,.811,-.34,1.18,.11,1.87,ink);
  const pilot=group(root,'helicopter-pilot'),pilotHead=group(pilot,'helicopter-pilot-head');
  for(const x of [-.36,.36]){
    egg(x,.969,-.18,.271,.10,.32,ink);
    box(x,1.225,.03,.459,.54,.117,gray,root,-.12);
    egg(x,1.534,.063,.127,.092,.071,gray);
    for(const s of [-1,1]){
      strut([x+s*.095,.819,-1.05],[x+s*.095,.93,-1.24],.017,.017,metal);
      box(x+s*.095,.94,-1.24,.109,.030,.098,gray,root,-.4);
    }
    tube([[x,.824,-.65],[x,1.02,-.71],[x,1.17,-.595]],.024,ink);
    egg(x,1.173,-.595,.034,.041,.072,gray);
  }
  tube([[-.57,.91,-.014],[-.58,1.03,-.30],[-.58,1.13,-.417]],.023,gray);
  egg(-.58,1.139,-.41,.036,.045,.107,ink);
  box(0,1.159,-1.255,.96,.385,.22,ink,root,-.10);
  egg(0,1.364,-1.25,.55,.042,.17,gray);
  function dial(x,y,r){
    strut([x,y,-1.16],[x,y,-1.119],r,r,metal,root,32);
    strut([x,y,-1.118],[x,y,-1.111],r*.92,r*.92,ink,root,32);
    for(let j=0;j<11;j++){
      const a=(j-5)*.45;
      const dx=Math.sin(a),dy=Math.cos(a);
      strut([x+r*.75*dx,y+r*.75*dy,-1.107],[x+r*.85*dx,y+r*.85*dy,-1.107],.003,.003,ivory);
    }
    const needle=group(root,'helicopter-instrument-needle',x,y,-1.101);
    strut([0,0,0],[0,r*.72,.001],.005,.003,ochre,needle);
    egg(0,0,0,.012,.012,.005,metal,needle);
    return needle;
  }
  const speedDial=dial(-.321,1.236,.084),rpmDial=dial(-.117,1.236,.078);
  box(.155,1.23,-1.122,.236,.143,.023,gray);
  box(.155,1.23,-1.106,.216,.124,.01,0x31524c);
  for(let i=0;i<4;i++)box(.075+i*.049,1.223,-1.099,.031,.021+i*.008,.003,0xa1bc93);
  for(const x of [-.37,-.27,-.17,-.07,.03,.13,.23,.33])egg(x,1.084,-1.112,.015,.015,.022,gray);
  egg(0,.814,-1.78,.092,.068,.065,ivory,root,lamp);
  // Seated pilot remains mounted while hovering, including at zero airspeed.
  egg(-.36,1.063,-.17,.178,.123,.166,ink,pilot);
  egg(-.36,1.296,-.205,.202,.241,.138,teal,pilot);
  egg(-.36,1.57,-.236,.102,.136,.105,linen,pilotHead);
  egg(-.36,1.649,-.227,.114,.088,.121,ivory,pilotHead);
  egg(-.36,1.605,-.298,.098,.055,.065,ink,pilotHead);
  for(const s of [-1,1]){
    const hip=[-.36+s*.10,1.07,-.23],knee=[-.36+s*.12,1.05,-.59],ankle=[-.36+s*.109,.895,-.89];
    strut(hip,knee,.09,.074,gray,pilot);strut(knee,ankle,.072,.043,ink,pilot);
    egg(ankle[0],.878,-.935,.062,.044,.114,ink,pilot);
    const shoulder=[-.36+s*.156,1.403,-.24],elbow=[-.36+s*.201,1.232,-.382];
    const hand=s<0?[-.58,1.145,-.418]:[-.36,1.17,-.594];
    strut(shoulder,elbow,.065,.047,teal,pilot);strut(elbow,hand,.049,.032,teal,pilot);
    egg(...hand,.041,.032,.047,linen,pilot);
    tube([[-.36+s*.112,1.461,-.26],[-.36+s*.09,1.34,-.339],[-.36+s*.046,1.114,-.339]],.012,ink,pilot);
  }
  for(const [parent,table] of batches)for(const [material,data] of table){
    const g=new T.BufferGeometry();
    for(const key of ['position','normal','color'])g.setAttribute(key,new T.Float32BufferAttribute(data[key],3));
    g.setIndex(data.index);
    const mesh=new T.Mesh(g,material);
    mesh.castShadow=material===shell;mesh.receiveShadow=true;parent.add(mesh);
  }
  let mounted=false,shaft=0;
  function update(speed,steer,braking,dt,night){
    // The rotor supplies lift at rest. Speed changes the dial, not the ability to hover.
    shaft=T.MathUtils.damp(shaft,mounted?31:0,2.8,Math.max(0,dt));
    rotor.rotation.y=(rotor.rotation.y+shaft*dt)%tau;
    antiTorque.rotation.x=(antiTorque.rotation.x-shaft*4.7*dt)%tau;
    speedDial.rotation.z=2.20-Math.min(Math.abs(speed)/32,1)*4.4;
    rpmDial.rotation.z=2.20-shaft/31*4.4;
    lamp.emissiveIntensity=night?1.9:.12;
  }
  function setRiderMounted(value){
    mounted=Boolean(value);pilot.visible=mounted;
    if(!mounted)shaft=0;
  }
  function setCockpit(enabled){
    pilotHead.visible=!enabled;glass.visible=!enabled;
  }
  setRiderMounted(false);update(0,0,false,0,false);
  return {root,eye,update,setCockpit,setRiderMounted};
}
