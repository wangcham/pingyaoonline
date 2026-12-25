import * as T from 'three';
import {createWindowMaterial,windowLightLevel} from '../building-lighting.js';
import {createPavingMaterial} from '../paving.js';
import {createChenghuangGatePaint} from './ChenghuangMountainGate.js';
import {createFengyiWallFinish} from './FengyiGate.js';
import {composeGateFacings} from './YingxunStonework.js';

export const heritagePlaques=['金井古跡','古陶勝境','日昇昌記','匯通天下','平遙縣署','親民堂','二堂','大仙樓','大成殿','大成門','明倫堂','尊經閣','城隍廟','城隍殿','寢殿','財神殿','清虛觀','龍虎殿','三清殿','純陽宮','雙林寺','天王殿','釋迦殿','大雄寶殿','娘娘殿','鎮國寺','萬佛殿','三佛樓','囍','壽','櫺星門','文廟學宮','清虛仙跡','太平興國觀','敢入','紫垣樞極','明鏡高懸','天竺勝境','中國票號博物館','日昇昌舊址','清虚观文保碑'];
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
    const museum=text==='中國票號博物館',marker=text==='日昇昌舊址';
    const qingxuBoard=text==='清虛仙跡'||text==='古陶勝境',qingxuStone=text==='清虚观文保碑';
    const glyph=text==='囍'||text==='壽',plain=museum||marker||qingxuBoard||qingxuStone||['日昇昌記','親民堂','平遙縣署'].includes(text);
    ac.fillStyle=({'日昇昌記':'#201e19','親民堂':'#443027','平遙縣署':'#1f2523','紫垣樞極':'#1e354e','明鏡高懸':'#211f1b'})[text]??(glyph?'#b49940':'#243d3d');
    if(museum)ac.fillStyle='#282421';
    if(marker)ac.fillStyle='#bdb5a9';
    if(qingxuBoard)ac.fillStyle='#514840';
    if(qingxuStone)ac.fillStyle='#5e6260';
    if(text==='城隍廟')ac.fillStyle='#263e67';
    ac.fillRect(x,y,512,128);
    if(!plain){ac.strokeStyle='#c9b271';ac.lineWidth=3;ac.strokeRect(x+9,y+9,494,110);ac.strokeRect(x+15,y+15,482,98);}
    ac.fillStyle=({'日昇昌記':'#bf944a','親民堂':'#c2a274'})[text]??(glyph?'#32594b':'#e0c383');ac.font='bold 76px "Songti SC","SimSun",serif';ac.textAlign='center';ac.textBaseline='middle';
    if(qingxuBoard){
      for(let i=0;i<490;i++){
        ac.fillStyle=['#3d3631','#5e5448','#766958','#455856'][i%4];
        ac.fillRect(x+6+i*91%482,y+7+i*37%113,2+i%13,1+i%2);
      }
      ac.fillStyle='#ae8f50';ac.font='bold 73px "KaiTi","SimSun",serif';
      [...text].reverse().forEach((ch,i)=>ac.fillText(ch,x+86+i*113,y+67));
    }else if(qingxuStone){
      ac.fillStyle='#cfb395';ac.font='23px "SimSun",serif';ac.fillText('全国重点文物保护单位',x+256,y+25,430);
      ac.fillStyle='#bd8777';ac.font='bold 51px "KaiTi","SimSun",serif';ac.fillText('清 虚 观',x+256,y+67,354);
      ac.fillStyle='#ccb295';ac.font='18px "SimSun",serif';ac.fillText('国 务 院',x+256,y+106);
    }else if(museum){
      // The long atlas axis follows the long physical axis of this seven-
      // character board. Mapping a wide texture onto its narrow face would
      // otherwise select a mip level that averages entire characters away.
      ac.fillStyle='#d2ad6f';ac.font='bold 57px "Songti SC","SimSun",serif';
      [...text].forEach((ch,i)=>{
        ac.save();ac.translate(x+54+i*67.3,y+64);ac.rotate(-Math.PI/2);
        ac.scale(1.6,1);ac.fillText(ch,0,0);ac.restore();
      });
    }else if(marker){
      ac.fillStyle='#8b7865';ac.font='20px "Songti SC","SimSun",serif';
      ac.fillText('全国重点文物保护单位',x+256,y+29,375);
      ac.fillStyle='#88423b';ac.font='bold 53px "KaiTi","SimSun",serif';
      ac.fillText('日昇昌旧址',x+256,y+69,395);
      ac.fillStyle='#887866';ac.font='italic 15px "Songti SC","SimSun",serif';ac.fillText('国务院公布',x+256,y+106);
    }else if(text==='天竺勝境'){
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
  // The 2025 north-gate photograph resolves warm grey running bond and a
  // darker, patchy foot. Nominal 40 × 10 cm bricks are a visual estimate.
  const gateCanvas=document.createElement('canvas');gateCanvas.width=512;gateCanvas.height=512;
  const gc=gateCanvas.getContext('2d');gc.fillStyle='#686459';gc.fillRect(0,0,512,512);
  for(let row=0;row<16;row++)for(let col=-1;col<8;col++){
    const k=(col+8)%8,shade=139+(row*31+k*19+row*k*7)%29;
    const x=col*64+(row%2)*32,y=row*32;
    gc.fillStyle=`rgb(${shade+7},${shade+2},${shade-6})`;gc.fillRect(x+1,y+1,62,29);
    gc.fillStyle='#dbd3c246';gc.fillRect(x+2,y+2,60,2);
    gc.fillStyle='#453e3a36';gc.fillRect(x+2,y+28,59,2);
  }
  for(let i=0;i<1800;i++){
    gc.fillStyle=i%3?'#5f59532a':'#d8d3c32d';gc.fillRect(i*83%512,(i*107+Math.floor(i/512)*43)%512,2+i%8,1+i%3);
  }
  const gateTexture=new T.CanvasTexture(gateCanvas);
  gateTexture.colorSpace=T.SRGBColorSpace;gateTexture.wrapS=gateTexture.wrapT=T.RepeatWrapping;gateTexture.anisotropy=4;
  // Architecture projects two horizontal metres and one vertical metre per
  // UV unit. This repeat gives a 3.20 × 1.60 m tile (8 × 16 bricks).
  gateTexture.repeat.set(.625,.625);
  const gongjiBrick=material('#c5c1bb',{map:gateTexture,bumpMap:gateTexture,bumpScale:.027});
  const weatherWall=agedWall.onBeforeCompile;
  gongjiBrick.onBeforeCompile=shader=>{
    weatherWall(shader);
    shader.uniforms.northReturnMap={value:wallTexture};shader.uniforms.northReturnTint={value:agedWall.color};
    shader.fragmentShader='uniform sampler2D northReturnMap;\nuniform vec3 northReturnTint;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float bond=smoothstep(-569.5,-563.0,wallWeatherPosition.x)*(1.0-smoothstep(-518.0,-490.0,wallWeatherPosition.x));
      // The inner and outer faces of Yingxun have grey masonry. The colour
      // washes into the adjacent buff wall along the two exposed returns.
      float southGate=smoothstep(600.,614.,wallWeatherPosition.z)
        * smoothstep(-127.,-101.,wallWeatherPosition.x)
        * (1.-smoothstep(-37.,-11.,wallWeatherPosition.x));
      vec3 returnBrick=northReturnTint*texture2D(northReturnMap,vMapUv/0.625).rgb;
      float foot=(1.0-smoothstep(0.6,4.5,wallWeatherPosition.y+0.75*sin(wallWeatherPosition.x*.49+wallWeatherPosition.z*.35)));
      vec3 greyBrick=diffuseColor.rgb*(1.0-.17*foot);
      diffuseColor.rgb=mix(mix(returnBrick,greyBrick,bond),greyBrick*vec3(.92,.96,1.),southGate);
    `);
  };
  gongjiBrick.customProgramCacheKey=()=> 'gongji-yingxun-grey-bond-with-weathered-wall-returns';
  const qingxuPlaster=material('#a64f43');
  qingxuPlaster.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 washPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwashPosition=position.xy;');
    shader.fragmentShader='varying vec2 washPosition;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float m=sin(2.13*washPosition.x+.7*sin(washPosition.x*4.2))+sin(washPosition.x*.91+washPosition.y*6.3);
      float fleck=sin(washPosition.x*32.0+sin(washPosition.y*61.0))*sin(washPosition.y*45.0);
      float worn=(1.-smoothstep(.2,1.12, washPosition.y)) * smoothstep(.65,1.42,m+.65*fleck);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.235,.164),.65*worn)*(.97+.03*m);
    `);
  };
  qingxuPlaster.customProgramCacheKey=()=> 'qingxu-weathered-red-plaster';
  // Gate timbers carry different pigments on the same rough painted finish.
  // Existing uncoloured parts retain their original uniform tint.
  const gatePolychrome=material('#ffffff',{vertexColors:true});gatePolychrome.userData.defaultPigment=new T.Color('#655747');
  return {
    ...Object.fromEntries([0,.72,.9,1.08].map(level=>['window'+level,createWindowMaterial({color:'#d1c6a7',emissive:'#ffca7b'},level)])),
    wallBrick:agedWall,gongjiBrick,wallCap:material('#b7a487',{side:T.DoubleSide}),wallBase:material('#8d816b',{map:wallTexture,bumpMap:wallTexture,bumpScale:.055}),gateWood:material('#655747'),gatePaint:material('#526b65'),gatePolychrome,gateTile:material('#748574',{map:tileTexture,bumpMap:tileTexture,bumpScale:.025,side:T.DoubleSide}),
    brick:material('#aeb0a9',{map:brickTexture,bumpMap:brickTexture,bumpScale:.035}),
    stone:material('#9d9e95'),paving:createPavingMaterial('yard'),wood:material('#594037'),red:material('#713c30'),
    dark:material('#292e2c'),tile:material('#d8d9cc',{map:tileTexture,bumpMap:tileTexture,bumpScale:.025,side:T.DoubleSide}),
    green:material('#547369',{roughness:.55,side:T.DoubleSide}),gold:material('#b8994f',{roughness:.6,side:T.DoubleSide}),
    courtBlue:material('#46658b'),qingxuPlaster,chenghuangGatePaint:createChenghuangGatePaint(),fengyiWall:composeGateFacings(createFengyiWallFinish()),
    towerJade:material('#688c80',{roughness:.61,side:T.DoubleSide}),towerAmber:material('#ba9c64',{roughness:.59,side:T.DoubleSide}),
    plaster:material('#c2bbab'),water:material('#507b77',{roughness:.3}),
    sign:material('#ffffff',{map:signTexture,emissive:'#ffffff',emissiveMap:signTexture,emissiveIntensity:0}),paint:material('#3e6664'),ivory:material('#c8b98b'),
    grass:material('#73815a'),field:material('#969771'),sand:material('#b3ae99'),
    leaves:material('#425c3c'),evergreen:material('#425b3e'),earth:material('#73674a'),bronze:material('#535e4b'),
    lantern:material('#ad3826',{emissive:'#f68a37',emissiveIntensity:0}),
    paperLantern:material('#c8b98b',{name:'票号宫灯纸罩',emissive:'#ffbc61',emissiveIntensity:0}),
  };
}

// Merge static parts by material and detail level: hundreds of rafters cost one draw call.
export function createArchitecture(materials,{enclosedGables=false,compactCaps=false,basePigments={}}={}) {
  const root=new T.Group(),detail=new T.Group();root.add(detail);
  const buckets=new Map(),boxGeo=new T.BoxGeometry(1,1,1),columnGeo=new T.CylinderGeometry(.46,.5,1,10),sphereGeo=new T.SphereGeometry(1,10,7);
  const report={halls:[],plaques:[],trees:0,lanterns:0,people:0};
  const transform=new T.Object3D();
  const point=new T.Vector3(),normal=new T.Vector3(),normalMatrix=new T.Matrix3();
  let columnIndices;
  function drawIndices(geometry){
    if(!geometry.index||!compactCaps||geometry.type!=='CylinderGeometry'||geometry.parameters.openEnded||
       geometry.parameters.thetaLength<Math.PI*2-1e-7||geometry.attributes.color)return geometry.index?.array;
    if(geometry===columnGeo&&columnIndices)return columnIndices;
    // The native cylinder has N triangles radiating to identical planar cap
    // centres. The original rim, normals and UVs span the same face in N-2.
    const result=[],index=geometry.index;
    for(const g of geometry.groups){
      if(g.materialIndex===0){
        for(let i=g.start;i<g.start+g.count;i++)result.push(index.getX(i));
        continue;
      }
      const top=g.materialIndex===1,rim=[];
      for(let i=g.start;i<g.start+g.count;i+=3)rim.push(index.getX(i+(top?0:1)));
      for(let i=1;i<rim.length-1;i++)result.push(rim[0],rim[top?i:i+1],rim[top?i+1:i]);
    }
    if(geometry===columnGeo)columnIndices=result;
    return result;
  }
  function reserve(bucket,size,pigment){
    if(size<=bucket.capacity)return;
    bucket.capacity=Math.max(256,size,bucket.capacity*2);
    function grow(source,width){
      const target=new Float32Array(bucket.capacity*width);
      if(source)target.set(source);
      return target;
    }
    bucket.position=grow(bucket.position,3);
    bucket.normal=grow(bucket.normal,3);
    bucket.uv=grow(bucket.uv,2);
    if(pigment)bucket.colors=grow(bucket.colors,3);
  }
  function add(geometry,material,position=[0,0,0],scale=[1,1,1],yaw=0,fine=false,preserveUV=false) {
    transform.position.set(...position);transform.scale.set(...scale);transform.rotation.set(0,yaw,0);transform.updateMatrix();
    normalMatrix.getNormalMatrix(transform.matrix);
    const indices=drawIndices(geometry);
    // Several architectural roles share the same actual finish on the wall.
    const key=(materials[material]?.uuid??material)+':'+fine;
    if(!buckets.has(key)) buckets.set(key,{material,fine,count:0,capacity:0});
    const b=buckets.get(key),{position:p,normal:n,uv,color}=geometry.attributes;
    const pigment=basePigments[material]??materials[material]?.userData.defaultPigment;
    // Expand directly into the final batch instead of copying a geometry per
    // ornament. Read back Float32 values for exactly the original UV seams.
    const count=indices?.length??p.count;
    reserve(b,b.count+count,pigment);
    for(let j=0;j<count;j++) {
      const i=indices?indices[j]:j,k=b.count++,v=3*k;
      point.fromBufferAttribute(p,i).applyMatrix4(transform.matrix).toArray(b.position,v);
      normal.fromBufferAttribute(n,i).applyNormalMatrix(normalMatrix).toArray(b.normal,v);
      if(pigment){
        b.colors[v]=color?color.getX(i):pigment.r;
        b.colors[v+1]=color?color.getY(i):pigment.g;
        b.colors[v+2]=color?color.getZ(i):pigment.b;
      }
      // Meter-scaled UVs avoid stretching bricks along the long wall segments.
      b.uv[k*2]=preserveUV?uv.getX(i):(Math.abs(b.normal[v])>.7?b.position[v+2]:b.position[v])/2;
      b.uv[k*2+1]=preserveUV?uv.getY(i):Math.abs(b.normal[v+1])>.7?b.position[v+2]:b.position[v+1];
    }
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
  function courtyard(w,d,opening=4,openingX=0,frontOpening=opening,buildSouthWall=true) {
    box('paving',0,.045,0,w,.09,d);
    for(const s of [-1,1]) {
      box('brick',s*w/2,1.7,0,.6,3.4,d);
      box('tile',s*w/2,3.48,0,.85,.22,d+.5);
      if(s>0&&!buildSouthWall)continue;
      for(const side of [-1,1]){
        const gap=s<0?frontOpening:opening;
        const start=side<0?-w/2:openingX+gap/2,end=side<0?openingX-gap/2:w/2;
        box('brick',(start+end)/2,1.7,s*d/2,end-start,3.4,.6);
      }
    }
  }
  function plaque(text,x,y,z,w=4,h=.9,yaw=0,backing='wood'){
    const index=heritagePlaques.indexOf(text);if(index<0)throw new Error('Missing heritage plaque: '+text);
    const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=uv.getY(i),rotated=text==='中國票號博物館';
      const along=rotated?1-v:u,down=rotated?1-u:1-v;
      uv.setXY(i,((index%2)+.025+along*.95)/2,1-(Math.floor(index/2)+.035+down*.93)/plaqueAtlasRows);
    }
    box(backing,x-Math.sin(yaw)*.08,y,z-Math.cos(yaw)*.08,w+.16,h+.14,.14,yaw);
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
    for(const {material,fine,position,normal,uv,colors,count} of buckets.values()) {
      if(!materials[material])throw new Error('Unknown heritage material: '+material);
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(position.subarray(0,count*3),3));
      if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors.subarray(0,count*3),3));
      g.setAttribute('normal',new T.Float32BufferAttribute(normal.subarray(0,count*3),3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv.subarray(0,count*2),2));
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
