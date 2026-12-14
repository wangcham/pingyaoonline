import * as T from 'three';
import {townJobs,shopSupplies} from './local-business.js';
import {westRoadSurfaceHeight} from './west-terrain.js';
import {mapData} from './map-data.js';

export function createSupplyDepot(scene,business,pavement){
  const [,x,z]=townJobs[5],root=new T.Group(),boxes=new T.Group();
  const [a,b]=mapData.lowerWestRoad.slice(1,3);
  root.rotation.y=Math.atan2(a[1]-b[1],b[0]-a[0]);
  root.position.set(x,westRoadSurfaceHeight(x,z-6),z-6);
  root.name='下西关街 · 补货架';boxes.name='中转点待取货箱';
  root.add(boxes);scene.add(root);root.visible=false;
  const cube=new T.BoxGeometry(),colors=new Map();
  function block(parent,color,x,y,z,w,h,d){
    if(!colors.has(color))colors.set(color,new T.MeshStandardMaterial({color}));
    const mesh=new T.Mesh(cube,colors.get(color));
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
  }
  for(const side of [-1,1]){
    block(root,0x314b48,side*.85,1.12,-.32,.08,2.24,.08);
    for(const dz of [-.24,.24])block(root,0x314b48,side*.73,.19,dz,.08,.38,.08);
  }
  block(root,0x95734b,0,.4,0,1.76,.1,.72);
  block(root,0x205955,0,2.27,0,2,.09,1.04).rotation.x=.1;
  block(root,0x205955,0,2.17,.51,2,.16,.04);
  const straps=[];
  for(const side of [-1,1])for(const level of [0,1]){
    const u=side*.36,y=.65+level*.41;
    block(boxes,0xc29362,u,y,0,.65,.4,.49);
    for(const dx of [-.21,.21])straps.push(block(boxes,0x81382e,u+dx,y,0,.04,.407,.5));
    block(boxes,0xf4ebcf,u,y,.25,.26,.13,.01);
    for(let j=0;j<6;j++)block(boxes,0x45433a,u-.075+j*.03,y,.258,j%2?.01:.019,.082,.006);
  }
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=216;
  const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const panel=new T.Mesh(new T.PlaneGeometry(1.83,.515),new T.MeshBasicMaterial({map,toneMapped:false}));
  panel.position.set(0,1.75,-.25);root.add(panel);
  let last;
  return (eye,entered)=>{
    const visible=entered&&root.position.distanceTo(eye)<100;
    const shop=business.state.fault,loaded=business.job==='supply';
    const ready=shop!==null&&!loaded;
    if(root.visible!==visible||(visible&&boxes.visible!==ready))pavement?.invalidate();
    root.visible=visible;boxes.visible=ready;
    if(!visible)return;
    const status=loaded?'已装车 · 请送往'+townJobs[shop][0]:ready?'待取 · '+shopSupplies[shop]:'供货正常';
    if(last===status)return;
    last=status;
    straps[0].material.color.setHex(shop===4?0x295978:0x81382e);
    ctx.fillStyle='#174843';ctx.fillRect(0,0,768,216);ctx.textAlign='center';
    ctx.fillStyle='#fff4d9';ctx.font='bold 78px sans-serif';ctx.fillText('物资中转点',384,89);
    ctx.fillStyle=ready?'#ffcf79':'#c2e5d7';ctx.font='bold 47px sans-serif';
    ctx.fillText(status,384,171,730);map.needsUpdate=true;
  };
}
