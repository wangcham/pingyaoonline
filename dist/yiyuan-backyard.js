// The shop row backs onto the existing service lane. No photographs locate
// individual back doors, bins or allotments. These are inferred details.
export function addYiyuanBackyard({shell,mark,pad,band,post,bed,bench,lamp,bins,grate,brick}){
 const {box,part}=shell;
 const iron='#565e5d',trim='#c4bdad',paving='#ada79a',wood='#8a654b';
 pad(paving,8.083,-22.181,66.569,9.013,.155);
 pad('#83837e',8.046,-22.307,66.494,3.849,.184);
 for(const k of [-1,1])band('#cbc5b0',8.012,-22.307+k*1.982,66.451,.136,.194);
 pad('#9c978c',9.072,-35.16,62.497,21.863,.139);
 pad('#aba89a',10.441,-49.094,59.033,8.183,.151,-.18);
 pad('#8e8f88',10.184,-44.198,64.687,3.894,.183,-.18);
 for(const k of [-1,1])band('#d0cbb6',10.184,-44.198+k*1.995,64.679,.094,.194,-.18);
 pad('#a5a398',34.558,-51.606,13.77,21.315,.144);
 pad('#898b83',28.794,-42.465,3.37,41.186,.174);
 pad('#968f84',5.052,-43.788,3.432,42.736,.171);
 for(let j=0;j<10;j++){
  const x=-20.241+j*6.342;
  grate(x,-20.542);
  band('#867967',x,-19.066,.024,2.527,.171);
 }
 // Service facades divided by the widths of the commercial bays. Small
 // openings, drain clamps, corrugated canopies and boxed-in exhaust risers.
 const rows=[[-23.48,-19,-14.95,-11.06,-7.33,-3.15],[-3.15,1.12,4.8,8.46],[8.46,12.15,15.88,19.3,23.81,28.4,31.84,35.286,38.756]];
 for(const [n,limits] of rows.entries()){
  const height=[9.83,10.54,7][n],w=limits.at(-1)-limits[0],center=limits[0]+w/2;
  box('#a39986',center,3.255,-17.699,w,.532,.165);
  box('#77766b',center,.439,-17.756,w,.582,.101);
  box('#8f9089',center,height-.078,-17.754,w,.157,.191);
  for(const [i,hi] of limits.slice(1).entries()){
   const lo=limits[i],x=(hi+lo)*.5,door=x-.556;
   const kitchen=n===2&&[3,4].includes(i);
   const c=['#485859','#596a5f','#7b6256','#596269'][(n+i)%4];
   box('#675d50',door,1.414,-17.792,1.319,2.524,.143);
   box(c,door,1.395,-17.877,1.181,2.343,.053);
   box('#94a6a3',door,2.231,-17.909,.922,.397,.034);
   box(trim,door,2.228,-17.935,.028,.401,.023);
   box('#c9b69b',door+.465,1.302,-17.95,.034,.295,.064);
   box('#9b968b',door,.198,-18.064,1.446,.139,.654);
   for(let j=-4;j<=4;j++)box(j%2?'#788180':'#89928e',door+j*.204,2.828,-18.114,.208,.059,.858,.0,-.102);
   for(const k of [-1,1])box(iron,door+k*.662,2.65,-17.977,.061,.074,.683,0,-.432);
   part('lantern','#ffe5ad',door,2.708,-17.987,.314,.071,.171);
   const window=(u,y,b,h,bar)=>{
    box('#837d72',u,y,-17.742,b+.169,h+.178,.121);
    shell.window('#698188',u,y,-17.816,b,h,.056);
    box(trim,u,y,-17.854,.058,h,.052);
    box(trim,u,y+h*.239,-17.854,b,.052,.047);
    box('#b4b0a2',u,y-h*.5-.09,-17.879,b+.274,.117,.341);
    if(bar){
     for(let j=-3;j<=3;j++)box(iron,u+b*j/7,y,-17.997,.023,h+.199,.024);
     for(const k of [-1,1])box(iron,u,y+k*(h*.5+.082),-17.957,b+.154,.058,.134);
    }
   };
   window(x+.892,1.838,.811,.967,true);
   for(const y of n===2?[5.198]:[5.046,8.093])window(x,y,1.795,1.511,false);
   if(i%2===0){
    const u=lo+.21;
    post('#85827b',u,height/2,-17.904,.135,height-.243);
    for(let j=0;j<height-1;j+=1.83)box('#484e4b',u,.593+j,-17.876,.179,.059,.298);
   }
   if(kitchen){
    const u=hi-.354;
    box('#7c827d',u,5.143,-18.024,.516,5.962,.617);
    for(let j=0;j<7;j++)box('#525959',u,2.49+j*.871,-18.025,.567,.067,.665);
    box('#a2a6a1',u,8.183,-18.025,.884,.146,.921);
    box('#727875',u,2.359,-18.029,.656,.253,.727);
   }
   if(i%2||kitchen){
    const u=x+.474;
    box('#d0cbbd',u,3.796,-17.976,1.041,.647,.459);
    box('#5c6263',u+.146,3.786,-18.223,.536,.508,.063);
    for(let j=-3;j<=3;j++)box('#bcb9ad',u+.146,3.784+j*.069,-18.269,.546,.028,.023);
    for(const k of [-1,1])box(iron,u+k*.377,3.434,-17.974,.079,.067,.544);
   }
  }
 }
 for(const x of [-19.871,-7.774,11.587,27.558,38.087])bins(x,-19.314);
 for(const x of [-15.897,.425,7.912,19.018,34.737]){
  mark('crates',x,-18.672,1.369,.991);
  for(let j=0;j<2;j++)for(let i=0;i<2+j;i++){
   const u=x-.333+j*.669,y=.348+i*.387;
   box(j?'#557e68':'#9e5944',u,y,-18.66,.617,.356,.841);
   for(let k=-2;k<=2;k++)box('#3d4743',u+k*.092,y,-19.088,.045,.19,.018);
  }
 }
 // A small hand truck with taped packages by the art shop.
 const trolley=-11.591;
 mark('trolley',trolley,-19.206,1.917,1.139);
 for(const k of [-1,1]){
  for(const i of [-1,1])part('stem',iron,trolley+k*.654,.311,-19.206+i*.434,.298,.129,.299,Math.PI/2);
  post('#4d8285',trolley+.797,1.019,-19.206+k*.435,.072,1.092);
 }
 box('#366968',trolley,.482,-19.206,1.904,.12,1.091);
 box('#366968',trolley+.797,1.521,-19.206,.082,.092,.977);
 for(const k of [-1,1])for(let j=0;j<(k<0?1:2);j++){
  const x=trolley-.039+k*.392,y=.798+j*.523;
  box(j?'#b28958':'#bd9463',x,y,-19.21,.757,.507,.883);
  box('#d3b78a',x,y,-19.21,.096,.521,.894);
  box('#e7dec1',x-.209,y+.048,-19.664,.18,.116,.013);
 }
 // Preserve all five existing stems. Brick paths leave two lines of sight
 // into the grove and a paved route to both apartment doors.
 brick(-10.383,-35.259,22.733,17.502,.159,-.18);
 for(const [x,z] of [[-10.61,-35.27],[-16.42,-42.43],[-18.57,-30.62],[-2.65,-39.92],[-4.79,-28.11]]){
  mark('tree-ring',x,z,2.543,2.534);
  post('#a9947c',x,.301,z,2.488,.296);
  post('#776047',x,.455,z,2.254,.084);
  for(let j=0;j<9;j++){
   const a=j*Math.PI*2/9;
   part('foliage',j%2?'#7d8f4a':'#5d7a46',x+.761*Math.sin(a),.618,z+.761*Math.cos(a),.613,.49,.608);
  }
 }
 for(const z of [-37.124,-33.423])bench(-10.61,z,z< -35?-1:1);
 for(const [x,z] of [[-19.206,-39.638],[-4.691,-31.261],[1.718,-39.166],[2.447,-25.779]])lamp(x,z);
 for(const x of [-19.846,-11.821,-3.187])bed(x,-25.771,5.099,1.551,1,true);
 bins(-21.273,-35.104);bins(1.268,-32.288);
 mark('rose-trellis',-13.682,-28.309,4.597,1.066);
 for(let j=0;j<8;j++){
  const x=-15.602+j*.544;
  box(wood,x,1.32,-28.361,.071,2.343,.068);
  for(let k=0;k<3;k++){
   const y=.719+k*.697;
   const t=j*1.65+k*.799;
   part('foliage',k%2?'#527338':'#697f48',x,y+.108*Math.cos(t),-28.316,.654,.838,.593,.22*Math.sin(t),0,.55*Math.cos(t));
   for(const side of [-1,1])for(let i=-1;i<=1;i++)
    part('globe',i?'#be5c61':'#e39a85',x+i*.168,y+.138*i+.12*Math.cos(t),-28.316+side*.264,.128,.165,.129);
  }
 }
 for(let j=0;j<4;j++)box(wood,-13.688,.556+j*.621,-28.425,4.397,.076,.077);
 // Garden with low stone borders, cabbage leaves, climbing vines and a
 // narrow irrigation channel. The paths between the beds remain walkable.
 pad('#918362',16.951,-31.726,18.311,12.528,.158);
 for(let j=0;j<3;j++)for(let i=0;i<2;i++){
  const x=10.947+j*5.946,z=-34.721+i*5.866;
  mark('vegetable-bed',x,z,4.164,4.129);
  box('#71523a',x,.247,z,4.104,.182,4.071);
  for(const k of [-1,1])for(let j=-2;j<=2;j++){
   box('#9e8975',x+k*2.002,.307,z+j*.823,.12,.286,.81);
   box('#aa8e73',x+j*.794,.307,z+k*1.994,.785,.286,.124);
  }
  if(i===j){
   for(let k=-2;k<=2;k++)for(let m=-2;m<=2;m++){
    const u=x+k*.708,v=z+m*.694;
    part('foliage','#b8bf7c',u,.523,v,.357,.477,.347);
    for(let n=0;n<4;n++){
     const a=n*Math.PI/2;
     part('foliage',n%2?'#658845':'#849d57',u+.134*Math.cos(a),.476,v+.134*Math.sin(a),.398,.187,.319,-a,0,.583);
    }
   }
  }else{
   for(const side of [-1,1]){
    const u=x+side*.953;
    for(let k=-2;k<=2;k++){
     const v=z+.715*k;
     for(const a of [-1,1])box(wood,u+a*.304,1.32,v,.048,2.119,.053,0,0,a*.334);
     // The stem climbs the outer cane. Alternating leaves expose the
     // fruit and keep the trellis visible between the plants.
     const seed=k*1.199+u*.543+i*.747;
     for(let n=0;n<6;n++){
      const a=seed+n*2.12,y=.569+n*.283+.079*Math.sin(a),b=u+(.573-.091*n)*side;
      part('foliage',['#6f9341','#497632','#829e42','#527f34'][(n+k+4)%4],
       b+.084*Math.cos(a),y,v+.164*Math.sin(a),.471,.182,.442,a,.441*Math.cos(a),.624*Math.sin(a));
      if(n===2||n===4){
       const dir=n===2?side:-side,fruit=b+.194*dir;
       box('#658345',fruit,y-.058,v,.024,.163,.022);
       if(j===2){
        part('globe',k%2?'#c84e2a':'#d97133',fruit,y-.17,v,.195,.181,.194);
        part('globe','#d8963e',fruit+.041,y-.126,v-.163,.134,.123,.136);
       }else{
        part('globe',k%2?'#659430':'#89a33d',fruit,y-.218,v,.112,.417,.125,0,.115*Math.sin(a),.159*Math.cos(a));
       }
      }
     }
    }
    box('#867044',u,2.281,z,.079,.089,3.865);
   }
  }
 }
 for(const u of [13.92,19.85]){
  band('#655a4d',u,-31.68,.208,11.754,.165);
  for(const k of [-1,1])band('#b3997d',u+k*.119,-31.68,.071,11.764,.184);
 }
 for(const x of [11.201,23.255]){bench(x,-25.603);lamp(x+1.728,-25.611);}
 // Existing apartment blocks have a different axis to the shop row.
 // Small inset meters, balcony rails, drainpipes and entry frames use
 // that same axis and leave the original doors in place.
 for(const [cx,cz,levels] of [[-6.31,-58.88,3],[17.3,-54.58,5]]){
  const c=Math.cos(.18),s=Math.sin(.18);
  const b=(color,x,y,z,w,h,d)=>box(color,cx+c*x-s*z,y,cz+s*x+c*z,w,h,d,-.18);
  b('#b5aa9c',0,.154,5.764,19.971,.097,8.369);
  for(const k of [-1,1]){
   b(iron,k*.903,1.357,1.811,.106,2.527,.226);
   b('#738889',k*.424,1.843,1.741,.743,.997,.061);
   b('#bba777',k*.087,1.235,1.832,.053,.525,.081);
   b('#837b71',k*8.241,levels*1.55,1.747,.113,levels*3.1,.117);
   for(let i=0;i<levels;i++){
    b(iron,k*8.246,i*3.1+.631,1.719,.168,.066,.313);
    for(const x of [1.7,4.2,6.7]){
     if(i>0&&(x!==4.2||i%2===0))continue;
     const u=k*x,y=i*3.1;
     for(let j=0;j<=6;j++)b('#c0beb4',u+(j-3)*.247,y+1.651,2.012,.028,1.376,.032);
     for(const side of [-1,1])b(trim,u,y+1.66+side*.635,1.843,1.659,.065,.393);
    }
   }
   const u=k*6.3;
   for(const side of [-1,1]){
    b(trim,u,.242,6+side*1.524,4.699,.409,.13);
    b(trim,u+side*2.292,.242,6,.138,.409,2.937);
   }
  }
  // Keep each small garden aligned under its existing tree. The upper
  // condensers use alternate bays, leaving the window faces exposed.
  for(const side of [-1,1]){
   const u=6.3*side;
   for(const k of [-1,1])for(let j=-2;j<=2;j++){
    const x=u+j*.74,z=6+k*.95;
    part('foliage',j%2?'#66844d':'#527343',cx+c*x-s*z,.621,cz+s*x+c*z,.91,.718,.854);
    if(j%2)part('globe','#c76a65',cx+c*x-s*z,.993,cz+s*x+c*z,.208,.155,.176);
   }
   for(let i=1;i<levels;i++){
    const x=side*((i+levels+(side>0?1:0))%2?6.7:1.7),y=i*3.1+.573;
    b('#c7c6b7',x,y,1.861,.953,.557,.391);
    b('#525956',x-.166,y,2.069,.472,.443,.034);
    for(let k=-3;k<=3;k++)b('#9e9f94',x-.166,y+.055*k,2.098,.468,.021,.027);
    for(const k of [-1,1])b(iron,x+.338*k,y-.324,1.822,.075,.067,.541);
   }
  }
  b('#c0b9ad',0,.216,2.164,2.134,.157,.866);
  b(iron,0,2.763,3.037,3.611,.124,.177);
  for(let i=-1;i<=1;i++)for(let j=0;j<4;j++){
   b('#76877c',-2.939+i*.268,.817+j*.212,1.779,.256,.197,.383);
   b('#454b49',-2.939+i*.268,.864+j*.212,1.978,.172,.028,.022);
  }
 }
 for(const [x,z] of [[31.71,-58.51],[38.424,-58.51],[31.745,-50.545],[38.347,-50.545]])bed(x,z,3.478,4.717,1);
 bench(34.998,-54.406);lamp(36.52,-54.432);
 // Parcel cabinets facing west, with one recessed touchscreen and keys.
 const a=35.457,b=-46.179;
 mark('locker',a,b,.987,5.859);
 // Split the case by column to keep the rotated collision boxes off the walkway.
 for(let j=-5;j<=5;j++)box('#53645e',a,1.287,b+j*.528,.784,2.281,.528);
 box('#436459',a-.029,2.467,b,1.132,.112,6.007);
 for(let j=-5;j<=5;j++)for(let i=0;i<6;i++){
  const z=b+j*.515,y=.396+i*.367;
  if(j===0&&i>1&&i<5)continue;
  box((i+j)%4?'#e0dbc6':'#d4964a',a-.426,y,z,.073,.349,.484);
  box('#73685d',a-.478,y,z+.16,.043,.047,.056);
 }
 box('#26383b',a-.427,1.535,b,.124,.828,.456);
 box('#90b8b4',a-.497,1.675,b,.019,.337,.333);
 for(let j=-1;j<=1;j++)for(let i=0;i<3;i++)box('#cccabd',a-.493,1.24+i*.067,b+j*.072,.023,.051,.051);
 bins(38.806,-46.461);lamp(31.492,-47.542);
 // Open-sided shelter for the residents' existing lane, with six bicycles.
 mark('cycle-shed',35.091,-33.131,7.659,3.071);
 for(const k of [-1,1]){
  for(const j of [-1,1])box(iron,35.091+k*3.661,1.42,-33.131+j*1.328,.088,2.584,.081);
  box('#516d6c',35.091,2.716,-33.131+k*1.351,7.652,.142,.098);
 }
 for(let j=-15;j<=15;j++)box(j%2?'#598592':'#68919b',35.091+j*.242,2.836,-33.131,.245,.081,3.06,0,.063);
 for(let j=0;j<6;j++){
  const x=32.379+j*1.066,z=-33.224+(j%2)*.308;
  const color=['#456875','#9b554a','#79937e','#535659','#ba9048','#adb0a7'][j];
  for(const k of [-1,1]){
   for(let n=0;n<12;n++){
    const a=n*Math.PI/6;
    box('#383b38',x,.503+.331*Math.cos(a),z+k*.559+.331*Math.sin(a),.048,.057,.183,0,a);
    if(n<6)box('#96958c',x,.503,z+k*.559,.017,.624,.012,0,-a);
   }
   box(color,x,.722,z+k*.374,.064,.604,.062,0,-k*.667);
  }
  box(color,x,.948,z,.055,.061,.846);
  post(iron,x,1.109,z-.446,.048,.639);box(iron,x,1.433,z-.453,.633,.041,.061);
  post(iron,x,1.072,z+.336,.066,.303);box('#443b33',x,1.214,z+.356,.185,.075,.277);
 }
 bed(34.754,-28.211,6.431,2.386,2);bench(34.731,-26.257);
 lamp(38.994,-28.27);bins(31.611,-25.79);
}
