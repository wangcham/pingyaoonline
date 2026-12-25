// Injected only by the offline Playwright checks. Cover the two camera
// routes, including the complete preload circle around both endpoints.
function residentialInventory(map){
  const cells=[],memo=new WeakMap(),roots=['县城空地补景','街角与住宅夜景'].map(n=>map.getObjectByName(n));
  const key=(x,z)=>Math.floor(x/24)*10000+Math.floor(z/24);
  for(let i=-145;i<200;i++)for(let j=-75;j<=70;j++){
    const p=landPatch(i,j);
    if(!p||!['yard','residential'].includes(p.kind))continue;
    cells.push({x:p.x,z:p.z,key:key(p.x,p.z),windows:12*(p.kind==='yard'?1:2+Math.floor(p.rand()*5))});
  }
  function inventory(){
    const totals=new Map();
    for(const root of roots)root.traverseVisible(mesh=>{
      if(!mesh.isInstancedMesh||mesh.userData.lantern)return;
      const brightness=mesh.material?.userData.windowBrightness;
      if(brightness===undefined)return;
      if(mesh.material.emissiveIntensity!==brightness)throw Error('night level changed in transit');
      if(!memo.has(mesh)){
        const count=new Map(),a=mesh.instanceMatrix.array;
        for(let i=0;i<mesh.count;i++){
          const k=key(a[i*16+12],a[i*16+14]);
          count.set(k,(count.get(k)??0)+1);
        }
        memo.set(mesh,count);
      }
      for(const [k,n] of memo.get(mesh))totals.set(k,(totals.get(k)??0)+n);
    });
    return totals;
  }
  return {cells,inventory};
}
