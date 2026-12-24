import {parkedBike} from './bike-parking.js';
import * as T from 'three';
import {createTreeBatch} from './vegetation.js';
import {addParkedScooters,showParkedScooters} from './street-scooters.js';
import {stableDetailVisibility} from './render-stability.js';

export function addPingnanFurniture(parent,fixtures) {
  const root=new T.Group();
  root.name='平南路沿街设施';
  parent.add(root);
  const chunks=new Map(),chunkSize=144;
  for(const fixture of fixtures) {
    const key=[Math.floor(fixture.x/chunkSize),Math.floor(fixture.z/chunkSize)].join(',');
    if(!chunks.has(key))chunks.set(key,[]);
    chunks.get(key).push(fixture);
  }

  // Eight fabric panels with a shallow crown and a hanging hem.
  function umbrellaGeometry() {
    const vertices=[],colors=[];
    function triangle(a,b,c,tone) {
      vertices.push(...a,...b,...c);
      for(let i=0;i<3;i++)colors.push(tone,tone,tone);
    }
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4,b=(i+1)*Math.PI/4;
      const left=[Math.sin(a),0,Math.cos(a)],right=[Math.sin(b),0,Math.cos(b)];
      const rib=[(left[0]+right[0])*.23,.245,(left[2]+right[2])*.23];
      const tone=i%2===0?.78:1;
      triangle([0,.34,0],left,rib,tone);
      triangle([0,.34,0],rib,right,tone);
      triangle(rib,left,right,tone);
      const hem=[(left[0]+right[0])/2,-.105,(left[2]+right[2])/2];
      triangle(left,[left[0],-.065,left[2]],hem,tone*.84);
      triangle(left,hem,right,tone*.84);
      triangle(right,hem,[right[0],-.065,right[2]],tone*.84);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    return geometry;
  }

  // Slightly uneven clipped surfaces catch the light even where the hedge is
  // seen edge-on. Independent vertex colours keep the foliage from reading as concrete.
  function clippedHedgeGeometry() {
    const geometry=new T.BoxGeometry(1,1,1,18,5,6);
    const positions=geometry.attributes.position,colors=[],color=new T.Color();
    for(let i=0;i<positions.count;i++) {
      const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);
      const noise=Math.sin(x*183+y*95+z*317)*.5+.5;
      positions.setXYZ(i,x*(.985+noise*.025),y*(.97+noise*.065),z*(.965+noise*.075));
      color.set('#849654').multiplyScalar(.66+noise*.30+(y+.5)*.18);
      colors.push(color.r,color.g,color.b);
    }
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    return geometry;
  }
  function canopyGeometry() {
    const triangles=[],colors=[];
    const corners=[[-1.3,0,-1.1],[-1.3,0,1.1],[1.3,0,1.1],[1.3,0,-1.1]];
    const top=[0,.60,0];
    for(const [i,a] of corners.entries()){
      const b=corners[(i+1)%4];
      const hemA=[a[0],-.15,a[2]],hemB=[b[0],-.15,b[2]];
      triangles.push(...a,...b,...top,...a,...hemA,...hemB,...a,...hemB,...b);
      const tone=i%2?.86:.99;
      for(let j=0;j<3;j++)colors.push(tone,tone,tone);
      for(let j=0;j<6;j++)colors.push(.76,.76,.76);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(triangles,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    return geometry;
  }
  function noParkingLabel() {
    const canvas=document.createElement('canvas');canvas.width=384;canvas.height=608;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#27558a';ctx.fillRect(0,0,384,608);
    ctx.strokeStyle='#edeee4';ctx.lineWidth=6;ctx.strokeRect(12,12,360,584);
    ctx.beginPath();ctx.moveTo(13,362);ctx.lineTo(371,362);ctx.stroke();
    ctx.strokeStyle='#bc4f48';ctx.lineWidth=22;
    ctx.beginPath();ctx.arc(192,185,123,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.moveTo(105,98);ctx.lineTo(279,272);ctx.moveTo(279,98);ctx.lineTo(105,272);ctx.stroke();
    ctx.fillStyle='#f4f1e2';ctx.font='bold 69px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText('全段禁停',192,425,320);
    ctx.fillText('违者',117,518,154);
    // The lower line in the photo ends in a camera pictogram.
    ctx.strokeStyle='#eeeee1';ctx.lineWidth=4;
    ctx.strokeRect(218,489,99,60);ctx.strokeRect(238,479,31,10);
    ctx.beginPath();ctx.arc(273,519,21,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.arc(273,519,13,0,Math.PI*2);ctx.stroke();
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    return new T.MeshStandardMaterial({map:texture,roughness:.66});
  }

  function carCoverGeometry() {
    // Hood, windscreen, roof and tail of the covered vehicle, in longitudinal section.
    const profile=[
      [-2.25,.43,.45],[-2.17,.59,.74],[-1.83,.74,.84],[-1.42,.82,.87],
      [-.94,1.04,.89],[-.51,1.48,.90],[-.21,1.59,.90],[.85,1.63,.90],
      [1.53,1.59,.89],[1.87,1.51,.86],[2.09,1.29,.79],[2.21,.94,.65],[2.25,.67,.44],
    ];
    const positions=[],colors=[],indices=[],lengthDivisions=80,archDivisions=36;
    let section=0;
    for(let i=0;i<=lengthDivisions;i++){
      const x=-2.25+4.5*i/lengthDivisions;
      while(section<profile.length-2&&x>profile[section+1][0])section++;
      const a=profile[section],b=profile[section+1],fraction=(x-a[0])/(b[0]-a[0]);
      const top=a[1]+fraction*(b[1]-a[1]),width=a[2]+fraction*(b[2]-a[2]);
      for(let j=0;j<=archDivisions;j++){
        const theta=(j/archDivisions-.5)*Math.PI;
        const side=Math.sin(theta),heightFraction=Math.pow(Math.max(0,Math.cos(theta)),.81);
        const sideWeight=Math.pow(Math.abs(side),1.6);
        const hem=.153+.037*Math.sin(x*3.7+side)+.035*Math.cos(x*1.9);
        const phase=x*13+heightFraction*(7+2*Math.sin(x*1.4))+side*.9;
        const fold=Math.cos(phase)+.52*Math.sin(phase*1.83+.7);
        const mirrorBulge=.045*Math.exp(-((x+.65)**2)/.052-((heightFraction-.65)**2)/.065);
        const radius=width+sideWeight*(.021*fold+mirrorBulge);
        const z=Math.sign(side)*Math.pow(Math.abs(side),.61)*radius;
        const y=hem+(top-hem)*heightFraction+.008*Math.sin(phase*1.4)*heightFraction;
        positions.push(x,y,z);
        const hemShade=j===0||j===archDivisions?.72:1;
        const tone=(.86+heightFraction*.12+sideWeight*.067*fold)*hemShade;
        colors.push(tone,tone,tone);
        if(i&&j){
          const n=i*(archDivisions+1)+j,prev=n-archDivisions-1;
          indices.push(prev-1,prev,n,prev-1,n,n-1);
        }
      }
    }
    // Tucked ends keep the cloth closed when viewed from the road on either side.
    for(const column of [0,lengthDivisions]){
      const cap=positions.length/3;
      positions.push(profile[column===0?0:profile.length-1][0],.23,0);colors.push(.70,.70,.70);
      const start=column*(archDivisions+1);
      for(let j=0;j<archDivisions;j++){
        if(column===0)indices.push(cap,start+j+1,start+j);
        else indices.push(cap,start+j,start+j+1);
      }
    }
    const geometry=new T.BufferGeometry();geometry.setIndex(indices);
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    return geometry;
  }

  const box=new T.BoxGeometry(1,1,1), tube=new T.CylinderGeometry(.5,.5,1,8);
  const wheel=new T.TorusGeometry(.30,.024,5,18), umbrella=umbrellaGeometry();
  const hedge=clippedHedgeGeometry(),canopy=canopyGeometry();
  const plate=new T.PlaneGeometry(1,1);
  const carCover=fixtures.some(p=>p.kind==='covered-car')?carCoverGeometry():null;
  const signLabel=fixtures.some(p=>p.kind==='no-parking')?noParkingLabel():null;
  const furniture=new T.MeshStandardMaterial({roughness:.78,metalness:.09});
  const fabric=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.94});
  const privet=new T.MeshStandardMaterial({vertexColors:true,roughness:1});
  const light=new T.MeshStandardMaterial({color:'#f5e5c7',emissive:'#ffd590',emissiveIntensity:0,roughness:.65});
  light.userData.streetLamp=true;
  const streetLights=[];
  const types={
    box:[box,furniture],tube:[tube,furniture],wheel:[wheel,furniture],
    fabric:[umbrella,fabric],light:[box,light],canopy:[canopy,fabric],hedge:[hedge,privet],
    plate:[plate,signLabel],carCover:[carCover,fabric],
  };
  const views=[],scooterGroups=[],treeResources=new Set();
  const transform=new T.Object3D(),local=new T.Matrix4(),world=new T.Matrix4(),up=new T.Vector3(0,1,0);

  for(const entries of chunks.values()) {
    const group=new T.Group(),batches=new Map(),parked=[],elevations=new Map();
    const trees=createTreeBatch(group,{leafDensity:18});
    const bounds=new T.Box3();
    root.add(group);
    const lampSupports=[];
    let parking=null;
    function record(kind,color) {
      transform.updateMatrix();
      if(!batches.has(kind))batches.set(kind,[]);
      batches.get(kind).push([new T.Matrix4().multiplyMatrices(world,transform.matrix),color,parking]);
    }
    function shape(kind,color,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
      transform.position.set(x,y,z);
      transform.rotation.set(rx,ry,rz,'YXZ');
      transform.scale.set(w,h,d);
      record(kind,color);
    }
    const block=(color,...dimensions)=>shape('box',color,...dimensions);
    function rod(color,a,b,width) {
      const start=new T.Vector3(...a),end=new T.Vector3(...b);
      const delta=end.clone().sub(start);
      transform.position.copy(start).add(end).multiplyScalar(.5);
      transform.scale.set(width,delta.length(),width);
      transform.quaternion.setFromUnitVectors(up,delta.normalize());
      record('tube',color);
    }
    function streetTree(p,v) {
      const h=5.4+.27*(v%6);
      trees.tree({x:p.x,z:p.z,base:p.y+.04,height:h,crown:3.95+.24*(v%5)});
      block('#655a49',0,.018,0,1.4,.032,1.2);
      for(const z of [-.56,.56])block('#aba99d',0,.052,z,1.4,.08,.08);
      for(const x of [-.66,.66])block('#aba99d',x,.052,0,.08,.08,1.06);
      // The grille is open at the trunk.
      for(let i=-6;i<=6;i++) {
        const x=i*.092;
        if(Math.abs(x)>.24)block('#687168',x,.053,0,.033,.03,1.04);
        else for(const side of [-1,1])block('#687168',x,.053,side*.39,.033,.03,.25);
      }
    }
    function bicycle(x,color) {
      const rear=[x,.326,-.54],front=[x,.326,.54],crank=[x,.36,-.02];
      const seat=[x,.88,-.23],head=[x,.85,.35],handle=[x,1.04,.37];
      for(const centre of [rear,front]) {
        shape('wheel','#363c3e',...centre,1,1,1,0,Math.PI/2);
        for(let i=0;i<5;i++) {
          const dy=.28*Math.cos(i*Math.PI/5),dz=.28*Math.sin(i*Math.PI/5);
          rod('#a9b1ad',[x,centre[1]-dy,centre[2]-dz],[x,centre[1]+dy,centre[2]+dz],.009);
        }
      }
      for(const [a,b] of [[rear,seat],[rear,crank],[crank,seat],[crank,head],[head,front],[seat,head],[head,handle]])rod(color,a,b,.037);
      block('#393e3d',x,.9,-.23,.17,.08,.28);
      block('#505957',x,1.04,.37,.55,.044,.046);
      for(const side of [-1,1])block('#333936',x+side*.135,.33,side*.10-.02,.14,.032,.072);
      // The rear carrier and reflector are visible between parked vehicles.
      block('#69746f',x,.68,-.48,.21,.028,.31);
      block('#ab5044',x,.62,-.67,.055,.05,.026);
    }
    function cycleBay(p,v) {
      const c=Math.cos(p.angle),s=Math.sin(p.angle);
      const offsets=v%3===0?[-1.18,1.02]:[-1.45,.02,1.47];
      for(const [i,x] of offsets.entries()){
        if((v+i)%3===0) {
          const tint=['#6c9398','#a06855','#799175'][v%3];
          parking=parkedBike('bicycle',p.x+x*c,p.y,p.z-x*s,p.angle+Math.PI,tint);
          bicycle(x,tint);
          parking=null;
        }else if(showParkedScooters){
          const z=(i%2-.5)*.09, u=p.x+x*c+z*s, w=p.z-x*s+z*c;
          parked.push({u,v:w,angle:p.angle+.075*((i+v)%3-1)});
          elevations.set(u+','+w,p.y);
        }
      }
      // A faded painted L at each corner of the parking strip.
      for(const x of [-2.31,2.31])for(const z of [-.89,.89]){
        block('#d4ccaf',x,.012,z*.85,.055,.014,.28);
        block('#d4ccaf',x*.93,.012,z,.34,.014,.055);
      }
    }
    function cargoTrike() {
      // The shop photo shows an open, silvery drop-side bed with a raised tube rail.
      // Local x follows the parked vehicle, with the tailgate at the negative end.
      const frame='#4c5353',sheet='#acb5b6',rim='#c6ccca',rubber='#353838';
      function tyre(x,z) {
        shape('tube',rubber,x,.297,z,.585,.142,.585,Math.PI/2);
        for(const side of [-1,1]){
          shape('tube','#909a9c',x,.297,z+side*.065,.355,.031,.355,Math.PI/2);
          shape('tube',frame,x,.297,z+side*.081,.145,.042,.145,Math.PI/2);
        }
      }
      tyre(-.65,-.576);tyre(-.65,.576);tyre(1.12,0);
      rod(frame,[-.65,.30,-.575],[-.65,.30,.575],.095);
      block(frame,-.21,.418,0,2.14,.113,.57);
      block('#727f80',.41,.496,0,.40,.25,.57);
      // Floor, interior, stamped side ribs, tail latches and the raised cargo rails.
      block('#909a99',-.55,.64,0,1.77,.115,1.22);
      for(let i=0;i<8;i++)block('#a8afab',-1.32+i*.216,.705,0,.035,.017,1.08);
      for(const side of [-1,1]){
        const z=side*.595;
        block(sheet,-.55,.825,z,1.78,.30,.046);
        block(rim,-.55,.963,z,1.80,.036,.061);
        for(const x of [-1.37,-.97,-.55,-.13,.27])block('#9ba4a5',x,.828,z+side*.026,.044,.22,.013);
        rod(rim,[-1.385,1.155,z],[.31,1.155,z],.035);
        for(const x of [-1.385,-.55,.31])rod(rim,[x,.968,z],[x,1.155,z],.034);
        block('#606769',-.65,.606,side*.60,.73,.057,.19);
        block('#8a3c37',-1.452,.596,side*.45,.052,.09,.153);
        block('#857d65',-1.455,.82,side*.49,.033,.122,.043);
      }
      for(const x of [-1.425,.333]){
        block(sheet,x,.837,0,.05,.31,1.20);
        rod(rim,[x,1.155,-.595],[x,1.155,.595],.035);
      }
      // Step-through driving position and fork are visibly distinct from the bed.
      block('#545e60',.74,.322,0,.55,.056,.50);
      block('#748789',.512,.62,0,.30,.23,.57);
      block(rubber,.48,.775,0,.387,.093,.66);
      block(rubber,.332,.902,0,.072,.228,.60,0,0,-.105);
      for(const z of [-.104,.104]){
        rod('#9da9a8',[1.12,.30,z],[.958,.887,z],.046);
      }
      rod(frame,[.961,.785,0],[.887,1.057,0],.057);
      rod(frame,[.887,1.054,-.323],[.887,1.054,.323],.042);
      block('#727f81',1.049,.826,0,.164,.145,.204);
      block('#e4ddbf',1.133,.824,0,.02,.105,.15);
    }
    function lamp() {
      // The thin two-piece bracket and foot must survive the mobile trim filter.
      const first=batches.get('tube')?.length??0;
      shape('tube','#757d79',0,.095,0,.34,.19,.34);
      shape('tube','#7e8987',0,2.92,0,.14,5.81,.14);
      rod('#84908e',[0,5.62,0],[0,5.99,.66],.098);
      rod('#87928f',[0,5.99,.66],[0,6.06,1.40],.074);
      for(let j=first;j<batches.get('tube').length;j++)lampSupports.push(j);
      block('#5d6868',0,6.04,1.45,.30,.13,.65);
      shape('light','#ffffff',0,5.972,1.48,.245,.022,.52);
    }
    function grate() {
      block('#575f5d',0,.013,0,1.39,.026,.44);
      for(const z of [-.193,.193])block('#838981',0,.033,z,1.38,.025,.041);
      for(let i=-7;i<=7;i++)block('#889088',i*.091,.035,0,.034,.018,.375);
    }
    function clippedHedge(v) {
      block('#736b53',0,.05,0,3.6,.10,1.1);
      for(const side of [-1,1]){
        block('#acaa9c',0,.094,side*.505,3.6,.18,.09);
        block('#a4a395',side*1.755,.094,0,.09,.18,.94);
      }
      for(let i=0;i<4;i++){
        const x=(i-1.5)*.84;
        shape('hedge',i%3===0?'#e1e6c5':'#f1f0df',x,.52,0,.86,.68+((i+v)%3)*.025,.91);
      }
    }
    function foldingCanopy() {
      shape('canopy','#387cb4',0,2.05,0,1,1,1);
      for(const x of [-1.24,1.24])for(const z of [-1.04,1.04]){
        block('#b7b8ab',x,.98,z,.045,1.96,.045);
        block('#d8d8ce',x,.033,z,.093,.064,.093);
        block('#657c88',x,1.30,z,.058,.06,.058);
      }
      // The crossed scissor links are visible below the fabric valance.
      for(const sign of [-1,1]){
        const x=sign*1.24,z=sign*1.04;
        for(let i=0;i<2;i++){
          const lo=i-1,hi=i;
          for(const invert of [false,true]){
            const lowY=invert?1.70:1.96,highY=invert?1.96:1.70;
            rod('#aeb8b5',[lo*1.24,lowY,z],[hi*1.24,highY,z],.025);
            rod('#aeb8b5',[x,lowY,lo*1.04],[x,highY,hi*1.04],.025);
          }
        }
      }
    }
    function noParking() {
      shape('tube','#899795',0,.047,0,.24,.094,.24);
      shape('tube','#949f98',0,1.42,-.032,.074,2.84,.074);
      block('#bac0ba',0,2.47,.049,.686,1.08,.031);
      shape('plate','#ffffff',0,2.47,.068,.68,1.074,1);
      for(const y of [2.14,2.78]){
        block('#949e98',0,y,.020,.62,.046,.026);
        block('#939e99',0,y,-.050,.124,.055,.066);
      }
    }
    function coveredCar() {
      for(const x of [-1.43,1.38])for(const side of [-1,1]){
        const z=side*.754;
        shape('tube','#343637',x,.30,z,.596,.18,.596,Math.PI/2);
        shape('tube','#858889',x,.30,z+side*.090,.36,.012,.36,Math.PI/2);
      }
      block('#474a4a',0,.282,0,3.84,.21,1.43);
      shape('carCover','#cdced0',0,0,0,1,1,1);
      for(const side of [-1,1])
        rod('#797b7a',[.18,.126,side*.72],[.26,.17,side*.894],.028);
    }
    function chalkboard() {
      for(const x of [-.315,.315])for(const side of [-1,1])
        rod('#9d7b56',[x,.02,side*.209],[x,.99,0],.045);
      block('#ab885f',0,.625,.091,.68,.69,.049,-.21);
      block('#364344',0,.624,.118,.597,.59,.014,-.21);
      for(let i=0;i<3;i++)block('#bfbfa9',-.026,.71-i*.105,.112+i*.023,.27+(i%2)*.12,.014,.014,-.21);
      block('#bcb69b',.001,.814,.093,.40,.011,.014,-.21);
    }
    function crates(v) {
      const colors=['#718a75','#747f94','#ab795b'];
      for(let i=0;i<2;i++) {
        const x=(i-.5)*.47,w=.43,d=.51,y=i===1&&v%2===0?.20:0;
        if(y)block('#a98f6e',x,.10,0,w,.20,d);
        block('#614f42',x,.037+y,0,w,.062,d);
        for(const side of [-1,1]) {
          for(let k=0;k<3;k++) {
            block(colors[(v+i)%3],x,.085+y+k*.07,side*d/2,w,.047,.028);
            block(colors[(v+i)%3],x+side*w/2,.085+y+k*.07,0,.024,.047,d);
          }
          for(const end of [-1,1])block(colors[(v+i)%3],x+end*(w/2-.019),.145+y,side*(d/2-.019),.032,.26,.032);
        }
      }
    }
    function bakeryRack() {
      const steel='#979b97';
      for(const x of [-.445,.445])for(const z of [-.27,.27])
        shape('tube',steel,x,.44,z,.027,.88,.027);
      for(const h of [.33,.82]){
        block('#a6a9a3',0,h,0,.94,.029,.59);
        for(const z of [-.275,.275])block(steel,0,h-.028,z,.94,.050,.027);
      }
      const labels=['#d4ab4e','#a75c49','#cf9a4c','#dfd9bd','#9baeb3'];
      for(const [row,z] of [-.107,.096].entries())for(let j=0;j<6;j++){
        if(row===0&&j===5)continue;
        const x=(j-2.5)*.129, h=.15+((row+j)%3)*.023;
        shape('tube','#e3d9bd',x,.836+h/2,z,.105,h,.105);
        shape('tube',labels[(row*3+j)%5],x,.846+h*.39,z,.107,h*.55,.107);
        shape('tube','#d6d6c9',x,.846+h,z,.091,.019,.091);
      }
      for(const [i,x] of [-.314,.32].entries()){
        shape('tube',i?'#b5543d':'#ca963c',x,.503,.025,.184,.291,.184);
        shape('tube','#b24a39',x,.658,.025,.18,.035,.18);
      }
      for(const [x,z,w,h,d] of [[-.07,.035,.29,.23,.32],[.139,-.07,.15,.18,.25]]){
        block('#b49671',x,.346+h/2,z,w,h,d);
        block('#c9b08b',x,.35+h,z,.037,.006,d);
      }
    }
    function parasol(p,v) {
      block('#999e95',0,.071,0,.39,.142,.39);
      shape('tube','#a5aaa4',0,1.05,0,.046,2.04,.046);
      const canvasColor=p.shopId==='B0K6BKBDJ5'?'#cfcbbf':['#b95946','#748c83','#b99565','#647e98'][v%4];
      shape('fabric',canvasColor,0,2.02,0,1,1,1);
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4;
        rod('#97988b',[0,1.87,0],[Math.sin(a)*.59,2.21,Math.cos(a)*.59],.016);
      }
      shape('tube','#bdbcb0',0,2.39,0,.045,.069,.045);
    }
    for(const [i,p] of entries.entries()){
      const v=Math.abs(Math.trunc(p.variant??i));
      local.makeRotationY(p.angle);world.copy(local).setPosition(p.x,p.y,p.z);
      bounds.expandByPoint(new T.Vector3(p.x,p.y,p.z));
      switch(p.kind){
        case 'tree': streetTree(p,v);break;
        case 'cycle-bay': cycleBay(p,v);break;
        case 'cargo-trike': if(showParkedScooters)cargoTrike();break;
        case 'covered-car': coveredCar();break;
        case 'lamp': lamp();break;
        case 'curb-detail': grate();break;
        case 'hedge': clippedHedge(v);break;
        case 'canopy': foldingCanopy();break;
        case 'no-parking': noParking();break;
        case 'board': chalkboard();break;
        case 'crate': if(p.shopId==='B0K6BKBDJ5')bakeryRack();else crates(v);break;
        case 'umbrella': parasol(p,v);break;
      }
    }
    const foliage=trees.finish();
    foliage.traverse(mesh=>{if(mesh.isMesh){treeResources.add(mesh.geometry);treeResources.add(mesh.material);}});
    if(parked.length)scooterGroups.push(addParkedScooters(group,parked,(x,z)=>elevations.get(x+','+z)));
    const color=new T.Color();
    for(const [kind,items] of batches){
      const [geometry,material]=types[kind];
      const mesh=new T.InstancedMesh(geometry,material,items.length);
      mesh.name='平南路街具 · '+kind;
      for(const [index,[matrix,shade,bike]] of items.entries()){
        if(kind==='light'){
          const source=new T.Vector3().setFromMatrixPosition(matrix);
          source.y-=.23;
          streetLights.push(source);
        }
        bike?.bind(mesh,index);
        mesh.setMatrixAt(index,matrix);mesh.setColorAt(index,color.set(shade));
      }
      if(kind==='tube'&&lampSupports.length)mesh.userData.lampSupports=lampSupports;
      mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();
      group.add(mesh);
    }
    bounds.expandByScalar(7);
    views.push({group,bounds});
  }

  let disposed=false;
  return {root,streetLights,
    setNight(night){light.emissiveIntensity=night?1.7:0;},
    update(camera){
      let changed=false;
      for(const {group,bounds} of views){
        const show=stableDetailVisibility(group.visible,bounds.distanceToPoint(camera.position),380,480);
        if(group.visible!==show){group.visible=show;changed=true;}
      }
      return changed;
    },
    dispose(){
      if(disposed)return;
      disposed=true;root.removeFromParent();
      root.traverse(mesh=>{if(mesh.isInstancedMesh)mesh.dispose();});
      scooterGroups.forEach(group=>group.dispose());
      signLabel?.map.dispose();signLabel?.dispose();
      carCover?.dispose();
      for(const resource of [box,tube,wheel,umbrella,hedge,canopy,plate,furniture,fabric,privet,light,...treeResources])resource.dispose();
    },
  };
}
