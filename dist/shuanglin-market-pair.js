import * as T from 'three';

const shuanglinBeefId='B0M6M7VGKP',shuanglinKitchenId='B0MRHNBVJB';
export function isShuanglinMarket(id){return id===shuanglinBeefId||id===shuanglinKitchenId;}

export function paintShuanglinMarket(ctx,x,y,id){
 const beef=id===shuanglinBeefId;
 ctx.save();ctx.translate(x,y);ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillStyle=beef?'#6c4445':'#353331';ctx.fillRect(0,0,706,128);
 ctx.strokeStyle=beef?'#a86a6f':'#b7b5a8';ctx.lineWidth=beef?3:1.5;
 for(let i=-144;i<710;i+=beef?18:15){
  if(beef){for(let j=0;j<128;j+=16)ctx.strokeRect(i+(j%32?8:0),j,14,13);}
  else{ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i+128,128);ctx.moveTo(i+128,0);ctx.lineTo(i,128);ctx.stroke();}
 }
 if(beef){
  for(const [xx,t0,t1] of [[71,'手工','陈醋'],[635,'山西','特产']]){
   ctx.fillStyle='#b96570';ctx.fillRect(xx-61,4,122,117);
   ctx.fillStyle='#512f36';ctx.font='bold 41px "Microsoft YaHei",sans-serif';ctx.fillText(t0,xx,37,108);ctx.fillText(t1,xx,83,108);
  }
  ctx.font='900 68px "Microsoft YaHei",sans-serif';ctx.fillStyle='#573a24';ctx.fillText('冠云牛肉超市',354,52,436);
  ctx.fillStyle='#f2bc30';ctx.fillText('冠云牛肉超市',352,48,436);
  ctx.font='bold 19px "Microsoft YaHei",sans-serif';ctx.fillText('国家级非物质文化遗产',239,103,192);ctx.fillText('工厂直营店',489,103,120);
 }else{
  ctx.fillStyle='#38363444';ctx.fillRect(24,18,622,90);
  ctx.fillStyle='#e7b631';ctx.font='bold 79px "KaiTi","SimSun",serif';ctx.fillText('憨 农 土 菜 馆',337,63,594);
  ctx.font='bold 19px "SimSun",serif';ctx.fillText('三部',672,106,40);
 }
 ctx.fillStyle='#24201c';ctx.fillRect(709,0,218,128);ctx.strokeStyle='#b29b54';ctx.lineWidth=3;ctx.strokeRect(716,7,204,113);
 if(beef){
  ctx.font='bold 59px "KaiTi","SimSun",serif';ctx.fillStyle='#d3a437';ctx.fillText('冠雲散牛肉',819,65,194);
 }else{
  // The small black-and-gold panel is visible; its calligraphy is unclear.
  ctx.lineWidth=1;ctx.strokeRect(720,12,197,103);
 }
 ctx.fillStyle='#ae3836';ctx.fillRect(930,0,94,128);ctx.fillStyle='#272323';
 ctx.font='bold 104px "KaiTi","SimSun",serif';ctx.fillText('醋',977,64,91);ctx.restore();
}

export function addShuanglinMarketShell(p,box,tex){
 const w=p.w,d=p.depth,top=6.62;
 tex('plaster','#a39d8a',0,5.00,-d/2,w,3.24,d);
 for(const side of [-1,1])tex('brick','#9b9890',side*(w/2-.085),1.7,-d/2,.17,3.4,d);
 tex('brick','#9d988e',0,1.7,-d+.085,w,3.4,.17);
 tex('plaster','#484540',0,1.59,-1.42,w-.21,3.18,.12);
 tex('roof','#8b8d83',0,top+.05,-d/2,w+.035,.10,d);
 for(const side of [-1,1])box('#b6b19c',side*(w/2-.06),top+.11,-d/2,.12,.16,d);
 if(p.id===shuanglinKitchenId)tex('brick','#a3a099',w/2+.135,3.28,-d/2,.273,6.56,d);
 tex('glass','#637b7f',0,5.44,-d-.022,w*.49,1.30,.04);
 const ww=w*.62,wy=5.38;
 box('#4b9e9c',0,wy,.06,w,2.43,.20);
 box('#6c5350',0,wy,.176,ww+.12,1.94,.071);
 tex('glass','#689196',0,wy,.235,ww,1.83,.03);
 for(const u of [-ww*.33,0,ww*.33])box('#7e5652',u,wy,.27,.052,1.87,.045);
 box('#a49a83',0,4.43,.25,ww+.15,.10,.23);
}

function shuanglinUrns(root,p,box,round,ball,sign,at,quad){
 const profile=[[0,.0],[.29,.035],[.38,.105],[.48,.49],[.495,.66],[.455,.76],[.275,.86],[.25,.96],[.28,1],[0,1]];
 const geo=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),20);
 const ceramic=new T.MeshStandardMaterial({color:'#362823',roughness:.22,metalness:.12});
 const jars=[[-2.28,.53,.42],[-1.76,.53,.43],[-1.22,.52,.40],[-2.04,.95,.46],[-1.48,.99,.45],[1.20,.74,.48],[1.77,.74,.49],[2.32,.76,.47]];
 const mesh=new T.InstancedMesh(geo,ceramic,jars.length),pose=new T.Object3D();mesh.name='冠云门口八只黑釉醋坛';
 for(const [i,[u,v,diameter]] of jars.entries()){
  const bottom=.43,height=diameter*1.28;
  for(const side of [-1,1])for(const end of [-1,1])box('#a48658',u+side*diameter*.30,.32,v+end*diameter*.29,.048,.27,.047);
  box('#826b48',u,bottom-.018,v,diameter*.83,.050,diameter*.78);
  pose.position.set(...at(u,bottom,v));pose.scale.set(diameter,height,diameter);pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);
  ball('#b8423b',u,bottom+height,v,diameter*.57,.106,diameter*.57);
  round('#a56b52',u,bottom+height-.026,v,diameter*.52,.032,diameter*.52);
  for(const dir of [-1,1])box('#ad4540',u+dir*diameter*.17,bottom+height-.062,v+.042,.052,.116,.048);
  const yy=bottom+height*.60,front=v+diameter*.494;
  quad('plaster','#a73c3a',[at(u-.127,yy,front),at(u,yy-.146,front),at(u+.127,yy,front),at(u,yy+.146,front)]);
  sign(u,yy,front+.006,.118,.135,934,1021);
 }
 mesh.computeBoundingSphere();mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
}

function shuanglinLattice(u,box,at,quad){
 const width=.46,z=.209,low=.50,high=2.75;
 box('#363735',u,(low+high)/2,z-.08,width,high-low,.13);
 // Crossed strips on the two pillars remain visible around the narrower
 // black panels. Clip each diagonal to the actual rectangular bay.
 for(const dir of [-1,1])for(let start=low-width;start<high;start+=.135){
  const y0=Math.max(low,start),y1=Math.min(high,start+width);
  if(y1-y0<.021)continue;
  const x0=u+dir*(y0-start-width/2),x1=u+dir*(y1-start-width/2);
  quad('metal','#b7b4a8',[at(x0-.009,y0,z),at(x0+.009,y0,z),at(x1+.009,y1,z),at(x1-.009,y1,z)]);
 }
 box('#292721',u,1.57,.24,.279,1.51,.039);
 box('#9d8e65',u,2.31,.264,.22,.022,.019);box('#9d8e65',u,.84,.264,.22,.022,.019);
}

export function addShuanglinMarketFront(root,p,box,tex,round,ball,sign,at,quad){
 const beef=p.id===shuanglinBeefId,w=p.w,frame='#494b46',dw=beef?1.70:1.55;
 box('#918c7c',0,3.65,.12,w,1.17,.31);sign(0,3.65,.283,w-.065,1.09,2,704);
 box('#2d2925',0,2.77,.195,w*.47,.62,.17);sign(0,2.77,.293,w*.46,.58,711,925);
 const post=beef?.36:.59,windowW=(w-2*post-dw)/2;
 for(const side of [-1,1]){
  const x=side*(w/2-post/2);
  tex('brick','#a8a59b',x,1.56,.02,post,3.12,.21);
  if(beef){
   box('#a74c49',x,1.47,.158,.18,1.64,.034);
   for(const y of [.81,2.12])box('#c3a381',x,y,.185,.13,.027,.024);
  }else shuanglinLattice(x,box,at,quad);
  const u=side*(dw/2+windowW/2);
  tex('glass','#62665e',u,1.46,.007,windowW-.065,2.46,.045);
  box('#393c37',u,.23,.079,windowW,.09,.12);
  for(const j of [-1,1])box(frame,u+j*windowW/2,1.50,.077,.054,2.55,.124);
  box(frame,u,2.49,.063,windowW,.058,.07);
  const door=side*dw*.249;
  tex('glass',beef?'#78817b':'#707b76',door,1.41,-.028,dw*.486,2.27,.036);
  for(const j of [-1,1])box('#535b57',door+j*dw*.245,1.41,.022,.035,2.29,.066);
  box('#c8c7b8',side*.071,1.38,.106,.029,.43,.076);
 }
 box('#545a54',0,2.58,.072,w-2*post,.070,.13);
 if(beef){
  shuanglinUrns(root,p,box,round,ball,sign,at,quad);
  for(let j=0;j<4;j++)box('#977349',-w*.337,.49+j*.33,-.58,windowW-.10,.06,.43);
 }else{
  box('#c8c9b8',-w*.30,.68,-.49,.45,.97,.36);box('#8a7460',w*.30,.85,-.68,.85,.075,.48);
  const r=.198,star=Array.from({length:10},(_,i)=>{const a=i*Math.PI/5+Math.PI/2;return [Math.cos(a)*r*(i%2?.43:1),4.70+Math.sin(a)*r*(i%2?.43:1)];});
  for(let i=0;i<10;i++){const a=star[i],b=star[(i+1)%10];quad('sign','#b06758',[at(0,4.70,.31),at(a[0],a[1],.31),at(b[0],b[1],.31),at(0,4.70,.31)]);}
  ball('#879e60',0,4.48,.31,.37,.16,.048);
 }
 const beyond=beef?0:.27;
 tex('stone','#b7b09e',beyond/2,.084,.46,w+beyond,.168,1.0);
 quad('paving','#b4a391',[at(-w/2,.025,.962),at(-w/2,.025,5.36),at(w/2+beyond,.025,5.36),at(w/2+beyond,.025,.962)]);
 if(!beef){
  const lid=(ang,r,y)=>at(w*.27+Math.cos(ang)*r,y,2+Math.sin(ang)*r);
  for(let i=0;i<28;i++){
   const a=i*Math.PI/14,b=(i+1)*Math.PI/14;
   quad('metal','#837d70',[lid(a,.277,.037),lid(b,.277,.037),lid(b,.244,.038),lid(a,.244,.038)]);
   quad('metal','#918a78',[lid(a,.244,.039),lid(b,.244,.039),at(w*.27,.039,2),at(w*.27,.039,2)]);
  }
  for(let i=-2;i<=2;i++)box('#706e65',w*.27+i*.059,.058,2.00,.014,.008,.28-Math.abs(i)*.037);
 }
 return {front:beef?'vinegar-jars-and-glazed-double-door':'silver-lattice-and-glazed-double-door',doorWidth:dw-.12,doorCenter:at(0,0,0),signStyle:beef?'gold-beef-sign':'gold-lattice-fascia',vinegarJars:beef?8:0,goods:beef?8:0,apron:p.apron};
}
