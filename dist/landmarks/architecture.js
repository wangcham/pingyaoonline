import * as T from 'three';
import {createWindowMaterial,windowLightLevel} from '../building-lighting.js';
import {createPavingMaterial} from '../paving.js';

export const heritagePlaques=['金井古跡','古陶勝境','日昇昌記','匯通天下','平遙縣署','親民堂','二堂','大仙樓','大成殿','大成門','明倫堂','尊經閣','城隍廟','城隍殿','寢殿','財神殿','清虛觀','龍虎殿','三清殿','純陽宮','雙林寺','天王殿','釋迦殿','大雄寶殿','娘娘殿','鎮國寺','萬佛殿','三佛樓','囍','壽','櫺星門','文廟學宮','清虛仙跡','太平興國觀','敢入','紫垣樞極','明鏡高懸','天竺勝境'];
const plaqueAtlasRows=Math.ceil(heritagePlaques.length/2);

// Geometry and materials belong to one manager; release them together on dispose.
export function createHeritageMaterials() {
  function pattern(kind) {
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
    const c=canvas.getContext('2d');
    c.fillStyle=kind==='brick'?'#555958':'#42494a';c.fillRect(0,0,256,256);
    for(let row=0;row<8;row++) for(let col=-1;col<5;col++) {
      const v=kind==='brick'?100+(row*13+col*17+39)%25:70+(row*7+col*11+29)%16;
      c.fillStyle=`rgb(${v},${v+2},${v+1})`;
      c.fillRect(col*64+(row%2)*32+1,row*32+1,62,29);
    }
    const texture=new T.CanvasTexture(canvas);texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2;
    return texture;
  }
  const brickTexture=pattern('brick'),tileTexture=pattern('tile');
  // Warm buff / gray-brown masonry observed in daylight photographs; use a
  // separate map so changing the city wall does not repaint temple brickwork.
  const wallCanvas=document.createElement('canvas');wallCanvas.width=512;wallCanvas.height=512;
  const wc=wallCanvas.getContext('2d');wc.fillStyle='#93816b';wc.fillRect(0,0,512,512);
  for(let row=0;row<32;row++)for(let col=-1;col<9;col++){
    const n=(row*37+col*19+113)%23,v=163+n;
    wc.fillStyle=`rgb(${v+15},${v+1},${v-23})`;wc.fillRect(col*64+(row%2)*32+1,row*16+1,62,14);
  }
  for(let i=0;i<2400;i++){wc.fillStyle=i%3?'#675d4b15':'#e2d0ac24';wc.fillRect(i*73%512,i*127%512,2+i%7,1+i%3);}
  const wallTexture=new T.CanvasTexture(wallCanvas);wallTexture.colorSpace=T.SRGBColorSpace;wallTexture.wrapS=wallTexture.wrapT=T.RepeatWrapping;wallTexture.anisotropy=4;
  const atlas=document.createElement('canvas');atlas.width=1024;atlas.height=plaqueAtlasRows*128;
  const ac=atlas.getContext('2d');ac.fillStyle='#213e42';ac.fillRect(0,0,atlas.width,atlas.height);
  heritagePlaques.forEach((text,index)=>{
    const x=(index%2)*512,y=Math.floor(index/2)*128;
    const glyph=text==='囍'||text==='壽',plain=['日昇昌記','親民堂','平遙縣署'].includes(text);
    ac.fillStyle=({'日昇昌記':'#201e19','親民堂':'#443027','平遙縣署':'#1f2523','紫垣樞極':'#1e354e','明鏡高懸':'#211f1b'})[text]??(glyph?'#b49940':'#243d3d');
    ac.fillRect(x,y,512,128);
    if(!plain){ac.strokeStyle='#c9b271';ac.lineWidth=3;ac.strokeRect(x+9,y+9,494,110);ac.strokeRect(x+15,y+15,482,98);}
    ac.fillStyle=({'日昇昌記':'#bf944a','親民堂':'#c2a274'})[text]??(glyph?'#32594b':'#e0c383');ac.font='bold 76px "Songti SC","SimSun",serif';ac.textAlign='center';ac.textBaseline='middle';
    if(text==='天竺勝境'){
      ac.save();ac.translate(x+256,y);ac.scale(13,1);ac.font='bold 25px "Songti SC","SimSun",serif';
      [...text].forEach((ch,i)=>ac.fillText(ch,0,24+i*26));ac.restore();
    }else if(text==='大成殿'){
      // The wide atlas cell is mapped onto a narrow vertical board.
      ac.save();ac.translate(x+256,y);ac.scale(9,1);ac.font='bold 35px "Songti SC","SimSun",serif';
      [...text].forEach((char,i)=>ac.fillText(char,0,28+i*36));ac.restore();
    }else ac.fillText([...text].reverse().join(''),x+256,y+66,460);
  });
  const signTexture=new T.CanvasTexture(atlas);signTexture.colorSpace=T.SRGBColorSpace;signTexture.anisotropy=4;
  const material=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.9,...extra});
  const agedWall=material('#d8c5a6',{map:wallTexture,bumpMap:wallTexture,bumpScale:.045});
  agedWall.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 wallWeatherPosition;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nwallWeatherPosition=(modelMatrix*vec4(transformed,1.0)).xyz;');
    shader.fragmentShader='varying vec3 wallWeatherPosition;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float grain=sin(wallWeatherPosition.x*.31+wallWeatherPosition.z*.23+sin(wallWeatherPosition.y*1.8))*sin(wallWeatherPosition.y*.82+wallWeatherPosition.x*.09-wallWeatherPosition.z*.17);
      float damp=(1.0-smoothstep(.1,5.5,wallWeatherPosition.y))*(.12+.20*smoothstep(-.4,.7,grain));
      diffuseColor.rgb*=vec3(1.0-damp,1.0-damp*.92,1.0-damp*.75)*(0.93+0.07*grain);
    `);
  };
  agedWall.customProgramCacheKey=()=> 'pingyao-warm-weathered-wall-v1';
  return {
    ...Object.fromEntries([0,.72,.9,1.08].map(level=>['window'+level,createWindowMaterial({color:'#d1c6a7',emissive:'#ffca7b'},level)])),
    wallBrick:agedWall,wallCap:material('#b7a487',{side:T.DoubleSide}),wallBase:material('#8d816b',{map:wallTexture,bumpMap:wallTexture,bumpScale:.055}),gateWood:material('#655747'),gatePaint:material('#526b65'),gateTile:material('#748574',{map:tileTexture,bumpMap:tileTexture,bumpScale:.025,side:T.DoubleSide}),
    brick:material('#aeb0a9',{map:brickTexture,bumpMap:brickTexture,bumpScale:.035}),
    stone:material('#9d9e95'),paving:createPavingMaterial('yard'),wood:material('#594037'),red:material('#713c30'),
    dark:material('#292e2c'),tile:material('#d8d9cc',{map:tileTexture,bumpMap:tileTexture,bumpScale:.025,side:T.DoubleSide}),
    green:material('#547369',{roughness:.55,side:T.DoubleSide}),gold:material('#b8994f',{roughness:.6,side:T.DoubleSide}),
    courtBlue:material('#46658b'),
    towerJade:material('#688c80',{roughness:.61,side:T.DoubleSide}),towerAmber:material('#ba9c64',{roughness:.59,side:T.DoubleSide}),
    plaster:material('#c2bbab'),water:material('#507b77',{roughness:.3}),
    sign:material('#ffffff',{map:signTexture,emissive:'#ffffff',emissiveMap:signTexture,emissiveIntensity:0}),paint:material('#3e6664'),ivory:material('#c8b98b'),
    grass:material('#73815a'),field:material('#969771'),sand:material('#b3ae99'),
    leaves:material('#425c3c'),evergreen:material('#425b3e'),earth:material('#73674a'),bronze:material('#535e4b'),
    lantern:material('#ad3826',{emissive:'#f68a37',emissiveIntensity:0}),
  };
}

// Merge static parts by material and detail level: hundreds of rafters cost one draw call.
export function createArchitecture(materials,{enclosedGables=false}={}) {
  const root=new T.Group(),detail=new T.Group();root.add(detail);
  const buckets=new Map(),boxGeo=new T.BoxGeometry(1,1,1),columnGeo=new T.CylinderGeometry(.46,.5,1,10),sphereGeo=new T.SphereGeometry(1,10,7);
  const report={halls:[],plaques:[],trees:0,lanterns:0,people:0};
  const transform=new T.Object3D();
  function add(geometry,material,position=[0,0,0],scale=[1,1,1],yaw=0,fine=false,preserveUV=false) {
    transform.position.set(...position);transform.scale.set(...scale);transform.rotation.set(0,yaw,0);transform.updateMatrix();
    const geo=geometry.index?geometry.toNonIndexed():geometry.clone();geo.applyMatrix4(transform.matrix);
    // Several architectural roles share the same actual finish on the wall.
    const key=(materials[material]?.uuid??material)+':'+fine;
    if(!buckets.has(key)) buckets.set(key,{material,fine,position:[],normal:[],uv:[]});
    const b=buckets.get(key),p=geo.attributes.position,n=geo.attributes.normal;
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
      b.position.push(x,y,z);b.normal.push(nx,ny,nz);
      // Meter-scaled UVs avoid stretching bricks along the long wall segments.
      b.uv.push(...(preserveUV?[geo.attributes.uv.getX(i),geo.attributes.uv.getY(i)]:[(Math.abs(nx)>.7?z:x)/2,(Math.abs(ny)>.7?z:y)/1]));
    }
    geo.dispose();
  }
  function box(mat,x,y,z,w,h,d,yaw=0,fine=false){if(mat==='window')mat='window'+windowLightLevel(x,y,z);add(boxGeo,mat,[x,y,z],[w,h,d],yaw,fine);}
  function column(x,y,z,height,radius=.22,mat='red',fine=false){add(columnGeo,mat,[x,y+height/2,z],[radius*2,height,radius*2],0,fine);}
  function beam(a,b,width,mat='wood',fine=true) {
    const direction=new T.Vector3(...b).sub(new T.Vector3(...a)),len=direction.length();
    if(len<.001)return;
    const g=new T.CylinderGeometry(width/2,width/2,len,4);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize()));
    add(g,mat,a.map((v,i)=>(v+b[i])/2),[1,1,1],0,fine);g.dispose();
  }
  function roof(x,y,z,w,d,h,{hip=true,mat='tile',yaw=0}={}) {
    const pos=[],tri=(a,b,c)=>pos.push(...a,...b,...c);
    const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d);};
    const ridge=w*(hip?.31:.5),shoulderZ=hip?d*.24:0,shoulderY=hip?h*.48:h;
    const sides=hip?4:2;
    const rp=(xx,yy,zz)=>[x+xx*Math.cos(yaw)+zz*Math.sin(yaw),y+yy,z-xx*Math.sin(yaw)+zz*Math.cos(yaw)];
    const gables=[];
    // Curved lower planes and gently lifted corners. Upper gables remain distinct.
    for(let side=0;side<sides;side++) {
      const front=side<2,sign=side%2?1:-1;
      const p=(u,t)=>{
        const half=front?w/2:d/2,top=front?ridge:shoulderZ;
        const along=(half+(top-half)*t)*u;
        const across=(front?d/2:w/2)+((front?shoulderZ:ridge)-(front?d/2:w/2))*t;
        const yy=shoulderY*(.5*t+.5*t*t)+.25*Math.abs(u)**8*(1-t)**3;
        return front?[along,yy,sign*across]:[sign*across,yy,along];
      };
      for(let j=0;j<8;j++)for(let i=0;i<16;i++) quad(p(i/8-1,j/8),p((i+1)/8-1,j/8),p((i+1)/8-1,(j+1)/8),p(i/8-1,(j+1)/8));
      if(enclosedGables&&front)for(const end of [-1,1]){
        for(let j=0;j<4;j++)beam(rp(...p(end,j/4)),rp(...p(end,(j+1)/4)),.18,mat,false);
        if(!hip){
          const u=end*(1-Math.min(.9,w*.08)/(w/2));
          for(let j=0;j<8;j++){
            const a=p(u,j/8),b=p(u,(j+1)/8),baseA=[a[0],-.14,a[2]],baseB=[b[0],-.14,b[2]];
            if(end*sign<0)gables.push(...baseA,...a,...b,...baseA,...b,...baseB);
            else gables.push(...baseA,...baseB,...b,...baseA,...b,...a);
          }
        }
      }
      // Raised tile rolls along the roof fall; omitted at distant LOD.
      for(let u=-.96;u<1;u+=Math.max(.065,1.4/(front?w:d)))for(let j=0;j<3;j++) {
        const rotate=v=>[x+v[0]*Math.cos(yaw)+v[2]*Math.sin(yaw),y+v[1]+.04,z-v[0]*Math.sin(yaw)+v[2]*Math.cos(yaw)];
        beam(rotate(p(u,j/3)),rotate(p(u,(j+1)/3)),.065,mat,true);
      }
    }
    if(hip) {
      for(const s of [-1,1])quad([-ridge,shoulderY,s*shoulderZ],[ridge,shoulderY,s*shoulderZ],[ridge,h,0],[-ridge,h,0]);
      for(const s of [-1,1])tri([s*ridge,shoulderY,-shoulderZ],[s*ridge,h,0],[s*ridge,shoulderY,shoulderZ]);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals();
    // Roof shells are intentionally double-sided; profiles have open undersides.
    add(geo,mat,[x,y,z],[1,1,1],yaw);geo.dispose();
    if(gables.length){
      const gable=new T.BufferGeometry();gable.setAttribute('position',new T.Float32BufferAttribute(gables,3));
      gable.computeVertexNormals();add(gable,'brick',[x,y,z],[1,1,1],yaw);gable.dispose();
    }
    beam(rp(-ridge,h+.1,0),rp(ridge,h+.1,0),.27,mat,false);
    for(const s of [-1,1]) {
      const tip=enclosedGables?Math.min(.65,Math.max(.21,h*.16)):.65;
      beam(rp(s*ridge,h+.1,0),rp(s*(ridge+.35),h+tip,0),.23,mat,false);
      if(!enclosedGables)for(const side of [-1,1])beam(rp(s*w/2,.24,side*d/2),rp(s*ridge,shoulderY,side*shoulderZ),.18,mat,false);
    }
  }
  function hall({x=0,z=0,w=18,d=10,h=5,base=.55,bays=5,hip=false,open=false,yaw=0,mat='tile',wall='brick',through=false,painted=false}={}) {
    report.halls.push({x,z,w,d,h,base,yaw,through,open});
    const local=(xx,zz)=>[x+xx*Math.cos(yaw)+zz*Math.sin(yaw),z-xx*Math.sin(yaw)+zz*Math.cos(yaw)];
    const block=(m,xx,yy,zz,ww,hh,dd,fine=false)=>{const [px,pz]=local(xx,zz);box(m,px,yy,pz,ww,hh,dd,yaw,fine);};
    const pedestal=base>2?.2:Math.min(base,1.2);
    block(base>2?'wood':'stone',0,base-pedestal/2,0,w+.9,pedestal,d+.9);
    if(!open){
      if(through){for(const s of [-1,1])block(wall,s*(w/4+.7),base+h/2,-d/2+.2,w/2-1.4,h,.4);block('wood',0,base+h-.35,-d/2+.2,2.8,.7,.4);}
      else block(wall,0,base+h/2,-d/2+.2,w,h,.4);
      for(const s of [-1,1])block(wall,s*(w/2-.2),base+h/2,0,.4,h,d);
      for(const s of [-1,1])block(wall,s*(w/4+.7),base+.45,0,w/2-1.4,.9,d*.76);
    }
    for(let i=0;i<=bays;i++)for(const s of [-1,1]) {
      const xx=-w/2+i*w/bays,[px,pz]=local(xx,s*d/2);
      column(px,base,pz,h,.22);
      block('stone',xx,base+.15,s*d/2,.64,.3,.64,true);
      for(let level=0;level<3;level++) {
        block('wood',xx,base+h-.6+level*.2,s*d/2,.45+level*.38,.15,.6+level*.3,true);
        block('red',xx,base+h-.5+level*.2,s*d/2,.23,.2,.28,true);
      }
    }
    for(const s of [-1,1])block('red',0,base+h-.2,s*d/2,w+.4,.38,.35);
    if(!open)for(let i=0;i<bays;i++) {
      if(through&&i===Math.floor(bays/2))continue;
      const xx=-w/2+(i+.5)*w/bays,ww=w/bays-.55;
      block('wood',xx,base+h*.45,d*.32,ww,h*.7,.14);
      block('window',xx,base+h*.59,d*.32+.08,ww-.18,h*.38,.05);
      for(let k=0;k<5;k++)block('wood',xx+(k-2)*(ww-.2)/5,base+h*.59,d*.32+.12,.065,h*.38,.065,true);
      for(let k=0;k<3;k++)block('wood',xx,base+h*.43+k*h*.15,d*.32+.12,ww-.15,.055,.065,true);
    }
    for(let xx=-w/2;xx<w/2;xx+=.65)block('wood',xx,base+h,0,.1,.13,d+1.5,true);
    roof(x,base+h+.12,z,w+2,d+2,Math.min(4,d*.29),{hip,mat,yaw});
    if(painted)for(const s of [-1,1]){
      block('paint',0,base+h-.18,s*(d/2+.19),w,.25,.055,true);
      for(let i=0;i<bays;i++){const xx=-w/2+(i+.5)*w/bays;block('gold',xx,base+h-.18,s*(d/2+.23),w/bays*.72,.035,.025,true);}
    }
    if(base<=1.5)for(let step=0;step<3;step++)block('stone',0,base*(step+1)/6,d/2+1-step*.25,w*.36,base/3,1.5-step*.3);
  }
  function courtyard(w,d,opening=4,openingX=0,frontOpening=opening) {
    box('paving',0,.045,0,w,.09,d);
    for(const s of [-1,1]) {
      box('brick',s*w/2,1.7,0,.6,3.4,d);
      box('tile',s*w/2,3.48,0,.85,.22,d+.5);
      for(const side of [-1,1]){
        const gap=s<0?frontOpening:opening;
        const start=side<0?-w/2:openingX+gap/2,end=side<0?openingX-gap/2:w/2;
        box('brick',(start+end)/2,1.7,s*d/2,end-start,3.4,.6);
      }
    }
  }
  function plaque(text,x,y,z,w=4,h=.9,yaw=0){
    const index=heritagePlaques.indexOf(text);if(index<0)throw new Error('Missing heritage plaque: '+text);
    const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,((index%2)+.025+uv.getX(i)*.95)/2,1-(Math.floor(index/2)+.035+(1-uv.getY(i))*.93)/plaqueAtlasRows);
    box('wood',x-Math.sin(yaw)*.08,y,z-Math.cos(yaw)*.08,w+.16,h+.14,.14,yaw);
    add(g,'sign',[x,y,z],[1,1,1],yaw,false,true);g.dispose();report.plaques.push(text);
  }
  function roofGlyph(text,y,w,d,rise,side){
    const index=heritagePlaques.indexOf(text),pos=[],uv=[];
    const point=(u,v)=>[(u-.5)*w,y+v*rise+.025,side*d*(1-v)];
    const uvPoint=(u,v)=>[(index%2+.36+u*.28)/2,1-(Math.floor(index/2)+.17+(1-v)*.66)/plaqueAtlasRows];
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){pos.push(...point(side>0?u:1-u,v));uv.push(...uvPoint(u,v));}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
    add(g,'sign',[0,0,0],[1,1,1],0,true,true);g.dispose();
  }
  function lamp(x,y,z,scale=1){
    add(sphereGeo,'lantern',[x,y,z],[.36*scale,.46*scale,.36*scale],0,true);
    for(const s of [-1,1])box('gold',x,y+s*.43*scale,z,.29*scale,.08*scale,.29*scale,0,true);
    column(x,y+.44*scale,z,.48*scale,.02*scale,'wood',true);column(x,y-.84*scale,z,.4*scale,.035*scale,'gold',true);report.lanterns++;
  }
  function rail(x1,z1,x2,z2,y=0,mat='stone'){
    const length=Math.hypot(x2-x1,z2-z1),n=Math.max(1,Math.ceil(length/1.7));
    for(let i=0;i<=n;i++){const x=x1+(x2-x1)*i/n,z=z1+(z2-z1)*i/n;box(mat,x,y+.52,z,.18,1.04,.18,0,true);add(sphereGeo,mat,[x,y+1.08,z],[.14,.14,.14],0,true);}
    for(const dy of [.35,.88])beam([x1,y+dy,z1],[x2,y+dy,z2],.12,mat,true);
  }
  function tree(x,z,h=7,r=2){
    (root.userData.seasonTrees??=[]).push({x,y:.35,z,height:h,crown:r*2});
    box('stone',x,.17,z,r*1.5,.3,r*1.5);box('earth',x,.34,z,r*1.5-.25,.06,r*1.5-.25);
    column(x,.35,z,h*.65,.21,'wood');
    for(let i=0;i<4;i++)add(sphereGeo,'leaves',[x+Math.sin(i*2.4)*r*.38,h*.60+i*h*.075,z+Math.cos(i*2.4)*r*.38],[r*(1-i*.13),h*.22,r*(1-i*.13)]);
    report.trees++;
  }
  function stele(x,z,h=2.1,yaw=0){box('stone',x,.2,z,1.1,.4,.8,yaw);box('stone',x,h/2+.4,z,.82,h,.22,yaw);roof(x,h+.4,z,1.08,.58,.28,{yaw});}
  function burner(x,z,base=.12){
    for(const dx of [-.65,.65])for(const dz of [-.45,.45])column(x+dx,base,z+dz,.7,.10,'bronze',true);
    box('bronze',x,base+.85,z,1.6,.65,1.1);box('gold',x,base+1.18,z,1.85,.10,1.3,0,true);
    for(const s of [-1,1]){column(x+s*.95,base+.8,z,.65,.065,'bronze',true);beam([x+s*.7,base+1.4,z],[x+s*.96,base+1.4,z],.1,'bronze',true);}
  }
  function gate(text,x,z,w=12,h=5.3){
    for(const xx of [-w*.38,w*.38]){column(x+xx,0,z,h,.3,'wood');for(const s of [-1,1])beam([x+xx,.15,z+s*2],[x+xx,h*.65,z],.3,'wood',false);}
    box('paint',x,h-.35,z,w,.7,.55);roof(x,h,z,w+1.7,4,1.45,{hip:true});plaque(text,x,h-.75,z+.38,w*.58,1.15);
    for(let xx=-w*.38;xx<=w*.39;xx+=w*.19)for(let k=0;k<3;k++)box(k%2?'wood':'paint',x+xx,h-.75+k*.22,z,.38+k*.4,.15,.5+k*.5,0,true);
    for(const xx of [-w*.38,w*.38])lamp(x+xx,h-1.3,z+.7,.95);
  }
  function path(x,z,w,d){box('stone',x,.102,z,w,.025,d);for(const s of [-1,1])box('earth',x+s*(w/2+.13),.11,z,.12,.03,d);}
  function panPool(x,z,r=8.5){
    const points=[];
    for(let i=0;i<32;i++){
      const aa=i*Math.PI/32,bb=(i+1)*Math.PI/32;
      const a=[x+Math.cos(aa)*r,.19,z+Math.sin(aa)*r*.7],b=[x+Math.cos(bb)*r,.19,z+Math.sin(bb)*r*.7];
      points.push(x,.19,z,...b,...a);beam(a,b,.38,'stone',false);
    }
    beam([x-r,.19,z],[x+r,.19,z],.38,'stone',false);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.computeVertexNormals();add(g,'water');g.dispose();
  }
  function groundPolygon(ring,mat='grass',y=.04){
    const shape=new T.Shape(ring.map(([x,z])=>new T.Vector2(x,-z))),g=new T.ShapeGeometry(shape);g.rotateX(-Math.PI/2);add(g,mat,[0,y,0]);g.dispose();
  }
  function finish() {
    for(const {material,fine,position,normal,uv} of buckets.values()) {
      if(!materials[material])throw new Error('Unknown heritage material: '+material);
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(position,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.computeBoundingSphere();
      const mesh=new T.Mesh(g,materials[material]);mesh.castShadow=!['paving','water'].includes(material);mesh.receiveShadow=true;
      if(material==='leaves')mesh.userData.seasonFoliage=true;
      (fine?detail:root).add(mesh);
    }
    boxGeo.dispose();columnGeo.dispose();sphereGeo.dispose();buckets.clear();
    root.userData.detail=detail;root.userData.heritage=report;return root;
  }
  return {box,column,beam,roof,hall,courtyard,add,plaque,roofGlyph,lamp,rail,tree,stele,burner,gate,path,panPool,groundPolygon,finish};
}
