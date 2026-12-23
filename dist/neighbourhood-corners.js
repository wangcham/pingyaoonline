// Local scene design, not surveyed businesses. Each site replaces one grove.
// Half widths include tree crowns. All coordinates are metres on the 24 m grid.
export const neighbourhoodCorners=[
 [516,1788,'market'],[516,1740,'sport'],
 [1572,-492,'garden'],[1548,-516,'sport'],[1596,-516,'market'],
 [756,852,'garden'],
 [-948,2196,'market'],[-876,2196,'garden'],
 [-972,2244,'garden'],[-948,2244,'sport'],[-900,2244,'garden'],
 [-924,2268,'garden'],[-900,2268,'sport'],
 // Narrow strips along the existing canal and the street approaches.
 ...[1740,1764,1788,1812].map(z=>[492,z,'walk',7,12]),
 ...[516,540,564].map(x=>[x,1812,'walk',x===564?10:12,7]),
 ...[828,852].map(x=>[x,828,'walk',12,7]),
 ...[-876,-852].map(x=>[x,2172,'walk',x===-852?11:12,7]),
 ...[-492,-516].map(z=>[1500,z,'walk',7,z===-516?9:12]),
].map(([x,z,kind,w=12,d=12])=>({x,z,kind,w,d}));

export const cornerStops=[
 ['双林大道东段 · 树下果蔬摊',[518,1.83,1795],[515,1.5,1784]],
 ['学府东街 · 藤架棋桌',[1574,1.83,-484],[1570,1.5,-496]],
 ['柳根街 · 街心花园',[755,1.83,859],[757,1.5,848]],
 ['双林大道西段 · 街坊球台',[-944,1.83,2252],[-949,1.45,2241]],
].map(([name,eye,target])=>({name,eye,target,keywords:'街角小院 步道 树荫',address:'街角小院 · 场景布置为模拟'}));

export function drawNeighbourhoodCorner(batch,site,tree){
 const {x,z,kind,w,d}=site;
 const box=(color,u,y,v,a,b,c)=>batch.box(color,x+u,y,z+v,a,b,c);
 const leaves=(color,u,y,v,a,b,c)=>batch.part('foliage',color,x+u,y,z+v,a,b,c);
 const wood='#895534',iron='#38484a',stone='#beb7a6';
 function seat(u,v){
  for(const s of [-1,1])box(iron,u+s*.81,.31,v,.13,.48,.55);
  for(const t of [-1,0,1])box(wood,u,.57,v+t*.19,2.05,.09,.16);
  for(const s of [-1,1])box(iron,u+s*.81,.79,v-.26,.085,.69,.08);
  for(const h of [.85,1.07])box('#aa6b42',u,h,v-.24,2.05,.16,.07);
 }
 function bed(u,v){
  box('#958776',u,.22,v,4.2,.32,2.25);
  box('#604b36',u,.39,v,3.94,.06,2);
  tree(u,v);
  for(const t of [-1,0,1]){
   leaves(t?'#69833d':'#839749',u+t*1.26,.59,v+.54,1.33,.68,1.06);
   leaves(t?'#d78254':'#efbc52',u+t*1.26+.29,.88,v+.78,.43,.27,.37);
  }
 }
 function lamp(u,v){
  box(iron,u,1.68,v,.103,3.24,.103);
  box(iron,u,.36,v,.24,.55,.24);
  batch.part('lantern','#fff1bf',x+u,3.34,z+v,.44,.54,.44);
  box(iron,u,3.65,v,.61,.1,.61);
 }
 if(kind==='walk'){
  const across=w>d;
  box('#aaa398',0,.01,0,w*2,.106,d*2);
  for(const s of [-1,1]){
   box(stone,across?0:s*2.2,.067,across?s*2.2:0,across?w*2:.19,.008,across?.19:d*2);
   bed(across?s*6:s*4.55,across?-4.6:s*6);
  }
  seat(across?0:-4.52,across?-4.5:0);
  lamp(across?7:4.5,across?4.3:0);
  return;
 }
 // Raised beds and side benches frame the central walking aisle.
 if(kind!=='sport')for(const s of [-1,1]){
  box('#896b57',s*5.8,.29,4.5,5.1,.46,1.45);
  box(stone,s*5.8,.545,4.5,5.25,.1,1.58);
  box('#624f3d',s*5.8,.61,4.5,4.96,.06,1.26);
  for(let t=-4;t<=4;t++){
   const u=s*5.8+t*.54;
   leaves(t%2?'#66873c':'#497247',u,.84,4.5,.87,.73,1.14);
   for(const a of [-1,1])batch.part('globe',t%3?'#f3ae44':'#c55243',x+u+.12*a,1.14+.048*Math.cos(t),z+4.5+.23*a,.26,.21,.25);
  }
 }
 // The cross paths meet neighbouring plots and leave the edges open.
 box('#aba59b',0,.012,0,21.6,.12,21.6);
 for(const s of [-1,1]){
  box('#aba59b',s*11.4,.012,0,1.2,.12,4.2);
  box('#aba59b',0,.012,s*11.4,4.2,.12,1.2);
  box(stone,0,.076,s*7.1,21.6,.008,.25);
  for(const t of [-1,1])bed(s*7.96,t*8.63);
  lamp(s*5.3,s*8.5);
  seat(s*7.9,-6.38);
 }
 for(let n=-5;n<=5;n++)box('#887e71',n*1.8,.075,0,.033,.006,13.94);
 if(kind==='market'){
  for(const [i,color] of ['#b54832','#41786a','#cd7830'].entries()){
   const u=[-8.02,-2.99,4.13][i];
   for(const s of [-1,1])for(const t of [-1,1])box(iron,u+s*2.18,1.48,-3.6+t*1.46,.093,2.82,.093);
   // Striped pitched canvas and scalloped front valance.
   for(let n=-4;n<=4;n++){
    const cloth=n%2?'#fae9c6':color;
    for(const s of [-1,1])batch.part('box',cloth,x+u+n*.55,3.01,z-3.6+s*.96,.55,.084,1.99,0,s*.26);
    box(cloth,u+n*.55,2.61,-1.69,.55,.29,.07);
   }
   box(wood,u,.57,-2.8,4.18,.95,1.19);
   for(let k=-5;k<=5;k++)box(k%2?'#965b38':'#ad6e45',u+k*.37,.57,-2.19,.35,.91,.052);
   for(const slope of [-1,1])box('#613e2a',u,.57+slope*.35,-2.15,4.18,.09,.063);
   box('#c5986c',u,1.06,-2.8,4.37,.11,1.32);
   for(let k=-1;k<=1;k++){
    const a=u+k*1.41;
    box('#81532d',a,1.18,-2.8,1.32,.16,1.1);
    for(const t of [-1,1])box('#d5a169',a,1.27,-2.8+t*.55,1.32,.21,.06);
    for(let r=-1;r<=1;r++)for(let j=-1;j<=1;j++){
     const produce=['#cc4324','#91aa48','#eea632','#69933d','#e0b864'][(i*2+k+1)%5];
     batch.part('globe',produce,x+a+j*.37,1.39+(j===0&&r===0?.13:0),z-2.8+r*.31,.37,.33,.34);
    }
   }
  }
 }else if(kind==='garden'){
  for(const s of [-1,1]){
   for(const t of [-1,1])box(wood,s*4.86,1.6,-3.7+t*1.9,.25,3.1,.25);
   box('#593a2e',0,3.07,-3.7+s*1.9,10.85,.26,.24);
   const u=s*2.35;
   box('#776b5c',u,.48,-3.7,.48,.81,.48);
   box('#dfc9a1',u,.94,-3.7,1.33,.13,1.33);
   for(let k=-4;k<=4;k++){
    box('#705339',u+.117*k,1.009,-3.7,.012,.008,.95);
    box('#705339',u,1.009,-3.7+k*.117,.95,.008,.012);
   }
   for(const [j,k] of [[0,0],[1,1],[1,-1],[-1,1],[0,-1],[-2,0],[2,2]]){
    batch.part('globe',(j+k)%2?'#ece0bd':'#24282b',x+u+j*.117,1.035,z-3.7+k*.117,.105,.054,.105);
   }
   for(const t of [-1,1])box('#988e7a',u,.33,-3.7+t*1.25,.58,.52,.58);
  }
  for(let i=-8;i<=8;i++){
   box('#a36a42',i*.63,3.27,-3.7,.142,.18,4.91);
   if(i%3===0){
    const u=i*.63;
    box('#526632',u,3,-1.64,.039,.71,.056);
    for(const k of [-1,1])leaves('#5c823c',u+k*.13,2.97+k*.13,-1.64,.42,.29,.35);
    for(let k=0;k<3;k++)batch.part('globe','#694463',x+u,2.79-k*.11,z-1.62,.28-k*.07,.17,.23-k*.05);
   }
   leaves(i%2?'#617e3c':'#78944e',i*.63,3.41,-3.7+Math.sin(i),1.45,.66,2.75);
  }
 }else{
  for(const s of [-1,1]){
   const u=s*4.35;
   box('#758d76',u,.084,-1,6.7,.016,10.4);
   for(const t of [-1,1]){
    box('#f7edcd',u+t*3.21,.098,-1,.07,.012,10.2);
    box('#f7edcd',u,.098,-1+t*5.07,6.46,.012,.07);
    for(const k of [-1,1])box(iron,u+k*.61,.46,-1+t*1.08,.095,.74,.095);
    box('#ecead7',u+t*.742,.891,-1,.03,.012,2.74);
    box('#ecead7',u,.891,-1+t*1.35,1.52,.012,.04);
   }
   box('#306484',u,.844,-1,1.525,.082,2.74);
   box('#eee6d8',u,.891,-1,.018,.012,2.74);
   box('#424f54',u,.963,-1,1.79,.152,.022);
   box('#f7edcd',u,1.05,-1,1.8,.024,.025);
  }
 }
}
