import * as T from 'three';
import {mapData} from './map-data.js';
import {createArchitecture} from './landmarks/architecture.js';
import {landmarkRecords,heritageWorld} from './landmarks/data.js';
import {createPavingMaterial} from './paving.js';

// OSM way 1420388667 is a raised building. Its four vertices survive in
// the city snapshot, where its name is written 灌风楼 and its height is inferred.
export const guanfengBuilding=mapData.buildings.find(([name,,ring])=>
  ['灌风楼','观风楼','听雨楼'].includes(name)&&ring.some(([x,z])=>Math.hypot(x+412,z-373)<8));
const guanfengRing=guanfengBuilding[2];
export const guanfengCenter=guanfengRing.reduce((p,[x,z])=>[p[0]+x/4,p[1]+z/4],[0,0]);
const guanfengEast=[guanfengRing[1][0]-guanfengRing[0][0]+guanfengRing[2][0]-guanfengRing[3][0],
  guanfengRing[1][1]-guanfengRing[0][1]+guanfengRing[2][1]-guanfengRing[3][1]];
const guanfengYaw=Math.atan2(guanfengEast[0],guanfengEast[1]);
const guanfengCos=Math.cos(guanfengYaw),guanfengSin=Math.sin(guanfengYaw);
const guanfengLength=Math.hypot(...guanfengEast)/2;
const guanfengWidth=(Math.hypot(guanfengRing[2][0]-guanfengRing[1][0],guanfengRing[2][1]-guanfengRing[1][1])+
  Math.hypot(guanfengRing[3][0]-guanfengRing[0][0],guanfengRing[3][1]-guanfengRing[0][1]))/2;
const guanfengSpring=1.89,guanfengRadius=1.36,guanfengDeck=5.18;

export function guanfengWorld(u,v){
  return [guanfengCenter[0]+u*guanfengCos+v*guanfengSin,guanfengCenter[1]-u*guanfengSin+v*guanfengCos];
}
export function guanfengMasonryBlocks(x,y,z){
  const dx=x-guanfengCenter[0],dz=z-guanfengCenter[1];
  if(Math.abs(dx)>6||Math.abs(dz)>6||y<0||y>guanfengDeck+.03)return false;
  const u=Math.abs(dx*guanfengCos-dz*guanfengSin),v=Math.abs(dx*guanfengSin+dz*guanfengCos);
  if(u>guanfengWidth/2||v>guanfengLength/2)return false;
  return u>=guanfengRadius||y>=guanfengSpring+Math.sqrt(guanfengRadius**2-u*u);
}

function guanfengBrick(){
  const width=256,height=128,data=new Uint8Array(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const row=y>>4,col=Math.floor((x+32*(row%2))/64)%4;
    const joint=(x+32*(row%2))%64<2||y%16<2;
    const shade=joint?14:((row*7+col*13)%27)-13;
    const grain=((x*29+y*113+x*y*17)%13)-6,off=4*(y*width+x);
    for(let c=0;c<3;c++)data[off+c]=[132,124,111][c]+shade+grain;
    data[off+3]=255;
  }
  const tex=new T.DataTexture(data,width,height);tex.colorSpace=T.SRGBColorSpace;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(1.28,1.43);
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
  return new T.MeshStandardMaterial({map:tex,bumpMap:tex,bumpScale:.018,roughness:.96,side:T.DoubleSide});
}

function guanfengInscription(text){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=160;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#302821';ctx.fillRect(0,0,512,160);
  ctx.strokeStyle='#564431';ctx.lineWidth=5;ctx.strokeRect(5,5,502,150);
  ctx.font='bold 123px "KaiTi","SimSun",serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#c49b58';[...text].reverse().forEach((char,i)=>ctx.fillText(char,100+i*156,85,143));
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return new T.MeshStandardMaterial({map:tex,roughness:.91});
}

function addYamenStreetApron(scene){
  const site=landmarkRecords.find(r=>r.id==='yamen'),line=mapData.roads.find(r=>r[2]==='衙门街');
  const cs=Math.cos(site.rotation),sn=Math.sin(site.rotation);
  const refs=line[3].map(([x,z])=>{x-=site.position[0];z-=site.position[1];return [x*cs-z*sn,x*sn+z*cs];}).sort((a,b)=>a[0]-b[0]);
  // The April 2018 view looks along a continuous flagstone apron between the
  // county frontage and the street. Bound the strip at the west wall and the
  // nearer wall of the separate street tower.
  const us=[-19,26.8,...refs.map(p=>p[0]).filter(u=>u>-19&&u<26.8)].sort((a,b)=>a-b);
  const positions=[],uvs=[];
  function edge(u){
    const end=refs.findIndex(p=>p[0]>=u),[a,b]=[refs[end-1],refs[end]];
    const slope=(b[1]-a[1])/(b[0]-a[0]);
    return a[1]+slope*(u-a[0])-(line[1]/2-.025)*Math.hypot(1,slope);
  }
  function vertex(u,v,y){positions.push(...heritageWorld(site,u,y,v));uvs.push(u/3,v/3);}
  for(let i=1;i<us.length;i++){
    const u=us[i-1],w=us[i],v=edge(u),z=edge(w);
    for(const p of [[u,99.8,.214],[u,v,.196],[w,z,.196],[u,99.8,.214],[w,z,.196],[w,99.8,.214]])vertex(...p);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.computeVertexNormals();
  const mat=createPavingMaterial();mat.color.set('#cccac4');const mesh=new T.Mesh(geo,mat);
  mesh.name='衙门街 · 县衙门前连续石板地';mesh.receiveShadow=true;scene.add(mesh);
}

export function addGuanfengTower(scene){
  addYamenStreetApron(scene);
  const mat=color=>new T.MeshStandardMaterial({color,roughness:.94,side:T.DoubleSide});
  const materials={brick:guanfengBrick(),stone:mat('#928a79'),voussoir:mat('#857968'),wood:mat('#534239'),
    red:mat('#a06655'),tile:mat('#686863'),dark:mat('#443e36'),east:guanfengInscription('聽雨樓'),west:guanfengInscription('觀風樓')};
  const a=createArchitecture(materials,{enclosedGables:true}),hw=guanfengWidth/2,hd=guanfengLength/2;
  const radius=guanfengRadius,spring=guanfengSpring,deck=guanfengDeck;
  // An extruded inverted U leaves a continuous, shaded brick vault. The
  // keystones at both mouths follow that same intrados.
  const outline=new T.Shape();
  outline.moveTo(-hw,0);outline.lineTo(-radius,0);outline.lineTo(-radius,spring);
  outline.absarc(0,spring,radius,Math.PI,0,true);outline.lineTo(radius,0);outline.lineTo(hw,0);
  outline.lineTo(hw,deck);outline.lineTo(-hw,deck);outline.closePath();
  const vault=new T.ExtrudeGeometry(outline,{depth:2*hd,curveSegments:24,bevelEnabled:false});
  a.add(vault,'brick',[0,0,-hd]);vault.dispose();
  for(const sign of [-1,1]){
    const z=sign*(hd+.022),yaw=sign>0?0:Math.PI;
    for(const side of [-1,1]){
      a.box('stone',side*(radius+.18),.42,z,.36,.84,.11);
      a.box('stone',side*2.59,deck-.41,z+sign*.14,.28,.19,.39);
      a.box('stone',side*2.59,deck-.50,z+sign*.055,.21,.16,.25);
    }
    for(let i=0;i<29;i++){
      const start=Math.PI*i/29+.005,end=Math.PI*(i+1)/29-.005;
      const shape=new T.Shape();
      shape.absarc(0,spring,radius+.012,start,end,false);
      shape.absarc(0,spring,radius+.25,end,start,true);shape.closePath();
      const wedge=new T.ExtrudeGeometry(shape,{depth:.072,curveSegments:2,bevelEnabled:false});
      a.add(wedge,i%4===0?'stone':'voussoir',[0,0,sign>0?z:z-.072]);wedge.dispose();
    }
    // The small inset stone panel is weathered and illegible in our dated photograph.
    a.box('stone',0,4.23,z+sign*.012,1.18,.62,.09);
    for(const side of [-1,1]){
      a.box('voussoir',side*.60,4.23,z+sign*.066,.065,.68,.062);
      a.box('voussoir',0,4.23+side*.32,z+sign*.066,1.26,.06,.062);
    }
    // Two bands of open brick parapet; the alternating courses leave clear sky in the apertures.
    for(let row=0;row<4;row++){
      const n=25,unit=(2*hw-.22)/n;
      for(let i=0;i<n;i++){
        const width=(row%2===0?.51:.82)*unit,x=-hw+.11+(i+.5)*unit+(row%2?.08:0);
        a.box('brick',x,deck+.055+.125*row,sign*(hd-.12),width,.115,.23);
      }
    }
    a.box('stone',0,deck+.55,sign*(hd-.12),2*hw+.05,.11,.32);
    // Open gallery, reddish wall cheeks, central doorway and two contrasting horizontal boards.
    const front=sign*2.14;
    for(const side of [-1,1]){
      a.box('red',side*1.43,6.27,front,.96,2.12,.20);
      a.box('wood',side*.74,6.21,front,.42,1.88,.18);
      for(let i=0;i<5;i++)a.box('dark',side*.74+(i-2)*.073,6.43,front+sign*.11,.028,1.03,.04);
      a.column(side*2.04,deck+.06,sign*2.23,2.27,.14,'wood');
    }
    a.box('wood',0,7.30,front,4.39,.21,.34);
    const board=new T.PlaneGeometry(1.80,.66);
    a.box('wood',0,6.97,front+sign*.15,1.92,.76,.14);
    a.add(board,sign>0?'east':'west',[0,6.97,front+sign*.23],[1,1,1],yaw,false,true);board.dispose();
    for(let i=0;i<9;i++){
      const x=(i-4)*.52;
      for(let j=0;j<3;j++)a.box('wood',x,7.26+j*.11,sign*(2.22+j*.10),.16+j*.12,.11,.32+j*.19);
    }
  }
  for(const side of [-1,1]){
    a.box('brick',side*(hw-.12),deck+.23,0,.25,.47,2*hd-.29);
    a.box('stone',side*(hw-.12),deck+.52,0,.32,.12,2*hd-.20);
    a.box('red',side*1.87,6.23,0,.20,2.07,4.24);
  }
  a.roof(0,7.51,0,6.15,5.88,1.26,{hip:true});
  a.box('wood',0,8.54,0,3.28,.92,2.87);
  for(const face of [-1,1]){
    for(const yy of [8.37,8.76])a.box('dark',0,yy,face*1.48,3.38,.11,.14);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.81;
      a.box('voussoir',x,8.56,face*1.46,.65,.28,.08);
      for(const d of [-1,1])a.beam([x+d*.39,8.37,face*1.53],[x+d*.24,8.72,face*1.53],.09,'wood',false);
    }
  }
  a.roof(0,8.96,0,4.72,4.19,1.47,{hip:true});
  // A broad tiled ridge with turned-in end ornaments is prominent against
  // the sky on the west elevation. Individual beast motifs are unresolved.
  a.box('tile',0,10.57,0,2.94,.23,.30);
  for(const s of [-1,1]){
    a.box('voussoir',s*1.36,10.79,0,.34,.38,.27);
    a.beam([s*1.35,10.85,0],[s*1.23,11.08,0],.20,'voussoir',false);
    a.beam([s*1.23,11.08,0],[s*1.06,10.95,0],.17,'voussoir',false);
    for(const end of [-1,1]){
      a.beam([s*2.08,9.04,end*1.87],[s*2.35,9.31,end*2.10],.15,'tile',false);
      a.beam([s*2.35,9.31,end*2.10],[s*2.40,9.48,end*2.16],.10,'tile',false);
    }
  }
  const root=a.finish();root.name='衙门街 · 听雨楼（观风楼）';
  // Several disconnected piers are batched together. Their bounding box
  // includes the public street; guanfengMasonryBlocks supplies the solid volume.
  root.traverse(part=>{if(part.isMesh)part.userData.hasDetailedCollider=true;});
  root.position.set(guanfengCenter[0],0,guanfengCenter[1]);root.rotation.y=guanfengYaw;scene.add(root);
  return root;
}
