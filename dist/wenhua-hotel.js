import * as T from 'three';
import {shunchengBuildings} from './shuncheng-buildings-data.js';
import {createUrbanBatch} from './urban-batch.js';
import {createCommerceMaterials} from './local-commerce-materials.js';

export const wenhuaHotel={
 name:'又见文华大酒店',id:'B0FFIRNAZU',host:'shuncheng-north-5-03',
 gcj:[112.172660,37.198116],address:'顺城路154号又见平遥园区内1号楼',estimated:true
};
const host=shunchengBuildings.find(m=>m.id===wenhuaHotel.host);
const a=host.ring.at(-1),b=host.ring[2],span=Math.hypot(b[0]-a[0],b[1]-a[1]);
const ox=(a[0]+b[0])/2,oz=(a[1]+b[1])/2;
const yaw=-Math.atan2(b[1]-a[1],b[0]-a[0]),c=Math.cos(yaw),s=Math.sin(yaw);
export const wenhuaGround=(x,z)=>[ox+c*x+s*z,oz-s*x+c*z];
export const wenhuaLobby=[
 [-1.52,1.1],[1.52,1.1],[1.52,-.65],[11.57,-.65],[11.57,-16.68],
 [-11.57,-16.68],[-11.57,-.65],[-1.52,-.65]
].map(v=>wenhuaGround(...v));

export const wenhuaStops=[
 ["一号楼南院",[-15.5,22.1,37.16],[0,4.52,-1.24]],
 ["格栅主楼",[0.61,3.88,29.1],[0.44,7.74,0.72]],
 ["南院西望",[18.13,2.01,14.16],[0.48,3.12,2.12]],
 ["楼顶标牌",[-3.15,11.83,16.54],[0.03,15.46,0.15]],
 ["陶色格窗",[-14.69,4.14,8.37],[-14.89,7.74,0.26]],
 ["旗杆与挑檐",[4.89,2.11,12.02],[0.03,5.18,0.64]],
 ["南院花钵",[-10.56,2.03,10.9],[-6.08,1.42,4.61]],
 ["拦绳与门廊",[-1.89,1.96,8.48],[0.07,2.31,-0.29]],
 ["一号楼夜景",[0.83,2.91,23.76],[0.24,5.62,1.93]],
 ["雨棚格灯",[0.02,1.78,4.56],[0.02,4.08,0.38]],
 ["门内瓦墙",[0.02,1.89,0.93],[0,2.54,-8.58]],
 ["白墙灰瓦",[0.15,1.96,-3.71],[0.08,2.47,-9.72]],
 ["八角花窗",[-2.31,1.78,-5.44],[-3.12,2.08,-8.56]],
 ["盆景近看",[0.22,1.81,-6.17],[0,1.12,-8.43]],
 ["东侧接待台",[5.23,2.07,-5.45],[8.82,1.82,-12.21]],
 ["西侧休息区",[-5.26,1.99,-6.88],[-9.57,1.82,-10.98]],
 ["夹层与栏杆",[-5.28,2.12,-4.76],[-6.72,4.61,-11.89]],
 ["厅内看门廊",[1.09,2.02,-6.81],[0,2.28,2.31]],
 ["大堂晚灯",[0.34,1.94,-2.55],[0,2.27,-8.79]],
 ["庭院东望",[-17.03,2.05,19.27],[4.5,1.34,11.13]]
].map(([title,eye,target],i)=>{
 const pos=([x,y,z])=>{const [u,v]=wenhuaGround(x,z);return [u,y,v];};
 return {name:wenhuaHotel.name+' · '+title,id:'wenhua-'+i,keywords:'又见平遥 顺城路 文华大酒店 一号楼 '+title,
  address:wenhuaHotel.address+' · 外观及大堂参考公开实拍，楼高、朝向和庭院布局为估绘',eye:pos(eye),target:pos(target)};
});

const frame='#4e4b44',copper='#a56042',brass='#be944e',iron='#373632',wood='#704731',porcelain='#e8e4d6';
function wenhuaFront(root,batch,skin,light){
 const {box,part}=batch;
 // The 2019 raster suggests a low roof. The current facade photo shows
 // three rows of guestrooms above the entrance. Keep the mapped outline.
 skin.box('stone','#736e64',0,10.44,-.141,span,7.12,.329);
 for(const side of [-1,1]){
  skin.box('stone','#736e64',side*(span/4+.827),3.45,-.141,span/2-1.654,6.92,.329);
  box(frame,side*8.01,5.534,.411,.949,11.121,1.026);
  box('#665f54',side*21.248,6.986,.234,1.071,13.96,.611);
  // Three repeated bays in each wing with a second, finer lattice in front.
  for(let bay=0;bay<3;bay++){
   const x=side*(10.453+bay*4.076);
   for(let level=0;level<4;level++){
    const y=level*3.337+1.859;
    box(iron,x,y,.106,3.654,2.747,.166);
    for(const dx of [-.784,.784])batch.window('#495253',x+dx,y,.226,1.498,2.45,.095);
    box('#877764',x,y+.643,.298,3.384,.083,.104);
    for(const d of [-1,1]){
     box(copper,x+d*1.638,y+.118,.534,.258,3.357,.69);
     box(copper,x+d*2.031,y+.118,.529,.182,3.357,.68);
    }
    if(level)for(const dx of [-1.04,0,1.04])box(copper,x+dx,y-.952,.603,.184,1.453,.492);
   }
   box('#797165',x,.47,.436,3.052,.818,.48);
  }
  for(const y of [3.74,4.32,5.019,7.04,7.66,8.363,10.406,11.031,11.692,13.807]){
   box(copper,side*14.589,y,.633,12.294,.226,.638);
  }
  // Tall glass side panels with narrow silver mullions.
  batch.window('#476070',side*4.61,3.663,.078,5.863,6.396,.076);
  for(let k=0;k<6;k++)box('#ada799',side*(1.699+k*1.135),3.609,.154,.048,6.697,.084);
  for(let j=0;j<5;j++)box('#ada799',side*4.611,.492+j*1.313,.164,5.883,.052,.072);
  box(iron,side*1.69,1.938,.139,.236,3.869,.537);
  box(brass,side*1.632,1.685,.428,.096,.784,.073);
  box(iron,side*4.9,2.243,3.937,.532,4.369,.567);
  for(const y of [.41,4.21])box(frame,side*4.9,y,3.937,.813,.338,.837);
  part('globe','#d33121',side*4.81,3.635,4.413,.997,.849,.947);
  for(const y of [3.254,4.016])box(brass,side*4.81,y,4.413,.458,.091,.449);
  box('#b5301a',side*4.81,3.037,4.413,.101,.408,.096);
 }
 box(iron,0,5.133,.037,3.457,3.738,.322);
 for(let k=-2;k<=2;k++)batch.window('#555444',k*.627,3.943,.221,.527,.836,.124);
 box('#465863',0,8.604,.084,15.53,3.716,.19);
 for(let i=-6;i<=6;i++)box('#b7b5ae',i*1.129,8.526,.205,.051,3.728,.093);
 for(const y of [7.066,8.362,9.723])box('#afaca2',0,y,.217,15.57,.049,.082);
 box(frame,0,10.766,.416,16.966,.974,1.07);
 for(let i=-4;i<=4;i++){
  batch.window('#495352',i*1.793,12.379,.201,1.662,2.212,.141);
  box(copper,i*1.793+.838,12.499,.576,.189,2.827,.621);
 }
 for(const y of [11.584,12.139,13.801])box(copper,0,y,.59,17.035,.242,.661);
 box(iron,0,13.973,.167,span,.188,1.339);
 // Fluted fascia, a recessed grid of lights and eight flagpoles.
 box(iron,0,4.952,2.545,11.432,1.192,4.674);
 for(let i=-35;i<=35;i++)box(i%2?'#896450':'#936e53',i*.158,4.962,4.899,.129,1.063,.211);
 box(frame,0,5.568,2.499,11.772,.137,5.069);
 for(let i=-2;i<=2;i++)for(let j=0;j<4;j++)light(i*1.99,4.306,.917+j*.976,1.791,.072,.786);
 for(let i=0;i<8;i++){
  const x=(i-3.5)*1.422;
  box('#bea576',x,6.779,4.426,.04,2.283,.043);
  for(let j=0;j<6;j++){
   part('box',j%2?'#ae2921':'#bd352d',x-.078-j*.131,7.353-j*.108,4.446+.12*Math.sin(j),.176,1.017,.055,Math.cos(j)*.614,0,-.06);
  }
 }
 const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=240;
 const g=canvas.getContext('2d');
 g.strokeStyle='#bc3032';g.lineWidth=19;g.save();g.translate(61,17);g.transform(1,0,-.18,1,0,0);
 for(const w of [0,34,68])g.strokeRect(w,w,193-w*2,193-w*2);g.restore();
 g.font='bold 153px KaiTi, serif';g.fillStyle='#cd9f57';
 g.fillText('又 见 文 华 大 酒 店',278,143,1244);
 g.font='bold 49px Arial';g.fillText('Y O U   J I A N    W E N   H U A    H O T E L',292,214,1211);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=6;
 const sign=new T.Mesh(new T.PlaneGeometry(16.68,2.606),new T.MeshStandardMaterial({map,alphaTest:.43,emissiveMap:map,emissive:'#ffe6be',emissiveIntensity:0,side:T.DoubleSide}));
 sign.position.set(0,15.658,.266);sign.name='又见文华楼顶字';root.add(sign);
 for(let i=-5;i<=5;i++)box('#524e46',i*1.631,15.248,.135,.048,2.96,.056);
 for(const y of [14.617,15.121,16.534])box('#615c54',0,y,.148,16.411,.045,.061);
 return sign;
}

function wenhuaInterior(batch,skin,light){
 const {box,part}=batch;
 const grey='#72716d';
 box('#b9b2a5',0,3.492,-16.88,23.7,6.984,.347);
 skin.box('stone','#908575',0,.147,-8.468,23.03,.18,17.03);
 for(let i=-7;i<=7;i++)box('#554942',i*1.549,.243,-8.43,.021,.01,16.728);
 for(let i=0;i<12;i++)box('#62564a',0,.244,-.374-i*1.466,23.09,.01,.024);
 box('#a5855e',0,6.941,-8.526,23.763,.242,16.894);
 for(let j=-34;j<=34;j++)box('#926435',j*.336,6.715,-8.472,.146,.244,16.611);
 for(const z of [-1.51,-5.66,-9.73,-14.46]){
  for(let j=-5;j<=5;j++)light(j*2.004,6.559,z,.183,.087,.178);
 }
 for(const x of [-5.924,0,5.924])light(x,6.694,-7.853,.136,.087,14.671);
 for(const d of [-1,1]){
  box('#c5bdb3',d*11.799,3.408,-8.559,.378,6.901,16.488);
  box('#e4dcd0',d*8.167,3.601,-13.803,7.157,.467,6.056);
  box(porcelain,d*8.12,3.332,-10.74,7.029,.821,.273);
  box('#829899',d*8.12,4.309,-10.74,7.031,.952,.071);
  for(let j=0;j<7;j++)box('#948879',d*(4.931+j*1.068),4.284,-10.68,.037,1.083,.115);
  box(brass,d*8.106,4.811,-10.703,7.007,.089,.166);
  for(let j=-7;j<=7;j++)box(grey,d*8.771+j*.118,3.329,-10.589,.056,.153,.055);
  for(const z of [-4.287,-10.347,-15.697]){
   skin.box('brick','#d2ccbf',d*10.978,3.44,z,1.146,6.791,.966);
   light(d*10.376,2.352,z,.12,.749,.317);
   box('#34976e',d*10.97,.517,z+.504,.462,.194,.072);
  }
  for(const x of [4.954,5.148])box(porcelain,x*d,.25,-5.162,.073,.012,9.891);
 }
 // The lobby photo shows a freestanding group of overlapping white gables.
 // Individual sloping courses make the eave ends curl up away from the ridge.
 const gables=[[-3.131,-9.61,2.613,5.948],[-1.984,-8.7,2.401,4.411],[-3.498,-7.921,2.715,3.343],
  [3.163,-9.602,2.731,5.722],[1.954,-8.676,2.233,3.683],[3.451,-7.93,2.618,4.798]];
 for(const [x,z,w,h] of gables){
  skin.box('brick','#fffcef',x,(h-.34)/2,z,w,h-1.082,.423);
  for(const d of [-1,1]){
   const count=10,half=w*.5+.161;
   const rise=t=>h-.942*t+.32*t*t+.121*t**7;
   for(let i=0;i<count;i++){
    const t=i/count,q=(i+1)/count,dx=half/count,dy=rise(q)-rise(t),y=(rise(q)+rise(t))/2;
    const u=x+d*half*(q+t)*.5,r=Math.atan2(dy*d,dx);
    if(i<9){
     const l=x+d*half*t,r=x+d*half*q;
     for(const face of [-1,1]){
      const v=z+face*.213;
      skin.quad('brick','#fffcef',[[l,h-.741,v],[r,h-.741,v],[r,rise(q),v],[l,rise(t),v]]);
     }
     if(i===8)box(porcelain,u,y-.224,z,dx,.336,.418);
    }
    part('box',grey,u,y,z,Math.hypot(dx,dy)+.014,.135,.761,0,0,r);
    part('box','#b5b4aa',u,y+.084,z,Math.hypot(dx,dy)+.014,.072,.658,0,0,r);
    part('tile','#848785',u,y+.134,z,.106,.783,.106,0,Math.PI/2);
   }
  }
  const cy=h-1.173;
  part('octagon',frame,x,cy,z+.241,.749,.081,.749,0,Math.PI/2);
  part('octagon','#d7cbae',x,cy,z+.284,.589,.026,.589,0,Math.PI/2);
  for(let k=-2;k<=2;k++)box('#b2a686',x+k*.093,cy,z+.307,.017,.379,.024);
  light(x,.628,z+.314,.157,.049,.18);
 }
 box('#918377',0,.382,-8.578,9.871,.288,2.339);
 for(const d of [-1,1]){
  const x=1.161*d;
  part('pot','#ad6846',x,.882,-8.145,.552,.686,.542);
  part('stem',wood,x,1.47,-8.145,.109,1.138,.099);
  for(let j=0;j<11;j++)part('foliage',j%2?'#496e39':'#648445',x+.225*Math.cos(2.4*j),2.033+.203*Math.sin(j),-8.145+.218*Math.sin(2.4*j),.371,.524,.355);
 }
 for(let k=-4;k<=4;k++){
  const x=.211*k;
  part('pot','#9d4e31',x,.655,-7.776,.216,.245,.207);
  part('foliage',k%2?'#476b34':'#6b803c',x,.822,-7.776,.272,.247,.273);
  part('globe',k%2?'#c78740':'#bd5143',x,.935,-7.776,.149,.101,.157);
 }
 // A gilded branch on the screen behind the little roofs.
 box('#9c8566',0,3.363,-16.625,7.984,6.241,.162);
 for(let i=-20;i<=20;i++)box('#ccb692',i*.188,3.423,-16.507,.127,5.935,.107);
 for(let j=0;j<7;j++){
  const t=j*.433-1.14,dx=Math.sin(t),dy=Math.cos(t);
  part('box',brass,dx*1.02,1.517+dy,-16.367,.069,2.108,.068,0,0,-t);
  for(let k=0;k<5;k++){
   const a=t+(k-2)*.43,r=.565+.193*Math.cos(k);
   part('box',brass,dx*2.02+Math.sin(a)*r*.5,1.517+2*dy+Math.cos(a)*r*.5,-16.313,.029,r,.041,0,0,-a);
   part('globe','#e8bf61',dx*2.02+Math.sin(a)*r,1.517+2*dy+Math.cos(a)*r,-16.271,.159,.144,.091);
  }
 }
 for(const d of [-1,1]){
  // Inner face of the entry with divided panes and wooden ceiling trim.
  box(wood,6.73*d,2.564,-.398,9.799,4.701,.259);
  for(let j=0;j<7;j++){
   const x=d*(2.501+j*1.379);
   box('#425358',x,2.571,-.554,1.287,3.929,.083);
   for(const y of [1.322,3.487,3.907])box('#b5a589',x,y,-.615,1.349,.064,.087);
   box('#b5a589',x,2.486,-.616,.047,4.184,.083);
  }
  box(brass,d*1.713,1.738,-.534,.121,.726,.073);
  for(let k=0;k<4;k++){
   const v=-2.714-k*3.396;
   box(wood,d*11.524,2.763,v,.125,3.962,2.286);
   box('#cbaf84',d*11.436,2.763,v,.075,3.791,2.112);
   for(let j=0;j<7;j++)box('#956d4a',d*11.356,2.763,v+.277*(j-3),.106,3.471,.071);
  }
 }
 box('#8e6340',0,5.461,-.433,23.318,1.324,.392);
 light(0,4.877,-.664,22.743,.071,.124);
 for(const x of [-8.618,-6.77]){
  box('#785236',x,1.83,-16.539,1.725,3.117,.267);
  box('#9b6f43',x,1.89,-16.375,1.451,2.774,.176);
  box(brass,x+(x<-8?.521:-.521),1.627,-16.232,.092,.647,.106);
 }
 // Seating on the left, concierge counter and illuminated cubbies on the right.
 for(const z of [-6.27,-9.146,-12.76]){
  box('#835337',-9.087,.557,z,1.134,.63,2.446);
  box('#b79a6a',-9.491,1.072,z,.253,.901,2.384);
  for(const s of [-1,1])box('#e1c089',-8.977,.904,z+s*.54,.808,.226,1.032);
  part('stem',wood,-7.543,.438,z,.294,.442,.294);
  part('round','#ac9472',-7.543,.72,z,1.136,.092,1.136);
 }
 box(wood,8.281,.836,-14.394,4.942,1.185,1.121);
 box('#d0bda5',8.281,1.446,-14.394,5.097,.112,1.353);
 for(let k=-11;k<=11;k++)box('#a6784f',8.281+k*.209,.857,-13.81,.079,1.119,.063);
 box(wood,8.289,1.688,-16.108,5.233,2.761,.521);
 for(let i=0;i<7;i++)for(let j=0;j<3;j++){
  const x=6.116+i*.723,y=1.167+j*.645;
  box('#bd8954',x,y,-15.838,.67,.574,.094);
  light(x,y+.241,-15.762,.599,.079,.09);
  box((i+j)%3?'#d1b379':'#8c5133',x,y-.107,-15.646,.248,.322,.214);
 }
}

function wenhuaCourt(batch,skin,light){
 const {box,part}=batch;
 skin.box('stone','#afa99e',0,.09,4.096,43.561,.147,8.458);
 skin.box('stone','#9f9c93',6.942,.084,19.093,29.55,.142,21.923);
 skin.box('stone','#585552',0,.133,2.141,11.464,.165,4.653);
 for(const z of [5.157,6.518,8.106])box(frame,0,.173,z,21.938,.013,.093);
 for(const d of [-1,1]){
  for(const z of [5.867,15.151,23.814]){
   const x=d*(z<10?7.184:5.379);
   part('pot','#aa6d43',x,.591,z,.792,.835,.811);
   part('stem',wood,x,1.173,z,.135,.784,.135);
   for(let i=0;i<9;i++){
    const a=2.41*i;
    part('foliage',i%2?'#475f34':'#55733d',x+.308*Math.sin(a),1.933+.356*Math.cos(i),z+.314*Math.cos(a),.773,1.394,.714);
   }
  }
  for(let j=0;j<4;j++){
   const x=d*(1.784+1.309*j);
   part('stem',iron,x,.246,5.864,.316,.159,.317);
   part('stem',brass,x,.711,5.864,.053,.877,.052);
   part('globe',brass,x,1.157,5.864,.121,.118,.114);
   if(j<3)for(let k=0;k<10;k++){
    const t=(k+.5)*.1;
    part('box','#9e342c',x+d*1.309*t,1.101-1.347*t*(1-t),5.864,.167,.049,.045,0,0,d*Math.atan((t-.5)*2.058));
   }
  }
  for(const z of [10.757,19.92]){
   const x=d*3.321;
   box(iron,x,.211,z,.511,.094,.512);
   for(let k=0;k<5;k++)part('stem',k%2?'#f0e6d1':'#a7453e',x,.323+k*.137,z,.404-k*.068,.138,.404-k*.068);
  }
  for(const z of [11.042,23.13]){
   const x=d<0?-6.87:14.171,w=d<0?1.39:12.729;
   box('#aca497',x,.208,z,w,.192,3.308);
   skin.box('turf','#748357',x,.268,z,w-.193,.109,3.126);
   if(d>0)for(let k=-4;k<=4;k++){
    part('foliage',k%2?'#5a7344':'#697b45',x+k*1.328,.674,z,1.851,1.014,1.704);
    part('globe',k%2?'#d39b50':'#cf6542',x+k*1.328,1.113,z,.43,.234,.483);
   }
  }
  for(let k=-2;k<=2;k++)box(wood,d*15.49,.659,4.414+k*.109,2.714,.116,.098);
  for(const j of [-1,1])box(iron,d*15.49+j*1.086,.397,4.414,.116,.479,.498);
  if(d>0)for(const z of [9.856,17.173,27.452])box('#69655e',7.074,.162,z,28.844,.013,.112);
 }
}
export function addWenhua(scene,buildings){
 const same=(p,q)=>p[0]===q[0]&&p[1]===q[1];
 const edge=(p,q)=>(same(a,p)&&same(b,q))||(same(b,p)&&same(a,q));
 if(!buildings.some(m=>m.id===host.id&&m.ring.some((p,i,r)=>edge(p,r[(i+1)%r.length]))))return null;
 const root=new T.Group();root.name='又见平遥园区一号楼 · 又见文华大酒店';
 root.position.set(ox,0,oz);root.rotation.y=yaw;scene.add(root);
 const shapes={round:new T.CylinderGeometry(.5,.5,1,24),tile:new T.CylinderGeometry(.5,.5,1,7),
  pot:new T.CylinderGeometry(.5,.34,1,10),lamp:new T.BoxGeometry(),octagon:new T.CylinderGeometry(.5,.5,1,8)};
 const batch=createUrbanBatch(root,{shapes}),skin=createCommerceMaterials(root);
 const light=(...args)=>batch.part('lamp','#ffda93',...args);
 const sign=wenhuaFront(root,batch,skin,light);
 wenhuaCourt(batch,skin,light);wenhuaInterior(batch,skin,light);
 const stone=skin.finish(),items=batch.finish(),lit=[];
 // Keep the white brick legible under the indoor ceiling, even after dark.
 for(const m of stone.meshes)if(m.material.map?.name.includes('brick')){
  m.material.emissiveMap=m.material.map;m.material.emissive.set('#fff9ee');m.material.emissiveIntensity=1.17;
 }
 for(const m of items.children){
  // Bake a warm contribution into the lobby furniture. Keep it local to
  // the instances behind the front wall to avoid lighting the entire street.
  if(m.geometry!==shapes.lamp&&!m.material.userData.windowBrightness){
   m.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying float lobbyGlow;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n lobbyGlow = smoothstep(0.15,1.75,-instanceMatrix[3].z);');
    shader.fragmentShader='varying float lobbyGlow;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
     '#include <emissivemap_fragment>\n totalEmissiveRadiance += lobbyGlow * diffuseColor.rgb * vec3(0.9,0.78,0.62);');
   };
  }
  if(m.geometry===shapes.lamp){
   m.material.emissive.set('#ffcb79');lit.push(m.material);
  }
 }
 function setNight(night){
  for(const mat of lit)mat.emissiveIntensity=night?1.03:.39;
  sign.material.emissiveIntensity=night?1.42:.15;
 }
 setNight(false);
 let disposed=false;
 const revised=buildings.map(m=>m.id===host.id?{...m,height:14,levels:4,buildingType:'hotel',heightSource:'estimated-facade-levels',wallColor:'#786f63'}:m);
 return {root,setNight,buildings:revised,replace:(id,p,q)=>id===host.id&&edge(p,q),dispose(){
  if(disposed)return;disposed=true;stone.dispose();root.removeFromParent();
  root.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.map?.dispose();m.material.dispose();m.dispose?.();}});
  root.clear();
 }};
}
