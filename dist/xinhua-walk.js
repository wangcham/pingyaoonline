import {createSurveySurfaces} from './survey-surfaces.js';
import {clearanceRect} from './road-clearance.js';
import {litterStation,woodSeat} from './tiansen-apron.js';

// Metres in the 西5号 entrance frame, +v is south. Street limits follow
// 上西关街 and its two mapped southbound lanes. Shop names stay with the
// commerce layer. The back courts and furniture placements are estimates.
export function addXinhuaWalk(site,cars){
 const {box,part,trees}=site;
 const paving=createSurveySurfaces(site.root,{ground:site.ground});
 const pads=[],fixtures=[],scooters=[],bins=[];
 function slab(l,r,n,s,col='#b4b6ad',y=.201,kind='paving'){
  const ring=[[l,n],[r,n],[r,s],[l,s]];
  paving.polygon(ring,col,y,kind);pads.push(ring);
 }
 const footprint=(kind,...args)=>fixtures.push({kind,ring:clearanceRect(...args)});
 // Step around the T-junctions and the existing entrance pad. Leave the
 // outer 1.9 m of the frontage free along both sides for the pedestrian path.
 const runs=[[-79.88,-38.52,1],[18.437,76,1],[-67.49,14.644,-1],[22.036,76,-1]];
 for(const [l,r,k] of runs){
  const v=k===1?10.362:17.682;
  slab(l,r,k===1?5.179:v,k===1?v:22.854,'#c3c2b8',.221);
  slab(l,r,v-k*.403-.082,v-k*.403+.082,'#877d70',.233);
  for(let x=l+.631;x<r-.628;x+=1.265)box('#a19d91',x,.165,v,1.244,.165,.166);
  // Paired curb drains with a metal rim and ten slots.
  for(let x=l+6.26;x<r-2;x+=16.73){
   const z=v-k*.195;
   box('#68695f',x,.241,z,.77,.041,.212);
   for(let j=-5;j<=5;j++)box('#2f3838',x+j*.063,.268,z,.033,.017,.175);
  }
 }
 // Continue the inner edge of the western curb but drop it across the gate.
 for(const [l,r] of [[-38.53,-3.28],[3.24,18.44]]){
  slab(l,r,9.881,10.045,'#877d70',.233);
  box('#aaa699',(l+r)/2,.165,10.349,r-l,.165,.172);
 }
 // The curb slabs are inset from the mapped asphalt. Bridge the thin strip
 // below them and follow the skew of the lane rather than squaring its corners.
 for(const [l,r,k] of [[-79.88,76,1],[-67.49,14.644,-1],[22.036,76,-1]]){
  const z=x=>14.012+Math.max(0,x-18.62)*.00056-k*3.522;
  const b=k===1?10.25:17.79;
  const edge=[[l,z(l)],[r,z(r)],[r,b],[l,b]];
  paving.polygon(edge,'#878982',.155,'asphalt');pads.push(edge);
 }
 for(const k of [-1,1]){
  const edge=v=>k===1?21.356:18.62-(v-14.01)*.02527-2.799;
  const outer=k===1?23.61:13.423;
  const ring=[[edge(17.673),17.673],[outer,17.673],[outer,47.606],[edge(47.606),47.606]];
  paving.polygon(ring,'#bdb8ae',.205,'paving');pads.push(ring);
 }
 // Cross-passages between the shop blocks.
 for(const [l,r,n,s] of [[-79.88,-62.36,-4,5.21],[-44.46,-38.491,-4,5.21],
  [18.437,27.661,-4,5.21],[45.571,51.682,-4,5.21],[69.57,75.672,-4,5.21],
  [-67.49,-62.37,22.811,31.932],[-44.471,-38.36,22.811,31.932],[-20.471,-14.36,22.811,31.932],
  [3.532,14.644,22.811,31.932],[22.036,27.66,22.811,31.932],[45.55,51.66,22.811,31.932],[69.56,75.66,22.811,31.932]]){
  slab(l,r,n,s,'#a3a39c',.192,'asphalt');
 }
 for(const [l,r,n,s] of [[-79.88,-38.505,-26.86,-3.932],[18.426,76,-25.961,-3.932],
  [27.131,76,-37.562,-25.961],[-67.49,13.61,31.902,46.73],[23.39,76,31.902,48.117]]){
  slab(l,r,n,s,'#a3a39c',.191,'asphalt');
 }
 // The photo looks down a grey-brick return with a high wire screen.
 box('#989b99',2.748,1.71,-13.216,.329,3.149,18.61);
 box('#686c6e',2.748,3.311,-13.216,.421,.163,18.676);
 for(let j=0;j<29;j++)box('#777c7a',2.573,.276+j*.106,-13.216,.026,.016,18.61);
 for(const z of [-4.07,-10.02,-15.911,-22.32]){
  box('#888986',2.535,1.65,z,.214,3.16,.367);
  box('#626669',2.72,3.982,z,.053,1.374,.061);
 }
 for(let j=0;j<=9;j++)box('#686f70',2.719,3.393+j*.135,-13.2,.019,.016,18.26);
 for(let j=0;j<=116;j++)box('#676a67',2.719,4.004,-4.081-j*.157,.016,1.224,.013);
 for(const v of [-6.629,-12.205,-17.403]){
  box('#555955',2.557,1.482,v,.087,2.6,1.844);
  for(const k of [-1,1]){
   box('#793f33',2.496,1.41,v+k*.453,.059,2.41,.851);
   box('#c9b485',2.44,1.414,v+k*.113,.062,.273,.036);
  }
  box('#616767',2.32,2.883,v,.853,.109,2.241);
 }
 // Street trees in slotted grates, low steel guards and timber braces.
 function treePit(x,z,i){
  footprint('tree',x,z,1.481,1.269);
  box('#787b70',x,.243,z,1.478,.071,1.258);
  box('#5e5142',x,.285,z,1.31,.035,1.101);
  for(let j=-6;j<=6;j++){
   const w=Math.abs(j)<3?.392:1.081;
   for(const k of [-1,1])box('#444f4a',x+j*.095,.312,z+k*(.549-w/4),.069,.034,w/2);
  }
  for(const side of [-1,1]){
   box('#837456',x+side*.325,1.024,z,.068,1.53,.072,0,0,side*.307);
   for(const k of [-1,1])box('#545c51',x+side*.665,.53,z+k*.465,.048,.475,.051);
   box('#45534d',x+side*.665,.783,z,.059,.057,1.002);
  }
  trees.tree({x,z,height:5.84+(i%4)*.493,crown:3.764+.226*(i%3),base:.292},i+311);
 }
 for(const [i,x] of [-73.11,-60.294,-46.937,-36.587,-21.86,-13.222,26.055,38.903,53.436,68.367].entries())treePit(x,7.564,i);
 for(const [i,x] of [-61.21,-45.61,-36.68,-21.779,-12.867,2.211,28.843,44.233,53.139,67.331].entries())treePit(x,20.497,21+i);
 function litPole(x,z,k){
  footprint('lamp',x,z,.492,.492);
  part('stem','#5d6764',x,.649,z,.487,.871,.487);
  part('stem','#697472',x,3.385,z,.147,5.692,.147);
  for(const y of [.389,.947,5.673])part('stem','#b6b6a4',x,y,z,.228,.117,.228);
  box('#717b76',x,6.318,z+k*.651,.097,.095,1.5,0,-k*.237);
  box('#5c686b',x,6.493,z+k*1.649,.46,.127,1.059);
  part('lantern','#f2ebce',x,6.402,z+k*1.635,.356,.061,.972);
 }
 for(const x of [-66.271,-32.568,18.884,56.193])litPole(x,7.523,1);
 for(const x of [-57.274,-25.455,8.62,40.843,72.521])litPole(x,20.424,-1);
 function bin(u,v){
  bins.push({kind:'bin',u,v});litterStation(site,u,v);
  footprint('bin',u,v,.61,1.086);
 }
 for(const [u,v] of [[-63.318,7.475],[24.261,7.56],[-40.367,20.451],[5.551,20.518],[48.361,20.437]])bin(u,v);
 function parkRow(x,z,n,k){
  const length=n*1.125;
  footprint('bikes',x,z,length+.139,2.226);
  for(const end of [-1,1]){
   box('#dedccf',x,.228,z+end*1.083,length,.024,.045);
   box('#dedccf',x+end*length/2,.228,z,.047,.024,2.133);
  }
  for(let i=0;i<n;i++){
   const u=x+(i-(n-1)/2)*1.125;
   if(i===2)continue;
   scooters.push({u,v:z+.082*Math.sin(i),side:'上西关街 · 街边停车',angle:(k<0?Math.PI:0)+.077*Math.sin(u)});
   for(const s of [-1,1])box('#8a928e',u+s*.099,.34,z+k*.747,.042,.262,.49);
  }
 }
 parkRow(22.088,3.442,5,1);parkRow(-70.981,3.202,6,1);
 parkRow(9.414,24.411,6,-1);parkRow(24.849,24.651,4,-1);

 // Small planted beds shield the quiet side of the shop row from the
 // access lane. The service doors and centre of the lane remain unobstructed.
 function border(x,z,w,d,n){
  footprint('garden',x,z,w,d);
  box('#a59d8b',x,.317,z,w,.288,d);
  box('#725d47',x,.468,z,w-.216,.038,d-.216);
  for(let j=0;j<Math.floor(w/.869);j++){
   const u=x-w/2+.573+j*.861;
   part('foliage',j%3?'#537049':'#66854d',u,.731,z,1.052,.788,d*.793);
   for(const a of [-1,1])part('globe',(j+a)%3?'#dcb452':'#b96655',u+a*.208,1.037+.055*Math.sin(u),z+a*.129,.13,.184,.175);
  }
  for(let i=0;i<n;i++){
   trees.tree({x:x-w/2+(i+.5)*w/n,z,height:4.78+(i%3)*.8,crown:3.37+.62*Math.sin(x+i),base:.461},80+Math.round(x)+i);
  }
 }
 for(const p of [[-53.124,-5.717,15.43,2.43,3],[-62.01,-24.341,23.425,2.645,5],
  [36.47,-5.681,16.217,2.349,3],[60.393,-5.634,15.327,2.242,3],
  [46.816,-34.683,17.166,2.168,3],[66.511,-34.748,13.473,2.223,3],
  [9.683,29.681,9.011,2.638,2],
  [-53.522,33.562,15.648,2.451,3],[-29.532,33.57,14.912,2.481,3],
  [-5.347,33.668,15.441,2.405,3],[36.574,33.594,15.254,2.433,3],
  [60.414,33.579,14.729,2.458,3],[-48.221,43.029,10.64,2.187,2],
  [-25.271,43.031,9.324,2.218,2],[6.291,43.139,10.416,2.164,2],
  [32.554,44.162,10.551,2.746,2],[66.232,44.119,11.639,2.761,2]])border(...p);
 function bays(x,z,n,side){
  const w=2.784;
  footprint('parking',x,z,w*n+.103,5.153);
  for(let i=0;i<=n;i++)box('#dddacf',x+(i-n/2)*w,.215,z,.07,.021,5.128);
  for(let j=0;j<n;j++){
   const u=x+(j-(n-1)/2)*w;
   for(const k of [-1,1]){
    box('#535350',u+.623*k,.269,z+side*1.916,.621,.151,.171);
    box('#d7b85e',u+.623*k,.35,z+side*1.916,.339,.021,.173);
   }
   if(j%4!==1)cars.car(u+.062*Math.sin(j),z,.198,j%3?Math.PI:0,
     ['#d9d6ce','#64787b','#414852','#a89f94','#efefe6','#7d4643'][j%6],4.46,j%3?1.482:1.626);
  }
 }
 bays(-55.812,-19.847,6,-1);bays(37.04,-22.148,6,-1);bays(65.317,-21.727,5,-1);
 bays(-60.727,42.333,4,1);bays(-36.327,42.454,4,1);bays(-10.891,42.543,4,1);bays(49.227,43.057,6,1);
 // Brick garden wall, piers and small roll-up service doors backing on the
 // narrow side drives. Each run ends short of the cross-passages.
 function serviceFront(x,z,n){
  const w=n*3.235;
  footprint('storage',x,z,w+.209,4.567);
  box('#a59b89',x,1.579,z,w,2.756,3.809);
  box('#706e62',x,2.989,z,w+.2,.136,4.454);
  box('#827868',x,3.131,z-.083,w,.171,4.074);
  for(let i=0;i<n;i++){
   const u=x+(i-(n-1)/2)*3.235;
   box('#555959',u,1.49,z+1.93,2.923,2.564,.075);
   const shutter=i%3===0?'#636e6e':i%3===1?'#858377':'#8b6961';
   box(shutter,u,1.447,z+1.983,2.817,2.436,.061);
   for(let j=0;j<18;j++)box('#5b5d59',u,.325+j*.132,z+2.022,2.809,.022,.027);
   box('#484e48',u,.867,z+2.062,.437,.043,.073);
   box('#bcad8e',u+.726,2.46,z+2.064,.29,.188,.018);
  }
 }
 serviceFront(-69.184,-14.568,3);serviceFront(39.832,-29.71,5);serviceFront(63.34,-29.71,6);
 // Open-sided timber shade with a stone chessboard, four stools and climbing vines.
 function arbor(x,z){
  footprint('arbor',x,z,6.57,4.584);
  box('#a3a093',x,.267,z,6.53,.131,4.556);
  for(const a of [-1,1])for(const b of [-1,1]){
   box('#8c8880',x+a*2.784,.545,z+b*1.716,.49,.436,.49);
   box('#745238',x+a*2.784,1.878,z+b*1.716,.211,2.634,.211);
   for(let j=0;j<12;j++)part('foliage',j%2?'#527745':'#769551',x+a*2.784+Math.sin(j)*.149,.862+.22*j,z+b*1.716+Math.cos(j)*.15,.343,.492,.348);
  }
  for(const b of [-1,1])box('#694b37',x,3.122,z+b*1.716,6.363,.227,.229);
  for(let i=-7;i<=7;i++){
   box('#835e3d',x+.448*i,3.299,z,.142,.163,4.294);
   for(const b of [-1,1])part('foliage',i%2?'#658347':'#54763d',x+.448*i,3.453,z+b*(1.494+.217*Math.sin(i)),1.141,.526,1.427);
  }
  part('stem','#8a887b',x,.665,z,.497,.669,.497);
  box('#c9b593',x,1.022,z,1.187,.119,1.317);
  // Nine files and ten ranks, with the river between the palaces.
  for(const side of [-1,1]){
   for(let i=-4;i<=4;i++)box('#67513a',x+i*.113,1.086,z+side*.2825,.009,.008,.459);
   box('#67513a',x+side*.452,1.086,z,.009,.008,.119);
   for(const k of [-1,1])box('#67513a',x,1.088,z+side*.3955,.318,.009,.009,k*Math.PI/4);
  }
  for(let i=0;i<10;i++)box('#67513a',x,1.087,z+(i-4.5)*.113,.917,.009,.009);
  for(const a of [-1,1])for(const b of [-1,1]){
   part('stem','#8b8b80',x+a*1.039,.536,z+b*.53,.426,.42,.426);
   part('stem','#b4ae9e',x+a*1.039,.785,z+b*.53,.567,.113,.567);
  }
 }
 arbor(23.351,-13.085);arbor(-75.11,-5.79);
 for(const [u,v] of [[18.968,-11.831],[-78.822,-6.064],[56.79,-12.132],[-19.489,42.913]]){
  woodSeat(site,u,v);footprint('bench',u,v,.748,2.124);
 }
 bin(19.024,-9.591);bin(-19.493,40.874);
 // Service yard details. Drying rails, a low wash trough and drain, with a
 // separate patch for loose household pots on the sunlit side of the wall.
 function washCorner(x,z){
  footprint('wash',x,z,5.314,2.21);
  for(const k of [-1,1]){
   part('stem','#92958d',x+2.478*k,.339,z,.257,.262,.257);
   part('stem','#5c6967',x+2.478*k,1.287,z,.077,2.146,.077);
   box('#526261',x+2.478*k,2.346,z,.075,.084,1.245);
   box('#848d86',x,2.419,z+.482*k,5.152,.05,.053);
  }
  for(let i=0;i<5;i++){
   const v=z+(i%2?-.477:.477),u=x-1.937+i*.921,h=[1.075,.897,.637,.918,.807][i];
   const col=['#b6b3a0','#99a3a6','#c3ba9f','#6a8489','#a18d82'][i];
   for(const a of [-1,1]){
    box(col,u,2.447-h/2,v+a*.066,.721,h,.026,a*.084);
    box('#c1a367',u+a*.284,2.468,v,.037,.124,.067);
   }
   for(let j=0;j<2;j++)box('#dfdace',u,2.498-h+j*.071,v+.119,.707,.033,.018);
  }
 }
 washCorner(-50.114,-9.105);washCorner(42.011,-9.247);
 for(const [x,z] of [[-60.367,-9.638],[62.811,-9.685]]){
  footprint('washbasin',x,z,3.16,1.38);
  box('#979996',x,.631,z,1.881,.793,.89);
  box('#484f4b',x,1.027,z,1.692,.032,.69);
  for(const k of [-1,1]){
   box('#c2c6bd',x,1.034,z+k*.399,1.913,.138,.126);
   box('#c2c6bd',x+k*.884,1.034,z,.152,.138,.814);
   box('#555b5a',x+k*.458,1.263,z-.362,.058,.591,.068);
   box('#9fa8a3',x+k*.458,1.554,z-.252,.068,.062,.274);
  }
  for(let j=0;j<3;j++){
   const u=x+1.266,v=z-.428+j*.431;
   part('stem','#975f47',u,.396,v,.379,.394,.379);
   part('foliage',j%2?'#657c47':'#608054',u,.787,v,.572,.731,.543);
  }
 }
 const ground=paving.finish();
 site.root.userData.walk={pads,fixtures,scooters,bins,estimated:true};
 return {scooters,bins,dispose:ground.dispose};
}
