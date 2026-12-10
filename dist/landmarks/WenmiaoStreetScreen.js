import * as T from 'three';
import {createArchitecture} from './architecture.js';

// The two branches of Yunlu Jie pass either end of the screen. Its north
// elevation faces Lingxing Gate across Shangximen Jie, outside the temple lot.
export const wenmiaoScreenCentre=[218.2,513.8];
export const wenmiaoScreenAngle=Math.atan2(7.2,23.9);
const screenCos=Math.cos(wenmiaoScreenAngle),screenSin=Math.sin(wenmiaoScreenAngle);
const screenHalf=6.08,portalU=10.20,portalHalf=1.97;
export function wenmiaoScreenWorld(u,y,v){
 return [wenmiaoScreenCentre[0]+u*screenCos+v*screenSin,y,wenmiaoScreenCentre[1]-u*screenSin+v*screenCos];
}
export function wenmiaoScreenBlocks(x,y,z){
 const dx=x-wenmiaoScreenCentre[0],dz=z-wenmiaoScreenCentre[1];
 if(Math.abs(dx)>14||Math.abs(dz)>6||y<.08||y>5.28)return false;
 const u=Math.abs(dx*screenCos-dz*screenSin),v=Math.abs(dx*screenSin+dz*screenCos);
 if(u<=screenHalf+.28)return v<.73;
 if(v>.59||u>portalU+portalHalf+.38)return false;
 if(u<=portalU-portalHalf+.18)return y<2.65;
 if(Math.abs(Math.abs(u-portalU)-portalHalf)<.38)return y<3.72;
 return y>3.0&&u<=portalU+portalHalf+.25;
}

// A single relief and colour map for the two inset stone panels. The
// diamond joints are set out in metres. Grey weathering concentrates at the
// bottom, with different tile shades and staining on the two panels.
function wenmiaoStoneGrain(x,y){
 let n=Math.imul(x+1833,1103515245)^Math.imul(y+741,12345);
 n=Math.imul(n^(n>>>16),2246822519);return (n>>>0)/4294967296;
}
function wenmiaoSurface(colour,relief,w,h,repeat,bumpScale){
 const map=new T.DataTexture(colour,w,h),bump=new T.DataTexture(relief,w,h);
 for(const tex of [map,bump]){
  if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.anisotropy=4;tex.needsUpdate=true;
 }
 map.colorSpace=T.SRGBColorSpace;
 return new T.MeshStandardMaterial({map,bumpMap:bump,bumpScale,roughness:.94});
}
function wenmiaoMasonry(brick){
 const w=256,h=256,colour=new Uint8Array(w*h*4),relief=new Uint8Array(w*h*4);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const y=(j+.5)/h*(brick?10:3),row=Math.floor(y),x=(i+.5)/w*(brick?5:2)+(row%2)*.5;
  const fy=y-row,fx=x-Math.floor(x),grain=wenmiaoStoneGrain(i,j),unit=wenmiaoStoneGrain(Math.floor(x)+17,row);
  const coarse=wenmiaoStoneGrain(i>>3,j>>3),pits=grain>.95?18:0;
  const edge=Math.min(fx,1-fx)*2/(brick?5:2),bed=Math.min(fy,1-fy)/(brick?10:3);
  const joint=T.MathUtils.smoothstep(Math.min(edge,bed)+(grain-.5)*.003,0,brick?.008:.005);
  const n=(brick?142:152)+unit*(brick?17:14)+coarse*7+grain*10-pits;
  const value=(n-32*(1-joint)),k=(j*w+i)*4;
  colour[k]=value+(brick?7:4);colour[k+1]=value+1;colour[k+2]=value-(brick?6:3);
  relief[k]=relief[k+1]=relief[k+2]=85+131*joint+grain*21-pits;relief[k+3]=colour[k+3]=255;
 }
 const mat=wenmiaoSurface(colour,relief,w,h,true,brick?.027:.024);
 mat.name=brick?'文庙影壁 · 素面灰砖':'文庙影壁 · 风化条石';
 return mat;
}
function screenPanelStone(){
 const w=768,h=256,colour=new Uint8Array(w*h*4),relief=new Uint8Array(w*h*4);
 const hash=wenmiaoStoneGrain;
 function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
  return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v;
 }
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const side=i<w/2?0:1,x=(i%(w/2)+.5)/(w/2)*3.98,y=(j+.5)/h*2.38;
  const a=(x+y)/.70,b=(x-y)/.70,af=a-Math.floor(a),bf=b-Math.floor(b);
  const edge=Math.min(af,1-af,bf,1-bf)*.70/Math.SQRT2;
  const grain=hash(i,j),stone=hash(Math.floor(a)+side*92,Math.floor(b));
  const patches=noise(x*2.7+side*34,y*4)*.5+noise(x*11,y*12+side*9)*.32+grain*.18;
  const weather=T.MathUtils.clamp((.09+.8*noise(x*.72+side*4,.7)+.74*patches+.27*stone-y)*2.6,0,1);
  const clear=174+stone*18+grain*9+patches*6;
  const rough=102+patches*49+stone*9;
  const tone=clear*(1-weather)+rough*weather;
  const seam=.43+.57*T.MathUtils.smoothstep(edge+(grain-.5)*.003,.001,.013);
  const k=(j*w+i)*4;colour[k]=(tone+5*(1-weather))*seam;colour[k+1]=(tone-1)*seam;colour[k+2]=(tone-10*(1-weather)-3)*seam;
  const raised=(.30+.57*seam+.10*patches)*255;relief[k]=relief[k+1]=relief[k+2]=raised;colour[k+3]=relief[k+3]=255;
 }
 return wenmiaoSurface(colour,relief,w,h,false,.021);
}

// The dark holes in the low returns form four curving leaves in each brick.
// Extruding the face keeps its thickness and the open sightlines at an angle.
function wenmiaoPiercedBrick(){
 const w=.35,h=.347,shape=new T.Shape();
 shape.moveTo(-w/2,-h/2);shape.lineTo(w/2,-h/2);shape.lineTo(w/2,h/2);shape.lineTo(-w/2,h/2);shape.closePath();
 for(let i=0;i<4;i++){
  const angle=i*Math.PI/2+Math.PI/4,dx=Math.cos(angle),dy=Math.sin(angle);
  const p=(u,v)=>[u*dx-v*dy,u*dy+v*dx],leaf=new T.Path();
  leaf.moveTo(...p(.031,0));leaf.quadraticCurveTo(...p(.088,.108),...p(.21,.012));
  leaf.quadraticCurveTo(...p(.125,-.090),...p(.031,0));leaf.closePath();shape.holes.push(leaf);
 }
 return new T.ExtrudeGeometry(shape,{depth:.21,curveSegments:6,bevelEnabled:false});
}

export function createWenmiaoStreetScreen(materials){
 const a=createArchitecture({...materials,screenPanel:screenPanelStone(),brick:wenmiaoMasonry(true),stone:wenmiaoMasonry(false)});
 const box=a.box;
 // Stepped stone mouldings and a recessed waist with regularly spaced blocks.
 for(const [y,width,height,depth] of [[.23,12.89,.30,1.72],[.44,12.73,.12,1.57],[.54,12.61,.10,1.48],[.65,12.33,.17,1.29],[.81,12.48,.16,1.36],[.98,12.51,.16,1.43],[1.105,12.68,.09,1.51]]){
  box('stone',0,y,0,width,height,depth);
 }
 for(let i=-15;i<=15;i++)for(const side of [-1,1])box('stone',i*.399,.811,side*.705,.095,.15,.076,0,true);
 const opening=1.18,top=3.65;
 for(const sign of [-1,1]){
  box('brick',sign*(screenHalf+opening)/2,2.39,0,screenHalf-opening,2.49,1.02);
  const px=sign*3.43,w=3.98,h=2.38,y=2.37;
  const face=new T.PlaneGeometry(w,h),uv=face.attributes.uv,offset=sign<0?0:.5;
  for(let i=0;i<uv.count;i++)uv.setX(i,offset+uv.getX(i)*.5);
  a.add(face,'screenPanel',[px,y,-.517],[1,1,1],Math.PI,false,true);face.dispose();
  for(const side of [-1,1])box('stone',px+side*(w/2+.057),y,-.536,.088,h+.13,.104);
  for(const yy of [y-h/2-.046,y+h/2+.048])box('stone',px,yy,-.545,w+.20,.087,.12);
  for(let j=0;j<6;j++)for(const edge of [-1,1])box('stone',px+edge*(w/2+.06),1.3+j*.414,-.593,.119,.052,.075,0,true);
 }
 box('brick',0,4.135,0,screenHalf*2,1.05,1.02);
 for(const sign of [-1,1]){
  // The outer opening has square jambs and lintel. The circular aperture
  // belongs to the rear skin of this opening. The front grille remains see-through.
  box('stone',sign*(opening+.06),2.39,-.52,.12,2.49,.14);
 }
 box('stone',0,3.68,-.53,2.57,.15,.17);
 const back=new T.Shape();
 back.moveTo(-opening,1.14);back.lineTo(opening,1.14);back.lineTo(opening,top);back.lineTo(-opening,top);back.closePath();
 const hole=new T.Path();hole.absarc(0,2.39,1.115,0,Math.PI*2,true);back.holes.push(hole);
 const moon=new T.ExtrudeGeometry(back,{depth:.21,bevelEnabled:false,curveSegments:22});a.add(moon,'brick',[0,0,.275]);moon.dispose();
 for(let i=0;i<12;i++)box('wood',(i-5.5)*.20,2.37,-.34,.063,2.42,.09);
 for(const y of [1.21,1.92,2.70,3.51])box('wood',0,y,-.397,opening*2,.091,.092);
 // Brick dougong and a shallow grey tiled ridge with narrow round drip ends.
 for(const [y,w,h,d] of [[3.91,12.30,.13,1.14],[4.06,12.42,.14,1.24],[4.22,12.56,.14,1.30],[4.46,12.65,.11,1.38],[4.65,12.72,.10,1.54]])box('stone',0,y,0,w,h,d);
 for(const sign of [-1,1])for(let i=-6;i<=6;i++){
  const u=i*.91;
  box('stone',u,4.22,sign*.64,.20,.15,.24);
  box('stone',u,4.32,sign*.69,.26,.12,.28);
  box('stone',u,4.42,sign*.745,.17,.13,.28);
  for(const side of [-1,1]){
   a.beam([u,4.29,sign*.68],[u+side*.24,4.42,sign*.755],.126,'stone',true);
   box('stone',u+side*.21,4.43,sign*.765,.14,.115,.22,0,true);
   box('stone',u+side*.21,4.51,sign*.77,.205,.065,.24,0,true);
  }
 }
 for(const sign of [-1,1]){
  const pitch=new T.BoxGeometry(12.89,.115,.9);pitch.rotateX(sign*.325);a.add(pitch,'tile',[0,4.85,sign*.40]);pitch.dispose();
  for(let i=-34;i<=34;i++)a.beam([i*.186,5.015,0],[i*.186,4.735,sign*.852],.094,'stone',true);
 }
 box('stone',0,5.03,0,12.94,.17,.23);
 const pierced=wenmiaoPiercedBrick();
 for(const sign of [-1,1]){
  a.beam([sign*6.27,5.11,0],[sign*6.42,5.32,0],.19,'stone',true);
  const cx=sign*portalU;
  const inner=portalU-portalHalf,link=(screenHalf+inner)/2;
  box('brick',sign*link,.78,0,inner-screenHalf,1.37,.61);
  box('stone',sign*link,2.55,0,inner-screenHalf+.09,.125,.76);
  for(let j=0;j<6;j++)for(let row=0;row<3;row++)a.add(pierced,'stone',[sign*link+(j-2.5)*.35,1.638+row*.347,-.105]);
  for(const edge of [-1,1]){
   const x=cx+edge*portalHalf;box('wood',x,1.71,0,.29,3.3,.33);
   box('stone',x,.25,0,.41,.34,.42);
   for(let j=0;j<3;j++)box(j%2?'paint':'wood',x,3.02+j*.16,0,.45+j*.22,.13,.53+j*.18);
  }
  box('wood',cx,3.26,0,4.27,.40,.42);
  box('paint',cx,3.39,-.24,4.09,.15,.06);
  a.roof(cx,3.58,0,4.83,1.98,.61,{hip:true,mat:'towerAmber'});
  for(const v of [-.98,.98]){
   // Separate green glazed drip tiles and the slate-blue bands under the roof.
   for(let i=-11;i<=11;i++){
    const u=i*.201;
    const y=3.60+.25*(Math.abs(u)/2.415)**8;
    a.beam([cx+u,y,v],[cx+u,y+.052,v*.89],.115,'towerJade',true);
   }
   box('paint',cx,3.57,v*.78,4.18,.10,.16);
  }
 }
 pierced.dispose();
 const root=a.finish();root.name='文庙街与云路老街 · 街南砖雕影壁';
 root.position.set(wenmiaoScreenCentre[0],0,wenmiaoScreenCentre[1]);root.rotation.y=wenmiaoScreenAngle;
 root.traverse(o=>{if(o.isMesh)o.userData.hasDetailedCollider=true;});
 return root;
}
