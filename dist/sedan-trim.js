import * as T from 'three';

export function buildUtilityWheelFace({s,strip,ring,cylinder}){
  const polished=0xd2d8d8,pearl=0xc8cdcb,graphite=0x272d31;
  ring(s*.124,.207,.269,pearl);
  ring(s*.126,.207,.215,polished);
  ring(s*.125,.267,.272,graphite);
  for(let i=0;i<5;i++){
    const base=(i+.5)*Math.PI*2/5;
    // Raised central rib with two bevels. The casting broadens at the rim,
    // where its trailing edge cuts a black notch across the painted annulus.
    const ribs=[[.032,0,.46,.126],[.077,.014,.34,.135],[.13,.065,.212,.14],
      [.19,.096,.162,.146],[.214,.091,.19,.143],[.246,.074,.218,.136],[.261,.06,.214,.129]];
    const band=(lo,hi,d1,d2,tint)=>strip(s,ribs.map(([r,t,w,x])=>[
      [r,base+t+lo*w,x+d1],[r,base+t+hi*w,x+d2]
    ]),tint);
    band(-1,-.81,-.016,-.003,0x41494e);
    band(-.81,.54,-.003,.001,graphite);
    band(.54,.79,.001,.002,0x737c7d);
    band(.79,1,.002,-.005,polished);
    for(const dir of [-1,1]){
      strip(s,[[[.203,base+dir*.135,.129],[.209,base+dir*.19,.128]],
        [[.25,base+dir*.102,.128],[.263,base+dir*.154,.128]]],graphite);
    }
  }
  cylinder(s*.129,.060,.012,graphite,40);
  ring(s*.137,.043,.046,polished);
  cylinder(s*.137,.040,.003,0x363c40,40);
  for(let i=0;i<5;i++){
    const a=(i+.5)*Math.PI*2/5;
    cylinder(s*.139,.006,.004,0x7c8182,8,.053*Math.cos(a),.053*Math.sin(a));
  }
}

// A thin rounded sheet can bend toward the driver, or lean back into the
// centre console. Its backing is shaped with the exact same surface.
function sedanDisplay(group,width,height,pixels,point){
  const canvas=globalThis.document?.createElement('canvas');
  const w=pixels,h=Math.round(pixels*height/width);
  if(canvas){canvas.width=w;canvas.height=h;}
  const ctx=canvas?.getContext('2d'),map=ctx?new T.CanvasTexture(canvas):null;
  if(map)map.colorSpace=T.SRGBColorSpace;
  const cols=32,rows=8,positions=[],uv=[],indices=[];
  const radius=Math.min(.012,height*.12);
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols, v=j/rows, y=(v-.5)*height;
    const d=Math.max(0,Math.abs(y)-height/2+radius);
    const hw=width/2-radius+Math.sqrt(Math.max(0,radius*radius-d*d));
    const x=(2*u-1)*hw;
    positions.push(...point(x,y));uv.push(x/width+.5,v);
    const k=j*(cols+1)+i;
    if(i&&j)indices.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);
  const mat=new T.MeshBasicMaterial({map,toneMapped:false});
  group.add(new T.Mesh(geo,mat));
  return {ctx,map,w,h};
}

export function buildUtilityCockpit(spec,{cockpit,wheel,eye,box,oval,line,surface,detail,series}){
  const h=eye.y, dx=eye.x;
  const leather=0x30353a,shadow=0x161a1e,alloy=0xaeb7bd,blackGlass=0x172023;
  const stone=0x827469,thread=0xb1a495;
  const panel=(x,y,z,w,t,d,col,tilt=0)=>box(x,y,z,w,t,d,col,detail,cockpit,tilt);
  // A single loft wraps from the windshield base over the top roll and
  // returns under the dash. The ends sweep back into the door pads.
  const section=[[-1.24,-.285],[-1.09,-.235],[-.92,-.219],[-.75,-.224],
    [-.659,-.233],[-.643,-.255],[-.662,-.279],[-.70,-.303],[-.705,-.411],
    [-.67,-.424],[-.646,-.436],[-.645,-.441],[-.655,-.462],[-.697,-.482],[-.76,-.55],[-.90,-.64]];
  for(let j=1;j<section.length;j++){
    const [za,ya]=section[j-1],[zb,yb]=section[j];
    surface(40,2,(u,v)=>{
      const x=(2*u-1)*.923,edge=(Math.abs(x)/.923)**3;
      return [x,h+ya+(yb-ya)*v-.013*edge,za+(zb-za)*v+.112*edge];
    },j<7?leather:j<11?blackGlass:j===11?alloy:stone,detail,cockpit);
  }
  // Wrap the toe board down to the transmission tunnel and sill carpet.
  panel(0,h-.642,-.666,1.734,.375,.088,shadow,-.13);
  panel(0,h-.791,-.108,1.74,.066,1.31,shadow);
  for(const s of [-1,1]){
    // Door cap, seam, pull handle and lower pocket.
    panel(s*.884,h-.525,.03,.139,.44,1.60,leather);
    panel(s*.856,h-.60,-.712,.122,.425,.437,leather);
    surface(4,24,(u,v)=>{
      const z=-1.07+1.85*v,x=.806+.109*u;
      return [s*x,h-.241+.058*v-.015*u*u,z];
    },leather,detail,cockpit);
    line([[s*.806,h-.241,-1.07],[s*.807,h-.215,-.23],[s*.806,h-.183,.78]],.011,shadow,detail,cockpit);
    line([[s*.842,h-.341,-.58],[s*.841,h-.334,-.30],[s*.858,h-.329,.58]],.039,leather,detail,cockpit);
    line([[s*.819,h-.355,-.579],[s*.819,h-.347,-.26],[s*.835,h-.344,.55]],.004,thread,detail,cockpit);
    line([[s*.826,h-.458,-.43],[s*.789,h-.448,-.34],[s*.794,h-.44,-.18]],.015,alloy,detail,cockpit);
    line([[s*.833,h-.488,-.52],[s*.810,h-.518,-.30],[s*.796,h-.543,.20]],.029,stone,detail,cockpit);
    line([[s*.859,h-.33,-1.14],[s*.758,h-.074,-.69],[s*.677,h+.148,-.35]],.027,leather,detail,cockpit);
    line([[s*.677,h+.148,-.35],[s*.652,h+.190,-.03],[s*.642,h+.192,.40]],.033,leather,detail,cockpit);
  }
  panel(0,h+.219,.079,1.38,.043,.75,leather);
  panel(0,h+.195,-.306,1.362,.031,.068,leather,-.20);
  line([[0,h+.184,-.328],[0,h+.159,-.370],[0,h+.134,-.43]],.012,shadow,detail,cockpit);
  panel(0,h+.113,-.444,.202,.054,.031,shadow);
  panel(0,h+.113,-.425,.185,.041,.003,0x899594);

  // The free-standing instrument lens has a forward-set centre, curved wings
  // facing the driver and a taller crown in the middle.
  const dialW=.438,dialH=.115;
  const clusterPoint=(x,y)=>{
    const q=x/(dialW/2);
    return [dx+x,h-.165+y*(1-.18*q*q)-.010*q*q,-.737+.049*q*q-.065*y];
  };
  surface(42,7,(u,v)=>{
    const [x,y,z]=clusterPoint((u-.5)*(dialW+.015),(v-.5)*(dialH+.012));
    return [x,y,z-.005];
  },shadow,detail,cockpit);
  line(series(32,t=>clusterPoint((t-.5)*(dialW+.008),dialH*.53)),.003,0x566065,detail,cockpit);
  const dial=sedanDisplay(cockpit,dialW,dialH,832,clusterPoint);
  panel(dx,h-.235,-.727,.229,.043,.046,leather);

  // Main infotainment panel shares one flush black-glass band with the
  // passenger display. A shallow slot vent sits directly below the displays.
  const inf=sedanDisplay(cockpit,.407,.125,640,(x,y)=>[.058+x,h-.317+y,-.635-.185*y]);
  if(inf.ctx){
    const map=inf.ctx,W=inf.w,H=inf.h;
    map.fillStyle='#141b20';map.fillRect(0,0,W,H);
    map.fillStyle='#252f34';map.fillRect(73,9,W-81,H-18);
    map.strokeStyle='#435154';map.lineWidth=3;
    for(let i=0;i<11;i++){
      map.beginPath();map.moveTo(88+i*48,8);map.lineTo(68+i*48,H-10);map.stroke();
    }
    for(let i=0;i<5;i++){
      map.beginPath();map.moveTo(76,30+i*40);map.lineTo(W-9,9+i*40);map.stroke();
    }
    map.lineWidth=6;map.strokeStyle='#739fae';map.beginPath();map.moveTo(157,H-10);
    map.lineTo(252,H*.59);map.lineTo(355,H*.59);map.lineTo(398,27);map.stroke();
    map.fillStyle='#e3edf0';map.beginPath();map.moveTo(303,H*.47);map.lineTo(286,H*.68);
    map.lineTo(303,H*.61);map.lineTo(321,H*.68);map.fill();
    map.font='19px sans-serif';map.fillText('平遥',458,90);
    map.strokeStyle='#c3ccd0';map.lineWidth=3;
    for(let i=0;i<3;i++){
      const y=31+54*i;map.strokeRect(19,y,25,20);
      map.fillStyle='#8c9ba1';map.fillRect(21,y+7+i*2,16,3);
    }
    inf.map.needsUpdate=true;
  }
  line([[-.126,h-.395,-.663],[.183,h-.395,-.669],[.615,h-.400,-.627]],.009,shadow,detail,cockpit);
  panel(dx+.233,h-.286,-.634,.035,.065,.032,shadow,-.3);
  panel(dx+.233,h-.279,-.615,.032,.035,.009,alloy,-.3);

  const consolePoint=(x,y)=>[.029+x,h-.464+.60*y,-.413-.80*y];
  panel(.029,h-.477,-.423,.221,.236,.022,leather,-.927);
  panel(.029,h-.562,-.21,.226,.117,.38,shadow,-.14);
  oval(.029,h-.552,.006,.118,.059,.207,leather,detail,cockpit);
  const climate=sedanDisplay(cockpit,.204,.221,288,consolePoint);
  if(climate.ctx){
    const ctl=climate.ctx;
    ctl.fillStyle='#151d21';ctl.fillRect(0,0,climate.w,climate.h);
    ctl.textAlign='center';ctl.fillStyle='#b7c4c9';ctl.font='18px sans-serif';ctl.fillText('空 调',144,48);
    ctl.font='bold 41px sans-serif';ctl.fillStyle='#ecf0ed';ctl.fillText('22°',76,118);ctl.fillText('22°',211,118);
    for(const x of [52,186]){
      ctl.fillStyle='#a9665c';ctl.fillRect(x,145,22,3);ctl.fillStyle='#6a9db0';ctl.fillRect(x+23,145,22,3);
    }
    for(let i=0;i<4;i++){ctl.fillStyle=i<2?'#b5c6c9':'#536165';ctl.fillRect(88+i*29,201-i*6,16,8+i*6);}
    climate.map.needsUpdate=true;
  }

  wheel.position.set(dx,h-.203,-.444);
  const ring=series(80,t=>{
    const a=2*Math.PI*t;
    return [.167*Math.sin(a),.165*Math.cos(a),-.010*Math.cos(a)];
  });
  line(ring,.018,shadow,detail,wheel);
  for(const s of [-1,1]){
    line(series(18,t=>{
      const a=Math.PI*(.36+t*.30);
      return [s*.166*Math.sin(a),.164*Math.cos(a),.002-.01*Math.cos(a)];
    }),.020,leather,detail,wheel);
    line([[s*.047,-.009,.011],[s*.094,-.008,.003],[s*.133,.001,0],[s*.161,.013,0]],.018,alloy,detail,wheel);
    oval(s*.110,.008,.009,.044,.024,.015,shadow,detail,wheel);
    box(s*.108,.009,.025,.016,.005,.004,alloy,detail,wheel);
    line([[s*.037,-.047,.005],[s*.033,-.087,.001],[s*.020,-.146,0]],.009,alloy,detail,wheel);
  }
  oval(0,0,.014,.062,.059,.025,leather,detail,wheel);
  line(series(44,t=>{
    const a=t*Math.PI*2;return [.054*Math.cos(a),.051*Math.sin(a),.03];
  }),.0018,0x55595a,detail,wheel);
  oval(.105,-.062,-.002,.021,.021,.009,alloy,detail,wheel);
  oval(.105,-.062,.005,.017,.017,.008,shadow,detail,wheel);

  if(!dial.ctx)return;
  let last;
  function updateCluster(speed){
    const kph=Math.round(Math.abs(speed)*3.6),gear=kph===0?'P':speed<0?'R':'D';
    if(last===gear+kph)return;last=gear+kph;
    const c=dial.ctx,w=dial.w,ht=dial.h,middle=ht*.51;
    c.fillStyle='#0a1015';c.fillRect(0,0,w,ht);
    c.textAlign='center';c.textBaseline='middle';
    for(const [x,r] of [[w*.254,ht*.39],[w*.5,ht*.466],[w*.746,ht*.39]]){
      c.lineWidth=4;c.strokeStyle='#8e9a9f';c.beginPath();c.arc(x,middle,r,2.2,7.23);c.stroke();
      c.lineWidth=2;c.strokeStyle='#909b9f';
      for(let i=0;i<25;i++){
        const a=2.20+i*.210,inner=r-(i%3===0?13:7);
        c.beginPath();c.moveTo(x+Math.cos(a)*inner,middle+Math.sin(a)*inner);
        c.lineTo(x+Math.cos(a)*(r-4),middle+Math.sin(a)*(r-4));c.stroke();
      }
    }
    c.fillStyle='#c9d8df';c.font='23px sans-serif';c.fillText('挡位',w*.254,middle-25);
    c.font='bold 65px sans-serif';c.fillStyle='#e1ecf0';c.fillText(gear,w*.254,middle+22);
    c.font='bold 92px sans-serif';c.fillStyle='#f5f8f9';c.fillText(String(kph),w*.5,middle-4);
    c.font='21px sans-serif';c.fillText('km/h',w*.5,middle+50);
    c.strokeStyle='#79b4c5';c.lineWidth=9;c.beginPath();
    c.arc(w*.5,middle,ht*.466-2,2.2,2.21+4.95*Math.min(1,kph/200));c.stroke();
    c.font='24px sans-serif';c.fillStyle='#9babb5';c.fillText('座舱',w*.746,middle-20);
    c.font='bold 43px sans-serif';c.fillStyle='#dce5e7';c.fillText('22°',w*.746,middle+24);
    c.fillStyle='#71898d';for(const x of [39,w-43])for(let i=0;i<3;i++)c.fillRect(x,51+i*39,8,4);
    dial.map.needsUpdate=true;
  }
  updateCluster(0);
  return updateCluster;
}
