import * as T from 'three';

// A clump of narrow tapering blades. Grounded tips and darker bases keep
// the silhouette readable at street height without transparent billboards.
export function meadowGeometry(){
 const vertices=[],colors=[];
 for(let i=0;i<22;i++){
  const a=i*2.39996,rx=Math.cos(a),rz=Math.sin(a),r=.32*Math.sqrt(i/22);
  const h=.96-r*1.7+.12*Math.sin(i*15),x=r*rx,z=r*rz,w=.026+.013*(i%3);
  vertices.push(x-rz*w,0,z+rx*w,x+rz*w,0,z-rx*w,x+rx*.21,h,z+rz*.21);
  colors.push(.41,.52,.38,.55,.62,.41,1,.96,.68);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.computeVertexNormals();
 return geo;
}

export function plantMeadow(root,clumps){
 if(!clumps.length)return;
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 material.userData.weatherPermeable=true;
 const mesh=new T.InstancedMesh(meadowGeometry(),material,clumps.length);
 const matrix=new T.Matrix4(),color=new T.Color(),size=new T.Vector3();
 clumps.forEach(([x,y,z,w,h,angle],i)=>{
  mesh.setMatrixAt(i,matrix.makeRotationY(angle).scale(size.set(w,h,w)).setPosition(x,y,z));
  mesh.setColorAt(i,color.set(['#85b449','#68983d','#9db753','#608f41','#82ac58'][i%5]));
 });
 mesh.name='野草丛';mesh.userData.meadowClumps=true;mesh.receiveShadow=true;
 mesh.computeBoundingSphere();root.add(mesh);
}

export function landRandom(i,j){
 let seed=Math.imul(i,73856093)^Math.imul(j,19349663);
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

// Keep both renderers on the original seeded ground pattern without
// loading the county-wide occupancy mask in a streamed neighbourhood.
export function meadowTexture(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const pen=canvas.getContext('2d'),rand=landRandom(6,39);
 pen.fillStyle='#568345';pen.fillRect(0,0,1024,1024);
 for(let y=0;y<1024;y+=128){
  for(let x=0;x<1024;){
   const w=Math.min(1024-x,64*(1+Math.floor(rand()*4)));
   pen.fillStyle=['#548548','#689553','#5b914e','#74a45d','#578549','#6e9c55'][Math.floor(rand()*6)];
   pen.fillRect(x+1,y+1,w-2,126);
   pen.fillStyle='#34482a22';
   if(rand()<.55)for(let u=4;u<w;u+=4)pen.fillRect(x+u,y+2,1,124);
   else for(let v=4;v<128;v+=4)pen.fillRect(x+2,y+v,w-4,1);
   x+=w;
  }
 }
 for(let n=0;n<66000;n++){
  pen.fillStyle=n%2?'#18371728':'#f6f4c722';
  pen.fillRect(rand()*1024,rand()*1024,1+rand()*3,1+rand()*2);
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
 return map;
}
