import * as T from 'three';
import {shunchengBuildings} from './shuncheng-buildings-data.js';
import {createUrbanBatch} from './urban-batch.js';
import {westGroundHeight} from './west-terrain.js';

export const pingyaoGallery={
 name:'故宫文创研发交流中心',id:'B0FFJ04M5Z',coordinate:[112.171945,37.198205],
 host:'shuncheng-north-5-01',address:'顺城路154号',estimated:true,
 source:'https://www.dpm.org.cn/classify_detail/246482.html'
};
// Keep the traced roof, replacing only its west wall. The POI is indoors.
// Local x runs south along the storefront. Positive z points toward the road.
const host=shunchengBuildings.find(p=>p.id===pingyaoGallery.host);
const [a,,,b]=host.ring,span=Math.hypot(b[0]-a[0],b[1]-a[1]);
const yaw=-Math.atan2(b[1]-a[1],b[0]-a[0]),c=Math.cos(yaw),s=Math.sin(yaw);
const left=-15.271,right=left+span;
const ox=a[0]-left*c,oz=a[1]+left*s,ground=westGroundHeight(ox,oz);
const view=([u,y,d])=>[ox+u*c+d*s,ground+y,oz-u*s+d*c];
export const shunchengGalleryStops=[
 ['顺城路154号',[-4.36,2.105,16.863],[0,4.13,.06]],
 ['花窗与门匾',[-1.63,1.96,7.353],[0,3.851,.693]],
 ['文创展厅',[1.078,2.278,-.098],[-.221,1.965,-6.654]],
 ['折扇与茶席',[.623,2.143,-2.06],[-1.363,1.658,-4.162]],
 ['侧墙展柜',[3.056,2.196,-5.921],[6.01,1.927,-7.168]],
 ['夜间灯笼',[-3.535,2.186,9.731],[0,3.558,.473]]
].map(([title,eye,target])=>({name:pingyaoGallery.name+' · '+title,keywords:'平遥 故宫文创 顺城北路 展览 礼物 田森对面 '+title,
 address:'顺城路154号 · 门面和展厅参考照片，位置和尺寸为估计',eye:view(eye),target:view(target)}));

function facade(batch,panel){
 const {box,part}=batch;
 const red='#a43232',grey='#454955',bronze='#a77854',gold='#e2ac60';
 // A continuous grid of reflective panes flanks the actual opening.
 const skin=(lo,hi,y,h)=>{
  const width=hi-lo,n=Math.ceil(width/1.314),bw=width/n;
  box('#283542',(lo+hi)/2,y,0,width,h,.088);
  for(let i=0;i<n;i++){
   const u=lo+(i+.5)*bw;
   box(['#415973','#516884','#466278'][i%3],u,y,.073,bw-.028,h-.023,.074);
   box('#a0b0b5',u-bw/2,y,.121,.03,h,.039);
  }
 };
 skin(left,-3.078,3.382,6.763);skin(3.078,right,3.382,6.763);
 skin(-3.078,3.078,5.078,3.371);
 for(let i=0;i<6;i++){
  const y=.228+i*1.134;
  for(const [lo,hi] of [[left,-3.078],[3.078,right]])box('#9babb1',(lo+hi)/2,y,.126,hi-lo,.026,.047);
 }
 for(const [lo,hi] of [[left,-7.286],[7.286,right]]){
  const n=Math.ceil((hi-lo)/1.264);
  for(let j=0;j<=n;j++)box(grey,lo+j*(hi-lo)/n,3.563,.298,.128,6.882,.484);
  box('#414049',(lo+hi)/2,.328,.253,hi-lo,.457,.303);
 }
 box(grey,(left+right)/2,6.931,.158,span,.347,.684);
 for(const k of [-1,1]){
  box('#303340',7.4*k,3.352,.365,.548,6.452,.48);
  box(red,k*3.437,3.085,.753,.877,5.591,1.373);
  box('#ab874d',k*3.44,2.297,1.461,.506,.526,.084);
  for(let i=0;i<4;i++)box('#5e442e',k*3.44,2.181+.068*i,1.507,.359,.023,.018);
  box('#271f25',k*3.331,.424,1.889,.235,.443,1.996);
 }
 box('#303340',0,6.386,.37,15.346,.488,.48);
 box(red,0,4.772,.75,6.316,2.662,1.312);
 box('#4b2935',0,4.838,1.42,6.182,1.997,.055);
 const screen=panel('文创 · 透花格栅',0,4.838,1.462,6.11,1.962,768,256,false);
 screen.strokeStyle='#ad7a78';screen.lineWidth=3;
 for(let i=0;i<24;i++)for(let j=0;j<8;j++){
  screen.beginPath();screen.arc(i*32+16,j*32+16,14.5,0,Math.PI*2);screen.stroke();
  screen.strokeRect(i*32+1,j*32+1,30,30);
 }
 for(let i=-4;i<=4;i++)box('#794853',i*.755,4.844,1.49,.063,1.994,.068);
 // Shallow tile cap and projecting glass canopy.
 box('#793330',0,6.026,.936,8.092,.216,1.704);
 box('#c18542',0,6.168,1.045,8.236,.129,1.844);
 for(let i=-36;i<=36;i++)box('#a96f34',i*.113,6.268,1.061,.071,.113,1.806);
 box('#45505c',0,3.783,2.201,7.916,.095,1.941);
 for(let i=-3;i<=3;i++){
  box('#463e42',i*1.266,3.695,2.248,.11,.124,1.941);
  part('box','#544a44',i*1.266,3.559,2.218,.071,.092,1.782,0,-.171);
 }
 for(const k of [-1,1]){
  const u=k*3.398;
  box('#5a3624',u,3.517,3.097,.042,.389,.042);
  part('lantern','#c72e21',u,3.186,3.096,.627,.512,.64);
  for(const h of [2.951,3.433])part('stem',gold,u,h,3.096,.248,.072,.249);
  part('stem','#d43b1e',u,2.789,3.096,.068,.316,.069);
 }
 box('#422e2b',0,3.219,1.518,3.819,.714,.192);
 const label=panel('文创 · 藏蓝门匾',0,3.22,1.623,3.686,.598,1024,176);
 label.fillStyle='#253855';label.fillRect(0,0,1024,176);label.fillStyle='#f3dcad';
 label.font='bold 91px "KaiTi","Microsoft YaHei",sans-serif';label.textAlign='center';label.textBaseline='middle';label.fillText(pingyaoGallery.name,512,94,975);
 for(let j=0;j<3;j++)box('#756967',0,.258+j*.174,2.518-j*.437,6.528,.182,.464);
 box('#7e7166',0,.448,.765,6.523,.49,1.724);
 for(const u of [-2.959,-1.493,1.493,2.959]){
  box(bronze,u,1.829,.739,.091,2.371,.164);
  box('#966341',u,2.827,.719,.153,.346,.132);
 }
 for(const h of [2.931,3.33])box(bronze,0,h,.735,6.108,.117,.162);
 for(const k of [-1,1]){
  part('pane','#5a7e96',k*2.226,1.803,.728,1.396,2.167,.039);
  box('#94232b',k*1.993,1.808,.831,.229,1.851,.062);
  // Original New Year wishes. Lettering in the exterior photo is indistinct.
  const paper=panel('文创 · 春联'+k,k*1.993,1.808,.868,.216,1.797,128,1024);
  paper.font='bold 106px "KaiTi","Microsoft YaHei",sans-serif';paper.fillStyle='#ffc458';paper.textAlign='center';paper.textBaseline='middle';
  [...(k>0?'古城春早千门喜':'晋地年丰万户欢')].forEach((ch,index)=>paper.fillText(ch,64,index*143+84,123));
  box('#bf956e',k*2.34,1.773,.854,.047,.966,.047);
 }
 const title=panel('文创 · 屋顶字',0,7.91,.275,12.756,1.478,1536,192);
 title.fillStyle='#922e2e';title.font='bold 158px "KaiTi","Microsoft YaHei",sans-serif';title.textBaseline='middle';title.textAlign='center';
 for(const [j,ch] of [...'故宫文创'].entries())title.fillText(ch,[132,451,1084,1407][j],102,264);
 title.fillRect(647,14,236,169);title.fillStyle='#eee1cc';title.fillRect(693,84,142,56);
 for(const [w,h] of [[190,77],[146,64],[92,51]])title.fillRect(764-w/2,h,w,11);
 for(const u of [-5.27,-2.63,0,2.63,5.27])box('#65636a',u,7.598,.19,.052,1.452,.064);
}

function showroom(batch){
 const {box,part}=batch;
 const ivory='#e2cfaa',wood='#8e6341',steel='#5a5044',white='#f1e7ce';
 box('#613631',0,2.685,-10.443,12.69,4.087,.183);
 box('#c6af88',0,.539,-5.245,12.91,.28,10.236);
 for(let i=0;i<47;i++)box(['#bf9c77','#bfa07f','#c8a981'][i%3],0,.688,-.21-i*.222,12.71,.033,.219);
 box('#eee0ba',0,4.531,-5.208,12.986,.182,10.201);
 for(let i=-27;i<=27;i++){
  box('#765334',i*.228,4.396,-5.242,.119,.115,10.187);
 }
 for(const z of [-.56,-4.84,-9.287])part('lamp','#fff2ce',0,4.27,z,12.782,.134,.24);
 for(const k of [-1,1]){
  box('#6a3530',6.339*k,2.568,-5.267,.181,3.979,10.363);
  box(white,k*4.704,2.371,-.102,3.496,3.701,.091);
 }
 // Custom joinery, recessed light strips and a mix of boxed gifts and ceramics.
 function cabinet(cx,cz,a,bays){
  const ca=Math.cos(a),sa=Math.sin(a);
  const piece=(col,u,y,d,w,h,t,kind='box')=>part(kind,col,cx+u*ca+d*sa,y,cz-u*sa+d*ca,w,h,t,a);
  const width=bays*1.476;
  piece('#9e855d',0,2.398,0,width,3.242,.128);
  for(const y of [1.682,2.614,3.561]){
   piece(ivory,0,y,.265,width,.079,.534);
   piece('#ffebba',0,y-.067,.395,width-.107,.066,.132,'lamp');
  }
  piece('#504638',0,.822,.242,width,.229,.47);
  for(let i=0;i<bays;i++){
   const u=(i-(bays-1)/2)*1.476;
   piece('#e7d5b0',u,2.603,.086,1.453,1.825,.079,'lamp');
   piece('#efe3ca',u-.722,2.592,.277,.049,1.861,.49);
   for(const k of [-1,1]){
    piece(ivory,u+k*.368,1.282,.267,.724,.717,.507);
    piece('#786b50',u+k*.077,1.517,.532,.036,.145,.028);
   }
   for(const [j,h] of [1.728,2.656].entries()){
    const pattern=(i+j*2+bays+(a>0?1:0))%5;
    if(pattern===1){
     for(const k of [-1,1]){
      const x=u+.314*k;
      piece(wood,x,h+.275,.238,.475,.539,.076);
      piece('#f8e6bf',x,h+.281,.284,.425,.471,.026);
      piece('#9c392c',x-.127,h+.418,.308,.041,.085,.011);
      for(let n=0;n<3;n++)piece(['#929474','#5a805f','#366052'][n],x+.108*(n-1),h+.161,.305,.111,.218-.044*((n+i+j)%3),.021);
     }
    }else if(pattern===0||pattern===2){
     for(let n=-2;n<=2;n++){
      const ht=.314+.044*(n+2);
      piece(['#7f2628','#be9044','#596b5a','#dbb459','#a45e41'][n+2],u+n*.213,h+ht/2,.273,.198,ht,.188);
      piece('#e6ba67',u+n*.213,h+ht*.69,.386,.167,.033,.043);
     }
    }else{
     piece(wood,u,h+.029,.273,.79,.062,.321);
     for(const k of [-1,1]){
      const x=cx+(u+k*.202)*ca+.276*sa,z=cz-(u+k*.202)*sa+.276*ca;
      const col=k===1?(pattern===3?'#3b6863':'#86472a'):'#ece6d7';
      part('globe',col,x,h+.242,z,.274,.367,.281);
      part('stem',col,x,h+.433,z,.125,.146,.125);
      part('stem','#bc9451',x,h+.516,z,.156,.024,.156);
     }
    }
   }
  }
 }
 cabinet(0,-10.272,0,8);cabinet(-6.096,-5.189,Math.PI/2,6);cabinet(6.096,-5.189,-Math.PI/2,6);
 // Freestanding illuminated postcard rack behind the long display.
 box('#d2bc92',-.84,2.576,-7.782,1.427,3.671,1.336);
 box(steel,-.84,4.106,-7.782,1.563,.522,1.524);
 for(let i=0;i<6;i++)for(let j=0;j<5;j++){
  part('lamp',(i+j)%3?'#fcdf96':'#f4ecd8',-1.369+j*.262,1.612+i*.317,-7.073,.236,.268,.041);
  box('#ab6b3e',-1.369+j*.262,1.568+i*.317,-7.047,.151,.079,.017);
 }
 box('#372e29',-1.12,.794,-4.073,2.262,.128,.819);
 box(ivory,-1.12,1.144,-4.073,2.347,.661,.953);
 for(const k of [-1,1])box(steel,-1.12+2.805*k,1.081,-4.073,.096,.781,.929);
 box(white,-1.12,1.582,-4.073,6.09,.299,1.116);
 for(let i=0;i<8;i++){
  box('#e3d2ae',-3.77+i*.759,1.559,-3.504,.749,.241,.026);
  box('#ab9262',-3.77+i*.759,1.598,-3.479,.119,.022,.03);
 }
 for(let y=0;y<5;y++)for(let j=0;j<3;j++)box(y%2?'#dab044':'#c38e2f',-2.899+j*.247,1.784+y*.104,-4.106,.239,.099,.39);
 for(let i=-13;i<=13;i++){
  const a=i*.092;
  box(i%2?'#efba43':'#f4ce58',-2.651+.528*Math.sin(a),2.176+.528*Math.cos(a),-4.118,.084,.459,.045,0,0,-a);
  box('#835027',-2.651+.27*Math.sin(a),2.176+.27*Math.cos(a),-4.085,.011,.541,.011,0,0,-a);
 }
 part('globe','#315753',-1.56,1.863,-4.069,.43,.281,.398);
 box('#543b25',.853,1.764,-4.068,1.365,.062,.57);
 for(let i=0;i<3;i++)part('stem','#fcf7e8',.813+i*.285,1.864,-3.994,.166,.134,.169);
 part('stem',white,.483,1.936,-4.119,.179,.304,.177);
 part('stem','#4c6832',.483,2.23,-4.119,.018,.374,.018);
 for(let i=0;i<5;i++)part('globe','#c696b2',.485+.076*Math.sin(i*1.257),2.423+.055*Math.cos(i*1.257),-4.134,.092,.094,.089);
 part('stem','#373331',-.453,1.816,-4.097,.666,.161,.431);
 part('stem','#675035',-.453,2.073,-4.097,.042,.44,.044,0,0,.153);
 for(let i=0;i<7;i++){
  const a=i*2.4;
  part('globe',i%2?'#4a6635':'#364c2a',-.46+.24*Math.cos(a),2.315+.083*Math.sin(a),-4.089+.126*Math.sin(a),.384,.217,.259);
 }
}

export function addShunchengGallery(scene,buildings){
 const building=buildings.find(p=>p.id===host.id);
 if(!building||![a,b].every(pt=>building.ring.some(q=>q[0]===pt[0]&&q[1]===pt[1])))return null;
 const root=new T.Group();root.name=pingyaoGallery.name;root.rotation.y=yaw;root.position.set(ox,ground,oz);
 root.userData.gallery=pingyaoGallery;scene.add(root);
 const lamp=new T.BoxGeometry(),pane=new T.BoxGeometry();
 const batch=createUrbanBatch(root,{shapes:{lamp,pane}}),lighting=[];
 function panel(name,u,h,d,w,height,widthPx,heightPx,lit=true){
  const canvas=document.createElement('canvas');canvas.width=widthPx;canvas.height=heightPx;
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const mat=new T.MeshStandardMaterial({map,alphaTest:.43,roughness:.62,emissive:'#ffecd1',emissiveMap:map});
  const mesh=new T.Mesh(new T.PlaneGeometry(w,height),mat);mesh.position.set(u,h,d);
  mesh.name=name;root.add(mesh);if(lit)lighting.push(mat);else mat.emissiveIntensity=0;
  return canvas.getContext('2d');
 }
 facade(batch,panel);showroom(batch);
 const parts=batch.finish();
 for(const m of parts.children){
  if(m.geometry===lamp){
   m.material.emissive.set('#ffe09a');
   m.material.emissiveIntensity=.53;
  }else if(m.geometry===pane){
   m.material.transparent=true;m.material.opacity=.4;m.material.depthWrite=false;
  }else if(m.material.userData.windowBrightness)lighting.push(m.material);
 }
 let disposed=false;
 const same=(p,q)=>p[0]===q[0]&&p[1]===q[1];
 return {root,replace:(id,p,q)=>id===host.id&&((same(a,p)&&same(b,q))||(same(b,p)&&same(a,q))),
  setNight(night){for(const mat of lighting)mat.emissiveIntensity=night?.89:.09;},
  dispose(){
   if(disposed)return;disposed=true;root.removeFromParent();
   const geometries=new Set();
   root.traverse(m=>{if(m.isMesh){geometries.add(m.geometry);m.material.map?.dispose();m.material.dispose();m.dispose?.();}});
   geometries.forEach(g=>g.dispose());
  }};
}
