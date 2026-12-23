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
