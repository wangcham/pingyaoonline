import * as T from 'three';
import {createUrbanBatch} from './urban-batch.js';

export const mealDepth=10.62;
export const isMealBay=p=>p.kind==='noodles'||p.kind==='spicy';
export function mealOpening(p,face,world){
 const u=(p.l+p.r)/2,w=(p.r-p.l)/2-.27;
 return [[-.72,.34],[.72,.34],[.72,-.966],[w,-.966],[w,-7.951],
  [-w,-7.951],[-w,-.966],[-.72,-.966]].map(([x,z])=>world(u+x,face+z));
}

// A single sheet for window transfers, the freestanding menu, food cabinet,
// hanging boards and the door strip. No photographs are shipped in the game.
function restaurantArt(root){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const c=canvas.getContext('2d'),pos=[],uv=[],tiles=[];
 c.textBaseline='middle';c.textAlign='center';
 const cream='#fff4d7',red='#ae271b',gold='#fcd37b',ink='#3e2c27';
 function rect(x,y,w,h,tone){c.fillStyle=tone;c.fillRect(x,y,w,h);}
 function tile(x,y,w,h,tone){tiles.push([x,y,w,h]);rect(x,y,w,h,tone);}
 function text(s,x,y,size,w,tone){
  c.font='bold '+size+'px "Microsoft YaHei",sans-serif';c.fillStyle=tone;c.fillText(s,x,y,w);
 }
 function dot(x,y,r,tone){
  c.fillStyle=tone;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
 }
 const menu=[['烤鱼饭','香辣烤鱼饭','番茄烤鱼饭','酱香烤鱼饭'],['粗粮渔粉','招牌渔粉','酸菜渔粉','番茄渔粉'],
  ['麻辣烫','骨汤麻辣烫','麻酱拌','番茄汤'],['自选区','新鲜时蔬','豆制品','丸子拼盘']];
 for(const [i,lines] of menu.entries()){
  const x=i*256;
  tile(x,0,256,402,i%2?ink:red);
  rect(x+8,8,240,386,cream);
  rect(x+12,12,232,69,i%2?ink:red);
  text(lines[0],x+128,47,44,212,cream);
  dot(x+128,170,78,'#d8b986');dot(x+128,167,76,'#fffdf0');dot(x+128,167,66,i===3?'#537037':'#cc542b');
  for(let j=0;j<26;j++){
   const r=52*Math.sqrt(j/26),a=j*2.4;
   dot(x+128+Math.cos(a)*r,167+Math.sin(a)*r,8+j%4,['#f5cc66','#fbf2bd','#789831','#644226','#efd791'][(i+j)%5]);
  }
  for(let j=0;j<3;j++)text(lines[j+1],x+128,270+j*47,30,215,ink);
 }
 for(const [i,[name,bg,fg]] of [
  ['开门纳福',red,gold],['开业大吉',red,gold],['收 银',ink,cream],['取 餐',red,cream],
  ['时 蔬','#397347',cream],['丸 类',red,cream],['豆 制 品','#b16928',cream],['面 食',ink,cream],
  ['拉',ink,cream],['福',red,gold],['小 心 台 阶',red,gold],['餐具自取',ink,cream]
 ].entries()){
  const x=(i%4)*256,y=402+Math.floor(i/4)*136;
  tile(x,y,256,136,bg);
  rect(x+7,y+9,242,3,fg);rect(x+7,y+124,242,3,fg);
  text(name,x+128,y+68,i===8||i===9?92:62,226,fg);
 }
 tile(0,810,1024,110,'#ad3926');
 text('张亮麻辣烫  ·  到店自选  ·  现煮热汤',512,868,64,958,'#f6cb86');
 tile(0,920,460,104,'#723320');text('一 碗 热 粉',230,973,58,418,cream);
 tile(564,920,460,104,ink);text('汤 底 自 选',794,973,58,418,gold);
 for(const [j,words] of ['举步纳千祥','开门迎百福'].entries()){
  const x=460+j*52;
  // Use the outer margin of the two lower headings for the paper couplets.
  tiles.push([x,921,51,102]);
  rect(x,921,51,102,red);
  for(let i=0;i<5;i++)text(words[i],x+25,932+i*20,20,46,gold);
 }
 function print(id,x,y,z,w,h,a=0){
  const [l,t,r,d]=tiles[id];
  for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
   pos.push(x+i*w*.5*Math.cos(a),y+j*h*.5,z-i*w*.5*Math.sin(a));
   uv.push((l+r*.5+i*(r*.5-1))/1024,1-(t+d*.5-j*(d*.5-1))/1024);
  }
 }
 function finish(){
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.computeVertexNormals();
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const material=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:'#ffebcc',emissiveIntensity:.44,roughness:.71});
  const mesh=new T.Mesh(geometry,material);mesh.name='艺苑东街 · 双店餐牌与门贴';mesh.userData.hasDetailedCollider=true;root.add(mesh);
 }
 return {print,finish};
}

export function addYiyuanMeals({root,floor,face,portions}){
 const {print,finish}=restaurantArt(root);
 const batch=createUrbanBatch(root,{shapes:{bowl:new T.CylinderGeometry(.5,.31,1,16),disc:new T.CylinderGeometry(.5,.5,1,16)}});
 const iron='#302d2b',cream='#ffedce',rice='#fff7e1',oak='#b17b48',red='#a33429',orange='#df7938',steel='#a8a9a2',dark='#503428';
 const half=Math.PI/2,d=mealDepth;
 const stats={tables:0,bowls:0,trays:0};
 function unit(p){
  const spicy=p.kind==='spicy',u=(p.l+p.r)/2,w=p.r-p.l,r=w/2,edge=r-.17;
  const part=(kind,color,x,y,z,...dims)=>batch.part(kind,color,u+x,y,face+z,...dims);
  const box=(...args)=>part('box',...args);
  const disc=(color,x,y,z,size,h,...angles)=>part('disc',color,x,y,z,size,h,size,...angles);
  const label=(id,x,y,z,width,h,a)=>print(id,u+x,y,face+z,width,h,a);
  const slab=(tone,x,z,...dims)=>floor(tone,u+x,face+z,...dims);
  const frame=spicy?'#282629':'#565451',trim=spicy?orange:red;
  slab('#937d69',0,-d/2,w-.09,d,.388,.173);
  for(let j=0;j<14;j++)for(let k=0;k<6;k++){
   const side=k===0||k===5;
   slab(side?'#b9a695':j%2?'#d4c6ae':'#d7cbb4',(k-2.5)*w/6,-(j+.5)*d/14,w/6-.009,d/14-.01,.396,.379);
  }
  box(spicy?'#e5c69c':'#f0e6d7',0,3.212,-d/2,w-.037,.471,d);
  box('#ccbea5',0,1.672,-d+.094,w-.13,2.725,.173);
  for(const side of [-1,1]){
   box(spicy?'#edd2a8':'#f5e7cb',edge*side,1.683,-d/2,.134,2.695,d);
   box(spicy?'#b68255':'#80513c',(edge-.086)*side,.759,-d/2,.054,.765,d);
   for(let j=0;j<30;j++)box('#805037',(edge-.121)*side,.755,-.184-.35*j,.031,.699,.023);
   box(oak,side*(edge-.121),1.102,-d/2,.063,.061,d);
   box(frame,side*(r-.143),1.531,.027,.262,2.478,.143);
   for(const x of [.749,r-.282])box(frame,side*x,1.549,-.029,.057,2.373,.084);
   for(const y of [.489,2.322])box(frame,side*(r/2+.232),y,.02,r-1.003,.088,.114);
   for(const y of [.477,2.303])box(frame,side*.749,y,-.38,.043,.051,.81);
   box(frame,side*.749,1.404,-.785,.048,1.896,.04);
   box(steel,side*.688,1.437,-.665,.039,.725,.043);
   for(const y of [1.1,1.77])box(steel,side*.717,y,-.666,.087,.025,.03);
   if(!spicy){
    const x=side*1.516;
    box(red,x,1.598,.021,.212,.933,.025);
    label(side<0?19:20,x,1.6,.039,.21,.91);
    label(12,side*.849,1.383,.038,.127,.148);
    box('#9a3325',side*.979,1.717,-.114,.295,.306,.052);
    label(13,side*.979,1.72,-.081,.284,.287);
   }
   for(const y of [.569,2.583])box(frame,side*1.248,y,-.017,.923,.056,.081);
  }
  box(frame,0,2.684,-.056,w-.104,.131,.175);
  box(frame,0,2.339,-.048,w-.104,.059,.158);
  slab('#9d8b7b',0,.177,w-.115,.679,.414,.32);
  slab(spicy?'#584e45':'#8f342a',0,.154,1.639,.517,.422,.393);
  for(let i=0;i<14;i++)slab('#554133',0,-.046+.031*i,1.52,.006,.426,.412);
  if(spicy){
   box('#922f25',0,2.529,.057,w-.386,.294,.06);
   label(16,0,2.529,.094,w-.412,.287);
   // A freestanding food board at the left jamb, with a weighted base.
   box(iron,-1.335,.461,.377,.82,.085,.454);
   box(iron,-1.335,1.139,.359,.731,1.252,.106);
   label(2,-1.335,1.147,.419,.704,1.207);
   for(const x of [-1.617,-.542,.542,1.617])disc('#fff5b1',x,2.724,.223,.134,.046);
  }else{
   label(5,0,2.505,.037,.694,.186);
   // Low outdoor condenser, fan, cable conduit and a narrow drainage channel.
   box('#e3dece',-1.61,.827,.421,.834,.673,.469);
   disc('#5b6460',-1.72,.837,.668,.541,.024,0,half);
   for(let i=0;i<8;i++)box('#bcbeb7',-1.716,.837,.692,.512,.017,.012,0,0,i*Math.PI/8);
   disc('#d3cbbb',-1.72,.838,.708,.115,.026,0,half);
   for(let j=0;j<7;j++)box('#85857b',-1.318,.632+j*.055,.664,.125,.016,.023);
   for(const x of [-1.903,-1.342])box('#65645e',x,.403,.466,.116,.182,.553);
   box(steel,-1.998,1.593,.183,.039,1.439,.041);
   slab('#71716b',-1.572,.923,1.101,.193,.324,.307);
   for(let i=0;i<12;i++)slab('#424341',-2.051+i*.087,.921,.048,.156,.329,.319);
  }
  // Warm cove with dark track heads and a stepped rectangular return.
  for(const side of [-1,1]){
   box(spicy?'#9a573a':'#a2754e',side*.934,2.937,-4.643,.155,.096,7.944);
   box('#fff0b6',side*.851,2.942,-4.643,.023,.056,7.813);
   box(iron,side*1.418,2.933,-4.608,.051,.076,7.917);
   for(let j=0;j<6;j++){
    const z=-1.141-j*1.378;
    disc(iron,side*1.418,2.793,z,.112,.207,0,.28,side*.28);
    disc('#fff0b5',side*1.45,2.692,z-.031,.098,.02,0,.28,side*.28);
   }
  }
  for(const z of [-.772,-8.525])box(oak,0,2.937,z,1.869,.096,.149);
  for(let j=0;j<5;j++)disc('#fff4ce',0,2.944,-1.355-1.62*j,.143,.07);

  function bowl(x,y,z){
   stats.bowls++;
   disc('#68462e',x,y+.008,z,.341,.017);
   part('bowl',rice,x,y+.089,z,.299,.144,.299);
   disc('#943823',x,y+.157,z,.268,.009);
   for(let j=0;j<4;j++){
    const a=j*.07;
    box('#f9cc7c',x-.041+j*.022,y+.167,z-.007,.009,.016,.179,.48+a);
   }
   for(let i=0;i<16;i++){
    const a=i*2.4,rad=.097*Math.sqrt(i/16);
    part('globe',[cream,'#88a442','#e8bd6e','#663120','#d45727'][i%5],x+rad*Math.cos(a),y+.168,z+rad*Math.sin(a),.044,.032,.052);
   }
   for(const dx of [-.014,.014])box('#613722',x+.07+dx,y+.182,z,.009,.011,.352,.19);
  }
  function table(side,z,index){
   stats.tables++;
   const x=side*1.318;
   for(const dir of [-1,1]){
    const seat=z+.721*dir;
    for(const a of [-1,1])for(const b of [-1,1])box(iron,x+.337*a,.608,seat+.135*b,.054,.449,.047);
    box(spicy?'#b96739':oak,x,.858,seat,.904,.092,.423);
    box(dark,x,1.076,seat+.189*dir,.917,.481,.076);
    box(spicy?'#c57343':'#af734e',x,1.107,seat+.139*dir,.861,.347,.038);
    box(iron,x+dir*.315,.812,z,.079,.776,.464);
   }
   box(dark,x,1.158,z,1.092,.091,.911);
   box(spicy?'#dbc3a2':'#cd965a',x,1.214,z,1.109,.046,.931);
   if(index%3===0)bowl(x-side*.177,1.238,z+.14);
   else if(index%3===1){
    // A paper bag and lidded takeaway container waiting for collection.
    const a=x-side*.023;
    box('#d6ac6a',a,1.392,z+.137,.279,.306,.149);
    for(const k of [-1,1]){
     box('#b68a55',a+k*.069,1.579,z+.137,.013,.095,.018);
     box('#bb914f',a,1.511,z+.137+k*.08,.272,.017,.018);
    }
    box('#a97a47',a,1.629,z+.137,.151,.015,.018);
    box(rice,a,1.389,z+.216,.129,.104,.011);
    for(let i=0;i<3;i++)box('#976137',a,1.417-i*.026,z+.225,.083-i*.014,.008,.011);
    disc('#daebdd',a-side*.274,1.311,z+.165,.167,.144);
    disc(rice,a-side*.274,1.389,z+.165,.182,.02);
   }
   box('#835239',x+side*.356,1.274,z,.232,.078,.613);
   for(const k of [-1,0,1]){
    const a=x+side*.355,b=z+k*.176;
    disc(k===1?red:k===0?'#6b442e':cream,a,1.384,b,.117,.164);
    if(k===-1){
     for(let j=-2;j<=2;j++)box('#c69a64',a+j*.018,1.56,b,.012,.245-.012*j,.012,0,.04*j,.04*j);
    }else disc(k?iron:red,a,1.49,b,.086,.042);
   }
   box('#a56538',x-side*.256,1.316,z-.284,.212,.158,.112);
   box(rice,x-side*.256,1.421,z-.284,.123,.068,.011);
   // Orange arch motif visible on the west wall of the malatang photograph.
   if(spicy){
    for(const b of [-.729,.729])box(orange,side*(edge-.135),1.559,z+b,.092,.928,.127);
    for(let k=-6;k<=6;k++){
     const a=k*Math.PI/12;
     box(orange,side*(edge-.135),2.003+.727*Math.cos(a),z+.727*Math.sin(a),.091,.121,.216,0,a);
    }
   }
   box(dark,side*(edge-.145),1.858,z,.07,.853,.584);
   label((spicy?2:0)+index%2,side*(edge-.186),1.856,z,.554,.825,-side*half);
  }
  for(let j=0;j<3;j++){
   table(-1,-2.29-j*2.154,j);
   if(!spicy)table(1,-2.29-j*2.154,j+1);
  }
  if(spicy){
   // A chilled self-service cabinet, with sloped trays facing the centre aisle.
   const palette=[['#699645','#9db74f','#406234'],['#ce895e','#b16b4a','#f1bc96'],
    ['#e7c25f','#f4e4ac','#d8ab77'],['#e5d299','#eedfc4','#e5b06b']];
   for(let j=0;j<4;j++){
    const z=-2.061-j*1.336;
    box(iron,1.719,1.254,z,.517,1.714,1.338);
    box(steel,1.416,.586,z,.194,.378,1.326);
    box('#d6cdb9',1.618,2.171,z,.866,.189,1.338);
    label(8+j,1.173,2.166,z,.862,.177,-half);
    for(let k=0;k<3;k++){
     const y=.76+k*.446;
     box('#c1c6ba',1.664,y,z,.764,.067,1.328);
     box('#f7edca',1.304,y+.327,z,.047,.036,1.283);
     for(let t=-1;t<=1;t++){
      stats.trays++;
      const b=z+t*.431;
      box(steel,1.49,y+.104,b,.52,.147,.398,0,0,.15);
      for(let i=0;i<9;i++){
       const a=1.341+(i%3)*.136,h=y+.209+(i%3)*.021;
       const color=palette[j][(i+3+t+k)%3],v=b-.116+Math.floor(i/3)*.117;
       if(j===0){
        part('globe',color,a,h,v,.136,.086,.083,i*.704);
        part('globe',palette[0][(i+1)%3],a+.019,h+.026,v,.074,.057,.145,.847*i);
       }else if(j===3){
        disc(color,a,h,v,.108,.069);
        disc('#d6a259',a,h+.037,v,.074,.007);
       }else part(j===2?'box':'globe',color,a,h+.016*Math.sin(i*2),v,.122,.099,.11,i*.438);
      }
     }
    }
   }
   for(let j=0;j<5;j++)box(iron,1.201,1.448,-1.393-j*1.336,.032,1.617,.045);
   box('#b77b4e',1.635,.88,-7.366,.654,.966,.816);
   for(let k=0;k<7;k++)part('bowl',k%2?cream:'#dad3bc',1.62,1.429+k*.042,-7.359,.349,.144,.349);
   label(15,1.294,1.036,-7.366,.526,.223,-half);
  }
  // The back counter and kitchen are scenery beyond the customer space.
  for(let j=-2;j<=2;j++)box(spicy?'#7f543b':'#995841',j*.791,.882,-8.463,.791,.985,.68);
  box('#efdaba',0,1.386,-8.463,4.032,.097,.804);
  for(let j=-13;j<=13;j++)box('#603829',j*.145,.873,-8.106,.039,.816,.036);
  for(const side of [-1,1])label(side<0?6:7,side*.956,.94,-8.077,.868,.326);
  box(iron,-.721,1.472,-8.444,.276,.072,.212);
  box(iron,-.721,1.615,-8.444,.053,.23,.065);
  box(iron,-.721,1.798,-8.444,.499,.294,.035);
  box('#435451',-.721,1.793,-8.422,.451,.243,.015);
  for(let k=0;k<4;k++)box('#cee7b3',-.779,1.873-k*.05,-8.412,.226-k*.015,.014,.013);
  for(const x of [.637,1.057])bowl(x,1.435,-8.413);
  box('#9d9d94',0,.881,-9.995,3.974,1.007,.731);
  for(let j=-4;j<=4;j++)box('#716861',j*.46,1.695,-10.411,.015,1.272,.025);
  for(let j=0;j<4;j++)box('#716861',0,1.288+j*.297,-10.411,4.061,.013,.026);
  for(const x of [-1.344,1.344]){
   box(steel,x,2.251,-9.955,1.093,.189,.653);
   box('#4d4e47',x,2.144,-9.892,1.037,.039,.517);
  }
  box('#e2cc9e',0,1.781,-10.25,.731,.532,.12);
  label(15,0,1.783,-10.182,.711,.321);
  for(const x of [-1.459,-.857,.857,1.459]){
   disc(steel,x,1.639,-9.86,.419,.573);
   disc(iron,x,1.941,-9.86,.44,.051);
   box(iron,x,1.983,-9.86,.142,.053,.041);
  }
  box(dark,0,2.535,-9.607,3.973,.747,.082);
  label(spicy?18:17,0,2.535,-9.558,2.691,.553);
 }
 portions.filter(isMealBay).forEach(unit);
 finish();
 const meshes=batch.finish();meshes.name='艺苑东街 · 烤鱼饭和麻辣烫';
 for(const mesh of meshes.children)mesh.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',
   '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.37,0.30,0.22);');
 };
 return stats;
}
