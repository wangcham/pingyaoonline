import * as T from 'three';
import {schoolToWorld,schoolStops} from './pingyao-school-data.js';
import {schoolSites,schoolSiteStops,schoolWorld} from './school-sites-data.js';
import {secondSchoolGateStop} from './second-school.js';

// The existing exteriors provide the approaches. Rooms and their arrangement
// are interpretive, with sources and limits documented in SCHOOL_WORK.md.
export function schoolVisits(){
  const vocational=schoolSites.find(s=>s.id==='vocational');
  const wing=vocational.buildings.find(b=>b.name==='北西楼');
  const gutao=schoolSites.find(s=>s.id==='gutao-second');
  const main=gutao.buildings.find(b=>b.name==='南教学主楼');
  const profiles=[
    ['平遥中学','平中 一中',schoolToWorld(178,452),schoolToWorld(178,431),[schoolStops[0],schoolStops[3]],
      '#794339','#bba58c',['校史展厅','藏书馆','艺术教育馆'],'超山书院','古籍室'],
    ['平遥二中','平遥县第二中学校 二中',[-1845,240],[-1842,267],[secondSchoolGateStop],
      '#24565a','#91b5af',['书法教室','普通教室','计算机教室'],'图书阅览室','会议室'],
    [vocational.name,'平遥县职业技术学校 平遥职业技术学校 平遥县带职业技术学校 职中 职业中学',
      schoolWorld(vocational,wing.u,wing.v+wing.d/2+8),[wing.x,wing.z],
      [schoolSiteStops.find(stop=>stop.id==='school-vocational-gate')],
      '#733521','#a5aba5',['文旅实训室','推光漆艺工坊','漆器展厅'],'舞蹈练功房','客房实训室'],
    [gutao.name,gutao.mapName,schoolWorld(gutao,main.u,main.v+main.d/2+10),[main.x,main.z],
      [schoolSiteStops.find(stop=>stop.id==='school-gutao-second-gate')],
      '#91472e','#b6c6ad',['地理教室','几何教室','计算机教室'],'图书阅览室','美术教室']
  ];
  return profiles.map(([school,aliases,[x,z],[tx,tz],gates,trim,dado,rooms,upper,annex])=>({
    name:school+' · 校内参观',school,trim,dado,rooms,gates,upper,annex,
    keywords:[school,...aliases.split(' ')].flatMap(n=>[n+'内部',n+'室内',n+'校内',n+'教学楼']).concat(rooms,upper,annex,'校园漫游 校园参观').join(' '),
    entry:schoolApproach(x,z,tx,tz),
    address:'沿金色箭头前进或按 B 入内 · '+rooms.join(' / ')+' · 布局示意',
    eye:[x,1.68,z],target:[tx,3,tz]
  }));
}

// A short game transition on the selected visit approach, before any
// steps or solid facade. Crossing is directional, not a proximity trigger.
function schoolApproach(x,z,tx,tz){
  const length=Math.hypot(tx-x,tz-z),dx=(tx-x)/length,dz=(tz-z)/length;
  const cx=x+dx*4.3,cz=z+dz*4.3;
  return {x:cx,z:cz,yaw:Math.atan2(dx,dz),
    crossed(from,to){
      const vx=to.x-from.x,vz=to.z-from.z,travel=Math.hypot(vx,vz);
      const along=vx*dx+vz*dz,remaining=(cx-from.x)*dx+(cz-from.z)*dz;
      if(travel>2||along<travel*.55||remaining<=0||remaining>along)return false;
      const f=remaining/along;
      return Math.abs((from.x+vx*f-cx)*dz-(from.z+vz*f-cz)*dx)<=1.44;
    }};
}

export function createSchoolThreshold(){
  const verts=[],colors=[],paint=new T.Color();
  function quad(a,b,c,d,tint){
    paint.set(tint);
    for(const [x,z] of [a,b,c,a,c,d]){
      verts.push(x,0,z);colors.push(paint.r,paint.g,paint.b);
    }
  }
  for(const side of [-1,1]){
    const a=side*1.44,b=side*.89;
    quad([a,0],[b,0],[b,-.115],[a,-.115],'#ffe1a1');
    quad([a,-.115],[a-side*.086,-.115],[a-side*.086,-.61],[a,-.61],'#ffc254');
    for(let i=0;i<3;i++){
      const z=-.03-i*.61,u=side*(.832-i*.068);
      quad([0,z],[u,z-.29],[u,z-.5],[0,z-.21],['#fff1b2','#ffc65a','#ea9438'][i]);
    }
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const marker=new T.Mesh(geom,new T.MeshBasicMaterial({
    vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.94,depthWrite:false,toneMapped:false
  }));
  marker.name='校园参观 · 入楼箭头';marker.visible=false;
  return marker;
}

export function schoolActionAt(tours,position,height){
  if(height>8)return null;
  const near=(stop,r)=>Math.hypot(position.x-stop.eye[0],position.z-stop.eye[2])<r;
  for(const stop of tours){
    if(near(stop,17))return {stop,inside:true};
    if(stop.gates.some(gate=>near(gate,40)))return {stop,inside:false};
  }
  return null;
}

export function buildSchoolInterior(stop,night=false,mode='clear',season='summer'){
  const storm=mode==='storm',rain=mode==='rain'||storm,snow=mode==='snow',fog=mode==='fog';
  const cloudy=rain||snow||fog,directSun=!night&&!cloudy;
  const glazing=[];
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.045,70);
  scene.name=stop.school+' · 室内';
  camera.position.set(0,1.61,4.25);
  const {trim,dado}=stop, plaster='#f3ebda',oak='#bf8958',ink='#353733',brass='#d1ac68';
  const obstacles=[],parts=[],paint=new T.Color();
  const white=new T.HemisphereLight(0xfff8eb,0xe2d3bd,night?1.18:1.71);
  const key=new T.DirectionalLight(cloudy?0xe0eafa:0xfff4d8,night?.55:storm?.65:cloudy?.91:1.32);
  key.position.set(-4,8,5);scene.add(white,key);
  let levelBase=0;
  const box=(x,y,z,w,h,d,color,solid=false,yaw=0)=>{
    parts.push([x,y+levelBase,z,w,h,d,color,yaw]);
    if(solid)block(x,z,w,d);
  };
  function block(x,z,w,d){obstacles.push([x,z,w*.5+.23,d*.5+.23]);}
  // Reuse identical static signs and prints within one visit only. A mutable
  // teaching screen or a window with its own sightline always owns its map.
  const prints=new Map();
  function panelTexture(w,h,fill,text,color){
    const graphic=typeof fill==='function',motif=graphic&&fill.staticMotif;
    const width=fill.windowView?(w>=3?640:448):
      w<1?384:motif?(w<=1?384:512):768;
    const height=Math.round(width*h/w);
    const key=graphic&&!motif?null:JSON.stringify([width,height,motif||fill,text,color]);
    if(key&&prints.has(key))return prints.get(key);
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const c=canvas.getContext('2d');
    if(graphic){
      c.scale(width/768,width/768);fill(c,768,768*h/w);
    }else{
      c.fillStyle=fill;c.fillRect(0,0,width,height);
      c.strokeStyle=color;c.lineWidth=3;c.strokeRect(10,10,width-20,height-20);
      c.textAlign='center';c.textBaseline='middle';
      c.fillStyle=color;
      c.font='600 '+Math.floor(Math.min(height*.59,width*.873/text.length))+'px "Songti SC",serif';
      c.fillText(text,width/2,height*.52);
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    if(key)prints.set(key,map);
    return map;
  }
  function panel(x,y,z,w,h,fill,text='',color=plaster,turn=0){
    const map=panelTexture(w,h,fill,text,color);
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
    mesh.position.set(x,y+levelBase,z);mesh.rotation.y=turn;mesh.name=text||(fill.windowView?'窗外树影':'室内画面');scene.add(mesh);
    if(fill.windowView)glazing.push({mesh,w,h});
    return mesh;
  }
  landscape.windowView=true;
  function landscape(c,w,h){
    const sky=c.createLinearGradient(0,0,0,h);
    const top=night?'#202c48':storm?'#475562':snow?'#adbcca':rain?'#8193a3':fog?'#c0c6c8':'#99cfee';
    sky.addColorStop(0,top);sky.addColorStop(1,night?'#505a74':storm?'#8d999a':cloudy?'#e6edf0':'#fffbda');
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    const face=stop.school==='古陶二中'?'#bf885e':stop.school==='平遥二中'?'#a34432':stop.upper==='超山书院'?'#ba7660':'#bcad94';
    const roof=h*(.48+.055*Math.sin(glazing.length*2.14));
    const goldLight=night&&stop.upper==='超山书院';
    c.fillStyle=night?'#363644':face;c.fillRect(0,roof,w,h-roof);
    c.fillStyle=snow?'#ecf2f6':goldLight?'#ffce71':night?'#8c8892':'#d9d3c0';
    c.fillRect(0,roof-6,w,snow?14:8);
    for(let i=0;i<12;i++)for(let j=0;j<3;j++){
      const x=i*66+5,y=roof+h*(.04+j*.18);
      c.fillStyle=goldLight?'#deb26f':'#b8bab1';c.fillRect(x-2,y-2,40,h*.11+4);
      c.fillStyle=night&&(i+j+glazing.length)%3?'#ffdf96':'#57646a';
      c.fillRect(x,y,36,h*.11);
      c.fillStyle=night?'#635e59':'#bcbcb3';c.fillRect(x+17,y,2,h*.11);
    }
    const palette=season==='autumn'?['#b7753a','#c79641','#99633a']:
      season==='spring'?['#82a057','#bcc776','#7b924e']:['#64834d','#849a5c','#557047'];
    for(let i=0;i<8;i++){
      const x=i*113+Math.sin(glazing.length+i)*22,y=h*(.72+.07*Math.sin(4*i));
      c.strokeStyle=night?'#162532':'#514638';c.lineWidth=9;
      c.beginPath();c.moveTo(x,h);c.lineTo(x,y);c.stroke();
      for(let j=0;j<6;j++){
        const u=x+Math.sin(i*37+j)*55,v=y-15*Math.cos(j*5)-34;
        c.lineWidth=3;c.beginPath();c.moveTo(x,y+25);c.lineTo(u,v);c.stroke();
        if(season==='winter'&&!snow)continue;
        const r=snow?26:33+j*3;
        c.fillStyle=night?'#1e393a':snow?'#566861':palette[(i+j)%3];
        c.beginPath();c.arc(u,v,r,0,2*Math.PI);c.fill();
        if(snow){
          c.fillStyle=night?'#98aac2':'#ecf1f6';c.beginPath();
          c.arc(u,v,r,Math.PI,2*Math.PI);c.fill();
        }
      }
    }
    if(cloudy){
      c.fillStyle=fog?'rgba(193,202,209,.74)':storm?'rgba(30,44,55,.46)':
        snow?'rgba(215,231,248,.21)':'rgba(80,101,124,.31)';
      c.fillRect(0,0,w,h);
    }
  }
  // Use a single moving texture on the glass only. The exterior weather
  // particles stay with the city and never travel through a classroom.
  function windowPrecipitation(){
    if(!rain&&!snow)return null;
    const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
    const c=canvas.getContext('2d');
    let seed=37219;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<(snow?92:storm?210:124);i++){
      const x=random()*512,y=random()*512;
      if(snow){
        c.fillStyle='rgba(255,255,255,'+(.46+random()*.54)+')';
        c.beginPath();c.arc(x,y,1.4+random()*2.8,0,2*Math.PI);c.fill();
      }else{
        c.lineWidth=1+random();c.strokeStyle='rgba(210,233,255,'+(.19+random()*.37)+')';
        c.beginPath();c.moveTo(x,y);c.lineTo(x-(storm?8:3),y+8+random()*18);c.stroke();
      }
    }
    const map=new T.CanvasTexture(canvas);
    map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;
    const vertices=[],uv=[],index=[];
    glazing.forEach(({mesh,w,h},i)=>{
      mesh.updateMatrix();
      for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
        const p=new T.Vector3((a-.5)*w,(b-.5)*h,.005).applyMatrix4(mesh.matrix);
        vertices.push(p.x,p.y,p.z);uv.push(a*w*.42+i*.37,b*h*.42+i*.61);
      }
      const j=i*4;index.push(j,j+1,j+2,j,j+2,j+3);
    });
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(index);
    const overlay=new T.Mesh(geometry,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
    overlay.name=snow?'窗外飞雪':'窗外雨丝';scene.add(overlay);
    return map;
  }
  function wall(x,z,w,d){
    box(x,1.8,z,w,3.6,d,plaster,true);
    box(x,.55,z,w+.02,1.1,d+.02,dado);
    box(x,1.12,z,w+.04,.055,d+.04,trim);
    box(x,.08,z,w+.05,.16,d+.05,'#524e45');
  }
  // A continuous corridor with three full-width openings, no invisible door colliders.
  box(0,3.68,-1.5,30,.16,13,plaster);
  wall(0,-8,30,.16);
  for(const side of [-1,1])wall(side*8.1,5,13.8,.16);
  for(const side of [-1,1]){
    if(side<0)wall(-15,-1.5,.16,13);else wall(15,-3.4,.16,9.2);wall(side*5,-3.5,.16,9);
  }
  function table(x,z,w,d,top=oak){
    box(x,.755,z,w,.075,d,top,true);
    box(x,.656,z,w-.09,.13,d-.09,'#705344');
    for(const a of [-1,1])for(const b of [-1,1])
      box(x+a*(w/2-.075),.33,z+b*(d/2-.075),.061,.66,.061,ink);
  }
  function chair(x,z){
    box(x,.446,z,.43,.062,.4,oak,true);
    for(const a of [-1,1])for(const b of [-1,1])
      box(x+a*.17,b<0?.21:.4,z+b*.156,.033,b<0?.42:.8,.033,ink);
    box(x,.771,z+.16,.42,.17,.048,oak);
  }
  function bookcase(x,z){
    const wood='#77482f',spines=['#ac4939','#395764','#e3caa1','#bf883b','#576a52','#825244'];
    box(x,1.1,z-.18,1.65,2.2,.04,wood);block(x,z,1.65,.4);
    for(const a of [-1,1])box(x+a*.8,1.1,z,.05,2.2,.4,wood);
    for(let row=0;row<7;row++){
      box(x,.065+row*.35,z,1.58,.042,.4,wood);
      if(row===6)break;
      for(let n=0;n<24;n++){
        const k=(row*13+n*7+Math.round(Math.abs(x)*5))%17,h=.205+k*.005;
        box(x-.71+n*.061,.086+row*.35+h/2,z,.057,h,.29,spines[k%6]);
        box(x-.71+n*.061,.14+row*.35,z+.148,.046,.014,.008,brass);
      }
    }
  }
  function lacquer(x,y,z){
    box(x,y+.085,z,.58,.17,.32,'#791c17');
    box(x,y+.18,z,.6,.022,.34,brass);
    box(x,y+.21,z,.59,.04,.33,'#391e22');
    const lid=panel(x,y+.231,z,.56,.31,artwork('lacquer',Math.abs(Math.round(z*10))%2?1:2));
    lid.rotation.x=-Math.PI/2;lid.name='描金漆盒盖';
    box(x,y+.115,z+.167,.076,.08,.02,brass);
    for(const a of [-1,1])for(let i=0;i<5;i++)
      box(x+a*(.09+i*.035),y+.07+Math.sin(i)*.021,z+.163,.024,.021,.008,brass);
  }
  // The provincial vocational report's figure 3-20 describes students
  // decorating round lacquerware. The motifs and display are game designs.
  function plateDesign(n){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
    const c=canvas.getContext('2d'),gold='#ffd77c',jade='#78bc9e',red='#f65d38';
    c.fillStyle=['#6a0f1c','#112933','#23171c'][n];c.fillRect(0,0,512,512);
    c.translate(256,256);
    function oval(x,y,a,b,angle,tint){
      c.fillStyle=tint;c.beginPath();c.ellipse(x,y,a,b,angle,0,2*Math.PI);c.fill();
    }
    function ring(radius,width){
      c.strokeStyle=gold;c.lineWidth=width;c.beginPath();c.arc(0,0,radius,0,2*Math.PI);c.stroke();
    }
    ring(249,11);ring(200,3);ring(191,5);
    for(let j=0;j<32;j++){
      const t=j*Math.PI/16;
      oval(222*Math.cos(t),222*Math.sin(t),13,5,t+.58,j%2?gold:jade);
    }
    if(n===0){
      for(let j=0;j<12;j++){
        const t=j*Math.PI/6;
        oval(117*Math.cos(t),117*Math.sin(t),58,24,t,gold);
        oval(112*Math.cos(t),112*Math.sin(t),51,19,t,j%2?red:jade);
        oval(85*Math.cos(t),85*Math.sin(t),27,6,t,gold);
      }
      ring(51,5);
      for(let j=0;j<6;j++)oval(0,0,39,9,j*Math.PI/6,gold);
      oval(0,0,15,15,0,red);
    }else if(n===1){
      for(const tint of [red,gold]){
        c.save();c.translate(0,-87);
        c.fillStyle=tint;c.beginPath();c.moveTo(-64,6);
        c.quadraticCurveTo(7,-73,84,-17);c.quadraticCurveTo(119,18,60,33);
        c.quadraticCurveTo(18,39,-64,6);c.fill();
        for(const a of [-1,1])oval(-92,6+a*16,47,16,-a*.5,tint);
        oval(61,-14,9,8,0,'#161a20');oval(63,-16,3,3,0,'#fffbd8');
        oval(9,24,39,11,-.52,jade);c.restore();c.rotate(Math.PI);
      }
      for(let j=-1;j<=1;j++)oval(j*30,0,6,6,0,jade);
    }else{
      oval(46,-72,67,67,0,gold);
      for(let j=0;j<4;j++){
        c.beginPath();c.moveTo(-153,38+j*15);
        c.quadraticCurveTo(-120+j*16,-112+j*54,4,9+j*32);
        c.quadraticCurveTo(85,-35+j*40,154,50+j*12);
        c.quadraticCurveTo(0,191,-153,38+j*15);
        c.fillStyle=['#bc5b34','#8c2928','#41746c','#21363b'][j];c.fill();
        c.lineWidth=3;c.strokeStyle=gold;c.stroke();
      }
      for(let j=0;j<3;j++){
        const x=-112+j*39,y=-88-j%2*23;
        c.beginPath();c.moveTo(x-17,y-9);c.quadraticCurveTo(x,y-9,x,y+5);
        c.quadraticCurveTo(x+12,y-9,x+20,y-10);c.stroke();
      }
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return map;
  }
  function lacquerPractice(cx,stations){
    panel(cx,2.89,-7.87,4.69,.57,trim,'推光漆艺工坊');
    const works=[];
    const contour=[[0,.013],[.154,.013],[.164,0],[.188,0],[.197,.014],[.268,.04],
      [.327,.082],[.33,.095],[.321,.102],[.31,.099],[.262,.063],[.225,.046],[0,.046]];
    for(let n=0;n<3;n++){
      const dish=new T.LatheGeometry(contour.map(([r,y])=>new T.Vector2(r,y)),64);
      const {position,uv}=dish.attributes;
      for(let k=0;k<position.count;k++)
        uv.setXY(k,.5+position.getX(k)/.662,.5-position.getZ(k)/.662);
      const plates=new T.InstancedMesh(dish,new T.MeshStandardMaterial({
        map:plateDesign(n),roughness:.26,metalness:.09
      }),3);
      plates.name='推光漆盘';plates.userData.motif=['团花','双鱼','山月'][n];
      const m=new T.Matrix4().makeRotationX(Math.PI/2).scale(new T.Vector3(1.86,1.86,1.86));
      plates.setMatrixAt(0,m.setPosition(cx+(n-1)*1.59,1.74,-7.892));
      for(let i=0;i<2;i++){
        const [x,z]=stations[i*3+(n+i)%3];
        plates.setMatrixAt(i+1,m.makeTranslation(x-.37,.802,z));
        if(i===0)works.push({x:x-.37,y:.86,z,name:plates.userData.motif});
      }
      scene.add(plates);
    }
    studyCollection('推光漆艺工坊',works,true);
    const supplies=[];
    for(const [x,z] of stations){
      lacquer(x+.398,.793,z-.05);
      box(x-.37,.797,z,.75,.008,.75,'#533833');
      box(x-1.13,.904,z-.21,.15,.22,.15,trim);
      for(let j=0;j<5;j++){
        const h=.26+.043*(j*3%4);
        supplies.push([x-1.185+j*.027,1.013+h/2,z-.21,.009,h,j%2?ink:oak]);
        supplies.push([x-1.185+j*.027,1.036+h,z-.21,.01,.046,brass]);
        box(x-.994+j*.047,.808,z+.08,.018,.023,.392,j%2?ink:oak);
        box(x-.994+j*.047,.808,z+.294,.013,.016,.036,brass);
      }
      box(x+1.054,.802,z,.564,.018,.663,'#46342c');
      for(let n=0;n<6;n++){
        const u=x+.927+n%2*.251,v=z-.214+Math.floor(n/2)*.214;
        supplies.push([u,.834,v,.097,.045,plaster],[u,.859,v,.078,.01,
          ['#9b2722','#1e2423','#d8ae53','#618675','#ede6d1','#af5430'][n]]);
      }
    }
    const pots=new T.InstancedMesh(new T.CylinderGeometry(1,.9,1,16),
      new T.MeshStandardMaterial({roughness:.48}),supplies.length);
    const m=new T.Matrix4(),tint=new T.Color();
    supplies.forEach(([x,y,z,r,h,col],i)=>{
      pots.setMatrixAt(i,m.makeScale(r,h,r).setPosition(x,y,z));pots.setColorAt(i,tint.set(col));
    });
    pots.name='漆艺画笔与调色碟';scene.add(pots);
  }
  // Draw our own teaching and display material. No downloaded photography
  // is shipped with the game or used as a substitute for 3D furniture.
  function artwork(kind,n=0){
    const draw=(c,w,h)=>{
      const dark=kind==='math'||kind==='lacquer',paper=kind==='ink';
      c.fillStyle=kind==='math'?'#133c34':dark?'#43141a':paper?'#f5e9c9':'#ece3ce';
      c.fillRect(0,0,w,h);
      function label(text,x,y,size,color){
        c.fillStyle=color;c.font=size+'px "STKaiti","KaiTi","Songti SC",serif';
        c.fillText(text,x,y);
      }
      if(kind==='geometry'||kind==='contours'||kind==='painting'){
        const chalk='#f3efdb',yellow='#ffdc80',blue='#a4dde8';
        c.fillStyle='#183f36';c.fillRect(0,0,w,h);
        c.textAlign='left';c.textBaseline='middle';
        const line=(points,tone=chalk,width=3)=>{
          c.beginPath();c.moveTo(...points[0]);
          for(const p of points.slice(1))c.lineTo(...p);
          c.strokeStyle=tone;c.lineWidth=width;c.stroke();
        };
        const heading=(title,detail)=>{
          label(title,44,52,34,yellow);label(detail,44,113,26,chalk);
          for(let i=0;i<3;i++){c.fillStyle=i===n?yellow:'#6e9484';c.fillRect(45+i*47,162,39,4);}
        };
        if(kind==='geometry'){
          heading(['直角三角形','勾股定理','验证边长'][n],['两条直角边分别为 3 和 4','a² + b² = c²','3² + 4² = 25，斜边长 5'][n]);
          line([[465,24],[465,168],[657,168],[465,24]]);
          line([[465,146],[487,146],[487,168]],blue);
          line([[465,24],[657,168]],yellow,4);
          label(n===1?'a':'3',431,94,26,blue);label(n===1?'b':'4',554,190,26,blue);
          label(['?','c','5'][n],581,81,29,yellow);
        }else if(kind==='contours'){
          heading(['等高线','判断坡度','辨认山顶'][n],['同一条线上各点海拔相同','等高线越密，坡度越陡','闭合曲线向内数值增大'][n]);
          for(let i=0;i<4;i++){
            c.beginPath();c.ellipse(549+i*12,106,141-i*31,85-i*18,-.13,0,2*Math.PI);
            c.strokeStyle=i===n?yellow:blue;c.lineWidth=3;c.stroke();
            label((i+1)*100+' m',410+i*43,119-i*4,14,chalk);
          }
          if(n===1)label('陡',700,93,23,yellow);
          if(n===2)label('▲',579,98,18,yellow);
        }else{
          heading(['远山铺底','叠加中景','近景点墨'][n],['淡色起稿，留出天空','山脊交错，拉开层次','前深后浅，虚实相映'][n]);
          c.fillStyle='#f7e6bf';c.fillRect(379,17,361,174);
          c.fillStyle='#cc5939';c.beginPath();c.arc(638,59,22,0,Math.PI*2);c.fill();
          for(let j=0;j<=n;j++){
            c.fillStyle=['#a3b8a7','#668b7b','#2e5b55'][j];c.beginPath();c.moveTo(379,191);
            for(let x=0;x<=360;x+=4)c.lineTo(379+x,95+j*36+Math.sin(x*.029+j*2)*19+Math.sin(x*.1)*4);
            c.lineTo(739,191);c.closePath();c.fill();
          }
        }
        return;
      }
      if(kind==='history'){
        c.fillStyle='#742f26';c.fillRect(0,0,w,h);
        const gold='#efc481',cream='#fff4d4';
        label('平遥中学  /  百年校史',135,36,21,gold);
        label(['1924','2012','2024'][n],134,87,46,cream);
        label(['励志中学创办','获赠神舟九号与天宫一号对接模型','励志园落成'][n],273,84,29,cream);
        c.strokeStyle=gold;c.lineWidth=3;
        c.beginPath();c.arc(66,56,42,0,Math.PI*2);c.stroke();
        if(n===0){
          for(const side of [-1,1]){
            c.beginPath();c.moveTo(66,44);c.quadraticCurveTo(66+side*11,36,66+side*26,39);
            c.lineTo(66+side*26,70);c.quadraticCurveTo(66+side*11,67,66,75);
            c.closePath();c.stroke();
          }
        }else if(n===1){
          c.beginPath();c.arc(66,56,18,0,Math.PI*2);c.stroke();
          c.beginPath();c.ellipse(66,56,34,9,-.53,0,Math.PI*2);c.stroke();
          c.fillStyle=cream;c.beginPath();c.arc(91,39,5,0,Math.PI*2);c.fill();
        }else{
          c.beginPath();c.moveTo(39,52);c.lineTo(66,32);c.lineTo(93,52);c.closePath();c.stroke();
          c.fillStyle=gold;c.fillRect(40,75,52,4);
          for(const x of [46,61,68,83])c.fillRect(x,52,3,23);
        }
        for(let i=0;i<3;i++){
          c.fillStyle=i===n?cream:'#b87654';c.fillRect(630+i*37,24,30,5);
        }
        return;
      }
      if(kind==='math'){
        label('数学　·　三角函数',26,45,24,'#fff4b6');
        label(['y = sin x','y = cos x','y = sin 2x'][n],30,107,38,'#e4ede5');
        label(n===2?'周期   T = π':'周期   T = 2π',32,166,24,'#e4ede5');
        c.fillRect(341,96,398,2);c.fillRect(539,17,2,158);
        for(let j=-2;j<=2;j++){
          const x=540+j*88;
          c.fillRect(x,92,2,10);
          label(['−2π','−π','0','π','2π'][j+2],x-11,193,17,'#d4e5d7');
        }
        c.strokeStyle='#ffe790';c.lineWidth=3;c.beginPath();
        for(let i=-190;i<=190;i++){
          const x=i*Math.PI/88;
          c.lineTo(540+i,97-57*(n===1?Math.cos(x):Math.sin(n===2?2*x:x)));
        }
        c.stroke();return;
      }
      if(kind==='tour'){
        const topics=['古城墙','日昇昌票号','文庙学宫'];
        const prompts=['从城门看城墙的轮廓','从柜台讲起一张汇票','从殿宇讲到书院'];
        c.fillStyle='#123337';c.fillRect(0,0,w,h);
        label('导游实训  /  平遥古城',34,54,24,'#efc08a');
        label(topics[n],32,156,51,'#fff9de');
        label(prompts[n],32,213,25,'#bdded9');
        for(let j=0;j<3;j++){
          c.fillStyle=n===j?'#e8b673':'#496866';
          c.fillRect(36+j*75,305,65,6);
        }
        label('0'+(n+1)+' / 03',277,316,21,'#efc08a');
        c.fillStyle='#ebc17d';c.beginPath();c.arc(620,130,75,0,Math.PI*2);c.fill();
        const rect=(x,y,width,height,tint)=>{c.fillStyle=tint;c.fillRect(x,y,width,height);};
        function roof(x,y,k){
          c.fillStyle='#213637';c.strokeStyle='#f2d39f';c.lineWidth=4;
          c.beginPath();c.moveTo(x-k,y);
          c.quadraticCurveTo(x-k*.73,y+8,x-k*.39,y-34);
          c.lineTo(x+k*.39,y-34);c.quadraticCurveTo(x+k*.73,y+8,x+k,y);
          c.lineTo(x+k*.88,y+11);c.lineTo(x-k*.88,y+11);c.closePath();c.fill();c.stroke();
        }
        if(n===0){
          rect(389,219,333,93,'#a4af9e');
          for(let j=0;j<11;j++)rect(392+j*30,200,19,23,'#a4af9e');
          for(let i=0;i<5;i++)for(let j=0;j<10;j++)
            rect(390+j*32+i%2*13,229+16*i,30,13,'#778887');
          rect(472,131,158,77,'#a5452e');roof(551,160,110);roof(551,116,86);
          for(let i=0;i<5;i++)rect(481+30*i,176,17,27,'#213637');
          c.fillStyle='#123337';c.beginPath();c.arc(551,277,36,Math.PI,Math.PI*2);c.fill();
          rect(515,276,72,44,'#123337');
        }else if(n===1){
          rect(413,151,250,147,'#9f4c35');roof(538,144,151);
          for(let j=0;j<4;j++)rect(424+58*j,183,48,75,'#172d31');
          rect(397,246,291,66,'#bd8651');
          for(let j=0;j<3;j++)rect(404+95*j,254,88,49,'#854129');
          rect(531,207,158,66,'#eee4bf');rect(653,218,22,25,'#b43a27');
          for(let j=0;j<8;j++)rect(545+j*12,218,4,34+j%3*4,'#85715b');
        }else{
          rect(433,179,230,92,'#8d3727');
          for(let i=0;i<5;i++)rect(443+43*i,195,36,76,'#452c23');
          for(let i=0;i<6;i++)rect(429+46*i,167,10,117,'#ce6546');
          roof(549,165,164);roof(549,116,119);
          for(let i=0;i<4;i++)rect(412-i*8,278+10*i,275+i*16,9,'#b9b59b');
        }
        return;
      }
      // Pictorial panels use no lettering. Captions live on the gallery signs.
      const gold=dark?'#efc470':'#bc7a3d',line=dark?'#f5d98c':'#293835';
      const red=dark?'#d9583b':'#ab3930',jade=dark?'#63837b':'#47716b';
      function oval(x,y,a,b,angle,fill){
        c.fillStyle=fill;c.beginPath();c.ellipse(x,y,a,b,angle,0,Math.PI*2);c.fill();
      }
      function stroke(path,width,color){
        c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();
        c.moveTo(...path[0]);
        for(const p of path.slice(1))p.length===2?c.lineTo(...p):c.quadraticCurveTo(...p);
        c.stroke();
      }
      function flower(x,y,r,count=5){
        for(let k=0;k<count;k++){
          const a=k*2*Math.PI/count;
          oval(x+r*.54*Math.cos(a),y+r*.54*Math.sin(a),r*.48,r*.32,a,red);
        }
        oval(x,y,r*.23,r*.23,0,gold);
      }
      if(n%6===1||n%6===4){
        const mx=w/2,my=h/2,r=Math.min(w,h)*.387;
        for(const radius of [r,r*.94,r*.54]){
          c.strokeStyle=gold;c.lineWidth=6;c.beginPath();c.arc(mx,my,radius,0,2*Math.PI);c.stroke();
        }
        for(let k=0;k<12;k++){
          const a=Math.PI*k/6;
          oval(mx+r*.73*Math.cos(a),my+r*.73*Math.sin(a),r*.16,r*.071,a+(n===4?.4:0),k%2?gold:jade);
        }
        flower(mx,my,r*.45,n===4?6:8);
        c.lineWidth=5;c.strokeStyle=gold;
        for(const d of [22,36])c.strokeRect(d,d,w-2*d,h-2*d);
        return;
      }
      if(n%6===2||n%6===5){
        if(n===5){c.translate(w,0);c.scale(-1,1);}
        oval(524,h*.29,94,94,0,gold);
        stroke([[0,h*.9],[280,h*.77,360,h*.46],[430,h*.33,660,h*.17]],22,line);
        stroke([[222,h*.696],[170,h*.49,244,h*.25]],11,line);
        stroke([[310,h*.558],[444,h*.6,669,h*.44]],9,line);
        for(const [x,y,r] of [[236,.28,59],[203,.42,43],[254,.63,68],[351,.48,50],[485,.307,63],[630,.19,44],[505,.545,52],[657,.45,69]]){
          oval(x+38,h*y+39,50,14,.67,jade);flower(x,h*y,r);
        }
        return;
      }
      for(let j=0;j<6;j++){
        c.fillStyle=dark?['#662220','#8f372b','#a54a30','#ae693f','#602026','#221716'][j]:
          ['#e2d4b5','#b7bda5','#889e91','#527270','#345657','#223b3a'][j];
        c.beginPath();c.moveTo(0,h);
        for(let i=0;i<=w;i+=4){
          const y=.48+j*.089+.085*Math.sin(i*.012+n+j)+.024*Math.cos(i*.038+n)+.012*Math.sin(i*.18);
          c.lineTo(i,h*y);
        }
        c.lineTo(w,h);c.fill();
      }
      oval(n===3?215:546,h*.299,74,74,0,dark?gold:red);
      for(let i=0;i<4;i++){
        const x=193+93*i,y=h*.18+38*Math.sin(i+n);
        stroke([[x-38,y-12],[x-12,y-10,x,y+10],[x+9,y-19,x+35,y-21]],6,line);
      }
    };
    if(kind==='ink'||kind==='lacquer')draw.staticMotif=kind+':'+n;
    return draw;
  }
  // Original graphic studies inspired by the subjects of He Qingwen's works.
  // These are neither scans nor a reconstruction of the actual hanging order.
  function galleryStudy(n){
    return (c,w,h)=>{
      const ink='#203739',teal='#477372',paper='#fff8e5',red='#bc4534',sand='#ebcf98';
      const rect=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b);};
      function path(points,color,size=0){
        c.beginPath();c.moveTo(...points[0]);
        for(const p of points.slice(1))p.length===4?c.quadraticCurveTo(...p):c.lineTo(...p);
        if(size){c.strokeStyle=color;c.lineWidth=size;c.stroke();}
        else{c.closePath();c.fillStyle=color;c.fill();}
      }
      function oval(x,y,a,b,tint,angle=0){
        c.fillStyle=tint;c.beginPath();c.ellipse(x,y,a,b,angle,0,2*Math.PI);c.fill();
      }
      c.save();c.scale(w/768,h/1100);
      rect(0,0,768,1100,['#e2cead','#eddbba','#95aebb','#f4e3bd','#cdd6c2'][n]);
      c.lineCap='round';
      function roof(x,y,r,cap){
        path([[x-r,y],[x-r*.63,y+6,x-r*.38,y-59],[x+r*.38,y-59],
          [x+r*.63,y+6,x+r,y],[x+r-23,y+21],[x-r+23,y+21]],ink);
        path([[x-r,y],[x-r*.63,y+6,x-r*.38,y-59],[x+r*.38,y-59],
          [x+r*.63,y+6,x+r,y]],cap,12);
      }
      function ripples(y,color){
        for(let j=0;j<47;j++){
          const x=(j*227)%762;
          rect(x,y+(j*73)%(1070-y),35+j%6*18,3+j%4,color);
        }
      }
      if(n===2){
        // A lane opening onto a snow-covered city tower.
        oval(552,185,109,109,'#fbd099');
        for(let i=0;i<3;i++){
          const y=380+i*123,r=150+i*38;
          rect(384-r*.66,y,r*1.32,134,'#633f39');
          for(let k=-2;k<=2;k++)rect(376+k*r*.29,y,16,118,red);
          roof(384,y,r,'#f6fbfa');
        }
        rect(233,731,302,220,'#576d79');
        rect(330,805,108,152,ink);oval(384,805,54,54,ink);
        path([[278,949],[485,949],[736,1100],[14,1100]],'#eef2ed');
        for(const s of [-1,1]){
          const x=384+s*168,edge=384+s*390;
          path([[x,742],[edge,620],[edge,1100],[x,948]],s<0?'#415664':'#667e8b');
          path([[x,742],[edge,620],[edge,657],[x,766]],ink);
          path([[x,738],[edge,615]],paper,24);
          for(let j=0;j<3;j++){
            const u=x+s*(35+j*78),v=788-j*24;
            rect(u-3,v-75,6,72,ink);oval(u,v,19+j*5,29+j*7,red);rect(u-3,v+29+j*7,6,21,sand);
          }
        }
        for(let j=0;j<95;j++)oval((j*317)%768,(j*j*23+j*7)%1080,2+j%5,2+j%5,'#ffffff');
      }else if(n===1){
        // Crane in profile under an overhanging pine.
        oval(503,320,147,147,'#c64d37');
        path([[0,0],[76,208,279,158],[397,146,488,78]],ink,35);
        for(const [x,y] of [[91,213],[170,129],[343,101],[478,62]]){
          for(let j=0;j<5;j++)oval(x-88+j*43,y+20*Math.cos(j*1.5),71,31,j%2?teal:ink);
        }
        rect(0,917,768,183,'#8ea597');ripples(926,paper);
        for(const x of [303,362])path([[x,758],[x-8,856],[x+7,970],[x+42,970]],ink,9);
        path([[328,683],[536,570,437,488],[396,439,466,407]],ink,56);
        path([[327,682],[520,563,425,491],[389,436,468,401]],paper,34);
        path([[487,393],[662,425],[477,421]],ink);
        oval(474,405,45,29,ink);oval(469,386,35,14,red);oval(491,402,6,6,paper);
        oval(298,710,177,89,paper,-.28);
        for(let j=0;j<4;j++)oval(176+j*29,755+j*6,99-j*9,21,ink,-.52-j*.145);
        oval(307,694,123,52,'#e1dfce',-.43);
        for(let i=0;i<11;i++)path([[i*23,1100],[75+i*9,974,15+i*19,842+i%3*43]],teal,9);
      }else if(n===3){
        // Courtyards reflected in water.
        oval(197,259,104,104,'#d68a53');
        rect(0,699,768,401,'#547978');
        for(let j=0;j<4;j++){
          const x=91+j*194,y=[511,438,484,540][j];
          rect(x-94,y,188,700-y,j%2?paper:'#d7bd93');
          rect(x-93,700,186,(700-y)*.76,j%2?'#acb5a1':'#8ba59b');
          for(const k of [-1,1]){
            rect(x+k*43-17,y+51,34,65,ink);
            rect(x+k*43-17,784,34,33,teal);
          }
          roof(x,y,128,teal);
        }
        ripples(714,'#d2d4ae');
        path([[231,949],[564,949],[519,987],[287,987]],ink);
        path([[303,947],[320,819,459,947]],'#b87545');
      }else if(n===4){
        oval(492,250,116,116,sand);
        rect(0,620,768,480,'#68908b');ripples(639,'#bdd4c2');
        path([[0,624],[390,209,768,624]],ink,51);
        path([[0,604],[390,189,768,604]],paper,23);
        for(let j=0;j<=12;j++){
          const y=606-4*205*(j/12)*(1-j/12);
          rect(j*64-5,y-55,10,67,ink);
        }
        path([[0,554],[390,139,768,554]],ink,10);
        for(let i=0;i<15;i++){
          const x=i*18;
          path([[x,0],[x+58,102,x-7,181+i%4*62]],teal,7);
        }
        for(const x of [113,312,568]){
          oval(x,898+64*Math.sin(x),94,29,ink);
          for(let j=-2;j<=2;j++)oval(x+j*21,852+64*Math.sin(x),16,40,red,j*.46);
        }
      }else{
        artwork('ink',2)(c,768,1100);
      }
      c.restore();
    };
  }
  // A single landscape continues across four hinged leaves. Repeating the
  // same world-space curve in each clipped canvas keeps the ridges aligned.
  function foldingScreen(cx){
    const angle=.285,span=.91,width=span*Math.cos(angle),z=-7.36;
    const frame='#2c1714',gilt='#eabe70';
    for(let leaf=0;leaf<4;leaf++){
      const yaw=leaf%2?angle:-angle,x=cx+(leaf-1.5)*width;
      const sn=Math.sin(yaw),cs=Math.cos(yaw);
      function piece(u,y,v,w,h,d,colour){
        box(x+u*cs+v*sn,y,z-u*sn+v*cs,w,h,d,colour,false,yaw);
      }
      piece(0,1.32,0,span-.009,2.28,.074,frame);
      for(const sign of [-1,1]){
        piece(sign*.394,.108,0,.077,.216,.085,frame);
        piece(sign*.394,.048,0,.08,.06,.091,gilt);
        piece(sign*.413,1.335,.04,.013,2.125,.008,gilt);
        piece(0,1.335+sign*1.06,.04,.83,.013,.008,gilt);
      }
      if(leaf<3)for(const y of [.5,1.32,2.13])piece(span/2,y,.044,.045,.106,.015,gilt);
      const face=panel(x+sn*.041,1.335,z+cs*.041,.8,2.08,(c,w,h)=>{
        c.fillStyle='#231d1c';c.fillRect(0,0,w,h);
        c.translate(-leaf*w,0);
        c.fillStyle=gilt;c.beginPath();c.arc(w*2.67,h*.226,w*.172,0,Math.PI*2);c.fill();
        const colours=['#997440','#c28b50','#91432e','#526454','#284338','#182e2a'];
        colours.forEach((colour,j)=>{
          c.beginPath();c.moveTo(0,h);
          for(let k=0;k<=w*4;k+=4){
            const u=k/w;
            const ridge=.36+j*.104+.103*Math.sin(u*4.87+j*.96)+.061*Math.cos(u*8.5-j)
              +.021*Math.sin(u*37+j)+.008*Math.cos(u*93);
            c.lineTo(k,h*ridge);
          }
          c.lineTo(w*4,h);c.fillStyle=colour;c.fill();
          c.strokeStyle=gilt;c.lineWidth=6;c.stroke();
        });
        c.strokeStyle='#f4d995';c.lineWidth=9;
        for(let i=0;i<5;i++){
          const u=w*(.47+i*.243),v=h*(.242+.054*Math.cos(i));
          c.beginPath();c.moveTo(u-48,v-16);c.quadraticCurveTo(u-9,v-16,u,v+10);
          c.quadraticCurveTo(u+20,v-30,u+47,v-27);c.stroke();
        }
      },'',plaster,yaw);
      face.name='四联山水漆屏';
      face.material.map.anisotropy=4;
      block(x,z,width,span*Math.sin(angle)+.09);
    }
  }
  // The alumni visit report mentions a docking model donated to the school.
  // This stand and its location are original game scenery.
  function spaceExhibit(x,z){
    const navy='#182d43',blue='#214f8b',blueTrim='#79a7c8',metal='#939fa4';
    box(x,.465,z,1.49,.93,2.33,navy,true);
    box(x,.95,z,1.54,.05,2.38,brass);
    box(x,.991,z,1.51,.033,2.35,ink);
    panel(x-.75,.61,z,1.99,.38,navy,'2012　神舟九号 × 天宫一号',plaster,-Math.PI/2);
    const cy=1.48;
    for(const sign of [-1,1]){
      box(x,1.225,z+sign*.555,.046,.43,.055,metal);
      box(x,1.03,z+sign*.555,.26,.051,.19,metal);
    }
    const model=new T.Group();model.name='神舟九号与天宫一号交会对接模型';
    model.position.set(x,cy,z);scene.add(model);
    function moduleSection(at,length,r1,r2,color){
      const geometry=new T.CylinderGeometry(r2,r1,length,32);
      const part=new T.Mesh(geometry,new T.MeshStandardMaterial({color,metalness:.24,roughness:.33}));
      part.rotation.x=Math.PI/2;part.position.z=at;model.add(part);
    }
    moduleSection(-.856,.295,.116,.116,plaster);
    moduleSection(-.667,.086,.116,.165,metal);
    moduleSection(-.373,.506,.165,.165,'#e8e9db');
    moduleSection(-.083,.074,.165,.083,plaster);
    moduleSection(0,.092,.085,.085,metal);
    moduleSection(.179,.266,.106,.106,'#e8e9db');
    moduleSection(.426,.228,.079,.121,'#b29059');
    moduleSection(.71,.34,.118,.118,plaster);
    for(const at of [-.994,-.724,-.59,-.156,.059,.294,.563,.848]){
      const radius=at>0&&at<.4?.111:at>-.61&&at<0?.17:.122;
      moduleSection(at,.018,radius,radius,navy);
    }
    for(const [offset,size] of [[-.847,.635],[.699,.554]]){
      for(const sign of [-1,1]){
        box(x+sign*.154,cy,z+offset,.105,.023,.036,metal);
        const mid=x+sign*(.189+size/2);
        box(mid,cy,z+offset,size,.018,.254,blue);
        for(let k=0;k<=8;k++)box(mid+size*(k/8-.5),cy+.011,z+offset,.004,.005,.256,blueTrim);
        for(let k=-2;k<=2;k++)box(mid,cy+.011,z+offset+k*.063,size,.005,.004,blueTrim);
        for(const a of [-1,1])box(mid,cy,z+offset+a*.131,size,.023,.008,metal);
      }
    }
    for(let i=0;i<3;i++)box(x-.165,cy,z-.47+i*.09,.009,.049,.055,navy);
    // A stylised orbital mural behind the model, with the caption on the base.
    panel(x+.89,1.95,z,2.41,1.93,(c,w,h)=>{
      c.fillStyle='#0c2137';c.fillRect(0,0,w,h);
      for(let i=0;i<124;i++){
        c.fillStyle=i%3?'#738fa6':'#e8e0b8';
        c.fillRect((i*379+31)%w,(i*i*53+43)%h,2+i%4,2+i%4);
      }
      c.fillStyle='#326a94';c.beginPath();c.arc(w*.48,h*1.44,w*.67,0,2*Math.PI);c.fill();
      c.strokeStyle='#8ac7db';c.lineWidth=8;c.stroke();
      c.strokeStyle='#f0c775';c.lineWidth=3;c.beginPath();
      c.ellipse(.45*w,h*.8,.59*w,h*.24,-.54,0,Math.PI*2);c.stroke();
      c.fillStyle='#f8e4a0';c.beginPath();c.arc(w*.23,h*.232,39,0,2*Math.PI);c.fill();
    },'',plaster,-Math.PI/2);
  }
  function sideDetails(room,cx){
    const gallery=['艺术教育馆','校史展厅','漆器展厅'].includes(room);
    for(const a of [-1,1]){
      const x=cx+4.86*a;
      for(let i=0;i<3;i++){
        const z=-6.29+2.78*i,angle=-a*Math.PI/2;
        if(gallery){
          if(room==='校史展厅'&&a===1&&i===1)continue;
          box(x,1.93,z,.09,1.93,1.54,trim);
          panel(x-.05*a,1.93,z,1.41,1.8,artwork(room==='漆器展厅'?'lacquer':'ink',i+(a>0?3:0)),'',ink,angle);
          box(x-.06*a,3.01,z,.2,.06,1.07,brass);
        }else if(a<0){
          panel(x,2.03,z,2.38,2.05,landscape,'',plaster,angle);
          for(let j=-2;j<=2;j++)
            box(x+.04,2.03,z+j*.595,.09,2.11,.046,plaster);
          box(x+.043,2.63,z,.085,.062,2.42,plaster);
          box(x+.08,1,z,.33,.08,2.56,'#c8c1ab');
          for(let j=0;j<7;j++)box(x+.13+j%2*.038,1.97,z-1.26+j*.052,.06,2.38,.06,
            j%2?dado:trim);
          box(x+.1,.53,z,.16,.59,1.85,'#bdbbad');
          for(let j=0;j<19;j++)box(x+.202,.53,z-.85+j*.094,.075,.63,.059,'#efefdf');
        }else if(room==='藏书馆'){
          for(let j=0;j<5;j++)box(x-.21,.32+j*.45,z,.46,.044,2.46,trim);
          for(let j=0;j<2;j++)box(x-.21,1.12,z-1.21+j*2.42,.46,2.24,.054,trim);
          for(let j=0;j<4;j++)for(let k=0;k<25;k++)
            box(x-.18,.51+j*.45,z-1.13+k*.093,.32,.33,.082,[trim,ink,oak,'#546b80','#9b653f'][(k*3+j)%5]);
          block(x-.21,z,.46,2.46);
        }else{
          const title=room==='书法教室'?['篆 隶','行 草','楷 书']:room==='推光漆艺工坊'?['髹 饰','描 金','推 光']:['课程表','学习园地','值日表'];
          panel(x,2.08,z,1.66,.69,trim,title[i],plaster,angle);
        }
      }
      if(a<0&&!gallery)block(cx-4.7,-3.5,.22,8.88);
    }
    if(gallery){
      for(let i=0;i<13;i++)box(cx-4.8+i*.8,3.55,-3.5,.075,.15,8.93,trim);
      for(const side of [-1,1]){
        box(cx+side*3.65,3.32,-3.5,.065,.07,8.6,ink);
        for(let i=0;i<6;i++)box(cx+side*3.65,3.2,-7+i*1.4,.14,.21,.14,ink);
      }
    }
  }
  // Brush practice in the second school's classroom. The same drawn strokes
  // appear on the teacher's strip and the first row of the practice sheets.
  function brushGrid(c,x,y,size,index){
    c.save();c.translate(x,y);c.scale(size/100,size/100);
    c.strokeStyle='#be7762';c.lineWidth=1.6;c.strokeRect(0,0,100,100);
    c.setLineDash([5,4]);c.lineWidth=.8;c.beginPath();
    for(const [a,b] of [[0,0],[50,0],[0,50],[0,100]]){
      c.moveTo(a,b);c.lineTo(100-a,100-b);
    }
    c.stroke();
    if(index>=0){
      const strokes=[
        [[33,21],[75,38,67,70],[55,86,48,65],[46,45,33,21]],
        [[12,48],[61,44,73,37],[90,42],[91,51],[31,55,21,61]],
        [[39,12],[59,18],[53,38,55,72],[49,91],[43,76],[46,26,39,12]],
        [[56,14],[71,22],[67,71],[54,88],[29,59],[52,68],[58,60,56,14]],
        [[12,61],[27,60],[84,32],[26,77]],
        [[66,13],[82,23],[62,71,12,89],[48,61,66,13]],
        [[60,22],[78,35],[46,60,20,64],[52,42,60,22]],
        [[13,15],[50,58,92,72],[68,81],[44,68,13,15]]
      ];
      c.beginPath();c.moveTo(...strokes[index][0]);
      for(const q of strokes[index].slice(1))q.length===2?c.lineTo(...q):c.quadraticCurveTo(...q);
      c.fillStyle='#1c2222';c.fill();
    }
    c.restore();
  }
  function writingSets(cx,desks){
    const strip=panel(cx,2.04,-7.87,5.02,.78,(c,w,h)=>{
      c.fillStyle='#f8ecd0';c.fillRect(0,0,w,h);
      for(let i=0;i<8;i++)brushGrid(c,12+94*i,(h-86)/2,86,i);
    });
    strip.name='八法笔势示范';
    panel(cx,2.78,-7.87,2.06,.4,trim,'永 字 八 法');
    const canvas=document.createElement('canvas');canvas.width=960;canvas.height=480;
    const c=canvas.getContext('2d');
    c.fillStyle='#fff5dc';c.fillRect(0,0,960,480);
    for(let j=0;j<4;j++)for(let i=0;i<8;i++)
      brushGrid(c,40+i*110,20+j*110,110,j===0?i:-1);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const pages=new T.InstancedMesh(new T.PlaneGeometry(1.22,.61),
      new T.MeshBasicMaterial({map,toneMapped:false}),desks.length);
    pages.name='书法米字格';scene.add(pages);
    brushLesson(...desks[2]);
    const round=[],tips=[],dark='#241917',bamboo='#ba7841',stone='#434a4c';
    desks.forEach(([x,z],i)=>{
      // Felt, paperweights, seal and cinnabar saucer.
      box(x,.8,z,1.49,.012,.77,'#414947');
      pages.setMatrixAt(i,new T.Matrix4().makeRotationX(-Math.PI/2).setPosition(x,.809,z));
      for(const a of [-1,1]){
        box(x+a*.589,.821,z,.029,.022,.56,dark);
        for(const k of [-1,1])box(x+a*.589,.822,z+k*.227,.031,.024,.017,brass);
      }
      box(x-.94,.843,z+.21,.072,.097,.072,'#92412c');
      box(x-.94,.897,z+.21,.046,.016,.046,'#b8774f');
      round.push([x-1.105,.808,z+.206,.085,.03,plaster],[x-1.105,.826,z+.206,.071,.009,'#aa3728']);
      // A low inkstone and its raised rim, with a dark ink pool.
      for(const [r,y,h,tint] of [[.163,.813,.04,stone],[.15,.836,.008,'#697173'],[.132,.841,.008,'#141d20']])
        round.push([x+1.01,y,z+.084,r,h,tint]);
      box(x+1.088,.869,z-.198,.064,.048,.226,ink);
      for(const a of [-1,1])box(x+1.088,.894,z-.198+a*.061,.055,.004,.007,brass);
      // Hanging bamboo brushes with ferrules and pointed bristles.
      const u=x-1.041,v=z-.195;
      for(const a of [-1,1]){
        box(u+a*.23,.813,v,.064,.04,.175,dark);
        box(u+a*.23,1.01,v,.033,.392,.038,dark);
      }
      box(u,1.207,v,.569,.036,.046,dark);
      for(let j=0;j<4;j++){
        const bx=u+(j-1.5)*.107,bz=v+.048,length=.202+.014*((j+i)%4);
        box(bx,1.207,v+.04,.013,.012,.066,brass);
        round.push([bx,1.18,bz,.006,.055,ink],[bx,1.155-length/2,bz,.013,length,j%2?bamboo:'#743b22'],
          [bx,1.155-length,bz,.016,.033,ink],[bx,1.178-length,bz,.014,.009,brass]);
        tips.push([bx,1.106-length,bz,.017,.066,j===i%4?'#202226':'#e8d9b7']);
      }
    });
    for(const [parts,taper,title] of [[round,1,'文房用具'],[tips,0,'毛笔笔锋']]){
      const mesh=new T.InstancedMesh(new T.CylinderGeometry(1,taper,1,16),
        new T.MeshStandardMaterial({roughness:.57}),parts.length);
      const matrix=new T.Matrix4(),color=new T.Color();
      parts.forEach(([x,y,z,r,h,tint],i)=>{
        mesh.setMatrixAt(i,matrix.makeScale(r,h,r).setPosition(x,y,z));
        mesh.setColorAt(i,color.set(tint));
      });
      mesh.name=title;scene.add(mesh);
    }
  }
  // One shared screen for the demonstration graphic, one draw call for
  // all monitors. The abstract chart is original classroom content.
  function monitorScreens(positions){
    const canvas=document.createElement('canvas');canvas.width=384;canvas.height=216;
    const c=canvas.getContext('2d');
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const values=[15,25,10,30,20],colors=['#2b807f','#d59145','#4f7dab','#b84839','#829849'];
    const lens=artLens('数据图表特写');
    function redraw(mode){
      c.fillStyle='#16314a';c.fillRect(0,0,384,216);
      c.fillStyle='#396080';c.fillRect(0,0,384,22);c.fillRect(0,22,66,194);
      for(let i=0;i<3;i++){
        c.fillStyle=i===mode?'#f6bb63':'#64859d';c.fillRect(8,35+i*26,49,15);
      }
      c.fillStyle='#f0efde';c.fillRect(78,34,294,170);
      c.fillStyle='#246062';c.fillRect(92,48,96,7);
      c.textAlign='center';c.font='bold 13px sans-serif';
      let theta=-Math.PI/2;
      if(mode!==2){
        c.fillStyle='#d6d8ca';
        for(let i=0;i<4;i++)c.fillRect(95,91+30*i,254,1);
      }
      values.forEach((v,i)=>{
        const x=121+i*51,y=181-v*3.37;
        c.fillStyle=colors[i];
        if(mode===2){
          const end=theta+v*.02*Math.PI;
          c.beginPath();c.arc(171,130,62,theta,end);c.arc(171,130,29,end,theta,true);c.fill();
          theta=end;c.fillRect(267,67+25*i,14,14);
        }else if(mode===1){
          if(i){
            c.strokeStyle='#396080';c.lineWidth=3;c.beginPath();
            c.moveTo(x-51,181-values[i-1]*3.37);c.lineTo(x,y);c.stroke();
          }
          c.beginPath();c.arc(x,y,6,0,Math.PI*2);c.fill();
        }else c.fillRect(x-15,y,30,181-y);
        c.fillStyle='#16314a';
        c.fillText(v+'%',mode===2?312:x,mode===2?79+25*i:y-9);
      });
      map.needsUpdate=true;
    }
    redraw(0);
    let chart=-1;
    const [seat,desk]=positions[6];
    function reset(){if(chart>=0){chart=-1;redraw(0);}}
    interactions.set('计算机教室',{
      get label(){return chart<0?'看数据图表':['柱状图 1/3','折线图 2/3','环形图 3/3'][chart];},
      activate(){if(chart===2)reset();else redraw(++chart);},
      cancel:reset,
      get view(){if(chart>=0)return lens(seat,1.137,desk-.094,0,.064,.65,.729,.544);}
    });
    const screens=new T.InstancedMesh(new T.PlaneGeometry(.531,.30),
      new T.MeshBasicMaterial({map,toneMapped:false}),positions.length);
    const transform=new T.Matrix4();
    positions.forEach(([x,z],i)=>screens.setMatrixAt(i,transform.makeTranslation(x,1.16,z-.094)));
    screens.name='信息技术课 · 数据图表';scene.add(screens);
  }
  function computer(x,z){
    const graphite='#353b42';
    box(x,.804,z-.12,.24,.022,.136,graphite);
    box(x,.98,z-.12,.045,.354,.041,graphite);
    box(x,1.16,z-.12,.57,.35,.048,graphite);
    box(x+.25,.997,z-.094,.011,.006,.004,'#7cecc8');
    box(x-.046,.805,z+.146,.41,.022,.15,graphite);
    for(let r=0;r<4;r++)for(let k=0;k<12;k++)
      box(x-.225+.032*k,.82,z+.095+.029*r,.027,.008,.025,r===0?'#75838a':'#515961');
    box(x+.291,.798,z+.121,.18,.008,.216,'#36575f');
    box(x+.287,.821,z+.139,.064,.043,.104,graphite);
    box(x+.287,.845,z+.115,.009,.009,.023,'#919796');
    box(x+.359,.267,z-.028,.162,.418,.38,graphite);
    box(x+.36,.472,z,.21,.04,.44,ink);
    box(x+.36,.544,z,.045,.134,.045,ink);
    for(let j=0;j<8;j++)box(x+.36,.128+j*.021,z+.164,.125,.008,.007,'#222732');
    box(x+.393,.417,z+.164,.012,.012,.005,'#7cecc8');
  }
  function studyBays(){
    for(const side of [-1,1]){
      const center=side*6.7;
      panel(center,2.38,1.115,2.83,.40,trim,'个性化学习长廊');
      table(center,1.56,3.1,.78,'#c8a77a');
      for(let j=0;j<=3;j++){
        const x=center+(j-1.5)*1.02;
        box(x,1.052,1.549,.038,.522,.724,dado);
        box(x,1.321,1.549,.047,.025,.734,trim);
      }
      for(let i=-1;i<=1;i++){
        const x=center+i*1.02;
        chair(x,2.195);
        box(x,1.63,1.148,.96,.78,.052,'#af916d');
        for(let j=0;j<3;j++){
          const u=x+(j-1)*.283;
          box(u,1.62+j*.04,1.18,.236,.322,.008,j===1?'#f1d797':'#f4f1df');
          box(u,1.762+j*.04,1.193,.022,.022,.018,trim);
          for(let n=0;n<5;n++)box(u,1.71+j*.04-n*.042,1.187,.157,.006,.003,'#8a8d82');
        }
        box(x,1.99,1.274,.86,.033,.26,trim);
        box(x,1.966,1.327,.66,.017,.087,'#ffefb8');
        for(const a of [-1,1])box(x+a*.12,.803,1.68,.233,.02,.319,plaster);
        box(x+.313,.808,1.68,.015,.022,.18,ink);
        for(let n=0;n<3+i;n++)box(x-.34,.817+n*.045,1.415,.202,.042,.285,[trim,brass,ink,dado][n]);
      }
    }
  }
  const interactions=new Map();
  // Keep the player's physical eye in the aisle. Only the inspection lens
  // moves, so returning to the walk never places the player inside a desk.
  function artLens(title){
    const lens=new T.PerspectiveCamera(45,1,.018,28);
    lens.name=title;
    return (x,y,z,dx,dy,dz,w,h)=>{
      const aspect=camera.aspect,distance=Math.hypot(dx,dy,dz);
      const fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(w/aspect,h)/(2*distance)));
      if(lens.aspect!==aspect||lens.fov!==fov){
        lens.aspect=aspect;lens.fov=fov;lens.updateProjectionMatrix();
      }
      if(dy>dz)lens.up.set(0,0,-1);
      lens.position.set(x+dx,y+dy,z+dz);lens.lookAt(x,y,z);
      return lens;
    };
  }
  function studyCollection(room,works,flat){
    const lens=artLens(flat?'漆盘特写':'展画特写');
    let index=-1,elapsed=0;
    const reset=()=>{index=-1;elapsed=0;};
    interactions.set(room,{
      get label(){
        if(index<0)return flat?'赏漆盘':'看展画';
        return works[index].name+' '+(index+1)+'/'+works.length+(index===works.length-1?' · 收起':' ›');
      },
      activate(){index++;elapsed=0;if(index===works.length)reset();},
      cancel:reset,
      get view(){
        if(index<0)return;
        const {x,y,z}=works[index];
        if(!flat)return lens(x,y,z,0,0,1.86,1.58,2.61);
        const angle=.19*Math.sin(elapsed*1.03);
        return lens(x,y,z,.93*Math.sin(angle),.93*Math.cos(angle),.32,.98,.97);
      },
      update(dt){elapsed+=dt;}
    });
  }
  function brushLesson(x,z){
    // One narrow, mutable overlay on the practice row. The six paper sheets
    // keep their shared static texture. Points are measured in one grid cell.
    const tracks=[
      [[33,21,1],[54,44,10],[58,69,4]],
      [[14,50,5],[38,50,4],[76,43,7],[88,48,4]],
      [[43,15,3],[51,23,7],[49,72,5],[49,89,1]],
      [[59,17,5],[64,24,6],[63,65,6],[55,78,6],[31,60,1]],
      [[15,64,4],[24,68,7],[83,33,1]],
      [[69,17,7],[64,37,8],[49,61,6],[15,88,1]],
      [[64,25,7],[58,41,5],[21,64,1]],
      [[14,16,1],[46,55,5],[68,73,9],[90,72,1]]
    ];
    const inkCanvas=document.createElement('canvas');
    inkCanvas.width=1024;inkCanvas.height=128;
    const c=inkCanvas.getContext('2d');c.scale(1.28,1.28);
    const inkMap=new T.CanvasTexture(inkCanvas);inkMap.colorSpace=T.SRGBColorSpace;
    const size=110*1.22/960,center=z-size*.5;
    const row=new T.Mesh(new T.PlaneGeometry(size*8,size),new T.MeshBasicMaterial({map:inkMap,toneMapped:false}));
    row.name='八法临写';row.rotation.x=-Math.PI/2;
    row.position.set(x,.811,center);row.visible=false;scene.add(row);
    const brush=new T.Group();brush.name='示范毛笔';brush.visible=false;scene.add(brush);
    function section(base,h,bottom,top,color){
      const part=new T.Mesh(new T.CylinderGeometry(top,bottom,h,16),new T.MeshStandardMaterial({color}));
      part.position.y=base+h*.5;brush.add(part);
    }
    section(0,.048,.001,.012,'#161616');section(.048,.022,.012,.011,ink);
    section(.07,.23,.009,.009,'#b47a41');section(.30,.019,.01,.009,brass);
    section(.319,.038,.009,.008,ink);
    brush.rotation.set(-.27,0,-.39);
    let active=false,time=0;
    const lens=artLens('八法特写');
    function trace(i,t){
      const path=tracks[i],u=t*(path.length-1),k=Math.min(Math.floor(u),path.length-2);
      return path[k].map((v,j)=>v+(path[k+1][j]-v)*(u-k));
    }
    function advance(){
      const i=Math.min(7,Math.floor(time)),t=time-i,f=Math.min(1,t/.76);
      const [a,b]=trace(i,f);
      const [nextX,nextY]=trace((i+1)%8,0);
      const lift=Math.max(0,(t-.76)/.24);
      const penX=i*100+a+(i===7?0:(100+nextX-a)*lift);
      const penY=b+(i===7?0:(nextY-b)*lift);
      brush.position.set(x+size*(penX/100-4),.812+.055*Math.sin(lift*Math.PI),center+size*(penY/100-.5));
      brush.visible=time<8;
      c.fillStyle='#fff5dc';c.fillRect(0,0,800,100);
      for(let j=0;j<8;j++){
        brushGrid(c,100*j,0,100,-1);
        if(j>i)continue;
        const steps=j<i?48:Math.floor(48*f);
        c.fillStyle='#192023';
        for(let m=0;m<=steps;m++){
          const [px,py,r]=trace(j,m/48);
          c.beginPath();c.arc(100*j+px,py,r,0,2*Math.PI);c.fill();
        }
      }
      inkMap.needsUpdate=true;
    }
    function reset(){active=row.visible=brush.visible=false;time=0;}
    interactions.set('书法教室',{
      get label(){return !active?'八法示范':time===8?'完成 · 收起':'临写 '+(Math.floor(time)+1)+'/8 · 收起';},
      activate(){if(active)reset();else{active=row.visible=true;advance();}},
      get view(){if(active)return lens(x,.81,z,0,1.08,.47,1.53,1.01);},
      cancel:reset,
      update(dt){if(active&&time<8){time=Math.min(8,time+dt/.82);advance();}}
    });
  }
  function lesson(room,title,subject,kind,x,y,z,w,h){
    const board=panel(x,y,z,w,h,artwork(kind));
    board.name=title;
    const texture=board.material.map,canvas=texture.image;
    let page=0;
    interactions.set(room,{
      get label(){return subject+' '+(page+1)+'/3';},
      activate(){
        page=(page+1)%3;
        artwork(kind,page)(canvas.getContext('2d'),768,768*h/w);
        texture.needsUpdate=true;
      }
    });
  }
  // A study table with interpretive covers for two titles mentioned in
  // alumni donation reports. The brass paperweight is a separate study.
  function archiveDesk(){
    const exhibits=[];
    const lens=artLens('藏书特写');
    for(const side of [-1,1]){
      const x=side*2.45,z=-1.95;
      const title=side<0?'太岳革命根据地教育简史':'中国著名中学';
      const indigo=side<0?'#253650':'#773729';
      box(x,.807,z,.914,.024,.675,'#334842');
      box(x,.836,z,.379,.032,.526,indigo);
      box(x,.856,z,.368,.017,.512,plaster);
      const cover=panel(x,.866,z,.379,.526,(c,w,h)=>{
        c.fillStyle=indigo;c.fillRect(0,0,w,h);
        c.strokeStyle='#ddb678';c.lineWidth=5;c.strokeRect(28,28,w-56,h-56);
        c.fillStyle='#edce92';c.beginPath();c.arc(511,379,112,0,Math.PI*2);c.fill();
        for(let i=0;i<5;i++){
          c.beginPath();c.moveTo(37,h-38);
          for(let u=37;u<=731;u+=2){
            const ridge=518+i*88+72*Math.sin(.009*u+i)+14*Math.cos(.025*u-i)+6*Math.sin(u*.31);
            c.lineTo(u,ridge);
          }
          c.lineTo(731,h-38);c.fillStyle=['#c48258','#dba86d','#67918c','#385968','#203342'][i];c.fill();
        }
        if(side>0){
          c.fillStyle='#f1d3a0';c.fillRect(224,492,318,160);
          c.fillStyle='#1a3440';c.fillRect(197,476,375,31);
          for(let j=0;j<5;j++)c.fillRect(241+j*61,532,37,82);
          c.beginPath();c.moveTo(174,469);c.lineTo(591,469);c.lineTo(507,403);c.lineTo(257,403);c.fill();
        }
        c.fillStyle='#fff1cb';c.textAlign='center';c.font='bold '+(side<0?52:76)+'px "Songti SC",serif';
        c.fillText(title,384,166);
      });
      cover.rotation.x=-Math.PI/2;cover.name='赠书主题封面';
      box(x-.179,.869,z,.006,.008,.504,brass);
      for(let i=0;i<5;i++)box(x-.182,.873,z-.216+i*.108,.026,.004,.006,plaster);
      box(x+.112,.85,z+.282,.027,.003,.082,'#a63328');
      exhibits.push({title,x,z});
    }
    const x=-2.45,z=-5;
    box(x,.809,z,.935,.026,.661,'#294641');
    const sheet=panel(x,.826,z,.817,.534,artwork('ink',3));
    sheet.name='镇尺画笺';sheet.rotation.x=-Math.PI/2;
    box(x,.848,z+.129,.673,.043,.107,'#b88249');
    for(const a of [-1,1]){
      box(x+a*.316,.853,z+.129,.021,.046,.114,brass);
      box(x,.871,z+.129+a*.043,.64,.003,.004,brass);
    }
    const engraving=panel(x,.872,z+.129,.604,.078,(c,w,h)=>{
      c.fillStyle='#4c2e26';c.fillRect(0,0,w,h);
      c.strokeStyle='#dfbd79';c.lineWidth=4;
      for(let i=0;i<9;i++){
        c.beginPath();c.arc(48+i*84,h/2,30,0,Math.PI*2);c.stroke();
        c.fillStyle=i%2?'#b6ddc1':'#edbd6f';
        for(let a=0;a<6;a++){
          const t=Math.PI*a/3;
          c.beginPath();c.ellipse(48+i*84+14*Math.cos(t),h/2+14*Math.sin(t),10,5,t,0,Math.PI*2);c.fill();
        }
      }
    });
    engraving.rotation.x=-Math.PI/2;engraving.name='镇尺嵌花';
    exhibits.push({title:'镇尺',x,z});
    let i=-1;
    interactions.set('藏书馆',{
      get label(){return i<0?'看校友捐赠主题展':exhibits[i].title+' '+(i+1)+'/3';},
      get view(){
        if(i<0)return;
        const {x,z}=exhibits[i];
        return lens(x,.86,z,0,.89,.21,i===2?.99:.63,.87);
      },
      activate(){i=i===2?-1:i+1;},cancel(){i=-1;}
    });
  }
  function jewelleryBox(x,z){
    // Two independent runners and a hinge with its axis at the back edge.
    const y=1.07,body='#611927',edge='#c68844',velvet='#274f53';
    const lens=artLens('首饰盒特写');
    box(x,y+.025,z,.632,.05,.375,body);
    box(x,y+.135,z-.168,.614,.205,.031,body);
    for(const a of [-1,1])box(x+a*.298,y+.147,z,.025,.214,.36,body);
    for(const h of [.051,.15,.249])box(x,y+h,z,.614,.011,.363,edge);
    box(x,y+.257,z,.565,.007,.311,velvet);
    for(const a of [-1,1])box(x+a*.121,y+.27,z,.01,.029,.313,edge);
    for(const side of [-1,1]){
      box(x+side*.294,y+.278,z,.028,.048,.356,body);
      box(x,y+.278,z+side*.169,.565,.048,.019,body);
    }
    const hinge=new T.Group();
    hinge.name='首饰盒铰盖';hinge.position.set(x,y+.302,z-.186);scene.add(hinge);
    const cube=new T.BoxGeometry(),materials=new Map();
    function piece(parent,u,v,w,a,b,d,color){
      if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.34}));
      const mesh=new T.Mesh(cube,materials.get(color));mesh.scale.set(a,b,d);mesh.position.set(u,v,w);
      parent.add(mesh);
    }
    piece(hinge,0,.033,.186,.646,.052,.38,body);
    piece(hinge,0,.007,.186,.645,.008,.38,edge);
    const lid=panel(0,0,0,.612,.35,artwork('lacquer',2));
    lid.name='描金漆盒盖';lid.position.set(0,.061,.186);lid.rotation.x=-Math.PI/2;hinge.add(lid);
    const inner=panel(0,0,0,.575,.322,artwork('lacquer',3));
    inner.name='盒内山水';inner.position.set(0,.001,.186);inner.rotation.x=Math.PI/2;hinge.add(inner);
    const trays=[];
    for(let i=0;i<2;i++){
      const tray=new T.Group();trays.push(tray);tray.name='首饰盒抽屉';
      tray.position.set(x,y+.057+.099*i,z);scene.add(tray);
      piece(tray,0,.009,0,.554,.017,.31,velvet);
      for(const side of [-1,1])piece(tray,side*.269,.04,0,.013,.065,.306,body);
      piece(tray,0,.04,-.148,.53,.062,.015,body);
      piece(tray,0,.043,.163,.557,.082,.024,body);
      for(const side of [-1,1])piece(tray,0,.043+side*.031,.177,.524,.004,.004,edge);
      piece(tray,0,.046,.183,.076,.03,.016,brass);
      piece(tray,0,.047,.197,.026,.017,.016,edge);
    }
    const beadGeo=new T.SphereGeometry(1,14,9);
    function beads(parent,count,px,py,pz,radius,stretch,scale){
      const jewels=new T.InstancedMesh(beadGeo,new T.MeshStandardMaterial({roughness:.24}),count);
      const matrix=new T.Matrix4().makeScale(scale,scale*.78,scale),color=new T.Color();
      for(let i=0;i<count;i++){
        const t=i*2*Math.PI/count;
        jewels.setMatrixAt(i,matrix.setPosition(px+radius*Math.cos(t),py,pz+stretch*radius*Math.sin(t)));
        jewels.setColorAt(i,color.set(i%4?'#c6ebd7':brass));
      }
      jewels.name='珠串';parent.add(jewels);
    }
    beads(scene,24,x,y+.28,z,.084,1,.011);
    beads(trays[0],32,0,.037,.027,.159,.47,.014);
    for(const a of [-1,1])beads(trays[1],14,a*.129,.039,.042,.061,1,.014);
    let stage=0,progress=0;
    function pose(){
      const ease=t=>{t=T.MathUtils.clamp(t,0,1);return t*t*(3-2*t);};
      hinge.rotation.x=progress<=1?0:-1.86*ease(progress-1);
      trays[0].position.z=z+.245*ease(progress-2);
      trays[1].position.z=z+.18*ease(progress-3);
    }
    function reset(){stage=progress=0;pose();}
    interactions.set('漆器展厅',{
      get label(){return ['赏首饰盒','翻开盒盖','拉开下屉','拉开上屉','收起首饰盒'][stage];},
      get view(){if(stage)return lens(x,y+.288,z+.05,.116,.638,.947,1.12,1.24);},
      activate(){if(stage===4)reset();else{stage++;if(stage===1)progress=1;}},
      update(dt){if(progress<stage){progress=Math.min(stage,progress+dt/.55);pose();}},
      cancel:reset
    });
  }
  function furnish(room,cx){
    const screens=[],desks=[],stations=[];
    sideDetails(room,cx);
    if(room==='藏书馆'){
      archiveDesk();
      for(let i=-2;i<=2;i++)bookcase(cx+i*1.73,-7.57);
      for(const a of [-1,1])for(const z of [-5,-1.95]){
        const x=cx+a*2.45;
        table(x,z,2.8,.98,'#986342');
        for(const side of [-1,1]){
          chair(x+side*.72,z+.83);
          box(x+side*.72,.813,z,.42,.04,.31,side===1?trim:'#43615a');
          const page=x+side*.72;
          box(page,.84,z,.39,.016,.29,plaster);
          box(page,.85,z+.02,.012,.004,.34,'#a74131');
          for(const half of [-1,1])for(let row=0;row<5;row++){
            box(page+half*.097,.85,z-.092+row*.042,row===4?.087:.135,.003,.006,'#85684f');
          }
        }
      }
      return;
    }
    if(room==='校史展厅'){
      spaceExhibit(cx+3.92,-3.51);
      lesson(room,'百年校史年表','校史','history',cx,2.43,-7.87,6.25,.91);
      for(let i=-1;i<=1;i++){
        const x=cx+i*2.82;
        panel(x,1.45,-7.87,2.45,.67,'#f4e7cd',['1924　励志中学','文庙办学岁月','2024　励志园'][i+1],trim);
        box(x,.58,-6.95,2.39,1.16,.8,trim,true);
        for(let j=0;j<6;j++)box(x-.84+j*.33,1.19,-6.95,.302,.052,.46,j%2?oak:plaster);
      }
      // A scale model evoking the former temple campus.
      box(cx,.47,-3.65,3.4,.94,2.08,trim,true);
      box(cx,.96,-3.65,3.48,.06,2.13,brass);
      for(let i=-1;i<=1;i++){
        const x=cx+i*1.04,z=-3.87+Math.abs(i)*.6;
        for(const a of [-1,1])for(let j=-2;j<=2;j++)box(x+j*.17,1.17,z+a*.25,.036,.39,.036,'#ac4633');
        for(let j=0;j<7;j++)box(x,1.37+j*.036,z,1.05-j*.05,.04,.94-j*.12,'#38433d');
        box(x,1.63,z,.89,.043,.06,brass);
      }
      return;
    }
    if(room==='艺术教育馆'||room==='漆器展厅'){
      const art=room==='艺术教育馆',works=[];
      panel(cx,art?3.23:2.98,-7.87,5.48,.57,trim,art?'何庆文艺术教育馆':'推光漆器　·　作品展');
      if(!art)foldingScreen(cx);
      for(let j=-2;j<=2;j++){
        if(!art&&Math.abs(j)<2)continue;
        const x=cx+j*1.65;
        box(x,1.58,-7.8,1.39,2,.16,trim);
        if(art){
          box(x,1.58,-7.709,1.29,1.9,.028,'#f3e7ce');
          for(const a of [-1,1]){
            box(x+a*.609,1.58,-7.687,.012,1.76,.012,brass);
            box(x,1.58+a*.88,-7.687,1.23,.012,.012,brass);
          }
          const study=panel(x,1.58,-7.681,1.19,1.71,galleryStudy(j+2));
          study.name='艺术教育馆图案';
          study.userData.motif=['梅枝','松鹤','古城雪景','水乡','荷塘拱桥'][j+2];
          works.push({x,y:1.58,z:-7.681,name:study.userData.motif});
        }else panel(x,1.58,-7.708,1.27,1.83,artwork('lacquer',j+2));
      }
      if(art)studyCollection(room,works,false);
      for(const side of [-1,1])for(let i=0;i<3;i++){
        const z=-5.9+2.35*i,x=cx+side*2.4;
        if(art){
          box(x,.255,z,1.33,.45,.61,'#54372b',true);
          box(x,.493,z,1.49,.082,.71,oak);
        }else{
          box(x,.51,z,1.18,1.02,.86,trim,true);
          box(x,1.04,z,1.26,.058,.94,brass);
          if(i===2&&side<0)jewelleryBox(x,z);else lacquer(x,1.07,z);
          for(const a of [-1,1])for(const b of [-1,1])box(x+a*.56,1.625,z+b*.4,.02,1.11,.02,brass);
          box(x,2.19,z,1.19,.03,.86,ink);
        }
      }
      return;
    }
    const junior=room==='几何教室'||room==='地理教室';
    if(junior){
      const math=room==='几何教室';
      box(cx,1.91,-7.85,6.28,1.91,.12,'#adac99');
      lesson(room,math?'勾股定理黑板':'等高线黑板',math?'勾股定理':'读等高线',math?'geometry':'contours',cx,1.91,-7.78,6.12,1.73);
      box(cx,.96,-7.7,6.3,.05,.29,'#c2b99d');
      panel(cx,3.16,-7.87,4.1,.44,trim,stop.school+'　·　'+room);
      for(let i=0;i<6;i++)box(cx+1+i*.16,1.01,-7.63,.12,.03,.04,i%2?plaster:'#f7dd7c');
    }else if(room==='普通教室'){
      box(cx,1.81,-7.85,5.48,1.57,.12,'#939e9f');
      lesson(room,'三角函数黑板','函数图像','math',cx,1.81,-7.78,5.38,1.46);
      box(cx,1,-7.72,5.5,.047,.26,'#abacaa');
      panel(cx,2.98,-7.87,4.31,.46,'#af3524','平遥二中   ·   532 班');
      for(let i=0;i<7;i++)box(cx-1+i*.15,1.044,-7.68,.09,.028,.03,plaster);
    }else if(room==='文旅实训室'){
      box(cx,1.97,-7.68,4.79,2.45,.18,ink);
      lesson(room,'导游实训投影','课件','tour',cx,1.97,-7.57,4.6,2.28);
      box(cx,3.28,-3.5,.08,.62,.08,ink);
      box(cx,3,-3.5,.56,.18,.4,plaster);
      box(cx,2.98,-3.71,.16,.12,.07,ink);
    }else{
      if(room!=='书法教室'&&room!=='推光漆艺工坊')panel(cx,2.1,-7.87,4.69,.82,trim,room);
      for(const a of [-1,1])panel(cx+a*3.28,1.88,-7.87,1.16,1.92,artwork(room==='推光漆艺工坊'?'lacquer':'ink',a+1));
    }
    const ordinary=junior||room==='普通教室'||room==='计算机教室';
    table(cx,-6.55,1.92,.74,trim);
    box(cx,.39,-6.24,1.84,.72,.05,trim);
    box(cx,.7,-6.21,1.84,.026,.021,brass);
    for(const side of [-1,1])for(let row=0;row<3;row++){
      const z=-4.98+row*1.72;
      for(let j=0;j<(ordinary?3:1);j++){
        const x=cx+side*(ordinary?1.14+j*1.13:2.48);
        table(x,z,ordinary?.98:2.86,ordinary?.56:.94);
        chair(x,z+.64);
        if(room==='计算机教室'){
          computer(x,z);screens.push([x,z]);
        }else if(room==='书法教室'){
          desks.push([x,z]);
        }else if(room==='推光漆艺工坊'){
          stations.push([x,z]);
        }else{
          box(x,.801,z,.48,.014,.34,'#fff4d6');
          if(junior||room==='普通教室'){
            const n=1+(row*2+j+3*side+3)%5;
            for(let k=0;k<n;k++){
              box(x-.31,.818+k*.043,z-.05,.25,.04,.32,[ink,plaster,trim,oak][k%4]);
              box(x-.31,.82+k*.043,z-.045,.252,.026,.322,'#eee3c8');
            }
            box(x+.31,.818,z,.014,.023,.18,ink);
          }
        }
      }
    }
    if(screens.length)monitorScreens(screens);
    if(desks.length)writingSets(cx,desks);
    if(stations.length)lacquerPractice(cx,stations);
  }
  // 2023 welcome-day vignette based on the school's published registration
  // activities. Desk positions, colours and props are illustrative.
  const registration=stop.school==='平遥二中';
  if(registration){
    studyBays();
    for(const side of [-1,1]){
      const x=side*2.87,z=2.04;
      table(x,z,2.62,.76,'#87442f');
      box(x,.38,z+.33,2.56,.73,.068,'#993531');
      box(x,.096,z+.37,2.56,.045,.02,brass);
      panel(x,.458,z+.371,1.53,.314,'#922e29',side<0?'报到卡领取':'衔接教材领取','#f5dd9e');
      panel(x,2.06,1.114,2.63,.47,trim,side<0?'新生报到　·　一层大厅':'校园卡办理　·　532 班');
      if(side<0){
        for(let row=0;row<3;row++){
          const u=x-.82+row*.51;
          box(u,.821,z,.41,.053,.32,'#dcd9c6');
          for(let j=0;j<7;j++)box(u,.851,z-.105+j*.038,.343,.003,.004,'#7a96a0');
          box(u+.129,.856,z,.017,.013,.22,'#224660');
        }
        for(let j=0;j<4;j++){
          const u=x+.59+j*.117;
          box(u,1.01,z-.12,.112,.43,.32,j%2?'#2b6979':'#2f4e66');
          box(u,1.06,z+.045,.075,.21,.012,plaster);
          box(u,.872,z+.045,.041,.03,.012,ink);
        }
      }else{
        for(let col=0;col<5;col++)for(let j=0;j<3+(col*7)%6;j++){
          const u=x-.95+col*.47,v=z+Math.sin(col*7+j)*.018;
          box(u,.814+j*.049,v,.39,.044,.29,'#f0e3cc');
          box(u,.838+j*.049,v,.405,.006,.302,['#226875','#98543f','#8c9a69'][col%3]);
        }
      }
    }
  }
  stop.rooms.forEach((room,index)=>{
    const cx=(index-1)*10;
    const lamp=new T.SpotLight(0xfff1d0,night?16:10,7,1.28,.62,2);
    lamp.position.set(cx,3.45,-3.4);
    lamp.target.position.set(cx,0,-3.4);scene.add(lamp,lamp.target);
    for(const side of [-1,1]){
      wall(cx+side*3,1,4,.16);
      box(cx+side*1,1.23,1,.11,2.46,.26,trim,true);
      for(const z of [-6,-3,0,3]){
        const x=cx+side*2.42;
        box(x,3.55,z,1.58,.09,.34,'#b6b7ab');
        box(x,3.49,z,1.5,.05,.28,'#fffeee');
      }
      const x=cx+side*(index===1?3.1:2.52),span=index===1?3.18:4.14;
      panel(x,2.07,4.88,span,1.92,landscape,'',plaster,Math.PI);
      box(x,1.08,4.8,span+.1,.07,.35,plaster);
      for(let n=-2;n<=2;n++)box(x+n*span/4,2.07,4.83,.055,2,.06,'#635b50');
      box(x,2.51,4.82,span+.06,.044,.05,plaster);
    }
    box(cx,3.03,1,2,1.14,.16,plaster);
    box(cx,2.44,1,2.12,.11,.26,trim);
    panel(cx,2.79,1.1,2.35,.46,trim,registration&&index===1?'532 班':room);
    furnish(room,cx);
  });
  // Straight stair to an offset upper wing. Its tread profile and camera
  // interpolation share a run. No floor switch or second scene is needed.
  const rise=3.8,steps=22,going=.30,start=15.5,end=start+steps*going;
  function stairHeight(x){
    return rise*T.MathUtils.clamp((x-start)/(end-start),0,1);
  }
  // Art is set above the handrail, following the tread profile. The three
  // motifs are interpretive rather than replicas of school installations.
  function stairArt(){
    const space=stop.school==='平遥中学',sport=stop.upper==='图书阅览室';
    const run=end-start,angle=Math.atan2(rise,run);
    function stripe(h,w,color){
      const mesh=new T.Mesh(new T.BoxGeometry(Math.hypot(run,rise),w,.023),
        new T.MeshStandardMaterial({color}));
      mesh.rotation.z=angle;mesh.position.set((start+end)/2,rise/2+h,1.3);
      mesh.name='楼梯墙饰线';scene.add(mesh);
    }
    stripe(.29,.42,dado);stripe(.56,.066,trim);
    if(sport)for(let i=0;i<3;i++)stripe(.68+.076*i,.036,i===1?'#f4bc60':'#32787b');
    else stripe(.63,.012,brass);
    for(let i=1;i<steps;i+=4){
      const x=start+(i+.5)*going,y=rise*(i+1)/steps;
      box(x,y+.25,1.329,.205,.096,.044,ink);
      box(x,y+.25,1.354,.163,.041,.01,night?'#ffdf91':'#fff2ce');
    }
    // Blue enamel medallions and flat athletic prints share only the mount.
    function medallion(n){
      const draw=(c,w,h)=>{
        const gold='#f3c878',cream='#fff2d4',aqua='#77dbca';
        function disc(x,y,r,fill){
          c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
        }
        function line(points,stroke,width){
          c.strokeStyle=stroke;c.lineWidth=width;c.beginPath();
          points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
        }
        c.translate(w/2,h/2);
        disc(0,0,379,space?gold:'#164f54');
        disc(0,0,366,space?'#122f50':['#216c72','#994331','#275876'][n]);
        c.save();c.beginPath();c.arc(0,0,345,0,2*Math.PI);c.clip();
        if(space){
          for(let j=1;j<131;j++){
            const x=342*Math.sin(j*7.311+n*9),y=339*Math.sin(j*1.7754+n*5.3);
            disc(x,y,j%11===0?5:2,j%3?cream:aqua);
          }
          if(n===0){
            disc(0,36,211,'#75cad3');disc(-7,41,200,'#326799');
            for(const [x,y,w,h] of [[-52,-71,94,50],[-113,-45,57,47],[-40,7,43,75],[66,104,51,28],[116,-29,78,39]]){
              c.fillStyle='#71b59b';c.beginPath();c.ellipse(x,y,w,h,.49,0,2*Math.PI);c.fill();
            }
            c.strokeStyle=gold;c.lineWidth=8;c.beginPath();c.ellipse(0,10,313,64,-.57,0,Math.PI*2);c.stroke();
            disc(237,-165,19,cream);
          }else if(n===1){
            c.rotate(-.57);
            for(const side of [-1,1]){
              line([[0,0],[side*213,0]],cream,17);
              const x=side<0?-305:114;
              c.fillStyle='#4276a2';c.fillRect(x,-89,191,178);
              c.strokeStyle=aqua;c.lineWidth=4;c.strokeRect(x,-89,191,178);
              for(let i=1;i<4;i++)line([[x+i*48,-89],[x+i*48,89]],aqua,3);
              line([[x,0],[x+191,0]],aqua,3);
            }
            c.fillStyle=cream;c.fillRect(-68,-135,136,256);
            c.fillStyle=gold;c.fillRect(-59,-195,118,75);
            c.fillStyle='#4276a2';c.fillRect(-48,121,96,58);
            disc(0,-54,39,'#204059');disc(0,-54,25,aqua);
            line([[-49,32],[49,32]],'#4276a2',18);
          }else{
            disc(0,3,204,cream);disc(-72,-38,180,'#122f50');
            for(const [x,y,r] of [[158,5,27],[108,107,13],[51,148,26],[130,69,17]])disc(x,y,r,'#d4bb86');
            const points=[[-187,73],[-95,36],[-33,-54],[-20,-158],[50,-177],[65,-86],[-33,-54]];
            line(points,aqua,5);for(const [x,y] of points)disc(x,y,10,gold);
          }
        }else{
          c.lineCap='round';c.lineJoin='round';
          for(let j=0;j<3;j++)line([[-351,211+38*j],[351,96+38*j]],'#ffd18888',13);
          if(n===0){
            disc(109,-215,45,gold);
            line([[-212,133],[-74,90],[-30,0],[82,-129]],cream,52);
            line([[-34,-4],[108,11],[63,169]],cream,43);
            line([[-141,-86],[-54,-143],[79,-125],[144,-25],[239,-95]],cream,32);
            line([[-265,-18],[-161,-37]],aqua,16);line([[-291,34],[-206,19]],aqua,12);
          }else if(n===1){
            disc(0,0,228,cream);disc(0,0,211,'#e59341');c.rotate(-.48);
            line([[-210,0],[210,0]],cream,15);line([[0,-210],[0,210]],cream,15);
            for(const side of [-1,1]){
              c.strokeStyle=cream;c.lineWidth=15;c.beginPath();c.moveTo(149*side,-148);
              c.quadraticCurveTo(10*side,0,149*side,148);c.stroke();
            }
          }else{
            for(const a of [-1,1]){
              line([[a*187,-290],[a*56,-52]],cream,83);
              line([[a*187,-290],[a*56,-52]],'#e47a47',45);
            }
            disc(0,58,164,gold);disc(0,58,141,'#c2863f');disc(0,58,130,gold);
            c.beginPath();for(let i=0;i<10;i++){
              const a=i*Math.PI/5,r=i%2?46:102;
              c.lineTo(Math.sin(a)*r,58-Math.cos(a)*r);
            }
            c.fillStyle=cream;c.fill();
          }
        }
        c.restore();
      };
      draw.staticMotif='stairs'+n;return draw;
    }
    const studs=space?new T.InstancedMesh(new T.SphereGeometry(.036,10,7),
      new T.MeshStandardMaterial({color:brass}),18):null;
    if(studs){studs.name='星轨铜钉';scene.add(studs);}
    for(let n=0;n<3;n++){
      const x=16.41+n*2.17,y=stairHeight(x)+2.04;
      if(!space&&!sport){lacquerFan(x,y,n);continue;}
      const plate=panel(x,y,1.375,1.56,1.56,medallion(n));
      plate.material.alphaTest=.47;
      plate.name=space?'星空圆饰':'体育圆饰';
      const rim=new T.Mesh(new T.CylinderGeometry(.782,.775,.08,64),new T.MeshStandardMaterial({color:space?brass:trim}));
      rim.rotation.x=Math.PI/2;rim.position.set(x,y,1.333);scene.add(rim);
      if(space){
        const orbit=new T.Mesh(new T.TorusGeometry(.853,.014,6,64),new T.MeshStandardMaterial({color:brass}));
        orbit.position.set(x,y,1.326);scene.add(orbit);
        for(let k=0;k<6;k++){
          const a=n*.83+k*1.047;
          studs.setMatrixAt(n*6+k,new T.Matrix4().makeTranslation(x+.853*Math.cos(a),y+.853*Math.sin(a),1.33));
        }
      }
    }
  }
  function lacquerFan(x,y,n){
    const colors=[['#741b19','#bd3c26','#de9754'],['#132f3b','#197674','#86b09b'],['#231831','#714048','#be6350']][n];
    const design=(c,w,h)=>{
      c.fillStyle=colors[0];c.fillRect(0,0,w,h);
      for(let j=0;j<19;j++){
        c.beginPath();c.moveTo(0,h);
        for(let u=0;u<=w;u+=2){
          const a=u/74+j*.31;
          c.lineTo(u,19+j*19+46*Math.sin(a)+17*Math.sin(a*2+j*.22)+8*Math.cos(5*a));
        }
        c.lineTo(w,h);c.fillStyle=j%5===3?'#f9ce7c':colors[j%3];c.fill();
      }
      c.fillStyle='#edc779';c.fillRect(0,0,w,12);c.fillRect(0,h-15,w,15);
    };
    const vertices=[],uv=[],index=[],folds=32;
    const ribs=new T.InstancedMesh(new T.BoxGeometry(.022,.62,.021),new T.MeshStandardMaterial({color:'#8b5b2f'}),17);
    const pivot=y-.636,mat=new T.Matrix4();
    for(let j=0;j<=folds;j++){
      const a=-1.107+j*2.214/folds,dx=Math.sin(a),dy=Math.cos(a);
      for(const r of [.524,1.076])vertices.push(r*dx,r*dy,j%2?.041:0);
      uv.push(j/folds,0,j/folds,1);
      const i=j*2;if(j)index.push(i-2,i,i-1,i-1,i,i+1);
      if(!(j%2))ribs.setMatrixAt(j/2,mat.makeRotationZ(-a).setPosition(x+dx*.272,pivot+dy*.272,1.355));
    }
    ribs.name='漆扇扇骨';scene.add(ribs);
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(index);
    geometry.computeVertexNormals();
    const fan=new T.Mesh(geometry,new T.MeshStandardMaterial({
      map:panelTexture(2,1,design),roughness:.39,flatShading:true
    }));
    fan.name='飘漆扇面';fan.position.set(x,pivot,1.37);scene.add(fan);
    const pin=new T.Mesh(new T.CylinderGeometry(.062,.062,.05,24),new T.MeshStandardMaterial({color:brass}));
    pin.rotation.x=Math.PI/2;pin.position.set(x,pivot,1.394);scene.add(pin);
    for(let i=0;i<7;i++)box(x+.013*(i-3),pivot-.222,1.373,.01,.208,.012,colors[1]);
    box(x,pivot-.106,1.377,.084,.035,.035,brass);
  }
  function addStairs(){
    box(15.25,-.08,3.1,.5,.16,3.8,'#cac1ab');
    // Close the tall stairwell above the lower corridor when looking back.
    box(15,5.54,3.1,.14,3.88,3.8,plaster);
    stairArt();
    for(let i=0;i<steps;i++){
      const x=start+(i+.5)*going,y=rise*(i+1)/steps;
      box(x,y/2,3.1,going,y,3.8,'#aaa594');
      box(x,y-.025,3.1,going+.01,.05,3.8,'#e1dccc');
      box(x-going/2+.03,y+.002,3.1,.037,.006,3.78,trim);
    }
    box((25+end)/2,rise-.09,3.1,25-end,.18,3.8,'#cec9bb');
    box(20,3.69,5,10,7.74,.16,plaster,true);
    box(18.65,3.69,1.2,7.3,7.74,.16,plaster,true);
    box(24.8,5.6,1.2,.4,3.6,.16,plaster,true);
    box(23.45,6.86,1.2,2.3,1.08,.16,plaster);

    box(20,7.48,3.1,10,.16,3.8,plaster);
    for(const z of [1.42,4.78]){
      for(let i=0;i<=steps;i+=2){
        const x=start+i*going;
        box(x,stairHeight(x)+.49,z,.044,.95,.044,'#58584e');
      }
      const rail=new T.Mesh(new T.CylinderGeometry(.042,.042,Math.hypot(end-start,rise),12),
        new T.MeshStandardMaterial({color:trim}));
      rail.rotation.z=-Math.atan2(end-start,rise);
      rail.position.set((end+start)/2,rise/2+.96,z);
      rail.name='楼梯扶手';scene.add(rail);
      block((end+start)/2,z,end-start,.1);
    }
    for(const x of [16.8,19.9,23.4]){
      const y=stairHeight(x)+2.06;
      panel(x,y,4.886,2.15,1.64,landscape,'',plaster,Math.PI);
      for(const a of [-1,0,1])box(x+a*1.08,y,4.83,.05,1.66,.055,trim);
      box(x,y-.84,4.78,2.3,.07,.26,plaster);
    }
    panel(13.03,2.05,1.125,3.06,.54,trim,'二层　'+stop.upper+' →');
    panel(23.45,6.71,1.31,2.16,.43,trim,stop.upper);
    panel(25.92,6.63,1.33,2.04,.44,trim,stop.annex+' →');
    panel(23.45,6.71,1.072,2.18,.46,trim,'← 连廊　下楼 →',plaster,Math.PI);
    panel(21.68,6.295,1.31,.94,.475,trim,'2 F  →');
    for(const x of [16.9,20.6,23.5])box(x,7.32,3.1,1.21,.11,.28,'#fff4d8');
  }
  function upperFloor(offset=0){
    const canvas=document.createElement('canvas');
    canvas.width=1000;canvas.height=920;
    const c=canvas.getContext('2d'),library=stop.upper==='图书阅览室',academy=stop.upper==='超山书院';
    c.scale(100,100);c.translate(-15,8);
    c.fillStyle=library?'#98958b':'#67442e';c.fillRect(15,-8,10,9.2);
    const course=library?.8:academy?.29:.18,length=library?.8:academy?1.8:2.2;
    for(let row=0;row*course<9.2;row++){
      const z=-8+row*course;
      for(let col=-1;col*length<10;col++){
        const x=15+col*length+(library?0:row%3*length/3);
        const seed=Math.abs(31*row+53*col)%13;
        c.fillStyle=library?'hsl(43 18% '+(73+seed*.36)+'%)':
          'hsl('+(academy?25:32)+' 40% '+((academy?41:59)+seed*.65)+'%)';
        c.fillRect(x+.005,z+.005,length-.01,course-.01);
        if(!library){
          c.fillStyle='rgba(77,45,16,.13)';
          for(let m=0;m<8;m++){
            const start=x+.06+((seed+m)*13%17)*.042;
            c.fillRect(start,z+course*(m+1)/9,.35+(m*seed%9)*.066,.008);
          }
        }
      }
    }
    if(directSun){
      const glow=c.createLinearGradient(19,0,25,0);
      glow.addColorStop(0,'rgba(255,246,197,0)');
      glow.addColorStop(.63,'rgba(255,249,214,.52)');
      glow.addColorStop(1,'rgba(255,254,234,.08)');
      c.fillStyle=glow;
      for(let i=0;i<4;i++)for(let j=0;j<2;j++){
        const z=-7.43+2.02*i+j*.9;
        c.beginPath();c.moveTo(24.48,z);c.lineTo(19.16,z+1.01);
        c.lineTo(19.16,z+1.82);c.lineTo(24.48,z+.81);c.closePath();c.fill();
      }
    }
    for(const [u,z,w,d] of obstacles){
      const x=u-offset;
      if(x<15||x>25||z>1.21)continue;
      for(let j=0;j<11;j++){
        const a=w-.23+j*.023,b=d-.23+j*.023;
        c.fillStyle='rgba(33,20,15,'+(.071-j*.005)+')';
        c.fillRect(x-a,z-b,2*a,2*b);
      }
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const floor=new T.Mesh(new T.PlaneGeometry(10,9.2),new T.MeshStandardMaterial({map,roughness:library?.62:.48}));
    floor.name=offset?'二层东厅地面':'二层地面';floor.rotation.x=-Math.PI/2;floor.position.set(20+offset,rise,-3.4);
    scene.add(floor);
  }
  function academyDetails(){
    // Small lacquered counting frames are a historical vignette, not an
    // assertion about the current school's inventory.
    const beads=[],wood='#482a20';
    const desks=[[16.9,3,4],[19.52,8,6],[22.14,24,-7]].map(([x,a,b],index)=>({
      x,a,b,index,expression:a+(b<0?' − ':' + ')+Math.abs(b)
    }));
    function drawProblem(d,answer=false){
      const c=d.slip.material.map.image.getContext('2d');
      c.fillStyle='#f5e2b9';c.fillRect(0,0,768,193);
      c.strokeStyle='#ae733c';c.lineWidth=4;c.strokeRect(9,9,750,174);
      c.fillStyle='#5a3724';c.font='600 104px Georgia, serif';c.textAlign='center';
      c.fillText(d.expression+'  =  '+(answer?d.a+d.b:'?'),384,132);
      d.slip.material.map.needsUpdate=true;
    }
    function walnut(c,w,h){
      const light=c.createLinearGradient(0,0,w,h);
      light.addColorStop(0,'#61311e');light.addColorStop(.56,'#995335');light.addColorStop(1,'#542b20');
      c.fillStyle=light;c.fillRect(0,0,w,h);
      for(let i=0;i<370;i++){
        c.strokeStyle=i%3?'#411e151c':'#ffba731c';c.lineWidth=.35+i%4*.23;
        const x=i*247%960-235,y=i*37%349;
        c.beginPath();c.moveTo(x,y);
        c.bezierCurveTo(x+65,y+3,x+186,y-3.7,x+270,y+Math.cos(i)*2);c.stroke();
      }
      for(let i=0;i<9;i++){
        c.fillStyle='#22120917';c.fillRect(240-i,102-i,288+2*i,162+2*i);
      }
      c.strokeStyle='#e7bb77';c.lineWidth=1.5;c.strokeRect(11,11,w-22,h-22);
      for(const side of [-1,1]){
        c.save();c.translate(w/2+side*214,h/2);c.scale(side,1);
        c.strokeStyle='#e7bb7799';c.lineWidth=2;
        for(let i=0;i<8;i++){
          c.rotate(Math.PI/4);c.beginPath();c.ellipse(20,0,22,9,0,0,2*Math.PI);c.stroke();
        }
        c.beginPath();c.arc(0,0,49,0,Math.PI*2);c.stroke();c.restore();
      }
    }
    walnut.staticMotif='walnut';
    for(const desk of desks){
      const {x}=desk;
      const z=-1.02;
      for(const sign of [-1,1]){
        box(x+sign*.317,.835,z,.029,.079,.36,wood);
        box(x,.835,z+sign*.168,.63,.079,.026,wood);
      }
      box(x,.825,z-.056,.62,.058,.016,wood);
      const surface=panel(x,.794,z,1.786,.806,walnut);
      surface.name='书案团花';surface.rotation.x=-Math.PI/2;
      desk.slip=panel(x,.796,z-.292,.596,.15,()=>{});
      desk.slip.rotation.x=-Math.PI/2;desk.slip.name='书院算题';
      drawProblem(desk);
      // The central inlay marks units. Further left is tens, then hundreds.
      box(x,.856,z-.056,.015,.004,.013,'#ffe6a6');
      for(const side of [-1,1])for(const end of [-1,1]){
        box(x+side*.311,.876,z+end*.154,.036,.003,.04,brass);
        box(x+side*.286,.876,z+end*.168,.023,.003,.014,brass);
        box(x+side*.312,.879,z+end*.156,.008,.003,.008,wood);
      }
      for(let rod=0;rod<13;rod++){
        const u=x+(rod-6)*.046;
        box(u,.834,z,.006,.008,.33,brass);
        for(let n=0;n<7;n++){
          const rest=n<2?-.14+n*.029:.028+(n-2)*.028;
          const engaged=n<2?-.078:-.034+(n-2)*.028;
          beads.push({u,rest:z+rest,travel:engaged-rest,rod,n});
        }
      }
      for(const v of [-3.23,-5.44]){
        box(x-.696,.879,v-.16,.124,.17,.124,wood);
        for(let k=0;k<3;k++){
          const u=x-.734+.038*k;
          box(u,1.016,v-.16,.015,.234+.025*k,.015,oak);
          box(u,1.149+.013*k,v-.16,.023,.043,.023,ink);
        }
        for(let k=0;k<4;k++)box(x+.72,.813+k*.023,v-.243,.225,.021,.152,k===3?'#314957':plaster);
      }
    }
    const frame=new T.InstancedMesh(new T.SphereGeometry(1,10,7),
      new T.MeshStandardMaterial({roughness:.32}),beads.length);
    frame.name='书院算盘珠';
    const m=new T.Matrix4().makeScale(.021,.021,.013);
    const beadColor=new T.Color('#271a12'),counted=new T.Color('#da7335'),tint=new T.Color();
    function engaged({rod,n},value){
      const digit=rod===6?value%10:rod===5?Math.floor(value/10):0;
      return Number(n===1?digit>=5:n>=2&&n-2<digit%5);
    }
    function setFrame(d,from,to,t){
      for(let i=d.index*91;i<(d.index+1)*91;i++){
        const b=beads[i],a=engaged(b,from),k=a+(engaged(b,to)-a)*t;
        frame.setMatrixAt(i,m.setPosition(b.u,rise+.834,b.rest+k*b.travel));
        frame.setColorAt(i,tint.copy(beadColor).lerp(counted,k));
      }
      frame.instanceMatrix.needsUpdate=frame.instanceColor.needsUpdate=true;
    }
    desks.forEach(d=>setFrame(d,0,0,0));
    scene.add(frame);
    // A separate inspection camera leaves the walking position and heading
    // untouched. Its vertical field expands on narrow screens to fit the frame.
    const close=new T.PerspectiveCamera(52,1,.03,4);
    close.name='珠算特写';
    let active=null,phase=0,elapsed=0;
    function nearest(){
      const dist=d=>Math.abs(d.x-camera.position.x);
      return desks.reduce((a,b)=>dist(a)<dist(b)?a:b);
    }
    function reset(){
      if(!active)return;
      setFrame(active,0,0,0);drawProblem(active);
      active=null;phase=elapsed=0;
    }
    interactions.set('二层 · '+stop.upper,{
      get label(){
        if(!active)return '珠算 · '+nearest().expression;
        if(elapsed<1)return '拨珠中';
        if(phase===1)return (active.b<0?'减 ':'加 ')+Math.abs(active.b)+' · 看结果';
        return (active.a+active.b)+' · 归零';
      },
      get view(){
        if(!active)return;
        if(close.aspect!==camera.aspect||close.position.x!==active.x){
          close.aspect=camera.aspect;close.updateProjectionMatrix();
          const height=Math.max(.84,.827/close.aspect);
          close.position.set(active.x,rise+.834+height,-1.12+height*.18);
          close.lookAt(active.x,rise+.834,-1.12);
        }
        return close;
      },
      activate(){
        if(active&&elapsed<1)return;
        if(phase===2){reset();return;}
        if(!active)active=nearest();
        phase++;elapsed=0;
      },
      cancel:reset
    });
    animateBeads=dt=>{
      if(!active||elapsed===1)return;
      elapsed=Math.min(1,elapsed+dt/.49);
      const {a,b}=active;
      setFrame(active,phase===1?0:a,phase===1?a:a+b,elapsed*elapsed*(3-2*elapsed));
      if(elapsed===1&&phase===2)drawProblem(active,true);
    };
    for(let i=0;i<5;i++){
      const x=16+i*2;
      box(x,3.43,-3.4,.126,.222,9.08,trim);
      for(const z of [-6.57,-.56]){
        box(x,3.139,z,.021,.367,.021,ink);
        box(x,2.804,z,.235,.334,.235,'#edcc87');
        for(const a of [-1,1])box(x,2.804+a*.175,z,.283,.039,.283,wood);
      }
    }
  }
  // Off-axis projection through the four corners of a single mirror. The
  // reflected eye looks along +Z, so its horizontal axis must be reversed.
  function practiceMirror(){
    const z=-7.836,width=6.38,height=2.36,y=rise+1.38;
    const target=new T.WebGLRenderTarget(864,320);
    target.texture.repeat.x=-1;target.texture.offset.x=1;
    const mirror=new T.Mesh(new T.PlaneGeometry(width,height),
      new T.MeshBasicMaterial({map:target.texture,color:'#e1eff3'}));
    mirror.position.set(20,y,z);mirror.name='练功房镜墙';scene.add(mirror);
    for(const s of [-1,1]){
      box(20,1.38+s*1.203,z,width+.12,.046,.1,'#726e60');
      box(20+s*3.22,1.38,z,.06,height,.1,'#726e60');
      for(const t of [1,2])box(20+s*t*1.276,1.38,z+.004,.012,height,.009,'#9ba6a1');
    }
    // A ribbon frieze on the opposite wall gives the reflected view a clear landmark.
    function ribbons(c,w,h){
      c.fillStyle='#f4e6c9';c.fillRect(0,0,w,h);
      c.fillStyle='#d89345';c.beginPath();c.arc(488,59,36,0,2*Math.PI);c.fill();
      for(const [i,color] of ['#278181','#923d31','#da9851'].entries()){
        c.fillStyle=color;c.beginPath();c.moveTo(0,141-i*25);
        c.bezierCurveTo(221,-132+i*49,438,311-i*28,768,34+i*41);
        c.bezierCurveTo(460,203-i*25,244,-56+i*42,0,155-i*25);
        c.fill();
      }
    }
    box(18.84,1.8,1.082,5.68,1.41,.05,trim);
    panel(18.84,1.8,1.052,5.57,1.31,ribbons,'',plaster,Math.PI).name='彩带长卷';
    const reflected=new T.PerspectiveCamera(),last=new T.Vector3(Infinity,0,0);
    const frustum=new T.Frustum(),matrix=new T.Matrix4();
    reflected.rotation.y=Math.PI;
    let dirty=true,elapsed=0,tempo=0,clock=0,beat=-1;
    // An eight-petal floor motif doubles as a silent visual count-in. The
    // matching dots above the glass stay readable when facing the mirror.
    const lights=new T.InstancedMesh(new T.CircleGeometry(1,36),
      new T.MeshBasicMaterial(),16);
    lights.name='练功房八拍灯';
    const center=new T.Vector3(20,rise+.009,-3.61);
    const q=new T.Quaternion(),s=new T.Vector3(),p=new T.Vector3();
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4;
      q.setFromEuler(new T.Euler(-Math.PI/2,0,-angle));
      p.set(center.x+.84*Math.sin(angle),center.y,center.z-.84*Math.cos(angle));
      lights.setMatrixAt(i,matrix.compose(p,q,s.set(.154,.49,1)));
      const side=i<4?-1:1;
      lights.setMatrixAt(i+8,matrix.makeScale(.067,.067,1).setPosition(
        20+side*(2.41+(side<0?3-i:i-4)*.22),rise+2.96,z+.014));
    }
    scene.add(lights);
    for(const r of [.285,1.46]){
      const ring=new T.Mesh(new T.RingGeometry(r-.018,r,96),new T.MeshBasicMaterial({color:'#a57747'}));
      ring.position.copy(center);ring.rotation.x=-Math.PI/2;scene.add(ring);
    }
    function showBeat(n){
      beat=n;
      for(let i=0;i<16;i++){
        const active=i%8===n;
        lights.setColorAt(i,paint.set(active?(n===0?'#f46730':'#fff4b3'):i<8?'#935036':'#432d24'));
      }
      lights.instanceColor.needsUpdate=true;dirty=true;
    }
    showBeat(-1);
    const room='二层 · '+stop.upper;
    interactions.set(room,{
      get label(){return ['八拍练习 · 80','加速至 120','停止练习'][tempo];},
      activate(){tempo=(tempo+1)%3;clock=0;showBeat(tempo?0:-1);}
    });
    animateStudio=dt=>{
      elapsed+=dt;
      if(!tempo)return;
      if(currentRoom()!==room){tempo=0;showBeat(-1);return;}
      clock=(clock+dt*(tempo===1?80:120)/60)%8;
      if(Math.floor(clock)!==beat)showBeat(Math.floor(clock));
    };
    updateMirror=renderer=>{
      const eye=camera.position,distance=eye.z-z;
      if(!renderer.setRenderTarget||eye.x<15||eye.x>25||eye.z>4.7||distance<=0)return;
      if(!dirty&&last.equals(eye)&&(!(rain||snow)||elapsed<.1))return;
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      mirror.updateMatrixWorld();
      if(!frustum.intersectsObject(mirror))return;
      reflected.position.set(eye.x,eye.y,z-distance);
      reflected.near=distance;reflected.far=distance+23;
      reflected.projectionMatrix.makePerspective(eye.x-20-width/2,eye.x-20+width/2,
        y-eye.y+height/2,y-eye.y-height/2,distance,reflected.far);
      reflected.projectionMatrixInverse.copy(reflected.projectionMatrix).invert();
      const previous=renderer.getRenderTarget();
      mirror.visible=false;
      try{
        renderer.setRenderTarget(target);renderer.render(scene,reflected);
        last.copy(eye);dirty=false;elapsed=0;
      }finally{
        renderer.setRenderTarget(previous);mirror.visible=true;
      }
    };
    releaseMirror=()=>target.dispose();
  }
  // Original paper theatres inspired by the two places covered by the
  // school's volunteer guides. Each cutout pivots at its own crease.
  function readingRoom(){
    for(let i=0;i<5;i++){
      const x=16.52+i*1.73;
      bookcase(x,-7.55);
      box(x,2.27,-7.53,1.58,.22,.34,'#735238');
      panel(x,2.27,-7.35,1.34,.198,trim,['01　文学','02　历史','03　艺术','04　科学','05　地理'][i]);
    }
    for(let i=0;i<3;i++)panel(15.135,2.09,-6.23+i*2.75,1.67,1.68,artwork('ink',i+2),'',plaster,Math.PI/2);
    const books=[];
    for(const z of [-4.97,-1.78])for(const x of [17.43,21.19]){
      table(x,z,2.9,1.24,'#d1ba94');
      box(x,1.03,z,2.88,.49,.05,trim);
      const front=z>-2;
      for(const a of [-1,1]){
        const seat=x+a*.83;
        chair(seat,z+.92);
        box(seat,1.29,z,.8,.068,.136,'#3c6865');
        box(seat,1.256,z+.055,.72,.014,.087,'#fff4c7');
        box(seat,.816,z+.31,.37,.042,.26,a<0?ink:'#a04e31');
        box(seat,.841,z+.31,.352,.015,.248,'#f4ebd3');
        const cover=panel(seat,.85,z+.31,.354,.249,artwork('ink',(a<0?0:1)+(x>20?2:0)+(front?0:2)));
        cover.rotation.x=-Math.PI/2;
        box(seat+a*.246,.803,z+.35,.018,.018,.215,trim);
        box(seat+a*.246,.804,z+.445,.019,.019,.038,brass);
        for(let j=0;j<3;j++)box(seat+a*.462,.817+j*.048,z+.2,.206,.046,.274,[trim,brass,ink][j]);
      }
      if(front)books.push(paperTheatre(x,z,x>20));
    }
    const close=new T.PerspectiveCamera(48,1,.02,24);
    close.name='古城立体书特写';
    let active=null,time=0;
    function nearest(){return books[Number(camera.position.x>19.31)];}
    function fold(book,t){
      book.layers.forEach((page,i)=>{
        const f=T.MathUtils.clamp(t*1.32-i*.16,0,1);
        page.rotation.x=Math.PI/2*(1-f*f*(3-2*f));
      });
    }
    function reset(){
      if(!active)return;
      fold(active,0);active=null;time=0;
    }
    interactions.set('二层 · '+stop.upper,{
      get label(){return active?'合上 · '+active.title:'立体书 · '+nearest().title;},
      activate(){if(active)reset();else active=nearest();},
      cancel:reset,
      get view(){
        if(!active)return;
        if(close.aspect!==camera.aspect||close.position.x!==active.x){
          close.aspect=camera.aspect;close.updateProjectionMatrix();
          const d=Math.max(1.02,1.08/close.aspect);
          close.position.set(active.x,rise+1.035+d*.29,active.z+.24+d);
          close.lookAt(active.x,rise+1.035,active.z+.24);
        }
        return close;
      }
    });
    animatePaper=dt=>{
      if(!active||time>=1)return;
      time=Math.min(1,time+dt/1.05);fold(active,time);
    };
  }
  function paperTheatre(x,z,temple){
    const layers=[],title=temple?'城隍庙戏楼':'县衙大门';
    const cloth=temple?'#13555c':'#753329',gold='#deb369',paper='#ffe7b4';
    box(x,.813,z+.317,.77,.04,.548,cloth);
    box(x,.84,z+.317,.748,.018,.535,paper);
    function base(c,w,h){
      c.fillStyle=paper;c.fillRect(0,0,w,h);
      for(let j=0;j<12;j++){
        c.fillStyle='#693b2011';
        c.fillRect(38,93,692,65-j*5);
        for(const side of [17,572])c.fillRect(side,281,180,46-j*3);
      }
      c.fillStyle='#bf9666';
      for(let i=0;i<4;i++){
        const y=115+84*i,pad=313-i*24;
        c.fillRect(pad,y,w-2*pad,79);
        c.fillStyle='#ead7aa';c.fillRect(pad+4,y,w-2*pad-8,67);c.fillStyle='#bf9666';
      }
      c.lineWidth=5;c.strokeStyle=gold;c.strokeRect(22,19,w-44,h-38);
    }
    const forecourt=panel(x,.852,z+.319,.741,.521,base);
    forecourt.rotation.x=-Math.PI/2;
    // A full-resolution texture for close inspection, with cut edges on
    // the middle and front leaves. No lettering is baked into the prints.
    function cutout(w,h,art){
      const canvas=document.createElement('canvas');canvas.width=960;canvas.height=Math.round(960*h/w);
      const c=canvas.getContext('2d');c.scale(1.25,1.25);
      art(c,768,768*h/w);
      const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
      const geo=new T.PlaneGeometry(w,h);geo.translate(0,h/2,0);
      const page=new T.Mesh(geo,new T.MeshBasicMaterial({map,alphaTest:.42,side:T.DoubleSide}));
      page.name=title+'纸景';return page;
    }
    function leaf(at,w,h,art){
      const page=cutout(w,h,art);
      page.position.set(x,rise+.86-.003*layers.length,z+at);
      page.rotation.x=Math.PI/2;
      scene.add(page);layers.push(page);return page;
    }
    const back=leaf(.051,.77,.535,(c,w,h)=>{
      const sky=c.createLinearGradient(0,0,0,h);
      sky.addColorStop(0,temple?'#255571':'#77adb4');sky.addColorStop(.68,temple?'#dc8371':'#ffe8b9');
      c.fillStyle=sky;c.fillRect(0,0,w,h);
      c.fillStyle=temple?'#ffdf94':'#df6944';c.beginPath();c.arc(temple?175:576,116,71,0,2*Math.PI);c.fill();
      for(let i=0;i<3;i++){
        c.fillStyle=['#a5a78d','#668783','#355c5d'][i];c.beginPath();c.moveTo(0,h);
        for(let u=0;u<=w;u+=2)c.lineTo(u,223+62*i+46*Math.sin(u*.014+i)+9*Math.sin(u*.046));
        c.lineTo(w,h);c.fill();
      }
      for(let i=0;i<7;i++){
        const u=(i*103+45)%768,v=62+Math.sin(i*4)*36;
        c.strokeStyle=paper;c.lineWidth=4;c.beginPath();c.moveTo(u,v);
        c.quadraticCurveTo(u+16,v-1,u+22,v+9);c.quadraticCurveTo(u+31,v-6,u+46,v-4);c.stroke();
      }
      c.lineWidth=6;c.strokeStyle=gold;c.strokeRect(9,9,w-18,h-18);
    });
    const cover=cutout(.77,.535,artwork('lacquer',temple?2:1));
    cover.name=title+'封面';cover.position.z=-.002;back.add(cover);
    leaf(.166,.726,.395,(c,w,h)=>{
      c.translate(384,h);
      const brick='#725145',vermilion='#ac402d',shade='#302630';
      const fill=(a,b,u,v,t)=>{c.fillStyle=t;c.fillRect(a,b,u,v);};
      function roof(y,r,high){
        const ridge=r*(temple?.61:.89);
        c.save();c.translate(0,y);
        c.fillStyle=temple?'#286365':'#414e54';c.beginPath();c.moveTo(-r,-13);
        c.quadraticCurveTo(-r*.81,0,-ridge,-high);c.lineTo(ridge,-high);
        c.quadraticCurveTo(r*.81,0,r,-13);c.lineTo(r-17,3);c.lineTo(-r+17,3);c.closePath();c.fill();
        c.lineWidth=3;c.strokeStyle=temple?'#87b8a0':'#8c9993';
        for(let i=-20;i<=20;i++){
          c.beginPath();c.moveTo(i*ridge/21,-high+2);c.lineTo(i*(r-36)/21,-6);c.stroke();
        }
        fill(-ridge-10,-high-8,2*ridge+20,10,temple?gold:brick);
        fill(-r+14,0,2*r-28,8,gold);fill(-r+26,8,2*r-52,13,vermilion);
        for(let i=-5;i<=5;i++)fill((r-47)*i/5-6,9,12,16,gold);
        c.restore();
      }
      if(temple){
        fill(-228,-127,456,127,brick);fill(-214,-123,428,123,'#928373');
        for(let row=0;row<8;row++)for(let i=-6;i<=6;i++){
          fill(-15+i*31+row%2*14,-119+row*15,29,13,'#aa9581');
        }
        c.globalCompositeOperation='destination-out';fill(-54,-58,108,60,'#000');
        c.beginPath();c.arc(0,-58,54,0,2*Math.PI);c.fill();c.globalCompositeOperation='source-over';
        fill(-207,-252,414,121,shade);
        for(let j=-2;j<=2;j++){
          fill(95*j-6,-262,12,134,vermilion);
          for(let k=0;k<3;k++)fill(95*j-9,-239+k*45,18,7,gold);
        }
        roof(-132,318,61);roof(-267,277,90);
      }else{
        fill(-284,-185,568,185,brick);
        for(let i=-1;i<=1;i++){
          fill(i*170-76,-161,152,161,i?'#8e3026':shade);
          for(let j=0;j<6;j++)for(let k=-3;k<=3;k++)if(i)
            fill(i*170+k*19-3,-133+22*j,6,6,gold);
        }
        for(const a of [-1,1])for(const i of [85,255]){
          fill(a*i-11,-198,22,198,vermilion);fill(a*i-14,-19,28,19,'#c4ab83');
        }
        roof(-206,331,88);
      }
      for(const s of [-1,1]){
        const u=(temple?248:296)*s,v=temple?-64:-136;
        fill(u-2,v-53,4,36,gold);fill(u-3,v+14,6,33,gold);
        c.fillStyle='#ef472a';c.beginPath();c.ellipse(u,v,25,31,0,0,2*Math.PI);c.fill();
        for(const b of [-1,1])fill(u-13,v+b*26-3,26,6,gold);
      }
    });
    leaf(.346,.731,.217,(c,w,h)=>{
      for(const side of [-1,1]){
        c.save();c.translate(side<0?0:w,h);c.scale(side<0?1:-1,1);
        c.fillStyle='#624539';c.fillRect(56,-158,14,158);
        for(let j=0;j<11;j++){
          c.fillStyle=(temple?['#863828','#c65d34','#e8a23d']:['#305449','#55816a','#8caa56'])[j%3];
          c.beginPath();c.arc(58+37*Math.cos(j*3.7),-119-47*Math.sin(j*2.1),29+j%4*3,0,2*Math.PI);c.fill();
        }
        c.fillStyle='#585553';c.fillRect(0,-42,206,42);
        for(let j=0;j<4;j++){
          c.fillStyle='#90816b';c.fillRect(6+j*52,-64,14,64);
          c.fillStyle=paper;c.fillRect(0,-45,204,6);c.fillRect(j*52,-69,26,9);
        }
        c.restore();
      }
    });
    return {x,z,layers,title};
  }
  function upperRoom(){
    levelBase=rise;
    box(20,-.094,-3.4,10,.18,9.2,'#ab9974');
    box(20,3.68,-3.4,10,.16,9.2,plaster);
    wall(20,-8,10,.16);
    for(const x of [15,25])wall(x,-3.4,.16,9.2);
    for(let i=0;i<4;i++){
      const z=-6.54+i*2.02;
      panel(24.883,2.08,z,1.78,1.88,landscape,'',plaster,-Math.PI/2);
      for(const a of [-1,0,1])box(24.83,2.08,z+a*.87,.06,1.92,.048,trim);
      box(24.8,1.1,z,.29,.075,1.89,plaster);
      if(stop.upper!=='超山书院')for(const x of [17.3,21.25])box(x,3.51,z,1.6,.12,.35,'#fff8e7');
    }
    panel(20,2.97,-7.866,4.48,.68,trim,stop.upper);
    const lamp=new T.SpotLight(0xfff6e0,night?21:14,8,1.33,.6,2);
    lamp.position.set(20,rise+3.4,-3);lamp.target.position.set(20,rise,-3);scene.add(lamp,lamp.target);
    if(stop.upper==='图书阅览室'){
      readingRoom();
    }else if(stop.upper==='超山书院'){
      for(let n=0;n<7;n++){
        const x=16.1+1.3*n;
        panel(x,1.57,-7.87,1,1.99,artwork('ink',n%6));
        box(x,.56,-7.83,1.14,.048,.062,trim);
      }
      for(const x of [16.9,19.52,22.14])for(const z of [-5.44,-3.23,-1.02]){
        table(x,z,1.79,.81,'#743b27');chair(x,z+.74);
        if(z===-1.02)continue;
        box(x,.807,z,1.04,.028,.46,'#e9dcbe');
        for(let n=-1;n<=1;n+=2)box(x+n*.5,.852,z,.055,.064,.53,ink);
        box(x+.72,.827,z,.16,.069,.21,ink);
      }
      academyDetails();
      for(let n=0;n<11;n++)box(15.14,1.79,-7.5+n*.76,.12,3.55,.1,trim);
    }else{
      // A rehearsal studio with ballet barres, sound equipment and a sprung floor.
      for(const x of [15.42,24.51]){
        for(const z of [-7.2,-5.2,-3.2,-1.2]){
          box(x,.56,z,.046,1.12,.046,ink);
          box(x,.028,z,.172,.05,.14,'#716d61');
          for(const y of [.77,1.07])box(x,y,z,.073,.058,.076,brass);
        }
        for(const y of [.82,1.12])box(x,y,-4.2,.066,.065,6.21,oak);
        block(x,-4.2,.1,6.21);
      }
      const rim=new T.RingGeometry(.204,.224,40),cap=new T.CircleGeometry(.075,32);
      const rimPaint=new T.MeshStandardMaterial({color:'#826852'}),capPaint=new T.MeshStandardMaterial({color:'#41403c'});
      for(const x of [16.29,23.71]){
        box(x,.156,-7.052,.22,.046,.025,'#9c8164');
        box(x,.72,-7.38,.74,1.44,.63,ink,true);
        for(const y of [.46,1.02]){
          const cone=new T.Mesh(new T.CylinderGeometry(.235,.24,.032,28),new T.MeshStandardMaterial({color:'#151b1c'}));
          cone.rotation.x=Math.PI/2;cone.position.set(x,rise+y,-7.05);scene.add(cone);
          for(const detail of [new T.Mesh(rim,rimPaint),new T.Mesh(cap,capPaint)]){
            detail.position.set(x,rise+y,-7.031);scene.add(detail);
          }
        }
      }
      for(let j=0;j<5;j++)panel(15.129,2.18,-6.75+j*1.53,1.13,1.62,artwork('ink',j),'',plaster,Math.PI/2);
      practiceMirror();
    }
    levelBase=0;
  }
  // The second upper room is separated by a small light well so the first
  // room keeps its windows. Only the elevated gallery spans the gap.
  function upperGallery(){
    levelBase=rise;
    box(31.5,-.09,3.1,13,.18,3.8,'#d3c8b5');
    box(31.5,3.68,3.1,13,.16,3.8,plaster);
    wall(31.5,5,13,.16);wall(38,3.1,.16,3.8);
    wall(28.3,1.2,7.4,.16);wall(36,1.2,4,.16);
    box(33,3.04,1.2,2,1.12,.16,plaster);
    for(const a of [-1,1])box(33+a,1.25,1.2,.085,2.5,.28,trim,true);
    for(let i=0;i<4;i++){
      const x=26.55+3.23*i;
      panel(x,2,4.88,2.78,1.92,landscape,'',plaster,Math.PI);
      for(const a of [-1,0,1])box(x+a*1.39,2,4.82,.06,1.97,.06,trim);
      box(x,.996,4.78,2.92,.09,.29,plaster);
      box(x,3.48,3.1,1.7,.08,.31,'#fff8e9');

    }
    panel(28.28,2.07,1.318,5.42,.55,trim,'← 下楼　　'+stop.annex+' →');
    panel(33,2.92,1.32,2.38,.52,trim,stop.annex);
    panel(37.87,2,3.05,2.45,.51,trim,'回身前往楼梯',plaster,-Math.PI/2);
    panel(31.54,2.02,1.085,2.16,.48,trim,'下楼请右转',plaster,Math.PI);
    for(let i=0;i<3;i++){
      const x=34.86+1.14*i;
      box(x,1.95,1.32,1.04,1.52,.063,trim);
      panel(x,1.95,1.361,.94,1.42,['古籍室','美术教室'].includes(stop.annex)?galleryStudy(i+1):
        artwork(stop.annex==='会议室'?'ink':'lacquer',i+1));
    }
    for(const a of [-1,1])box(31.5,.006,3.1+a*1.43,13,.009,.044,trim);
    for(let i=0;i<16;i++)box(25.4+i*.8,.005,3.1,.016,.008,3.77,'#c7bbab');
    for(let i=-1;i<=1;i++)box(31.5,.005,3.1+i*.82,13,.008,.016,'#c7bbab');
    box(33,-.094,-3.4,10,.18,9.2,'#ab9974');
    box(33,3.68,-3.4,10,.16,9.2,plaster);
    wall(33,-8,10,.16);for(const x of [28,38])wall(x,-3.4,.16,9.2);
    for(let i=0;i<4;i++){
      const z=-6.54+i*2.02;
      panel(37.88,2.08,z,1.78,1.88,landscape,'',plaster,-Math.PI/2);
      for(const a of [-1,0,1])box(37.83,2.08,z+a*.87,.06,1.92,.048,trim);
      box(37.78,1.1,z,.29,.075,1.89,plaster);
      for(const x of [30.44,35.56])box(x,3.52,z,1.5,.09,.34,'#fff8e6');
    }
    const lamp=new T.SpotLight(0xfff3dd,night?20:12,8,1.34,.6,2);
    lamp.position.set(33,rise+3.42,-3.4);lamp.target.position.set(33,rise,-3.4);
    scene.add(lamp,lamp.target);
    if(stop.annex==='古籍室')rareBooks();
    else if(stop.annex==='会议室')meetingRoom();
    else if(stop.annex==='美术教室'){
      lesson('二层 · '+stop.annex,'山水画示范','山水构图','painting',33,2.05,-7.87,6.4,1.81);
      panel(33,3.3,-7.87,4.8,.45,trim,'古陶二中　·　山水写生');
      for(let i=0;i<4;i++)panel(28.13,1.98,-6.6+i*2.09,1.42,1.92,galleryStudy(i), '',plaster,Math.PI/2);
      for(const x of [30.6,35.4])for(const z of [-5.3,-3.05,-.8]){
        table(x,z,2.94,1.14,oak);
        for(const a of [-1,1]){
          chair(x+a*.75,z+.77);
          box(x+a*.75,.804,z,.85,.02,.66,'#fff5d7');
          for(let i=0;i<5;i++)box(x+a*.75+i*.119-.24,.824,z-.43,.1,.04,.1,
            ['#295767','#3e7858','#d6af66','#a84332','#2c3336'][i]);
        }
        box(x,.93,z,.21,.29,.21,'#485c62');
        for(let i=-2;i<=2;i++)box(x+i*.038,1.18+i*.026,z,.026,.35,.026,i%2?oak:ink);
      }
    }else hotelPractice();
    levelBase=0;
  }
  let animateBook,animateScreen,animateBeads,animatePaper,animateStudio,updateMirror,releaseMirror;
  // Four original spreads inspired by local gazetteer subjects. The images
  // share one atlas, with the binding down the centre of each landscape.
  function gazetteerArt(){
    const canvas=document.createElement('canvas');
    canvas.width=1536;canvas.height=1024;
    const c=canvas.getContext('2d');
    const paper='#f3dfb4',line='#263b39',green='#467166',rust='#a33d24';
    function path(points,color,width=0){
      c.beginPath();c.moveTo(...points[0]);
      for(const p of points.slice(1))p.length===2?c.lineTo(...p):c.quadraticCurveTo(...p);
      if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke();}
      else{c.closePath();c.fillStyle=color;c.fill();}
    }
    function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
    function disc(x,y,r,color){c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill();}
    function roof(x,y,w){
      const top=[[x-w,y-9],[x-w*.67,y+5,x-w*.34,y-47],[x+w*.34,y-47],[x+w*.67,y+5,x+w,y-9]];
      path([...top,[x+w*.82,y+11],[x-w*.82,y+11]],line);
      path(top,paper,3);
    }
    for(let n=0;n<4;n++){
      c.save();c.translate(n%2*768,Math.floor(n/2)*512);
      rect(0,0,768,512,paper);
      c.save();c.beginPath();c.rect(37,39,694,434);c.clip();
      if(n>=2)rect(36,38,696,436,n===2?'#91aba6':'#32504d');
      disc(n%2?205:573,136,61,n>=2?'#fff0b6':rust);
      for(let j=0;j<4;j++){
        const points=[[20,480]];
        for(let x=20;x<=750;x+=5){
          const y=224+j*55+Math.sin(.016*x+j+n)*49+Math.cos(.039*x+n)*15+Math.sin(x*.174+j)*5;
          points.push([x,y]);
        }
        points.push([750,480]);
        path(points,['#bbc2a1','#839884',green,line][j]);
        path(points,paper,2);
      }
      if(n===0){
        rect(174,343,288,135,'#826650');
        rect(263,413,110,76,line);disc(318,416,55,line);
        for(let i=0;i<3;i++){
          const y=179+i*84,w=109+i*32;
          rect(318-w*.7,y,w*1.4,84,rust);
          for(let k=-2;k<=2;k++)rect(307+k*w*.27,y+16,22,45,'#facc81');
          roof(318,y,w);
        }
        for(const x of [521,608])rect(x,358,12,103,'#77442a');
        rect(508,349,124,13,paper);rect(500,418,128,42,'#ac7f51');
        rect(490,408,148,15,'#ffce6a');
      }else if(n===1){
        rect(30,332,711,157,'#91ab95');
        for(let i=0;i<42;i++)rect(37+(197*i)%691,341+(i*41)%126,16+(i%6)*12,3,paper);
        path([[22,365],[360,72,746,365]],line,56);
        path([[22,349],[360,56,746,349]],paper,14);
        for(let i=0;i<=14;i++){
          const t=i/14;
          rect(20+t*724,302-586*t*(1-t),9,49,line);
        }
        path([[22,308],[360,15,746,308]],line,7);
        for(let i=0;i<19;i++){
          const x=495+i*15;
          path([[x,31],[x-49,77,x-7,107+i%6*29]],green,5);
        }
      }else if(n===2){
        for(let i=0;i<5;i++){
          const x=129+i*58,y=115+26*Math.sin(i);
          path([[x-19,y-10],[x-3,y-5,x,y+4],[x+6,y-7,x+19,y-10]],line,4);
        }
        for(let i=0;i<8;i++){
          const x=112+81*i,y=360+33*Math.sin(i*2);
          rect(x-4,y-22,8,119,'#5e422d');
          for(let j=0;j<3;j++)path([[x-39,y+j*27],[x,y-66+j*27],[x+39,y+j*27]],line);
        }
      }else{
        for(const x of [214,554]){
          rect(x-106,284,212,138,rust);
          for(let i=-2;i<=2;i++){
            rect(x-16+i*39,298,32,81,'#f4c364');
            rect(x-2+i*39,298,4,81,line);
          }
          roof(x,284,151);
          for(let i=0;i<3;i++)rect(x-112-8*i,411+i*14,224+16*i,11,paper);
        }
        for(let i=0;i<47;i++)disc(45+(i*197)%681,42+(i*i*33)%131,1.65,paper);
      }
      c.restore();
      c.strokeStyle=line;
      for(const inset of [23,30]){
        c.lineWidth=inset===23?4:2;c.strokeRect(inset,inset,768-inset*2,512-inset*2);
      }
      for(let i=0;i<12;i++)rect(384-i,0,2*i+1,512,'rgba(71,39,20,.036)');
      c.restore();
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return map;
  }
  function exhibitBooks(books){
    const names=['市楼金井','河桥野望','超峰晓月','书院弦歌'];
    const segments=22,vertices=(segments+1)*2,geometry=new T.BufferGeometry();
    // Each volume has two resting pages and the two faces of a turning leaf.
    const total=books.length*4*vertices;
    const xyz=new T.BufferAttribute(new Float32Array(total*3),3);
    const uv=new T.BufferAttribute(new Float32Array(total*2),2);
    const indices=[];
    for(let face=0;face<books.length*4;face++){
      for(let k=0;k<segments;k++){
        const a=face*vertices+2*k;
        if(face%2)indices.push(a,a+1,a+2,a+2,a+1,a+3);
        else indices.push(a,a+2,a+1,a+2,a+3,a+1);
      }
    }
    geometry.setAttribute('position',xyz);geometry.setAttribute('uv',uv);geometry.setIndex(indices);
    const pages=new T.Mesh(geometry,new T.MeshBasicMaterial({map:gazetteerArt()}));
    pages.name='平遥风物图册';scene.add(pages);
    function update(book,progress=0){
      const {x,z,page,id}=book;
      for(let face=0;face<4;face++){
        const sign=face%2?1:-1,moving=face>=2;
        const image=progress>0&&(face===0||face===3)?(page+1)%4:page;
        for(let k=0;k<=segments;k++){
          const r=k/segments;
          // A bound sheet flexes towards the spine as its free edge lifts.
          const theta=Math.PI*progress-.33*Math.sin(Math.PI*progress)*(1-r);
          const offset=moving?(progress?-Math.cos(theta)*r:0):sign*r;
          const lift=moving?.583*r*Math.sin(theta):0;
          const y=rise+.88+.027*Math.sin(Math.PI*r)+lift;
          for(let j=0;j<2;j++){
            const index=(id*4+face)*vertices+2*k+j;
            xyz.setXYZ(index,x+offset*.58,y,z+(j-.5)*.782);
            uv.setXY(index,(image%2+.5+sign*r*.497)/2,1-(Math.floor(image/2)+.003+j*.994)/2);
          }
        }
      }
      xyz.needsUpdate=uv.needsUpdate=true;
    }
    books.forEach(book=>update(book));
    geometry.computeBoundingSphere();geometry.boundingSphere.radius+=.61;
    let active=null,time=0;
    function closest(){
      const p=camera.position,d=b=>(b.x-p.x)**2+(b.z-p.z)**2;
      return books.reduce((a,b)=>d(a)<d(b)?a:b);
    }
    interactions.set('二层 · '+stop.annex,{
      get label(){return active?'翻阅中':'翻页 · '+names[closest().page];},
      activate(){
        if(active)return;
        active=closest();time=0;
      }
    });
    animateBook=dt=>{
      if(!active)return;
      time=Math.min(1,time+dt/.65);
      if(time<1)update(active,time*time*(3-2*time));
      else{
        active.page=(active.page+1)%4;
        update(active);active=null;
      }
    };
  }
  function rareBooks(){
    const wood='#562f23',paper='#ebd8ad',indigo='#273b4d',books=[];
    panel(33,3.02,-7.87,4.25,.61,trim,'古 籍 室');
    for(let i=-2;i<=2;i++){
      const x=33+i*1.76;
      box(x,1.17,-7.59,1.72,2.34,.11,wood);
      block(x,-7.41,1.72,.77);
      for(const side of [-1,1])box(x+side*.82,1.16,-7.38,.086,2.32,.54,wood);
      for(let j=0;j<6;j++){
        const y=.16+j*.43;
        box(x,y,-7.38,1.65,.067,.54,wood);
        if(j===5)continue;
        for(let k=-1;k<=1;k++){
          const u=x+k*.51,h=.206+((i+2)*7+j*5+k+1)%4*.038;
          box(u,y+.035+h/2,-7.33,.477,h,.394,(i+j+k)%2?indigo:'#675046');
          box(u,y+h*.5+.035,-7.127,.12,.073,.013,paper);
          for(const a of [-1,1])box(u+a*.167,y+.035+h/2,-7.125,.021,h,.02,'#bc9e68');
        }
      }
    }
    for(const x of [30.52,35.48])for(const z of [-4.98,-1.61]){
      table(x,z,2.64,1.28,wood);
      box(x,.8,z,2.39,.013,1.04,'#4b6253');
      for(let j=0;j<5;j++){
        box(x-.812,.828+j*.054,z,.448,.046,.633,paper);
        box(x-.812,.854+j*.054,z,.457,.009,.643,indigo);
        for(let k=-1;k<=1;k++)box(x-.593,.827+j*.054,z+k*.214,.014,.055,.013,plaster);
      }
      box(x-.94,1.079,z-.1,.063,.006,.306,paper);
      for(const a of [-1,1]){
        box(x+.291+a*.292,.841,z,.576,.067,.786,paper);
        for(let k=0;k<3;k++)box(x+.291+a*.292,.82+k*.018,z,.578,.003,.788,'#cdb27e');
      }
      books.push({x:x+.291,z,id:books.length,page:books.length});
      for(const a of [-1,1])box(x+a*1.25,1.006,z-.54,.038,.4,.038,brass);
      box(x,1.217,z-.54,2.55,.051,.046,wood);
      box(x,1.185,z-.54,.92,.025,.024,'#fff2d0');
    }
    exhibitBooks(books);
    for(let i=0;i<4;i++)panel(28.13,1.99,-6.57+2.05*i,1.29,2.11,artwork('ink',i),'',plaster,Math.PI/2);
  }
  // Retrospective slides for the game. The second event took place in a
  // different room, so each slide includes its own venue and date.
  function campusSlide(index){
    return (c,w,h)=>{
      const gold='#f4c982',cream='#fff5d9',jade='#8dc9bd',ink='#153b40',red='#bc593f';
      const rect=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b);};
      function label(s,x,y,size,tint){
        c.font='600 '+size+'px "PingFang SC","Microsoft YaHei",sans-serif';c.fillStyle=tint;c.fillText(s,x,y);
      }
      const [date,title,partner,venue]=[
        ['2023.07.22 – 23','新生报到','2023 级高一新生','主教学楼一层大厅'],
        ['2023.09.27','就业实践基地签约','山西师范大学书法学院','六层会议室'],
        ['2024.07.04','优质生源基地授牌','山西农业大学','教学楼二层会议室']
      ][index];
      rect(0,0,w,h,ink);rect(0,0,13,h,gold);
      label('平遥二中   /   校园纪事',48,52,22,jade);
      label(date,48,118,24,gold);
      label(title,46,182,39,cream);
      label(partner,48,226,25,cream);label(venue,48,268,20,jade);
      for(let j=0;j<3;j++)rect(48+j*71,h-40,62,6,index===j?gold:'#537373');
      c.save();c.translate(581,177);
      c.fillStyle='#285759';c.beginPath();c.arc(0,0,130,0,2*Math.PI);c.fill();
      if(index===0){
        for(let j=0;j<3;j++){
          const x=-101+15*j,y=44-j*41;
          rect(x,y,163,36,[red,gold,jade][j]);rect(x+19,y+7,145,22,cream);
          rect(x+14,y+1,6,34,ink);
        }
        c.rotate(-.53);rect(-24,-96,107,64,cream);rect(-16,-83,32,32,red);
        rect(27,-80,43,7,ink);rect(27,-64,31,6,ink);
      }else if(index===1){
        rect(-84,-70,158,170,red);rect(-75,-79,150,171,cream);
        for(let j=0;j<7;j++)rect(-58,-58+j*19,88-j%2*19,4,j===0?red:jade);
        c.rotate(.65);rect(-1,-159,18,140,'#d8904d');rect(-2,-36,20,15,ink);
        c.fillStyle='#202c2d';c.beginPath();c.moveTo(-2,-21);
        c.quadraticCurveTo(-15,2,8,34);c.quadraticCurveTo(28,3,18,-21);c.fill();
      }else{
        rect(-108,-71,216,142,red);rect(-100,-63,200,126,gold);rect(-93,-56,186,112,ink);
        c.strokeStyle=gold;c.lineWidth=4;c.beginPath();c.moveTo(0,43);c.lineTo(0,-32);c.stroke();
        for(const a of [-1,1])for(let k=0;k<4;k++){
          c.fillStyle=k%2?jade:gold;c.beginPath();
          c.ellipse(a*16,20-k*16,16,6,-a*.57,0,Math.PI*2);c.fill();
        }
        c.fillStyle=gold;c.beginPath();c.ellipse(0,-38,6,12,0,0,Math.PI*2);c.fill();
      }
      c.restore();
    };
  }
  function conferenceEquipment(){
    const top=2.53,height=1.94;
    box(33,2.598,-7.54,4.53,.114,.191,ink);
    box(33,3.39,-3.52,.072,.415,.083,ink);
    box(33,3.089,-3.52,.628,.192,.435,plaster);
    box(33.17,3.089,-3.749,.154,.126,.047,ink);
    for(let j=0;j<11;j++)box(32.751+.032*j,3.092,-3.744,.013,.073,.018,ink);
    const screen=panel(33,top-height/2,-7.538,4.24,height,campusSlide(0));
    screen.name='校园纪事投影';
    const map=screen.material.map;
    map.anisotropy=4;
    const bar=new T.Mesh(new T.BoxGeometry(4.33,.056,.067),new T.MeshStandardMaterial({color:ink}));
    bar.name='幕布底杆';scene.add(bar);
    let page=-1,travel=0;
    function move(){
      const fraction=travel*travel*(3-2*travel);
      screen.visible=fraction>0;
      screen.scale.y=fraction;
      screen.position.y=rise+top-height*fraction/2;
      bar.position.set(33,rise+top-height*fraction,-7.528);
      // The roll exposes more of the original image without stretching it.
      map.repeat.y=fraction;map.offset.y=1-fraction;
    }
    move();
    animateScreen=dt=>{
      const target=page<0?0:1;
      if(travel===target)return;
      travel=T.MathUtils.clamp(travel+(target?1:-1)*dt/.72,0,1);
      move();
    };
    interactions.set('二层 · '+stop.annex,{
      get label(){return page<0?'放下幕布':page===2?'收起幕布':'校园纪事 '+(page+1)+'/3';},
      activate(){
        page=page===2?-1:page+1;
        if(page<0)return;
        campusSlide(page)(map.image.getContext('2d'),768,map.image.height);
        map.needsUpdate=true;
      }
    });
    const cups=new T.InstancedMesh(new T.CylinderGeometry(1,.86,1,20),
      new T.MeshStandardMaterial({roughness:.3}),40);
    cups.name='会议室茶盏';
    const m=new T.Matrix4(),tint=new T.Color();
    let i=0;
    for(const a of [-1,1])for(let j=0;j<5;j++){
      const x=33+a*1.262,z=-5.49+j*1.15;
      for(const [r,y,h,color] of [[.088,.801,.017,plaster],[.057,.875,.134,'#fff8e7'],
          [.061,.949,.018,plaster],[.016,.969,.026,brass]]){
        cups.setMatrixAt(i,m.makeScale(r,h,r).setPosition(x,rise+y,z));
        cups.setColorAt(i++,tint.set(color));
      }
    }
    scene.add(cups);
  }
  function meetingRoom(){
    conferenceEquipment();
    const wood='#80452e',leather='#342d2a';
    panel(33,3.17,-7.87,7.34,.59,'#a83029','山西农业大学优质生源基地签约授牌仪式');
    box(33,1.67,-7.78,4.01,1.82,.15,ink);
    panel(33,1.67,-7.69,3.84,1.67,artwork('ink',0));
    for(const a of [-1,1]){
      const x=33+a*1.48;
      table(x,-3.5,1.25,5.81,wood);
      box(x-a*.54,.391,-3.5,.068,.74,5.66,'#542b21');
      box(x-a*.536,.8,-3.5,.016,.012,5.63,brass);
      for(let j=0;j<5;j++){
        const z=-5.82+1.15*j;
        box(x+a*1.04,.45,z,.526,.134,.585,leather,true);
        box(x+a*1.27,.889,z,.11,.79,.573,leather);
        box(x+a*1.04,.23,z,.086,.46,.086,ink);
        box(x+a*1.04,.035,z,.53,.05,.51,ink);
        box(x+.144*a,.809,z,.37,.032,.47,'#274d49');
        box(x+.144*a,.832,z,.344,.013,.448,plaster);
        box(x+.144*a,.843,z+.133,.23,.009,.014,ink);
        box(x-.273*a,.823,z,.183,.062,.122,ink);
        box(x-.273*a,.957,z,.016,.22,.016,ink);
        box(x-.232*a,1.079,z,.12,.046,.041,ink);
        box(x-.167*a,1.079,z,.011,.036,.036,'#bf3726');
      }
    }
    for(let i=0;i<18;i++)box(28.13,1.8,-7.53+i*.47,.097,3.56,.144,wood);
  }
  // A rounded cloth volume. Low exponents produce boxed corners, higher
  // values round the pillow shoulders. The side hems drop over the mattress.
  function bedding(parent,x,y,z,w,h,d,color,softness,drop=0){
    const geometry=new T.SphereGeometry(1,48,28);
    const p=geometry.attributes.position;
    const curve=(v,k)=>Math.abs(v)<1e-6?0:Math.sign(v)*Math.pow(Math.abs(v),k);
    for(let i=0;i<p.count;i++){
      const u=curve(p.getX(i),softness),v=curve(p.getY(i),softness),t=curve(p.getZ(i),softness);
      const crease=drop?.006*Math.sin(u*29+t*4)*Math.pow(Math.abs(t),3):0;
      p.setXYZ(i,w*.5*u,h*.5*v-drop*Math.pow(Math.abs(u),12)+crease,d*.5*t);
    }
    geometry.computeVertexNormals();
    const cloth=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.94}));
    cloth.position.set(x,y,z);parent.add(cloth);
    return cloth;
  }
  function brocade(parent){
    // Repeat a simple diamond and petal design on the curved foot runner.
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=192;
    const c=canvas.getContext('2d');
    c.fillStyle='#852b22';c.fillRect(0,0,768,192);
    c.fillStyle='#e9ba6c';
    for(const y of [9,19,169,179])c.fillRect(0,y,768,4);
    for(let j=0;j<6;j++){
      const x=64+j*128;
      c.strokeStyle='#f0c87f';c.lineWidth=4;
      c.beginPath();c.moveTo(x-57,96);c.lineTo(x,38);c.lineTo(x+57,96);c.lineTo(x,154);c.closePath();c.stroke();
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2;
        c.fillStyle=i%2?'#a6c3a3':'#f5ce8b';
        c.beginPath();c.ellipse(x+20*Math.cos(a),96+20*Math.sin(a),15,8,a,0,2*Math.PI);c.fill();
      }
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const fabric=new T.PlaneGeometry(2.06,.46,64,1);
    const p=fabric.attributes.position;
    for(let j=0;j<p.count;j++){
      const u=p.getX(j)/1.03;
      p.setZ(j,-.19*Math.pow(Math.abs(u),12)-.041*Math.pow(Math.abs(u),6));
    }
    fabric.computeVertexNormals();
    const runner=new T.Mesh(fabric,new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.68}));
    runner.name='团花床尾巾';runner.rotation.x=-Math.PI/2;
    runner.position.set(0,.736,.827);parent.add(runner);
  }
  function trainingBed(x,practice){
    const bed=new T.Group();
    bed.name=practice?'客房练习床':'客房示范床';
    bed.position.set(x,rise,-6.18);scene.add(bed);
    bedding(bed,0,.468,0,1.839,.218,2.47,'#a7b7b2',.135);
    const layers=['铺单','套被','整枕'].map(step=>{
      const layer=new T.Group();layer.name=step;layer.visible=!practice;bed.add(layer);return layer;
    });
    bedding(layers[0],0,.474,0,1.864,.246,2.5,'#fffbf2',.127);
    bedding(layers[1],0,.65,.273,2.026,.139,2.006,'#f8edd8',.17,.18);
    bedding(layers[1],0,.729,-.548,2.005,.057,.345,'#fffef8',.17,.175);
    for(const a of [-1,1]){
      const pillow=bedding(layers[2],a*.448,.751,-.878,.851,.265,.578,'#fffef5',.49);
      pillow.rotation.x=.25;
    }
    brocade(layers[2]);
    if(!practice)return;
    let completed=0;
    interactions.set('二层 · '+stop.annex,{
      get label(){return completed===3?'已完成 · 重练':'左床'+layers[completed].name+' '+(completed+1)+'/3';},
      activate(){
        completed=(completed+1)%4;
        layers.forEach((layer,i)=>{layer.visible=i<completed;});
      }
    });
  }
  function hotelPractice(){
    const linen='#fff9ee',wood='#714029';
    panel(33,3.02,-7.87,4.29,.55,trim,'客房服务实训');
    for(const x of [30.61,35.39]){
      box(x,1.08,-7.68,3.41,2.14,.23,wood);
      for(let j=-2;j<=2;j++)box(x+j*.605,1.33,-7.53,.589,1.24,.13,'#bba585');
      box(x,.22,-6.18,1.83,.42,2.51,wood,true);
      trainingBed(x,x<33);
      panel(x,1.709,-7.456,1.026,.276,trim,x<33?'练习床':'示范床');
      const u=x+Math.sign(33-x)*1.413;
      box(u,.32,-7.04,.693,.625,.65,wood,true);
      box(u,.66,-7.04,.725,.061,.68,oak);
      box(u,.876,-7.04,.039,.43,.039,brass);
      box(u,.698,-7.04,.251,.023,.251,brass);
      const shade=new T.Mesh(new T.CylinderGeometry(.141,.213,.293,28),
        new T.MeshStandardMaterial({color:'#ffe6b9',emissive:'#ffc665',emissiveIntensity:night?.68:.23}));
      shade.position.set(u,rise+1.169,-7.04);scene.add(shade);
      box(u,.372,-6.709,.547,.36,.018,'#915737');
      box(u,.375,-6.683,.153,.024,.039,brass);
      table(x,-1.72,2.94,1.17,wood);
      for(let i=0;i<3;i++)for(let j=0;j<4-i;j++){
        box(x-.83+i*.74,.843+j*.105,-1.72,.553,.097,.692,i===2?'#b6d3c9':linen);
        box(x-.83+i*.74,.855+j*.105,-1.367,.495,.032,.014,'#e4d9c7');
      }
    }
    for(let i=0;i<3;i++)panel(28.12,2,-6.42+2.83*i,1.53,1.99,artwork('ink',i),'',plaster,Math.PI/2);
  }
  addStairs();upperRoom();upperGallery();upperFloor();upperFloor(13);
  // A recessed threshold gives space to turn back before the scene changes.
  // The school motifs are original graphics, independent of the wayfinding sign.
  function exitPorch(){
    const academy=stop.upper==='超山书院';
    const frame=registration?'#34656a':academy?'#603328':'#3b2120';
    const edge=registration?'#dbe7e2':brass;
    function emblem(c,w,h){
      c.fillStyle=frame;c.fillRect(0,0,w,h);c.translate(w/2,h/2);
      c.strokeStyle=c.fillStyle=edge;c.lineWidth=18;
      c.beginPath();c.arc(0,0,328,0,2*Math.PI);c.stroke();
      if(academy){
        for(const side of [-1,1]){
          c.beginPath();c.moveTo(0,-101);c.quadraticCurveTo(side*105,-159,side*229,-129);
          c.lineTo(side*229,129);c.quadraticCurveTo(side*111,99,0,160);c.closePath();c.stroke();
          for(const y of [-59,0,57]){
            c.beginPath();c.moveTo(side*44,y);c.quadraticCurveTo(side*112,y-30,side*188,y-11);c.stroke();
          }
        }
      }else if(registration){
        for(let i=0;i<3;i++){
          c.rotate(Math.PI/3);c.beginPath();c.ellipse(0,0,252,89,0,0,Math.PI*2);c.stroke();
        }
        c.beginPath();c.arc(0,0,39,0,Math.PI*2);c.fill();
      }else{
        c.translate(0,144);
        c.beginPath();c.arc(0,0,348,-2.46,-.68);c.arc(0,0,149,-.68,-2.46,true);c.closePath();c.fill();
        for(let i=-4;i<=4;i++){
          c.beginPath();c.moveTo(0,22);c.lineTo(145*Math.sin(i*.22),-145*Math.cos(i*.22));c.stroke();
        }
        c.fillStyle='#9d3424';c.beginPath();c.arc(0,0,301,-2.44,-.7);c.arc(0,0,220,-.7,-2.44,true);c.fill();
      }
    }
    // Full-height glass needs the ground plane below the trees. Continue the
    // floor joints toward a single vanishing point on the far pane only.
    function courtyard(front){
      function draw(c,w,h){
        landscape(c,w,h*.613);
        const ground=night?'#253739':snow?'#e3ebf2':season==='autumn'?'#b09351':'#769557';
        const pavement=night?'#767675':snow?'#cbd4d7':rain?'#939693':'#cec4af';
        c.fillStyle=ground;c.fillRect(0,.613*h,w,.387*h);
        c.fillStyle=pavement;c.fillRect(0,.63*h,w,.036*h);
        for(const side of [-1,1]){
          const x=w*(.5+side*.32);
          c.fillStyle=night?'#f6cd7b':'#5c5649';c.fillRect(x,h*.52,7,h*.112);
          c.beginPath();c.arc(x+3,h*.52,13,0,2*Math.PI);c.fill();
          c.fillStyle=night?'#1f302b':snow?'#f9fbff':'#4a6a3d';
          for(let i=0;i<11;i++){
            c.beginPath();c.arc(w*(.5+side*(.238+i*.032)),h*.704,19+6*Math.cos(i*1.3),0,2*Math.PI);c.fill();
          }
        }
        if(!front)return;
        c.fillStyle=pavement;c.beginPath();c.moveTo(.432*w,.64*h);c.lineTo(.568*w,.64*h);
        c.lineTo(1.08*w,h);c.lineTo(-.08*w,h);c.closePath();c.fill();
        c.fillStyle=night?'#595858':'#a09786';
        for(const d of [.026,.063,.124,.213,.332])c.fillRect((.432-1.42*d)*w,(.64+d)*h,(.136+2.84*d)*w,1+7*d);
      }
      draw.windowView=true;
      return draw;
    }
    emblem.staticMotif='foyer';
    box(0,3.06,5,2.4,1.08,.18,plaster);
    box(0,2.58,4.93,2.85,.14,.34,frame);
    box(0,2.66,4.92,2.86,.03,.35,edge);
    panel(0,2.98,4.877,1.34,.42,frame,'↑  返回校园',plaster,Math.PI);
    box(0,-.085,8,2.6,.17,6,'#bdb5a7');
    box(0,2.61,8,2.6,.18,6,plaster);
    box(0,2.491,5.92,.82,.04,.26,'#fff8da');
    box(0,.009,5.52,2.18,.018,1,frame);
    for(let i=-6;i<=6;i++)box(0,.02,5.52+i*.069,2.08,.005,.018,i%5?trim:edge);
    for(let i=0;i<8;i++)box(0,.003,6.19+i*.6,2.4,.006,.013,'#878579');
    for(const side of [-1,1]){
      box(side*1.26,1.28,8,.14,2.56,6,dado,true);
      box(side*1.25,1.32,4.93,.21,2.64,.28,frame,true);
      box(side*1.25,1.32,4.782,.052,2.64,.019,edge);
      panel(side*.99,2.98,4.877,.427,.427,emblem,'',plaster,Math.PI).name='门楣纹章';
      // Leaves folded against the recess with paired metal handles.
      box(side*1.134,1.25,5.64,.084,2.48,1.14,frame);
      box(side*1.082,1.55,5.64,.024,1.61,.94,edge);
      box(side*1.065,1.55,5.64,.015,1.55,.89,registration?'#87b2b9':trim);
      box(side*1.046,1.19,6,.029,.55,.032,edge);
      for(const y of [.93,1.45])box(side*1.075,y,6,.082,.024,.024,edge);
      for(const y of [.11,2.38])box(side*1.13,y,8.6,.15,.2,4.8,frame);
      for(const z of [6.39,8.43,10.7])box(side*1.135,1.25,z,.14,2.5,.12,frame);
      for(const z of [7.42,9.56])panel(side*1.169,1.27,z,2.18,2.19,courtyard(false),'',plaster,-side*Math.PI/2);
    }
    panel(0,1.27,10.98,2.46,2.56,courtyard(true),'',plaster,Math.PI);
  }
  exitPorch();
  // Bake contact shading and daylight into a single texture at entry, keeping
  // room navigation independent of city shadow maps and real-time reflections.
  function makeFloor(){
    const canvas=document.createElement('canvas'),scale=64;
    canvas.width=30*scale;canvas.height=13*scale;
    const c=canvas.getContext('2d');
    c.scale(scale,scale);c.translate(15,8);
    c.fillStyle='#aaa28f';c.fillRect(-15,-8,30,13);
    for(let x=-15;x<15;x++)for(let z=-8;z<5;z++){
      const room=stop.rooms[Math.floor((x+15)/10)];
      const wood=z<1&&['艺术教育馆','校史展厅','漆器展厅'].includes(room);
      const n=wood?5:1;
      for(let i=0;i<n;i++){
        const grain=Math.abs((x*7+z*13+i*17)%9);
        c.fillStyle=wood?'hsl(29 33% '+(46+grain)+'%)':'hsl(40 23% '+(76+grain*.43)+'%)';
        c.fillRect(x+.006,z+i/n+.006,.988,1/n-.012);
        if(wood){
          c.fillStyle='rgba(72,42,26,.14)';
          for(let j=0;j<5;j++)c.fillRect(x+.014+grain*j*.014,z+i/n+.03+j*.031,.38+j*.056,.009);
        }
      }
    }
    for(let j=0;j<3;j++){
      const left=j*10-15;
      for(const side of [left+.38,left+9.62]){
        c.fillStyle=trim;c.fillRect(side,-8,.047,9);
        c.fillStyle=brass;c.fillRect(side+.068,-8,.016,9);
      }
      if(directSun&&!['艺术教育馆','校史展厅','漆器展厅'].includes(stop.rooms[j])){
        c.save();c.translate(left,-7.5);c.transform(1,.17,0,1,0,0);
        const sun=c.createLinearGradient(0,0,5.6,0);
        sun.addColorStop(0,'rgba(255,242,183,.16)');sun.addColorStop(.56,'rgba(255,248,201,.63)');
        sun.addColorStop(1,'rgba(255,252,222,.29)');c.fillStyle=sun;
        for(let k=0;k<3;k++)for(let m=0;m<4;m++){
          const z=k*2.78+m*.58;
          c.fillRect(1.64,z,2.78,.535);c.fillRect(4.51,z,1.05,.535);
        }
        c.restore();
      }
    }
    for(const [x,z,w,d] of obstacles){
      const a=w-.23,b=d-.23;
      for(let i=0;i<12;i++){
        const r=.026*i;
        c.fillStyle='rgba(40,25,19,'+(.063-i*.004)+')';
        c.fillRect(x-a-r,z-b-r,2*(a+r),2*(b+r));
      }
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const floor=new T.Mesh(new T.PlaneGeometry(30,13),new T.MeshStandardMaterial({map,roughness:.7}));
    floor.position.set(0,0,-1.5);floor.rotation.x=-Math.PI/2;floor.name='校舍地面';scene.add(floor);
  }
  makeFloor();
  const precipitation=windowPrecipitation();
  function animate(dt){
    animateBook?.(dt);
    animateScreen?.(dt);
    animateBeads?.(dt);
    interactions.get(currentRoom())?.update?.(dt);
    animateStudio?.(dt);
    animatePaper?.(dt);
    if(!precipitation)return;
    const offset=precipitation.offset;
    offset.y=(offset.y+dt*(snow?.17:storm?1.93:1.27))%1;
    offset.x=(offset.x+dt*(snow?.039:storm?.53:.15))%1;
  }
  const batch=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.73}),parts.length);
  const matrix=new T.Matrix4();
  const dimensions=new T.Vector3();
  parts.forEach(([x,y,z,w,h,d,color,yaw],i)=>{
    matrix.makeRotationY(yaw).scale(dimensions.set(w,h,d)).setPosition(x,y,z);
    batch.setMatrixAt(i,matrix);batch.setColorAt(i,paint.set(color));
  });
  batch.name='室内建筑与家具';scene.add(batch);
  function clear(x,z){
    if(x<=-14.7||x>=37.68||z<=-7.7||z>=7.08)return false;
    if(z>=4.7&&Math.abs(x)>.78)return false;
    if(x>24.68&&x<28.32&&z<1.52)return false;
    if(x>=14.69&&x<22.4&&z<1.52&&z>.86)return false;
    return !obstacles.some(([u,v,w,d])=>Math.abs(x-u)<w&&Math.abs(z-v)<d);
  }
  function walk(dx,dz){
    if(dx||dz)interactions.get(currentRoom())?.cancel?.();
    const p=camera.position,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.09));
    for(let i=0;i<n;i++){
      if(clear(p.x+dx/n,p.z))p.x+=dx/n;
      if(clear(p.x,p.z+dz/n))p.z+=dz/n;
      p.y=1.61+(p.x>15&&p.z<1.2?rise:stairHeight(p.x));
    }
  }
  let disposed=false;
  function dispose(){
    if(disposed)return;
    disposed=true;
    const resources=new Set();
    scene.traverse(o=>{
      if(!o.isMesh)return;
      resources.add(o.geometry);
      if(o.material.map)resources.add(o.material.map);
      resources.add(o.material);
      if(o.isInstancedMesh)resources.add(o);
    });
    for(const resource of resources){
      resource.dispose();
      // These canvases are generated for the visit and never used outdoors.
      if(resource.isCanvasTexture)resource.image.width=resource.image.height=1;
    }
    prints.clear();glazing.length=0;interactions.clear();
    releaseMirror?.();
    animateScreen=animateBook=animateBeads=animatePaper=animateStudio=updateMirror=releaseMirror=null;
  }
  function currentRoom(){
    const p=camera.position;
    if(p.z>4.91)return '门厅 · 通往校园';
    if(p.x>=25)return p.z<1.2?'二层 · '+stop.annex:'二层连廊';
    if(p.x>15)return p.z<1.2?'二层 · '+stop.upper:p.x>=end?'二层平台':'楼梯 · 通往'+stop.upper;
    if(p.z<=1)return stop.rooms[Math.round(p.x/10)+1];
    if(registration&&Math.abs(p.x)>5&&Math.abs(p.x)<8.5)return '个性化学习长廊';
    if(registration&&Math.abs(p.x)<4.8)return '一层大厅 · 2023 级报到场景';
    return '参观走廊';
  }
  return {scene,camera,clear,walk,dispose,animate,
    prepareView(renderer){updateMirror?.(renderer);},
    get atExit(){return camera.position.z>=6.74;},
    get action(){return interactions.get(this.room)?.label;},
    interact(){interactions.get(this.room)?.activate();},
    endInspection(){interactions.get(this.room)?.cancel?.();},
    get view(){return interactions.get(this.room)?.view??camera;},
    get room(){return currentRoom();}
  };
}

// Small line drawings for the guide. Keep the explanatory text in the HUD,
// separate from the actual exhibit surfaces.
const schoolExhibits={
  '几何教室':['翻看勾股定理，算出三角形的斜边','M3 3V21H21ZM3 16H8V21M7 3L21 17'],
  '地理教室':['观察等高线，找出较陡的一侧','M2 14Q2 3 14 3T22 15Q20 21 12 21T2 14ZM7 13Q7 6 15 7T17 16Q9 19 7 13Z'],
  '美术教室':['看看远山、中景和近景怎样叠加','M2 19L9 6 14 15 17 10 22 19ZM16 5A2 2 0 1 1 20 5A2 2 0 1 1 16 5'],

  '校史展厅':['翻看三个年份，找找文庙和航天模型','M2 9L12 3 22 9H2M5 9V19M9 9V19M15 9V19M19 9V19M2 20H22'],
  '藏书馆':['看两本赠书的封面和镇尺上的团花','M3 4H18V17H5Q1 17 3 21H20V6M7 5V17M10 8H15'],
  '艺术教育馆':['在五幅画里找一找松鹤和古城雪景','M2 4H22V20H2ZM3 17L9 10 14 15 17 12 21 17M18 8A1.5 1.5 0 1 1 15 8A1.5 1.5 0 1 1 18 8'],
  '超山书院':['走近一副算盘，观察算珠怎样靠梁','M2 3H22V21H2ZM2 10H22M7 3V21M12 3V21M17 3V21M5 7H9M10 6H14M15 7H19M5 13H9M10 17H14M15 13H19M15 16H19'],
  '古籍室':['走近展台，低头翻阅平遥风物图册','M5 2H20V22H5ZM8 2V22M3 6H6M3 12H6M3 18H6M14 5H17V12H14Z'],
  '书法教室':['看笔锋起落，留意八种笔势的方向','M9 13L19 3Q23 1 21 5L11 15ZM9 13Q5 12 5 17L2 21Q12 21 11 15M14 20H22'],
  '普通教室':['对比正弦、余弦和倍角的波形','M2 12H22M12 2V22M2 12Q7 -3 12 12T22 12'],
  '计算机教室':['同一组数据，换三种图表来观察','M2 3H22V17H2ZM12 17V21M7 21H17M7 13V10M12 13V6M17 13V8'],
  '图书阅览室':['左桌看县衙大门，右桌看城隍庙戏楼','M2 5Q8 4 12 8Q16 4 22 5V18Q16 17 12 21Q8 17 2 18ZM12 8V21'],
  '会议室':['放下幕布，翻看三页校园纪事','M2 3H22M4 3V16H20V3M12 16V21M8 21H16M10 6L15 9.5 10 13Z'],
  '文旅实训室':['切换古城景点，试着讲一段导游词','M12 22Q-3 5 12 2Q27 5 12 22ZM15 9A3 3 0 1 1 9 9A3 3 0 1 1 15 9'],
  '推光漆艺工坊':['近看团花、双鱼和山月的描金纹样','M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 5Q12 12 19 12Q12 12 12 19Q12 12 5 12Q12 12 12 5Z'],
  '漆器展厅':['打开梅花漆盒，再依次拉开两层抽屉','M2 8L6 3H18L22 8V21H2ZM2 8H22M2 14H22M10 11H14M10 17H14'],
  '舞蹈练功房':['跟随花瓣灯数八拍，再试试加速','M8 17V5L20 2V14M8 17A3 3 0 1 1 2 17A3 3 0 1 1 8 17M20 14A3 3 0 1 1 14 14A3 3 0 1 1 20 14'],
  '客房实训室':['对照右边的样床，整理左边的练习床','M2 4V21M22 21V12Q22 9 19 9H11V14M2 14H22M2 18H22M8 10A2 2 0 1 1 4 10A2 2 0 1 1 8 10']
};

// Diagram of the game rooms. Use the same coordinates as the indoor collision
// model, including the offset stair and its upper landing.
export function createSchoolGuide(stop,canvas){
  const g=canvas.getContext('2d'),rooms=[...stop.rooms,stop.upper,stop.annex],seen=new Set();
  const icons=rooms.map(name=>new Path2D(schoolExhibits[name][1]));
  const route=stop.rooms.join(' / ')+'　→ 上楼 · '+stop.upper+' / '+stop.annex+'（示意）';
  function hint(room,touch){
    const exhibit=schoolExhibits[room.replace(/^二层 · /,'')];
    if(exhibit)return exhibit[0];
    if(room.startsWith('门厅'))return '继续向外走，返回校园';
    if(room==='二层平台'||room==='二层连廊')return '楼梯旁 · '+stop.upper+'　连廊尽头 · '+stop.annex;
    return touch?'按住方向键走动 · 拖动画面转头 · 点导览看楼层':route;
  }
  let previous='';
  function draw(eye){
    const {x,z}=eye.position,yaw=eye.rotation.y;
    const index=x>15?(z<1.2?(x>=28?4:3):-1):z<=1?Math.round(x/10)+1:-1;
    if(index>=0)seen.add(index);
    if(canvas.hidden)return;
    const key=[Math.round(x*9),Math.round(z*9),Math.round(yaw*45),index,seen.size].join(',');
    if(previous===key)return;
    previous=key;
    g.save();g.scale(2,2);
    g.fillStyle='#142d2c';g.fillRect(0,0,400,186);
    g.textAlign='left';g.textBaseline='middle';
    g.font='600 13px system-ui';g.fillStyle='#ffda98';
    g.fillText('校内参观图   ·   游戏示意',13,17);
    g.textAlign='right';g.fillStyle='#eaece4';g.fillText('已到访  '+seen.size+' / '+rooms.length,385,17);
    g.translate(14,35);
    g.fillStyle='#344c47';g.fillRect(0,83,372,35);
    g.textAlign='center';g.font='12px system-ui';
    const scale=372/53;
    for(let i=0;i<rooms.length;i++){
      const left=(i===4?43:i*10)*scale,width=10*scale,door=i===3?38.45*scale:left+width/2;
      const active=i===index;
      g.fillStyle=active?'#f4d39a':seen.has(i)?'#37665b':'#294542';
      g.fillRect(left+1,0,width-2,82);
      g.fillStyle=active?'#342d21':'#eaece4';
      g.save();g.translate(left+width/2-11,5);g.scale(.92,.92);
      g.strokeStyle=active?'#714820':'#ffda98';
      g.lineWidth=1.7;g.lineCap=g.lineJoin='round';g.stroke(icons[i]);g.restore();
      // Keep the name clear of the position arrow in the middle of a room.
      const markerY=(z+8)*9.08;
      const shiftName=active&&Math.abs(markerY-38)<16;
      g.fillText(rooms[i],left+width/2,shiftName?65:38,width-6);
      g.fillStyle=active?'#714820':'#b9d8ca';
      if(!shiftName)g.fillText((i>=3?'2F':'1F')+(seen.has(i)?'  ✓':''),left+width/2,57);
      g.fillStyle='#88ad9b';g.fillRect(door-scale,80,2*scale,4);
    }
    g.fillStyle='#e9d7b6';g.fillText('一层走廊',105,101);g.fillText('二层连廊',318,101);
    for(let i=0;i<11;i++)g.fillRect(214+4.2*i,87,1.5,27);
    g.fillStyle='#ffe2ae';g.fillText('楼梯 ↗',237,132);
    g.fillStyle='#47746b';g.fillRect(97,117,17,23);
    g.fillStyle='#c0dacf';g.fillText('返回校园',149,132);
    // The player's forward direction is local -Z. Positive Three.js yaw
    // turns to the left, opposite to the canvas rotation convention.
    g.translate((x+15)*scale,(z+8)*9.08);g.rotate(-yaw);
    g.beginPath();g.moveTo(0,-8);g.lineTo(6,6);g.lineTo(0,3.5);g.lineTo(-6,6);g.closePath();
    g.lineWidth=3;g.strokeStyle='#142728';g.stroke();g.fillStyle='#ff8157';g.fill();
    g.restore();
    canvas.setAttribute('aria-label','校内参观示意图，已到访 '+seen.size+' 个房间，共 '+rooms.length+' 个。'+
      (z>4.91?'当前在门厅':index>=0?'当前在'+rooms[index]:x>=25?'当前在二层连廊':x>15?'当前在楼梯或平台':'当前在走廊'));
  }
  return {draw,hint,get count(){return seen.size;}};
}
