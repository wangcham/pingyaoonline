import * as T from 'three';

const xueyiRowRoles={
 B01620NCJG:'jiamei',B01620NCOH:'hongliang','context-B01620NCOH-1-1':'piano',
 'context-B01620NCJG-1-1':'stationery','context-B01620NCOH-1-2':'canopy','context-B01620NCJG-1-2':'south',
};
export function chunleiGrocerRole(id){return xueyiRowRoles[id];}

export function paintChunleiGrocerSign(ctx,x,y,role){
 ctx.save();ctx.translate(x,y);ctx.textAlign='center';ctx.textBaseline='middle';
 if(role==='jiamei'){
  ctx.fillStyle='#ae6a76';ctx.fillRect(0,0,1024,128);
  ctx.fillStyle='#f1dac8';ctx.font='bold 89px "SimSun","Microsoft YaHei",serif';ctx.fillText('佳美批零超市',509,51,942);
  ctx.font='bold 20px "Microsoft YaHei",sans-serif';ctx.fillText('烟酒副食　百货针织　粮油蔬菜　文具礼品',462,110,834);
 }else if(role==='piano'){
  ctx.fillStyle='#875766';ctx.fillRect(0,0,1024,128);ctx.strokeStyle='#ded8ce';ctx.lineWidth=3;
  for(const [u,v] of [[776,27],[864,77],[936,38]]){
   ctx.beginPath();ctx.moveTo(u-68,v+22);ctx.bezierCurveTo(u-20,v-9,u+19,v+28,u+67,v-8);ctx.stroke();
  }
  ctx.strokeStyle='#eee5dc';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(65,109);ctx.bezierCurveTo(93,123,101,97,86,73);
  ctx.bezierCurveTo(73,50,64,14,80,10);ctx.bezierCurveTo(106,8,101,39,71,57);ctx.bezierCurveTo(35,76,53,101,78,96);ctx.bezierCurveTo(101,90,93,66,73,72);ctx.stroke();
  ctx.font='bold 90px "Microsoft YaHei",sans-serif';ctx.fillStyle='#4d4446';ctx.fillText('佳 音 钢 琴',556,71,842);
  ctx.fillStyle='#eee8da';ctx.fillText('佳 音 钢 琴',552,66,842);
 }else if(role==='hongliang'){
  ctx.fillStyle='#c08a58';ctx.fillRect(0,0,1024,128);ctx.fillStyle='#ceb685';ctx.fillRect(0,0,477,128);
  ctx.fillStyle='#965a47';ctx.beginPath();ctx.ellipse(89,65,60,48,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#efe0bc';ctx.font='bold 35px "SimSun",serif';ctx.fillText('兆',88,45);ctx.fillText('辉',88,82);
  ctx.fillStyle='#413c32';ctx.font='bold 50px "SimSun",serif';ctx.fillText('油 茶',298,39,254);ctx.fillText('馍 片',298,91,254);
  ctx.font='bold 75px "KaiTi","Microsoft YaHei",serif';ctx.lineWidth=4;ctx.strokeStyle='#f1dec3';ctx.strokeText('红亮超市',745,69,516);
  ctx.fillStyle='#393a37';ctx.fillText('红亮超市',745,69,516);
 }else if(role==='stationery'){
  ctx.fillStyle='#549372';ctx.fillRect(0,0,1024,128);ctx.fillStyle='#eee9d7';ctx.font='bold 79px "Microsoft YaHei",sans-serif';ctx.fillText('文 具',637,64,363);
  ctx.font='bold 30px "Microsoft YaHei",sans-serif';ctx.fillText('职中店',912,68,145);
 }
 ctx.restore();
}

function xueyiPier(box,u,h){
 box('#d3d1c8',u,h/2,.13,.33,h,.41);
 for(let i=1;i*.258<h;i++)box('#b7b8ad',u,i*.258,.34,.324,.012,.012);
 box('#babcaf',u-.029,h/2,.34,.011,h,.012);
}

export function addChunleiGrocerShell(p,role,box,tex,at,quad){
 const w=p.w,d=p.depth,top=6.54;
 tex('plaster','#b5b1a5',0,4.78,-d/2,w,3.42,d);
 tex('plaster','#a6a296',0,1.54,-d+.09,w,3.08,.18);
 for(const side of [-1,1])tex('stone','#b7b6ac',side*(w/2-.075),1.55,-d/2,.15,3.10,d);
 tex('plaster','#4c4944',0,1.46,-2.01,w-.16,2.92,.13);
 tex('paving','#9b998e',0,.055,-d/2,w,.11,d);
 tex('roof','#8a8c80',0,top+.05,-d/2,w+.02,.10,d);
 for(const side of [-1,1])box('#b6b5a9',side*(w/2-.051),top+.13,-d/2,.103,.17,d);
 // The same white tiled uprights cross both levels in the two Amap photos.
 xueyiPier(box,-w/2+.005,top+.25);
 if(role==='canopy')xueyiPier(box,w/2-.01,top+.25);
 else tex('stone','#c1bfb4',w/2+.137,top/2,-d/2,.28,top,d);
 const glassW=w-.47,y=4.91,gh=1.99;
 tex('stone','#505252',0,6.17,.074,w+.24,.64,.23);
 box('#d3d2c7',0,5.91,.12,w,.115,.27);
 box('#444a49',0,y,.07,glassW+.11,gh+.09,.15);
 tex('glass',role==='hongliang'||role==='canopy'?'#a5a39b':'#687371',0,y,.167,glassW,gh,.035);
 for(const side of [-1,1]){
  const u=side*glassW*.413,ww=glassW*.168;
  if(role!=='canopy')for(let k=-3;k<=3;k++)box(k%2?'#b6b2aa':'#999b93',u+ww*k/8,y+.10,.201,.034,gh*.86,.015);
  // Awning lights are hinged at their top, with a projected lower edge.
  const low=y-.81,high=y-.22,vTop=.25,vLow=.48,l=u-ww/2,r=u+ww/2;
  quad('glass','#758486',[at(l,low,vLow),at(r,low,vLow),at(r,high,vTop),at(l,high,vTop)]);
  for(const x of [l,r])quad('metal','#454d4e',[at(x-.018,low,vLow+.01),at(x+.018,low,vLow+.01),at(x+.018,high,vTop+.01),at(x-.018,high,vTop+.01)]);
  box('#404748',u,low,vLow+.014,ww+.045,.041,.046);
  box('#404748',u,high,vTop+.014,ww+.045,.042,.046);
  box('#505655',side*glassW*.327,y,.26,.055,gh,.066);
 }
 box('#d3cfc0',0,3.89,.155,w,.107,.32);
 for(const u of [-w*.27,w*.27]){tex('glass','#788781',u,4.94,-d-.026,w*.30,1.55,.035);box('#b9bab0',u,4.27,-d-.052,w*.33,.053,.08);}
}

function xueyiStickers(role){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;const ctx=canvas.getContext('2d');
 ctx.textBaseline='middle';ctx.textAlign='center';ctx.font='900 100px "Microsoft YaHei",sans-serif';ctx.lineWidth=7;ctx.lineJoin='round';
 const rows=role==='jiamei'?['烟酒副食','文具礼品','百货针织','糖果糕']:['烟酒副','','',''];
 rows.forEach((chars,i)=>[...chars].forEach((ch,j)=>{
  ctx.strokeStyle=role==='hongliang'?'#e5cbb1':'#ede2c9';ctx.fillStyle=role==='hongliang'||i===2?'#b56d5d':'#d5c69e';
  ctx.strokeText(ch,i*128+64,63+123*j,111);ctx.fillText(ch,i*128+64,63+123*j,111);
 }));
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}

function xueyiGlazing(root,p,role,box,quad,at){
 const w=p.w,dw=w*(role==='piano'?.433:.425),half=dw/2,left=-w/2+.22,right=w/2-.17;
 const positions=[],decalPositions=[],decalUV=[],steps=[0,1,2,0,2,3],low=.145,high=2.79;
 const panels=[[left,.062,-half,.062],[-half,.10,-half+half*.36,.10+half*.927],[half-half*.36,.10+half*.927,half,.10],[half,.062,right,.062]];
 for(const [i,[x0,z0,x1,z1]] of panels.entries()){
  const width=Math.hypot(x1-x0,z1-z0),atPane=(f,y,v=0)=>at(x0+(x1-x0)*f,y,z0+(z1-z0)*f+v);
  const corners=(a,b,y0,y1,v)=>[atPane(a,y0,v),atPane(b,y0,v),atPane(b,y1,v),atPane(a,y1,v)];
  const pts=corners(0,1,low,high,0);for(const k of steps)positions.push(...pts[k]);
  const f=.040/width;
  for(const [l,r] of [[0,f],[1-f,1]])quad('metal','#565955',corners(l,r,low,high,.007));
  for(const [a,b] of [[low,low+.045],[high-.052,high]])quad('metal','#565955',corners(0,1,a,b,.009));
  if(i===1||i===2){const f=i===1?.84:.16;box('#b6b3a4',x0+(x1-x0)*f,1.28,z0+(z1-z0)*f+.03,.028,.33,.050);}
  if(role==='jiamei'||role==='hongliang'&&i===0){
   const q=corners(.12,.88,.30,2.47,.018),l=(i+.012)/4,r=(i+.988)/4,uv=[[l,.018],[r,.018],[r,.982],[l,.982]];
   for(const k of steps){decalPositions.push(...q[k]);decalUV.push(...uv[k]);}
  }
 }
 function addMesh(name,pos,material,uv){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,material);m.name=name;root.add(m);
 }
 addMesh('春蕾路铺面玻璃与开启门扇',positions,new T.MeshStandardMaterial({color:'#8c9992',roughness:.24,metalness:.12,transparent:true,opacity:.29,depthWrite:false,side:T.DoubleSide}));
 if(decalPositions.length)addMesh('春蕾路门窗商品字贴',decalPositions,new T.MeshStandardMaterial({map:xueyiStickers(role),alphaTest:.48,roughness:.72,side:T.DoubleSide}),decalUV);
 return dw*.64;
}

function xueyiGuitar(root,p,at,box){
 const u=-p.w*.320,y=1.48,v=-.33,outline=new T.Shape();
 outline.moveTo(0,-.28);outline.bezierCurveTo(-.28,-.28,-.31,-.06,-.19,.06);outline.bezierCurveTo(-.11,.12,-.21,.20,-.15,.30);
 outline.bezierCurveTo(-.11,.36,.12,.36,.15,.30);outline.bezierCurveTo(.21,.20,.11,.13,.19,.06);outline.bezierCurveTo(.30,-.06,.27,-.28,0,-.28);
 const wood=new T.Mesh(new T.ExtrudeGeometry(outline,{depth:.043,bevelEnabled:false,curveSegments:9}),new T.MeshStandardMaterial({color:'#be934f',roughness:.54}));
 wood.name='佳音钢琴橱窗木吉他';wood.position.set(...at(u,y,v));wood.rotation.y=p.angle;root.add(wood);
 box('#594a37',u,y+.49,v+.035,.057,.61,.034);box('#887044',u,y+.82,v+.033,.094,.132,.042);
 const hole=new T.Mesh(new T.CircleGeometry(.061,18),new T.MeshStandardMaterial({color:'#3f3526'}));hole.position.set(...at(u,y+.071,v+.046));hole.rotation.y=p.angle;root.add(hole);
 box('#685137',u,y-.113,v+.057,.098,.024,.018);
}

export function addChunleiGrocerFront(root,p,role,box,tex,round,at,quad,sign){
 const w=p.w,front=.35,photo=['jiamei','piano','hongliang'].includes(role);
 if(photo||role==='stationery'){
  box('#6b5b53',0,3.33,.15,w+.255,1.01,.31);sign(.11,3.33,front,w+.23,.968);
 }else if(role==='canopy'){
  box('#526469',0,3.36,.13,w,.96,.21);
  quad('metal','#376f93',[at(-w*.48,2.75,.91),at(w*.48,2.75,.91),at(w*.48,3.05,.19),at(-w*.48,3.05,.19)]);
  box('#336682',0,2.69,.89,w*.97,.13,.07);
 }else box('#aba99e',0,3.34,.17,w,.97,.23);
 // The common low raised slab changes to the public paved strip in front.
 const extra=role==='canopy'?0:.27;tex('paving','#aaa9a0',extra/2,.065,.55,w+extra,.13,1.21);
 const v=role==='hongliang'||role==='canopy'?6.70:10.6;
 quad('paving','#b5b2a7',[at(-w/2,.026,1.158),at(-w/2,.026,v),at(w/2+extra,.026,v),at(w/2+extra,.026,1.158)]);
 if(!photo){
  tex('glass','#65706a',0,1.51,.05,w-.44,2.68,.05);
  for(const s of [-1,1])box('#a5a398',s*w*.166,1.50,.10,.048,2.70,.06);
  return null;
 }
 const dw=xueyiGlazing(root,p,role,box,quad,at);
 if(role==='piano'){
  xueyiGuitar(root,p,at,box);
  for(const y of [.77,1.38])box('#817359',w*.35,y,-.88,.88,.061,.45);
 }else if(role==='hongliang'){
  box('#7b4750',w*.18,1.27,-.89,.67,2.16,.035);
  for(let k=0;k<8;k++)box(k%2?'#946875':'#5d3d49',w*.18,.32+k*.248,-.86,.67,.060,.022);
  tex('metal','#bcc4b5',w*.406,.39,.62,.76,.53,.55);box('#6f9b8a',w*.406,.59,.915,.69,.13,.04);
 }else{
  // Packs of bottled goods stand between the two units, outside the doorway.
  for(const [u,y,z,colour] of [[.405,.28,.76,'#ba9460'],[.402,.54,.76,'#9bada9'],[.333,.26,1.00,'#c8ac57']])box(colour,w*u,y,z,.48,.24,.39);
  for(let i=0;i<4;i++)round('#b5c3bf',w*.405+(i-1.5)*.098,.744,.78,.072,.15,.072);
  for(let j=0;j<3;j++)box('#82795f',-w*.32,.61+j*.43,-.83,1.12,.045,.36);
 }
 return {front:role==='piano'?'glazed-piano-studio':'lettered-grocer-glazing',doorWidth:dw,doorCenter:at(0,0,0),signStyle:role,goods:role==='jiamei'?3:1,apron:p.apron};
}
