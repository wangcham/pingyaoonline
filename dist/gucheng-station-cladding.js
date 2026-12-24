import * as T from 'three';

// Facade-only surfaces use metres for stone joints and metal seams. Glazing
// uses the complete pane so that its sill and top reflect different light.
export function createStationCladding(root,world){
 const surfaces=new Map();
 function panel(kind,u,y,v,w,h){
  if(!surfaces.has(kind))surfaces.set(kind,{position:[],uv:[]});
  const b=surfaces.get(kind),p=(dx,dy)=>{const [x,z]=world(u+dx,v);return [x,y+dy,z];};
  const scale=kind==='limestone'?[3.8,2.2]:[5.1,2.8];
  for(const [i,j] of [[1,-1],[-1,-1],[-1,1],[1,-1],[-1,1],[1,1]]){
   b.position.push(...p(i*w/2,j*h/2));
   b.uv.push(...(kind==='glazing'?[(1-i)/2,(1+j)/2]:[(u+i*w/2)/scale[0],(y+j*h/2)/scale[1]]));
  }
 }
 function finish(){
  const materials=[];
  for(const [kind,b] of surfaces){
   const c=document.createElement('canvas');c.width=384;c.height=256;
   const g=c.getContext('2d');
   const rect=(colour,x,y,w,h)=>{g.fillStyle=colour;g.fillRect(x,y,w,h);};
   if(kind==='limestone'){
    // Four courses, staggered joints, warm pale blocks with low contrast.
    const tones=['#d5c5a9','#d8c9ae','#d6c7ac','#d9caae','#d4c4a7'];
    rect('#b8a98e',0,0,384,256);
    for(let row=0;row<4;row++)for(let col=-1;col<3;col++){
     const x=col*192+(row%2)*96;
     rect(tones[(row*3+col+7)%5],x+1,row*64+1,190.9,62.8);
     rect('rgba(253,239,211,.13)',x+1,row*64+1,190,1);
    }
   }else if(kind==='metal'){
    rect('#866e61',0,0,384,256);
    for(let row=0;row<4;row++){
     rect('#776052',0,row*64,384,1.6);
     rect('#9a8272',0,row*64+2,384,.8);
     rect('#796255',(row%2)*192,row*64,1.3,64);
    }
   }else{
    for(let y=0;y<256;y++){
     const t=y/255,r=Math.round(110-43*t),b=Math.round(145-48*t);
     rect('rgb('+r+','+(r+13)+','+b+')',0,y,384,1);
    }
    for(const [x,w] of [[19,2],[79,18],[228,2],[268,28],[345,4]])
     rect('rgba(205,218,228,.09)',x,0,w,256);
    rect('rgba(44,52,55,.36)',0,227,384,21);
    rect('rgba(200,204,203,.32)',0,249,384,5);
   }
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
   map.anisotropy=4;
   if(kind!=='glazing')map.wrapS=map.wrapT=T.RepeatWrapping;
   const m=new T.MeshStandardMaterial({map,roughness:kind==='glazing'?.28:.86,
    metalness:kind==='glazing'?.07:0,emissive:'#f6eee3',emissiveMap:map,emissiveIntensity:.09});
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(b.position,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));geo.computeVertexNormals();
   const mesh=new T.Mesh(geo,m);mesh.name='车站饰面 · '+({limestone:'米黄石板',metal:'棕色分缝面板',glazing:'玻璃反光'}[kind]);
   mesh.receiveShadow=kind!=='glazing';root.add(mesh);materials.push([m,kind]);
  }
  return {setNight(night){for(const [m,k] of materials)m.emissiveIntensity=night?(k==='glazing'?.94:k==='limestone'?.32:.11):.09;}};
 }
 return {panel,finish};
}
