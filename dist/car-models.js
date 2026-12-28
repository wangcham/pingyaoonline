import {createTourCart} from './tour-cart.js';
import * as T from 'three';
import {buildUtilityBody,utilitySedanSpec} from './utility-sedan.js';
import {buildUtilityCockpit} from './sedan-trim.js';
import {createSedanHeadlamps} from './car-surfaces.js';
import {addCarWheels} from './car-wheels.js';
import {createHelicopter} from './helicopter.js';
import {createElectricBicycle} from './electric-bicycle.js';

// Locally modelled silhouettes in metres. The origin is the centre of the
// footprint, with the road at y=0 and the front bumper facing negative Z.
export function createCarModel(id,traveller,parking,custom){
  if(id==='cart')return createTourCart(traveller);
  if(id==='helicopter')return createHelicopter();
  if(id==='ebike'||id==='bicycle')return createElectricBicycle({pedal:id==='bicycle',paint:parking?.color,number:parking?.number});
  if(id!=='sedan')throw new RangeError('Unknown vehicle '+id);
  const spec=custom?.spec??utilitySedanSpec;
  const {length,width,height,radius:r,paint}=spec;
  const l=length/2;
  const root=new T.Group(),windows=new T.Group(),cockpit=new T.Group(),wheel=new T.Group();
  root.name=id;
  root.add(windows,cockpit);cockpit.add(wheel);cockpit.visible=false;
  const standard=(roughness,metalness)=>new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness,metalness});
  const body=standard(.28,.27),detail=standard(.56,.14),glass=standard(.14,.24);
  body.userData.clearcoat=true;
  const {head,lowBeam,lampCover}=createSedanHeadlamps();
  const tail=new T.MeshStandardMaterial({color:0xff1225,emissive:0xff1225,vertexColors:true,side:T.DoubleSide});
  tail.name='尾部灯带';
  const display=new T.MeshBasicMaterial({vertexColors:true});
  // Batch the stationary panels, trim and lamps by draw material. Each rotating
  // wheel uses the same local geometry, with its own steering pivot.
  const batches=new Map();
  function add(g,color,material=detail,group=root){
    if(!batches.has(group))batches.set(group,new Map());
    const table=batches.get(group);
    if(!table.has(material))table.set(material,{positions:[],normals:[],colors:[],indices:[]});
    const {positions,normals,colors,indices}=table.get(material);
    const {position,normal}=g.attributes,base=positions.length/3,tint=new T.Color(color);
    for(let i=0;i<position.count;i++){
      positions.push(position.getX(i),position.getY(i),position.getZ(i));
      normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
      colors.push(tint.r,tint.g,tint.b);
    }
    for(let i=0;i<(g.index?.count??position.count);i++)indices.push(base+(g.index?g.index.getX(i):i));
    g.dispose();
  }
  function box(x,y,z,sx,sy,sz,col,mat,group,angle=0){
    add(new T.BoxGeometry(sx,sy,sz).rotateX(angle).translate(x,y,z),col,mat,group);
  }
  function oval(x,y,z,sx,sy,sz,col,mat,group){
    add(new T.SphereGeometry(1,16,10).scale(sx,sy,sz).translate(x,y,z),col,mat,group);
  }
  function line(points,radius,col,mat,group){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    add(new T.TubeGeometry(path,Math.max(2,points.length*2),radius,6,false),col,mat,group);
  }
  function surface(nx,ny,point,col,mat,group){
    const coords=[],indices=[];
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      coords.push(...point(i/nx,j/ny));
      const k=j*(nx+1)+i;
      if(i&&j)indices.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    g.setIndex(indices);g.computeVertexNormals();add(g,col,mat,group);
  }
  const series=(n,point)=>Array.from({length:n+1},(_,i)=>point(i/n));
  const wheels=[];
  const eye=new T.Vector3(-width*.207,height-.239,.065);
  const parts={root,windows,body,glass,detail,head,lowBeam,lampCover,tail,paint,box,oval,line,surface,series};
  const cabin={cockpit,wheel,eye,box,oval,line,surface,detail,display,series};
  (custom?.build??buildUtilityBody)(spec,parts);
  const updateCluster=custom?.build?null:buildUtilityCockpit(spec,cabin);
  const tire=addCarWheels({T,add,detail,root,wheels,spec});
  for(const [group,table] of batches)for(const [material,{positions,normals,colors,indices}] of table){
    const geometry=new T.BufferGeometry();
    for(const [key,values] of [['position',positions],['normal',normals],['color',colors]]){
      geometry.setAttribute(key,new T.Float32BufferAttribute(values,3));
    }
    geometry.setIndex(indices);
    const mesh=new T.Mesh(geometry,material);
    mesh.userData.carPanel=group===root||group===windows;
    mesh.receiveShadow=true;group.add(mesh);
  }
  for(const unit of wheels){
    unit.tire=tire.clone();
    unit.tire.userData.axle=unit.front?'front':'rear';
    unit.pivot.add(unit.tire);
  }
  const shadowGeometry=new T.PlaneGeometry(2.46,length+.55,32,52).rotateX(-Math.PI/2);
  const shadowVertices=shadowGeometry.attributes.position,opacity=[];
  const frontAxle=spec.frontAxle,rearAxle=frontAxle+spec.wheelbase;
  for(let i=0;i<shadowVertices.count;i++){
    const x=Math.abs(shadowVertices.getX(i)),z=shadowVertices.getZ(i);
    const u=x/1.23,v=z/(l+.275);
    const belly=.38*Math.max(0,1-u**4-v**6)**1.6;
    const wheelDistance=Math.min(Math.abs(z-frontAxle),Math.abs(z-rearAxle));
    const contact=.64*Math.exp(-(((x-spec.halfTrack)/.134)**2+(wheelDistance/.223)**2));
    opacity.push(0,0,0,1-(1-belly)*(1-contact));
  }
  shadowGeometry.setAttribute('color',new T.Float32BufferAttribute(opacity,4));
  const shadow=new T.Mesh(shadowGeometry,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));
  shadow.position.y=.014;root.add(shadow);
  function update(speed,steer,braking,dt,night){
    for(const unit of wheels){
      if(unit.front)unit.pivot.rotation.y=steer;
      unit.tire.rotation.x-=speed*dt/r;
    }
    wheel.rotation.z=steer*2.2;
    if(cockpit.visible&&updateCluster)updateCluster(speed);
    head.emissiveIntensity=root.userData.wrecked?0:night?1.6:3.2;
    lowBeam.emissiveIntensity=root.userData.wrecked?0:night?6.0:0;
    tail.emissiveIntensity=root.userData.wrecked?0:braking?3.8:night?1.53:.31;
  }
  update(0,0,false,0,false);
  return {root,eye,halfWidth:width/2,halfLength:l,screenPoint:parts.screenPoint,update,setCockpit(enabled){
    windows.visible=!enabled;cockpit.visible=enabled;
  }};
}
