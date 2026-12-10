import * as T from 'three';

// Vertices digitised in the registered 620 x 1260 image, 0.5 metre/pixel.
// Plot colours describe broad differences in soil and cover, without naming
// crops. Several strips continue out of the imagery at the west or east edge.
const uv=([x,y])=>[(x-310)/2,(y-230)/2];
const parcels=[];
function plot(id,pixels,grain,angle){
 parcels.push({id,ring:pixels.map(uv),grain,angle});
}
plot('W01',[[0,12],[111,12],[99,56],[85,95],[61,148],[25,182],[0,167]],'tilled',1.65);
plot('W02',[[115,111],[156,132],[141,199],[133,238],[87,229],[75,210]],'sparse',1.83);
plot('W03',[[90,241],[138,247],[154,260],[207,281],[205,402],[162,394],[99,368],[55,356]],'cover',1.81);
plot('W04',[[0,371],[51,359],[94,371],[51,455],[28,499],[0,483]],'tilled',2.07);
plot('W05',[[98,372],[151,390],[119,457],[93,507],[60,527],[34,501]],'mixed',2.06);
plot('W06',[[154,393],[209,415],[208,473],[181,491],[151,506],[118,522],[85,529]],'sparse',2.04);
// West of the access fork the oblique ribbons persist in both seasons.
const ribbons=[
 [[51,552],[115,546],[155,534],[208,500],[208,568],[155,560],[104,553]],
 [[50,557],[105,557],[155,565],[209,573],[210,645],[29,619]],
 [[29,624],[209,650],[212,694],[16,665]],
 [[15,670],[212,700],[212,741],[7,709]],
 [[7,716],[212,747],[212,780],[2,749]],
 [[1,755],[212,787],[212,815],[0,783]],
 [[0,790],[212,824],[212,854],[0,821]],
 [[0,828],[212,863],[212,902],[0,868]],
 [[0,876],[212,910],[213,950],[0,915]],
 [[0,922],[214,958],[215,1004],[0,963]]
];
for(const [i,ring] of ribbons.entries())plot('W'+String(7+i).padStart(2,'0'),ring,['tilled','mixed','tilled','cover','sparse','tilled','mixed','sparse','cover','mixed'][i],.12+.015*(i%3));
plot('E01',[[605,299],[619,298],[619,498],[547,487],[556,451],[571,407],[588,348]],'cover',1.79);
plot('E02',[[599,545],[619,546],[619,706],[583,741],[555,735],[572,663]],'tilled',1.79);
plot('E03',[[431,975],[518,930],[593,892],[619,889],[619,1013],[563,1050],[514,1042],[465,1047],[427,1061]],'sparse',1.98);
export const wenjingFieldParcels=parcels;

// The east route enters a bare open headland. Its northern branch skirts
// the small visible roof and yard, whose use cannot be identified.
const paths=[
 ['west-entry',3.10,[[245.5,479],[225,479],[211,485],[191,495],[167,509],[143,523],[119,533],[87,537],[60,540],[45,547]]],
 ['west-north-fork',2.45,[[45,547],[34,536],[20,529],[0,513]]],
 ['west-south-fork',2.75,[[45,547],[39,562],[31,589],[23,619],[14,652],[7,682],[0,704]]],
 ['east-entry',3.45,[[372.1,387.8],[389,390],[404,393],[423,395],[445,399],[464,402],[483,402],[501,396]]],
 ['east-inner-track',1.85,[[404,393],[406,370],[408,337],[412,310],[414,285],[416,257],[422,232],[428,206],[428,175],[433,154]]]
];
export const wenjingFieldTracks=paths.map(([id,width,p])=>({id,width,line:p.map(uv)}));
const eastHeadland=[[402,381],[418,382],[428,389],[447,385],[463,378],[488,380],[514,374],[527,384],[525,398],[511,414],[490,417],[460,411],[432,407],[404,405]].map(uv);
// Mixed rough ground along the west ends of the strips. The two series are
// divided at the farm entrance. Its outer edge follows the same shallow
// angle as the photographed track, leaving the mouth a little wider.
// Each record gives the west and east endpoints of one section, in pixels.
const westShoulders=[
 [[207,16,239,16],[208,94,239,94],[209,170,240,170],[209,229,240,229],[208,280,240,280],
  [208,355,241,355],[210,415,241,415],[211,447,241,447],[211,480,241,473]],
 [[212,490,241,485],[212,525,241,525],[212,568,241,568],[213,619,241,619],
  [214,685,242,685],[214,746,242,746],[214,821,242,821],[215,903,243,903],[216,958,243,958],[216,1007,243,1007]]
];
// These traces are actual boundaries inside the image. Crop edges are never
// drawn as artificial banks. The field strip stops before the roadside grove.
const bunds=[
 [[0,369],[55,356],[97,370],[151,390],[210,414]],
 [[50,557],[102,554],[156,562],[210,571]],[[28,622],[106,632],[209,648]],
 [[15,667],[107,682],[211,697]],[[7,713],[121,730],[212,744]],
 [[0,752],[116,768],[212,784]],[[0,786],[111,804],[212,820]],
 [[0,825],[101,840],[212,859]],[[0,873],[106,889],[212,906]],
 [[0,919],[116,938],[214,954]],[[0,967],[107,984],[215,1007]],
 [[607,292],[589,351],[570,407],[555,459],[545,487]],
 [[598,540],[580,623],[555,719],[552,740]],[[417,981],[473,950],[535,920],[593,889],[619,881]]
].map(r=>r.map(uv));

function fabric(kind){
 const n=128,data=new Uint8Array(n*n*4);let state=13131;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  const grit=state/4294967296;
  const x=i*Math.PI*2/n,y=j*Math.PI*2/n;
  const mottling=2.3*Math.sin(2*x+y+Math.sin(2*y)) + 2*Math.cos(x-3*y+.8*Math.sin(3*x));
  const line=kind==='soil'?(4.7+.8*mottling)*Math.cos(8*y+.33*Math.sin(2*x)) + 1.6*Math.cos(32*y):0;
  const tone=225+line+mottling*(kind==='track'?.65:1.5)+(grit-.5)*(kind==='track'?23:17);
  const t=Math.round(tone),k=4*(i+n*j);
  data[k]=t;data[k+1]=t;data[k+2]=t-2;data[k+3]=255;
 }
 const tex=new T.DataTexture(data,n,n,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.anisotropy=4;tex.needsUpdate=true;return tex;
}
const fieldTints={tilled:'#a49b70',sparse:'#9c9c75',cover:'#7f8f65',mixed:'#899169'};
export function addWenjingFields(scene,frontPoint){
 const root=new T.Group();root.name='文景大道 · 两侧影像判读田块与进田路';scene.add(root);
 const layers=new Map(),shade=new T.Color();
 function triangle(kind,points,colour,angle=0){
  if(!layers.has(kind))layers.set(kind,{pos:[],uv:[],col:[]});
  const batch=layers.get(kind),c=Math.cos(angle),s=Math.sin(angle);
  let [a,b,d]=points;
  if((b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])>0)[b,d]=[d,b];
  for(const [u,v,y,vertexColour] of [a,b,d]){
   shade.set(vertexColour??colour);
   const [x,z]=frontPoint(u,v);batch.pos.push(x,y,z);batch.uv.push((u*c+v*s)/5.8,(-u*s+v*c)/5.8);
   batch.col.push(shade.r,shade.g,shade.b);
  }
 }
 function face(kind,ring,y,colour,angle=0){
  const pts=ring.map(q=>new T.Vector2(...q)),tris=T.ShapeUtils.triangulateShape(pts,[]);
  for(const tri of tris)triangle(kind,tri.map(i=>[...ring[i],y]),colour,angle);
 }
 function strip(line,sections,colours,kind){
  // The centre and both wheel ruts follow the same mitred corners; no gap
  // or rectangular turn patches survive at the western fork.
  const stations=line.map(([u,v],i)=>{
   const normal=(a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);return [-dz/l,dx/l];};
   const a=normal(line[Math.max(0,i-1)],line[i===0?1:i]),b=normal(line[i===line.length-1?i-1:i],line[Math.min(i+1,line.length-1)]);
   const div=Math.max(.45,1+a[0]*b[0]+a[1]*b[1]);
   return sections.map(([t,y])=>[u+t*(a[0]+b[0])/div,v+t*(a[1]+b[1])/div,y]);
  });
  for(let i=1;i<stations.length;i++)for(let k=1;k<sections.length;k++){
   const a=stations[i-1][k-1],b=stations[i-1][k],c=stations[i][k],d=stations[i][k-1];
   triangle(kind,[a,b,c],colours[k-1]);triangle(kind,[a,c,d],colours[k-1]);
  }
 }
 for(const {ring,grain,angle} of parcels)face('soil',ring,.078,fieldTints[grain],angle);
 for(const sections of westShoulders){
  const posts=sections.map(([x0,y0,x1,y1],i)=>{
   return [0,.18,.48,.72,.94,1].map((fraction,j)=>{
    const t=fraction+(j>0&&j<5?.035*Math.sin(i*3.27+j):0);
    const [u,v]=uv([x0+(x1-x0)*t,y0+(y1-y0)*t]);
    const shades=[['#a39e79','#999775'],['#8c896a','#9c9675'],['#939677','#989678'],
     ['#8b916f','#979677'],['#8c8d6d','#868769'],['#88866d','#928c70']];
    return [u,v,.063+Math.sin(t*Math.PI)*(.039+.018*Math.sin(i+j)),shades[j][(i+j)%2]];
   });
  });
  for(let i=1;i<posts.length;i++)for(let j=1;j<posts[i].length;j++){
   const a=posts[i-1][j-1],b=posts[i-1][j],c=posts[i][j],d=posts[i][j-1];
   triangle('bank',[a,b,c]);triangle('bank',[a,c,d]);
  }
 }
 face('track',eastHeadland,.087,'#b9ae92');
 for(const line of bunds)strip(line,[[-.32,.08],[-.09,.148],[.09,.148],[.32,.08]],['#8f8a65','#9e9b76','#83865f'],'bank');
 for(const {line,width} of wenjingFieldTracks){
  const half=width/2;
  strip(line,[[-half,.105],[-half*.71,.128],[-half*.36,.127],[0,.15],[half*.36,.127],[half*.71,.128],[half,.105]],
   ['#a89f84','#b8aa8e','#afa489','#afa489','#b8aa8e','#a89f84'],'track');
 }
 const names={soil:'有影像边界的耕地',bank:'地块之间的矮田埂及西侧草土地头',track:'五段进田路和东侧地头'};
 for(const [kind,q] of layers){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(q.pos,3));g.setAttribute('color',new T.Float32BufferAttribute(q.col,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(q.uv,2));g.computeVertexNormals();g.computeBoundingSphere();
  const map=fabric(kind),m=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.009,vertexColors:true,roughness:.97});
  m.userData.weatherPermeable=true;const mesh=new T.Mesh(g,m);mesh.receiveShadow=true;mesh.name=names[kind];root.add(mesh);
 }
 root.userData.fieldReport={parcels:parcels.length,bunds:bunds.length,westShoulders:westShoulders.length,tracks:wenjingFieldTracks.length,
  headland:eastHeadland,parcelAreaM2:parcels.reduce((n,p)=>n+Math.abs(T.ShapeUtils.area(p.ring.map(q=>new T.Vector2(...q)))),0)};
 return root;
}
