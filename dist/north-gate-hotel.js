import * as T from 'three';
import {createUrbanBatch} from './urban-batch.js';
import {citySurfaceRoads} from './city-extension.js';
import {segments,projectOnSegment,sample} from './geography.js';
import {westGroundHeight} from './west-terrain.js';

// Local u runs NE along Zhongdu East Street. Positive v looks out towards
// the street. The east end follows the joint with the pale adjoining roof.
const hotelAngle=Math.atan2(103,168),hc=Math.cos(hotelAngle),hs=Math.sin(hotelAngle);
const hotelOrigin=[-360.4778,-1233.9583],hotelLeft=-22,hotelRight=17.9,hotelDepth=13.8,hotelTop=15.95;
function hotelXZ(u,v){return [hotelOrigin[0]+u*hc+v*hs,hotelOrigin[1]-u*hs+v*hc];}
const hotelFront=[hotelXZ(hotelLeft,0),hotelXZ(hotelRight,0)];
const hotelFootprint=[...hotelFront,hotelXZ(hotelRight,-hotelDepth),hotelXZ(hotelLeft,-hotelDepth)];

function hotelCurbPoint(point){
 let closest;
 for(const road of citySurfaceRoads){
  if(road[2]!=='东南线')continue;
  for(const segment of segments(road[3])){
   const {distance,t}=projectOnSegment(point,segment);
   if(!closest||distance<closest.distance)closest={distance,line:segment,t,width:road[1]};
  }
 }
 const center=sample(closest.line,closest.t),setback=(closest.width/2+1.65)/closest.distance;
 return center.map((n,i)=>n+(point[i]-n)*setback);
}
export const northGateHotelSite={
 id:'B0K1S9V00Q',name:'全季酒店（平遥古城北门酒店）',address:'中都东街333号',
 front:hotelFront,ring:hotelFootprint,apron:[...hotelFront,...hotelFront.map(hotelCurbPoint).reverse()],
 angle:hotelAngle,entrance:hotelXZ(0,-.52),floors:5,height:hotelTop,
};
export function northGateHotelOccupies(x,z,pad=0){
 const dx=x-hotelOrigin[0],dz=z-hotelOrigin[1];
 if(Math.abs(dx)>48+pad||Math.abs(dz)>48+pad)return false;
 const u=dx*hc-dz*hs,v=dx*hs+dz*hc;
 return u>hotelLeft-pad&&u<hotelRight+pad&&v>-hotelDepth-pad&&v<19+pad;
}

export function addNorthGateHotel(scene){
 const site=northGateHotelSite,root=new T.Group(),[ox,oz]=hotelOrigin;
 root.name=site.name;root.position.set(ox,westGroundHeight(ox,oz),oz);root.rotation.y=hotelAngle;scene.add(root);
 const batch=createUrbanBatch(root),box=batch.box,glass=batch.window;
 const centre=(hotelRight+hotelLeft)/2,width=hotelRight-hotelLeft;
 const slate='#47565a',joint='#374347',gold='#b89c59',bronze='#695d4d',frame='#332f2d';
 const sill=.58,fasciaTop=4.33,panelTop=15.76;
 const lobbyPanes=[];
 function lobbyGlass(x,y,v,w,h){
  const panel=new T.PlaneGeometry(w,h).toNonIndexed();panel.translate(x,y,v);
  lobbyPanes.push(...panel.attributes.position.array);panel.dispose();
 }
 function paintedPlane(name,x,y,v,w,h,write,pixels,night=0,ambient=0){
  const canvas=document.createElement('canvas');[canvas.width,canvas.height]=pixels;
  const ctx=canvas.getContext('2d');write(ctx,canvas.width,canvas.height);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const material=new T.MeshStandardMaterial({map:texture,alphaTest:.24,roughness:.69,
   emissive:night||ambient?'#fff3df':'#000000',emissiveMap:night||ambient?texture:null,emissiveIntensity:ambient});
  if(night)material.userData.windowBrightness=night;
  material.addEventListener('dispose',()=>texture.dispose());
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),material);panel.name=name;panel.position.set(x,y,v);root.add(panel);
  return panel;
 }
 // The hotel occupies one section of a much longer combined satellite
 // outline. Only the photographed section receives a hotel facade.
 box('#7c7b72',centre,hotelTop/2,-(hotelDepth+2.50)/2,width,hotelTop,hotelDepth-2.50);
 box(slate,centre,(fasciaTop+panelTop)/2,-1.26,width,panelTop-fasciaTop,2.53);
 box('#626863',centre,hotelTop-.12,-hotelDepth/2,width+.12,.24,hotelDepth+.12);
 box('#72746b',centre,hotelTop+.07,-.09,width+.14,.14,.28);
 box(gold,centre,panelTop+.035,.09,width,.068,.12);
 for(let u=hotelLeft+1.18;u<hotelRight;u+=1.18)box(joint,u,10.03,.017,.020,11.40,.023);
 for(let y=5.1;y<panelTop;y+=1.30)box(joint,centre,y,.020,width,.020,.024);
 box(gold,hotelRight-.025,10.04,.10,.074,11.47,.09);
 // Seven paired window strips are visible in the oblique photo. Each has
 // four windows, relief panels below the windows and a central open grille.
 const centres=Array.from({length:7},(_,i)=>-20.0+i*5.08);
 for(const u of centres){
  box(frame,u,10.04,.052,3.52,11.40,.09);
  for(const delta of [-1.75,-.465,.465,1.75])box(gold,u+delta,10.04,.164,.046,11.40,.092);
  for(let floor=0;floor<4;floor++){
   const base=4.36+floor*2.84;
   for(const side of [-1,1]){
    const x=u+side*1.092;
    box('#9b9487',x,base+.61,.116,1.21,1.16,.095);
    // Raised double borders and cut-off corners of the pale infill panels.
    for(const k of [-1,1]){
     box(bronze,x,base+.61+k*.485,.182,1.02,.045,.045);
     box(bronze,x+k*.508,base+.61,.182,.045,.97,.045);
     box(bronze,x,base+.61+k*.362,.184,.79,.037,.046);
     box(bronze,x+k*.393,base+.61,.184,.04,.73,.046);
     for(const t of [-1,1])box(bronze,x+k*.425,base+.61+t*.397,.19,.14,.10,.046);
    }
    glass(floor%2?'#58737c':'#4b6570',x,base+1.978,.134,1.135,1.47,.052);
    box(frame,x+.17,base+1.978,.181,.055,1.48,.062);
    box(frame,x,base+2.58,.184,1.16,.052,.064);
    box('#706654',x,base+1.213,.19,1.23,.089,.14);
   }
   box('#8a8176',u,base+1.40,.11,.82,2.78,.10);
   for(const side of [-1,1]){
    box(frame,u+side*.24,base+1.40,.187,.058,2.38,.064);
    box(frame,u+side*.14,base+1.40,.195,.046,1.62,.05);
    for(const t of [-1,1]){
     box(frame,u+side*.09,base+1.40+t*.99,.197,.34,.066,.06);
     box(frame,u+side*.16,base+1.40+t*.82,.201,.19,.058,.06);
    }
   }
  }
 }
 // Recessed lobby and side glazing. Interior surfaces sit behind the glass
 // so oblique views retain the returns and depth visible in the close-up.
 box('#a99a82',centre,1.94,-2.39,width,3.86,.16);
 box('#b9aa91',centre,sill-.036,-1.35,width,.070,2.12);
 box('#aa9f84',centre,3.18,-1.40,width,.12,2.30);
 box('#d6bf86',centre,3.07,-1.95,width,.082,.16);
 // The photograph shows an illuminated beige reception counter through
 // the centre doors and small lounge silhouettes in the flanking windows.
 function lobbyWall(x,w){
  paintedPlane('全季酒店 · 门厅内侧墙面',x,1.90,-2.29,w,2.72,(c,pw,ph)=>{
   c.fillStyle='#bba47d';c.fillRect(0,0,pw,ph);
   for(let i=0;i<18;i++){
    const t=i/17;
    c.fillStyle='rgb('+Math.round(243-t*57)+','+Math.round(210-t*44)+','+Math.round(151-t*28)+')';
    c.fillRect(0,ph*.09+i*ph*.025,pw,ph*.027);
   }
   for(let i=1;i<=7;i++){c.fillStyle='#a6906f';c.fillRect(pw*i/8,0,2,ph);}
   c.fillStyle='#f4d79f';c.fillRect(0,ph*.092,pw,ph*.023);
   c.fillStyle='#decca9';c.fillRect(0,ph*.87,pw,ph*.105);
  },[512,128],0,.43);
 }
 lobbyWall(0,7.94);
 box('#bfb098',-.32,1.04,-1.71,4.44,.89,.70);
 box('#e2d2b6',-.32,1.51,-1.71,4.54,.08,.76);
 box('#a48a67',-.32,.689,-1.349,4.29,.06,.026);
 for(const [u,w] of [[-10.51,9],[7.41,6.62]]){
  lobbyWall(u,w);
  lobbyGlass(u,1.77,-.47,w,2.45);
  for(const side of [-1,1])box(bronze,u+side*w/2,1.86,-.35,.15,3.16,.49);
  box('#b2a694',u,.53,.04,w+1.0,.67,1.02);
 }
 function loungeChair(x,v){
  for(const side of [-1,1])for(const end of [-1,1])box('#665746',x+side*.22,.78,v+end*.20,.063,.40,.063);
  box('#a69678',x,.987,v,.60,.11,.55);
  box('#8e795b',x,1.21,v-.24,.56,.42,.08);
 }
 for(const x of [-11.75,-9.82,7.94,8.72])loungeChair(x,-1.48);
 batch.part('stem','#b3a185',-10.78,1.09,-1.41,.80,.06,.67);
 box('#74634b',-10.78,.84,-1.41,.086,.47,.086);
 batch.part('stem','#9b8c71',6.11,.74,-1.21,.57,.36,.47);
 box('#68573f',6.11,1.24,-1.21,.099,.82,.085);
 for(const [dx,y,dz,w,h] of [[-.27,1.67,0,.68,.27],[.19,1.89,-.03,.66,.29],[-.05,2.08,.03,.49,.21]]){
  box('#705f42',6.11+dx/2,y-.115,-1.21+dz,Math.abs(dx)+.06,.065,.064);
  batch.part('globe','#556247',6.11+dx,y,-1.21+dz,w,h,w*.68);
 }
 for(const [u,w] of [[-18.86,6.28],[-4.9,1.72],[12.84,3.62],[16.16,3.45]]){
  box('#555e5d',u,1.97,-1.22,w,3.90,2.4);
 }
 box('#858583',13.10,1.60,.005,1.42,2.33,.10);
 for(const side of [-1,1])box(frame,side*3.88,2.02,-.16,.37,3.05,.88);
 box(frame,0,3.38,-.09,8.08,.30,.90);
 // The lower glazing has a transom and narrow dark meeting stiles, flanked
 // by separate jambs. Warm glass is used only where the lobby is visible.
 const doorV=-.52;
 lobbyGlass(0,1.87,doorV,7.38,2.57);
 for(const u of [-3.64,-2.40,-1.22,0,1.22,2.40,3.64])box('#302f2c',u,1.87,doorV+.093,.075,2.58,.07);
 box(bronze,0,2.77,doorV+.10,7.38,.085,.074);
 box('#807d70',0,.62,doorV+.08,7.52,.068,.35);
 // Broad central three-riser stair between the two raised, low-capped bays.
 const stepTops=[.225,.397,.569];
 stepTops.forEach((top,i)=>{
  const v=2.04-i*.46;
  box('#aaa194',0,top/2,v,8.02,top,.485);
  box('#cfbc85',0,top-.025,v+.245,8.02,.049,.04);
 });
 box('#a9a195',0,.535,-.01,8.00,.074,1.84);
 for(const side of [-1,1]){
  box('#a69e91',side*4.86,.41,.79,1.67,.81,2.9);
  box('#c1b8aa',side*4.86,.835,.79,1.78,.065,2.99);
  // The two pale, compact stone figures flank the door. Only their broad
  // silhouette and bases are legible in the available entrance photo.
  const x=side*4.38;
  box('#b4a497',x,.93,.50,.57,.12,.76);
  for(const leg of [-1,1])for(const v of [.30,.67])batch.part('stem','#a79687',x+leg*.164,1.13,v,.11,.31,.14);
  batch.part('globe','#ad9c8f',x,1.40,.49,.60,.53,.83);
  batch.part('globe','#af9e91',x,1.47,.80,.40,.48,.37);
  batch.part('globe','#ab9b8f',x,1.25,.90,.115,.40,.14);
 }
 // The fluted fascia broadens vertically over the central portal. Its gold
 // lower edge follows the angled shoulders at either end of the sign.
 box('#393a39',centre,3.816,.19,width,.99,.35);
 for(const dir of [-1,1]){
  box(gold,dir*(dir<0?14.06:12.01),3.35,.385,dir<0?15.88:11.78,.042,.06);
 }
 box('#343536',0,3.87,.235,11.54,1.27,.39);
 box(gold,0,3.23,.446,11.60,.052,.074);
 for(const side of [-1,1]){
  for(let i=0;i<7;i++){
   const x=5.78+i*.058,dy=Math.sin((i+.5)/7*Math.PI/2)*.128;
   box('#373838',side*x,3.92+dy/2,.232,.068,1.34-dy,.37);
   box(gold,side*x,3.23+dy,.438,.075,.045,.055);
  }
 }
 for(let x=hotelLeft+.08;x<hotelRight;x+=.102){
  const inner=Math.abs(x)<5.81,shoulder=Math.max(0,Math.min(1,(6.15-Math.abs(x))/.34));
  const bottom=3.37-.122*shoulder,top=4.30+.19*shoulder;
  box('#505050',x,(bottom+top)/2,inner?.445:.398,.025,top-bottom,.038);
 }
 paintedPlane('全季酒店 · 中文门牌',-.05,3.89,.493,8.53,1.17,(ctx,w,h)=>{
  ctx.fillStyle='#f4f1e9';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='500 189px "Microsoft YaHei",sans-serif';
  Array.from('全季酒店').forEach((ch,i)=>ctx.fillText(ch,w*(.121+i*.227),h*.53));
  const x=w*.944,y=h*.25,r=h*.123;
  ctx.strokeStyle='#edece5';ctx.lineWidth=5;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.stroke();
  ctx.font='bold 48px Arial';ctx.fillText('H',x,y+1);
 },[1792,256],.67);
 paintedPlane('JI HOTEL · 门楣',0,3.06,.389,3.30,.28,(ctx,w,h)=>{
  ctx.fillStyle='#f2f0e8';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='600 75px Arial,sans-serif';ctx.fillText('J I  H O T E L',w/2,h*.54,w*.93);
 },[768,128],.57);
 // An open-sided dark tiled canopy is visible towards the left end.
 const porchU=-16.75;
 for(const u of [-2.08,2.08])box('#373b36',porchU+u,1.83,1.78,.195,3.66,.195);
 box('#3d4340',porchU,3.71,.93,4.66,.23,2.20);
 for(const side of [-1,1]){
  const pitch=side*.53;
  batch.box('#475451',porchU,4.09,.85+side*.66,5.05,.16,1.58,0,pitch);
 }
 box('#414846',porchU,4.49,.85,5.13,.15,.20);
 batch.finish();
 const glazing=new T.BufferGeometry();glazing.setAttribute('position',new T.Float32BufferAttribute(lobbyPanes,3));glazing.computeVertexNormals();
 const vestibule=new T.Mesh(glazing,new T.MeshStandardMaterial({color:'#9eaca9',roughness:.27,metalness:.10,transparent:true,opacity:.29,depthWrite:false}));
 vestibule.name='全季酒店 · 门厅和两侧玻璃';root.add(vestibule);
 const local=([x,z])=>[(x-ox)*hc-(z-oz)*hs,(x-ox)*hs+(z-oz)*hc];
 const corners=site.apron.map(local),positions=[],uv=[];
 for(const i of [0,3,2,0,2,1]){
  const [u,v]=corners[i];positions.push(u,.124,v);uv.push(u/2,v/2);
 }
 const pavement=new T.BufferGeometry();pavement.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 pavement.setAttribute('uv',new T.Float32BufferAttribute(uv,2));pavement.computeVertexNormals();
 const map=document.createElement('canvas');map.width=map.height=128;
 const ctx=map.getContext('2d');ctx.fillStyle='#a3a39a';ctx.fillRect(0,0,128,128);
 for(let j=0;j<3;j++)for(let i=-1;i<3;i++){
  ctx.fillStyle=(i+j)%2?'#bcbcb3':'#b6b7af';ctx.fillRect(i*64+j%2*32+1,j*42.67+1,63,41.67);
 }
 const tex=new T.CanvasTexture(map);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
 const mat=new T.MeshStandardMaterial({map:tex,roughness:.94});mat.addEventListener('dispose',()=>tex.dispose());
 const apron=new T.Mesh(pavement,mat);apron.name='全季酒店 · 至街边的灰石铺地';apron.receiveShadow=true;root.add(apron);
 root.userData.heightRecords=[{...site,x:hotelXZ(centre,-hotelDepth/2)[0],z:hotelXZ(centre,-hotelDepth/2)[1],
  w:width,d:hotelDepth,levels:5,estimated:true,footprintEstimated:true,heightSource:'photo-context-approximation'}];
 return root;
}
