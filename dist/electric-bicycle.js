import {bikePlateMaterial} from './bike-parking.js';
import * as T from 'three';

// Step-through electric scooter. Dimensions in metres, road at Y=0, forward along -Z.
// Fixed parts with the same parent share a vertex-colour draw batch.
export function createElectricBicycle({coat=0xd28743,pedal=false,paint=0x6394a3,number='06218',traffic=false,cargo=false,mountain=false,touring=false}={}){
  const root=new T.Group(),eye=new T.Vector3(0,1.61,.07);
  root.name='踏板电动车';
  const radius=pedal?.332:.222,halfBase=.575,tau=2*Math.PI;
  const frame=0x315564,enamel=paint,dark=0x283334,tire=0x282729;
  const silver=0xb9c4c1,ochre=0xe7a748,leather=0x453e3d;
  const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.60,metalness:.13});
  const headlight=new T.MeshStandardMaterial({vertexColors:true,emissive:0xffebbd});
  const taillight=new T.MeshStandardMaterial({vertexColors:true,emissive:0xf33c2e});
  headlight.name='骑行前灯';taillight.name='骑行尾灯';
  const bins=new Map(),up=new T.Vector3(0,1,0);
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  function group(parent,name,x=0,y=0,z=0){
    const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;
  }
  function submit(parent,geometry,color,material=finish){
    if(!bins.has(parent))bins.set(parent,new Map());
    const materials=bins.get(parent);
    if(!materials.has(material))materials.set(material,{positions:[],normals:[],colors:[],indices:[]});
    const {positions,normals,colors,indices}=materials.get(material);
    const offset=positions.length/3,p=geometry.attributes.position,n=geometry.attributes.normal,c=new T.Color(color);
    for(let i=0;i<p.count;i++){
      positions.push(p.getX(i),p.getY(i),p.getZ(i));
      normals.push(n.getX(i),n.getY(i),n.getZ(i));colors.push(c.r,c.g,c.b);
    }
    for(let i=0;i<(geometry.index?.count??p.count);i++)indices.push(offset+(geometry.index?geometry.index.getX(i):i));
    geometry.dispose();
  }
  function rod(parent,a,b,r1,r2,color,sides=12){
    const axis=b.clone().sub(a),mid=a.clone().lerp(b,.5);
    const q=new T.Quaternion().setFromUnitVectors(up,axis.clone().normalize());
    submit(parent,new T.CylinderGeometry(r2,r1,axis.length(),traffic?6:sides).applyQuaternion(q).translate(mid.x,mid.y,mid.z),color);
  }
  function ellipsoid(parent,x,y,z,rx,ry,rz,color,pitch=0,mat=finish){
    submit(parent,new T.SphereGeometry(1,traffic?8:18,traffic?5:12).scale(rx,ry,rz).rotateX(pitch).translate(x,y,z),color,mat);
  }
  function box(parent,x,y,z,w,h,d,color,pitch=0,mat=finish){
    submit(parent,new T.BoxGeometry(w,h,d).rotateX(pitch).translate(x,y,z),color,mat);
  }
  function curve(parent,coords,r,color){
    if(traffic&&r<.008)return;
    const path=new T.CatmullRomCurve3(coords.map(p=>v(...p)));
    submit(parent,new T.TubeGeometry(path,traffic?4:Math.max(8,coords.length*3),r,traffic?4:7),color);
  }
  function disc(parent,x,y,z,r,d,color){
    rod(parent,v(x-d/2,y,z),v(x+d/2,y,z),r,r,color,28);
  }
  function hoop(parent,x,r,t,color){
    submit(parent,new T.TorusGeometry(r,t,traffic?5:8,traffic?16:48).rotateY(Math.PI/2).translate(x,0,0),color);
  }
  // Superelliptic sections form press-moulded panels with soft corners.
  // Each row contains a station, a centre and the two section radii.
  function shell(parent,vertical,rows,color,roundness=.72,mat=finish){
    const points=[],indices=[],segments=traffic?10:32;
    const rounded=t=>Math.sign(t)*Math.abs(t)**roundness;
    for(let i=0;i<rows.length;i++){
      const [station,centre,rx,ry]=rows[i];
      for(let j=0;j<segments;j++){
        const angle=tau*j/segments;
        const x=rx*rounded(Math.cos(angle)),h=centre+ry*rounded(Math.sin(angle));
        if(vertical)points.push(x,station,h);
        else points.push(x,h,station);
        if(!i)continue;
        const a=(i-1)*segments+j,b=(i-1)*segments+(j+1)%segments,c=b+segments,d=a+segments;
        if(vertical)indices.push(a,d,c,a,c,b);
        else indices.push(a,b,c,a,c,d);
      }
    }
    const end=(rows.length-1)*segments;
    for(let j=1;j<segments-1;j++){
      if(vertical)indices.push(0,j,j+1,end,end+j+1,end+j);
      else indices.push(0,j+1,j,end,end+j,end+j+1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setIndex(indices);g.computeVertexNormals();submit(parent,g,color,mat);
  }
  const fork=group(root,'ebike-fork',0,radius,-halfBase);
  const front=group(fork,'ebike-front-wheel'),rear=group(root,'ebike-rear-wheel',0,radius,halfBase);
  let rightWheel;
  const stand=group(root,'ebike-centre-stand');
  const deck=group(root,'ebike-footboard'),seat=group(root,'ebike-seat');
  const crank=pedal?group(root,'自行车曲柄',0,.34,0):null;
  if(touring){
    root.name='旅行电驴';
    for(const side of [-1,1]){
      const x=side*.237;
      box(root,x,.55,.584,.16,.28,.43,frame);
      box(root,x,.61,.584,.17,.11,.45,enamel);
      box(root,x,.56,.805,.12,.045,.012,0xef5742);
      for(const z of [.46,.7])box(root,x,.55,z,.18,.30,.026,dark);
    }
  }
  if(pedal){
    root.name=mountain?'山地自行车':'自行车居民';
    for(const wheel of [front,rear]){
      hoop(wheel,0,mountain?.301:.313,mountain?.031:.019,tire);
      if(mountain){
        hoop(wheel,0,.272,.009,enamel);
        disc(wheel,.034,0,0,.082,.006,silver);
        for(let i=0;i<36;i++){
          const angle=i*tau/36;
          box(wheel,0,.329*Math.cos(angle),.329*Math.sin(angle),.044,.009,.026,tire,angle);
        }
      }
      hoop(wheel,0,.29,.009,silver);
      disc(wheel,0,0,0,.031,.08,dark);
      for(let j=0;j<18;j++){
        const a=tau*j/18;
        rod(wheel,v(j%2?.028:-.028,0,0),v(0,.29*Math.cos(a),.29*Math.sin(a)),.002,.002,silver,5);
      }
    }
    const saddlePost=v(0,.82,.16),bottom=v(0,.34,0),stem=v(0,.8,-.44);
    rod(stand,v(-.044,.34,.13),v(-.24,.012,.32),.012,.012,dark);
    for(const [a,b] of [[saddlePost,bottom],[bottom,stem],[saddlePost,stem]])rod(root,a,b,.021,.021,enamel);
    for(const side of [-1,1]){
      const axle=v(side*.043,radius,halfBase);
      rod(root,axle,bottom,.012,.012,frame);
      rod(root,axle,v(side*.12,.66,.66),.007,.007,silver);
      rod(root,axle,v(side*.12,.66,.37),.007,.007,silver);
      rod(root,axle,saddlePost,.012,.012,frame);
      rod(fork,v(side*.04,0,0),v(0,.48,.135),.012,.019,enamel);
      rod(crank,v(side*.104,0,0),v(side*.104,.15*side,0),.012,.012,silver);
      rod(crank,v(side*.105,.15*side,0),v(side*.163,.15*side,0),.013,.013,dark);
    }
    hoop(crank,.083,.103,.009,dark);
    rod(fork,v(0,.46,.135),v(0,.72,.204),.017,.017,silver);
    rod(fork,v(-.32,.72,.204),v(.32,.72,.204),.016,.016,dark);
    ellipsoid(seat,0,.834,.16,.124,.04,.137,leather);
    box(root,0,.667,.52,.28,.025,.37,dark);
    box(root,0,.65,.71,.074,.043,.02,0xdb3823,0,taillight);
  }else{
  for(const wheel of [front,rear]){
    hoop(wheel,0,.176,.046,tire);
    hoop(wheel,0,.132,.014,0x697473);
    if(!traffic)for(const s of [-1,1]){
      hoop(wheel,s*.036,.155,.0027,0x4a4d4d);
      hoop(wheel,s*.041,.182,.0018,0x333536);
      hoop(wheel,s*.024,.13,.004,silver);
    }
    // Cast five broad, swept blades around the brake drum and hub motor.
    disc(wheel,0,0,0,wheel===rear?.109:.061,.054,dark);
    for(let i=0;i<5;i++){
      const a=i*tau/5;
      for(const s of [-1,1]){
        const b=a+.24;
        rod(wheel,v(s*.022,.046*Math.cos(a),.046*Math.sin(a)),
          v(s*.02,.128*Math.cos(b),.128*Math.sin(b)),.025,.016,silver,7);
      }
    }
    disc(wheel,-.032,0,0,.080,.007,silver);
    disc(wheel,.032,0,0,wheel===rear?.092:.064,.009,0x788787);
    disc(wheel,.041,0,0,.028,.015,dark);
  }
  // Thick front mudguard moves with the steering fork. The separate upper
  // leg shield attaches to the footboard, leaving room for the steering arc.
  shell(fork,false,[[-.233,.051,.036,.008],[-.201,.123,.063,.014],
    [-.14,.188,.074,.022],[-.05,.233,.077,.027],[.044,.236,.076,.024],
    [.127,.192,.071,.021],[.186,.126,.061,.015],[.225,.076,.036,.008]],enamel,.68);
  for(const s of [-1,1]){
    rod(fork,v(s*.064,.004,.004),v(s*.069,.146,.033),.021,.024,dark);
    rod(fork,v(s*.069,.142,.033),v(s*.068,.33,.086),.016,.016,silver);
    rod(fork,v(s*.068,.278,.073),v(s*.059,.386,.096),.023,.03,frame);
    if(!cargo){
      rod(root,v(s*.071,radius,halfBase),v(s*.114,.308,.166),.031,.045,dark);
      rod(root,v(s*.081,.235,.618),v(s*.115,.493,.556),.012,.012,silver);
      rod(root,v(s*.09,.333,.597),v(s*.115,.477,.561),.026,.028,dark);
    }
    rod(stand,v(s*.067,.23,.196),v(s*.12,.014,.29),.011,.011,dark);
    rod(stand,v(s*.12,.014,.258),v(s*.12,.014,.33),.012,.012,dark);
  }
  // A pressed battery tray lies beneath the continuous rubber floor.
  shell(deck,false,[[-.414,.276,.137,.03],[-.34,.226,.183,.051],[-.255,.197,.195,.041],
    [-.10,.198,.2,.043],[.08,.2,.196,.041],[.18,.21,.184,.048],[.21,.255,.161,.062]],frame,.42);
  shell(deck,false,[[-.383,.279,.136,.012],[-.307,.248,.171,.008],[-.24,.234,.181,.006],
    [.08,.234,.179,.006],[.142,.25,.164,.009],[.165,.279,.137,.01]],dark,.4);
  for(const s of [-1,1]){
    for(const off of [.057,.09,.123,.156])curve(deck,[[s*off,.241,-.24],
      [s*off,.241,-.12],[s*off,.241,.033],[s*off,.242,.072]],.0024,0x576365);
    curve(deck,[[s*.166,.244,-.334],[s*.188,.209,-.223],[s*.195,.211,-.03],
      [s*.19,.214,.108],[s*.179,.238,.166]],.004,silver);
  }
  // Front apron seen from outside, and the smaller rider-facing inner moulding.
  shell(root,true,[[.236,-.311,.149,.053],[.287,-.346,.181,.057],[.397,-.393,.181,.057],
    [.521,-.445,.195,.066],[.662,-.485,.217,.084],[.794,-.486,.231,.081],
    [.867,-.465,.219,.066],[.921,-.446,.166,.052],[.944,-.44,.091,.043]],enamel,.76);
  shell(root,true,[[.253,-.284,.135,.032],[.304,-.307,.165,.037],[.424,-.352,.165,.039],
    [.557,-.392,.184,.047],[.704,-.419,.204,.053],[.811,-.426,.205,.056],
    [.88,-.422,.175,.045],[.927,-.42,.112,.034]],0x334243,.75);
  for(const s of [-1,1]){
    curve(root,[[s*.167,.309,-.347],[s*.178,.46,-.415],[s*.201,.639,-.477],
      [s*.227,.79,-.48],[s*.206,.865,-.461]],.006,frame);
    ellipsoid(root,s*.16,.764,-.544,.019,.05,.009,ochre,-.14);
  }
  // The inset along the front apron follows the stamped shell under the lamp.
  for(const s of [-1,1]){
    curve(root,[[s*.153,.824,-.546],[s*.165,.757,-.552],[s*.143,.641,-.555],
      [s*.103,.534,-.508],[s*.076,.467,-.477]],.004,frame);
  }
  // The battery and storage bucket fill the space beneath the two-person saddle.
  shell(root,false,[[.055,.524,.103,.111],[.102,.521,.165,.207],[.17,.527,.191,.241],
    [.268,.529,.212,.254],[.388,.545,.22,.244],[.513,.591,.218,.212],
    [.681,.641,.196,.167],[.772,.659,.16,.124],[.82,.667,.112,.076],[.841,.67,.042,.036]],enamel,.68);
  shell(root,true,[[.278,.248,.1,.067],[.318,.217,.149,.083],[.432,.169,.175,.087],
    [.587,.156,.184,.081],[.709,.169,.188,.076],[.764,.207,.183,.092]],0x354348,.66);
  for(const s of [-1,1]){
    // The two pressed side creases follow the narrowing tail panels.
    curve(root,[[s*.196,.507,.17],[s*.212,.492,.307],[s*.219,.51,.425],
      [s*.209,.559,.574],[s*.185,.633,.708]],.004,frame);
    curve(root,[[s*.138,.797,.48],[s*.18,.812,.59],[s*.182,.837,.704],
      [s*.155,.851,.788],[s*.071,.846,.81]],.013,silver);
  }
  // Wrapped saddle with a rubber piping seam, broad pillion pad and narrowed nose.
  const saddle=[[-.003,.793,.07,.026],[.025,.801,.107,.043],[.094,.804,.14,.055],
    [.176,.804,.15,.061],[.278,.816,.157,.055],[.386,.83,.173,.052],
    [.485,.844,.185,.051],[.625,.845,.184,.05],[.713,.832,.154,.041],[.758,.822,.07,.028]];
  shell(seat,false,saddle,leather,.6);
  for(const s of [-1,1]){
    curve(seat,saddle.slice(1,-1).map(([z,y,w,h])=>[s*w,y-h*.14,z]),.0035,0x75635b);
  }
  shell(root,false,[[.773,.706,.144,.038],[.815,.707,.129,.046],[.846,.712,.083,.035]],dark,.63);
  ellipsoid(root,0,.717,.844,.097,.031,.011,0xfa4637,.04,taillight);
  box(root,0,.594,.821,.074,.13,.022,dark,-.18);
  box(root,0,.551,.849,.255,.12,.016,0x163264,-.18);
  const plate=new T.Mesh(new T.PlaneGeometry(.242,.106),bikePlateMaterial(number));
  plate.name='电动车后牌';plate.userData.number=number;plate.userData.vehiclePart=true;
  plate.rotation.x=-.18;plate.position.set(0,.553,.859);root.add(plate);

  if(cargo){
    // The bed starts behind the pillion pad. Mount the rear hubs on the
    // axle under the load, leaving the two-person scooter saddle clear.
    const blue=paint;
    root.name='货运三轮';
    rear.position.set(-.46,radius,1.35);
    box(root,0,.32,1,.21,.12,1.25,dark);
    disc(root,0,radius,1.35,.035,.93,dark);
    box(root,0,.51,1.37,1.08,.09,.97,blue);
    for(const s of [-1,1]){
      rod(root,v(s*.10,.31,.31),v(s*.30,.412,1.18),.036,.036,dark);
      rod(root,v(s*.31,radius,1.35),v(s*.31,.49,1.55),.034,.025,silver);
      box(root,s*.31,.432,1.37,.075,.084,.92,dark);
      box(root,s*.51,.75,1.37,.055,.4,.97,blue);
      box(root,s*.51,.96,1.37,.07,.04,.99,silver);
      box(root,0,.75,1.37+s*.46,1.02,.4,.05,blue);
      box(root,s*.37,.54,1.863,.21,.095,.025,0xe13a26,0,taillight);
      box(root,s*.37,.72,1.863,.2,.045,.02,0xffefbf);
      for(const z of [.96,1.37,1.78])box(root,s*.546,.75,z,.025,.4,.045,frame);
      box(root,s*.22,.82,1.37,.414,.53,.83,s===1?0xcb9860:0xab744a);
      box(root,s*.22,1.09,1.37,.062,.013,.83,0xf3d49c);
    }
    plate.position.set(0,.57,1.88);
  }

  // Short steering post, handlebar nacelle, integrated lamp, mirrors and throttle.
  rod(fork,v(0,.352,.085),v(0,.789,.124),.03,.029,dark,18);
  shell(fork,true,[[.717,.127,.067,.045],[.76,.125,.127,.055],[.803,.117,.182,.08],
    [.848,.113,.182,.088],[.885,.121,.15,.071],[.901,.127,.096,.048]],enamel,.65);
  ellipsoid(fork,0,.825,.043,.137,.048,.034,dark,-.03);
  ellipsoid(fork,0,.828,.018,.116,.035,.014,0xffecc9,-.03,headlight);
  // Screen and housing tip up toward the seated rider.
  box(fork,0,.886,.185,.17,.071,.04,dark,-.75);
  box(fork,0,.903,.202,.145,.051,.008,0x89b9b3,-.75);
  for(let i=0;i<4;i++)box(fork,-.046+i*.014,.908,.208,.009,.013,.002,0x345751,-.75);
  for(const s of [-1,1]){
    rod(fork,v(s*.143,.817,.136),v(s*.301,.851,.213),.02,.016,silver);
    rod(fork,v(s*.219,.843,.18),v(s*.317,.854,.221),.023,.021,dark);
    box(fork,s*.212,.849,.168,.041,.049,.049,frame);
    rod(fork,v(s*.202,.83,.135),v(s*.296,.814,.161),.008,.006,silver);
    curve(fork,[[s*.173,.846,.142],[s*.185,.944,.104],[s*.247,1.012,.074],[s*.275,1.037,.068]],.009,dark);
    ellipsoid(fork,s*.279,1.057,.063,.069,.042,.022,frame);
    ellipsoid(fork,s*.279,1.058,.079,.059,.033,.01,0xb0c7c9);
  }
  }
  const rider=group(root,'ebike-rider'),head=group(rider,'ebike-rider-head');
  const jacket=coat,fold=0x9d5c32,stitch=0xf1ba6c,jeans=0x374957;
  const skin=0xbb8668,glove=0x493a35,boot=0x76513e,sole=0xe2d6bd;
  // Elliptical tailor's sections shape the seated hips, tapered waist and shoulders.
  function contour(parent,rows,color){
    const vertices=[],indices=[],n=traffic?8:24;
    for(let i=0;i<rows.length;i++){
      const [y,z,rx,rz]=rows[i];
      for(let j=0;j<n;j++){
        const a=j*tau/n;vertices.push(rx*Math.cos(a),y,z+rz*Math.sin(a));
        if(i){const k=i*n+j,l=i*n+(j+1)%n;indices.push(k-n,k,l,l,l-n,k-n);}
      }
    }
    for(let j=1;j<n-1;j++){
      const last=(rows.length-1)*n;indices.push(0,j,j+1,last,last+j+1,last+j);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();submit(parent,geometry,color);
  }
  contour(rider,[[.86,.17,.11,.087],[.907,.181,.149,.101],[.964,.16,.148,.113],
    [1.03,.147,.127,.094]],jeans);
  contour(rider,[[.964,.153,.146,.112],[1.008,.142,.159,.113],[1.158,.105,.143,.112],
    [1.32,.065,.188,.126],[1.383,.057,.17,.097],[1.419,.053,.081,.077]],jacket);
  contour(rider,[[.965,.154,.147,.114],[.983,.151,.151,.114],[.990,.149,.15,.114]],fold);
  curve(rider,[[0,.987,.035],[0,1.15,-.012],[0,1.313,-.063],[0,1.394,-.03]],.004,dark);
  for(const s of [-1,1])curve(rider,[[s*.149,1.007,.111],[s*.138,1.054,.087],[s*.13,1.083,.072]],.004,stitch);
  rod(rider,v(0,1.389,.048),v(0,1.489,.037),.061,.061,skin);
  contour(rider,[[1.384,.053,.09,.081],[1.43,.048,.076,.066]],fold);
  contour(head,[[1.447,.032,.053,.048],[1.487,.032,.077,.084],[1.566,.036,.090,.100],
    [1.639,.039,.093,.101],[1.688,.043,.07,.071]],skin);
  ellipsoid(head,0,1.557,-.061,.02,.031,.024,skin);
  for(const s of [-1,1]){
    ellipsoid(head,s*.09,1.563,.041,.016,.025,.017,skin);
    ellipsoid(head,s*.037,1.585,-.054,.01,.004,.004,dark);
    curve(head,[[s*.087,1.632,-.016],[s*.088,1.554,-.003],[s*.054,1.474,.017],
      [s*.02,1.465,.020]],.005,dark);
  }
  const helmet=group(head,'ebike-helmet');
  ellipsoid(helmet,0,1.66,.038,.108,.092,.116,0xe7dec4,-.06);
  // Open-face helmet covers the crown, nape and ears. The narrow peak sits above the eyes.
  ellipsoid(helmet,0,1.611,.083,.101,.093,.084,0xe7dec4);
  for(const s of [-1,1]){
    ellipsoid(helmet,s*.077,1.603,.052,.033,.069,.067,0xe7dec4,-.10);
    ellipsoid(helmet,s*.101,1.581,.033,.01,.023,.021,0x657672);
    ellipsoid(helmet,s*.109,1.582,.033,.004,.009,.009,silver);
  }
  ellipsoid(helmet,0,1.626,-.055,.093,.013,.053,frame,-.11);
  // Contrast rim, rear reflector and vents make the shell readable from behind.
  ellipsoid(helmet,0,1.605,.057,.114,.018,.117,frame,-.06);
  ellipsoid(helmet,0,1.608,.172,.048,.011,.005,0xe75035);
  for(const s of [-1,1]){
    ellipsoid(helmet,s*.036,1.706,.127,.013,.01,.021,dark,.48);
    curve(helmet,[[s*.042,1.74,.08],[s*.044,1.707,.126],[s*.044,1.668,.147],[s*.044,1.624,.159]],.008,frame);
  }
  for(const s of [-1,1]){
    curve(helmet,[[s*.057,1.716,-.027],[s*.059,1.738,.018],[s*.058,1.728,.083]],.006,0x677a6f);
  }
  // Boots rest on the flat floor. Only the arms follow the turning grips.
  function limb(name,color,r0,r1){
    const g=group(rider,name);
    rod(g,v(0,0,0),v(0,1,0),r0,r1,color,14);
    return g;
  }
  const limbs=[];
  for(const s of [-1,1]){
    const leg=limb('ebike-thigh',jeans,.09,.062),shin=limb('ebike-shin',jeans,.063,.041);
    const sleeve=limb('ebike-sleeve',jacket,.066,.054),forearm=limb('ebike-cuff',jacket,.055,.037);
    const elbow=group(rider,'ebike-elbow'),knee=group(rider,'ebike-knee');
    ellipsoid(elbow,0,0,0,.055,.056,.054,jacket);ellipsoid(knee,0,0,0,.064,.065,.063,jeans);
    const hand=group(rider,'ebike-hand'),foot=group(rider,'ebike-shoe');
    ellipsoid(hand,0,0,0,.032,.032,.048,glove,-.22);
    ellipsoid(foot,0,.025,-.034,.05,.043,.102,boot,-.10);
    ellipsoid(foot,0,.004,-.036,.052,.013,.106,sole);
    const shoulder=v(s*.16,1.337,.062);
    ellipsoid(rider,shoulder.x,shoulder.y,shoulder.z,.078,.072,.08,jacket);
    limbs.push({s,leg,shin,sleeve,forearm,elbow,knee,hand,foot,shoulder,hip:v(s*.108,.943,.166)});
  }
  for(const [parent,materials] of bins)for(const [material,b] of materials){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(b.positions,3));
    geometry.setAttribute('normal',new T.Float32BufferAttribute(b.normals,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(b.colors,3));geometry.setIndex(b.indices);
    const mesh=new T.Mesh(geometry,material);mesh.castShadow=true;mesh.receiveShadow=true;
    mesh.userData.vehiclePart=true;parent.add(mesh);
  }
  if(cargo){
    rightWheel=rear.clone();
    rightWheel.name='trike-right-wheel';
    rightWheel.position.x=-rear.position.x;
    root.add(rightWheel);
  }
  // The original rider is modelled in bike coordinates. Pivot the shell at
  // the brim so the same mesh can move between the two head attachments.
  const helmetRim=v(0,1.605,.038);
  helmet.position.copy(helmetRim);
  for(const mesh of helmet.children)mesh.position.copy(helmetRim).negate();
  const axis=v(0,0,0),bend=v(0,0,0),joint=v(0,0,0),target=v(0,0,0),ankle=v(0,0,0);
  const armBend=v(0,-1,.55),kneeBend=v(0,.02,-1);
  function between(segment,start,end){
    axis.subVectors(end,start);segment.scale.y=axis.length();segment.position.copy(start);
    segment.quaternion.setFromUnitVectors(up,axis.normalize());
  }
  function pose(base,end,direction,l1,l2,upper,lower,pivot){
    axis.subVectors(end,base);
    const d=Math.max(.001,axis.length());axis.multiplyScalar(1/d);
    const a=Math.min(l1,Math.max(0,(d*d+l1*l1-l2*l2)/(2*d)));
    const b=Math.sqrt(Math.max(0,l1*l1-a*a));
    bend.copy(direction).addScaledVector(axis,-direction.dot(axis)).normalize();
    joint.copy(base).addScaledVector(axis,a).addScaledVector(bend,b);
    between(upper,base,joint);between(lower,joint,end);pivot.position.copy(joint);
  }
  for(const l of limbs){
    l.foot.position.set(l.s*.13,.249,-.106);
    ankle.copy(l.foot.position);ankle.y+=.056;ankle.z+=.03;
    pose(l.hip,ankle,kneeBend,.379,.383,l.leg,l.shin,l.knee);
  }
  let mounted=false,avatar=null;
  function update(speed,steer,braking,dt,night){
    front.rotation.x-=speed*dt/radius;rear.rotation.x=front.rotation.x;
    if(rightWheel)rightWheel.rotation.x=front.rotation.x;
    fork.rotation.y=steer;
    if(crank)crank.rotation.x-=speed*dt/1.05;
    avatar?.update(fork,crank);
    for(const l of limbs){
      if(!mounted||avatar)continue;
      if(crank){
        l.foot.position.set(l.s*.13,.355+l.s*.15*Math.cos(crank.rotation.x),l.s*.15*Math.sin(crank.rotation.x));
        ankle.copy(l.foot.position);ankle.y+=.056;ankle.z+=.03;
        pose(l.hip,ankle,kneeBend,.379,.383,l.leg,l.shin,l.knee);
      }
      target.set(l.s*.276,pedal?.72:.85,.204).applyQuaternion(fork.quaternion).add(fork.position);
      l.hand.position.copy(target);l.hand.rotation.y=steer;
      pose(l.shoulder,target,armBend,.276,.265,l.sleeve,l.forearm,l.elbow);
    }
    headlight.emissiveIntensity=night?3.1:.34;taillight.emissiveIntensity=braking?3.6:night?1.4:.25;
  }
  function setRiderMounted(value,selected=null){
    avatar?.root.removeFromParent();
    avatar=value?selected:null;
    if(avatar)root.add(avatar.root);
    if(!pedal&&avatar?.helmetMount){
      avatar.helmetMount.add(helmet);
      helmet.position.set(0,0,0);
    }else if(helmet.parent!==head){
      head.add(helmet);
      helmet.position.copy(helmetRim);
    }
    mounted=Boolean(value);rider.visible=mounted&&!avatar;stand.visible=!mounted;
    update(0,fork.rotation.y,false,0,headlight.emissiveIntensity>1);
  }
  setRiderMounted(false);
  return {root,eye,update,setRiderMounted,setCockpit(enabled){
    head.visible=!enabled;
    if(avatar)avatar.root.visible=!enabled;
  }};
}
