import * as T from 'three';
import {mapData} from './map-data.js';
import {makeGrid,segments} from './geography.js';
import {clearanceRect,clearancePolygonsOverlap,createRoadClearance} from './road-clearance.js';
import {regionalClearanceRoads,regionalOpenGround} from './regional-survey.js';
import {southCityAlleys,southCityOpenGround} from './south-city-survey.js';
import {nearShunchengJunction} from './shuncheng.js';
import {createStreetSurfaceMaterial} from './street-surfaces.js';

// Illustrative ground cover behind the two southern pavements. Only use
// pockets without a dedicated ground treatment or mapped access.
export function planShunchengVerges(reserved=[]){
  const grid=makeGrid(48),runs=[];
  for(const ring of [...reserved,...mapData.areas.map(a=>a[1]),
    ...regionalOpenGround.map(p=>p.ring),...southCityOpenGround.map(p=>p.ring)]){
    if(!ring?.length)continue;
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    if(Math.max(...zs)<2190||Math.min(...xs)>-860||Math.max(...xs)<-1370)continue;
    grid.add(ring,Math.min(...xs)-12,Math.min(...zs)-12,Math.max(...xs)+12,Math.max(...zs)+12);
  }
  const roads=createRoadClearance([
    ...regionalClearanceRoads.map(([,w,name,path])=>['service',w+1,name,path]),
    ...southCityAlleys.map(p=>['service',p.width+1,'巷道',p.points]),
  ]);
  for(const side of [-1,1]){
    const route=side===1?mapData.shunchengWays[2].slice().reverse():mapData.shunchengWays[3];
    let station=0;
    for(const {start:[x,z],end:[ex,ez],length} of segments(route)){
      const dx=(ex-x)/length,dz=(ez-z)/length,angle=Math.atan2(dx,dz);
      const point=(s,u)=>[x+s*dx+u*dz*side,z+s*dz-u*dx*side];
      let run;
      for(let s=2;s+6<length-2;s+=6){
        const [,pz]=point(s+3,8);
        if(pz<2250||nearShunchengJunction(pz,34)){run=null;continue;}
        let depth=0;
        for(const w of [15,10,6]){
          const [cx,cz]=point(s+3,7.8+w/2);
          const ring=clearanceRect(cx,cz,w,6,angle,.9);
          if(roads.clear(ring)&&!grid.at(cx,cz).some(r=>clearancePolygonsOverlap(ring,r))){
            depth=w;break;
          }
        }
        if(!depth){run=null;continue;}
        if(!run){run={side,station,point,start:s,depths:[]};runs.push(run);}
        run.depths.push(depth);
      }
      station+=length;
    }
  }
  return runs.filter(r=>r.depths.length>=2);
}

export function addShunchengVerges(scene,reserved){
  const root=new T.Group();root.name='顺城南路 · 路肩草地与土径';scene.add(root);
  const runs=planShunchengVerges(reserved),tiles=new Map();
  const earth=createStreetSurfaceMaterial('road-earth');earth.vertexColors=true;
  const grass=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});
  const sand=new T.Color('#aaa388'),green=new T.Color('#798247'),dry=new T.Color('#a99b63');
  const dust=new T.Color('#ae936f'),base=new T.Color('#9a8f77'),tone=new T.Color();
  let metres=0,tufts=0;
  const clamp=t=>Math.max(0,Math.min(1,t));
  for(const {point,station,start,depths,side} of runs){
    const length=depths.length*6,seed=Math.floor(start+station)*side;
    metres+=length;
    const key=Math.floor(point(start+length/2,8)[1]/400);
    if(!tiles.has(key))tiles.set(key,{pos:[],colors:[],indices:[],blades:[],tints:[]});
    const {pos,colors,indices,blades,tints}=tiles.get(key);
    const first=pos.length/3,cols=14;
    // Let neighbouring sections share vertices, narrowing before a driveway.
    // The first metre slopes gently down from the back of the pavers.
    for(let i=0;i<=length;i++){
      const k=Math.floor(i/6),s=start+i,along=station+s;
      const widthAt=n=>Math.min(depths[n-1]??15,depths[n]??15);
      const depth=(widthAt(k)+(widthAt(k+1)-widthAt(k))*(i%6)/6)*(.88+.09*Math.sin(along*.23));
      const fade=clamp(Math.min(i,length-i)/4);
      for(let j=0;j<=cols;j++){
        const across=j===0?0:1+(depth-1)*(j-1)/(cols-1);
        const [x,z]=point(s,7.8+across);
        const noise=Math.sin(x*.91+z*.45)*Math.cos(z*.8-x*.32);
        const mix=clamp(.52+.35*Math.sin(z*.28+x*.41)+noise*.54);
        // Foot-worn shortcuts start between the regularly spaced lamp posts.
        const track=Math.abs(((along+7+side*across*.72+.34*Math.sin(across))%48)-24);
        const cover=fade*clamp((depth-across)/2.7);
        tone.copy(green).lerp(dry,mix).lerp(dust,Math.max(clamp(1-track*.68),j===0?.95:0))
          .multiplyScalar(.95+noise*.12).lerp(sand,1-cover);
        colors.push(tone.r/base.r,tone.g/base.g,tone.b/base.b);
        pos.push(x,j===0?.244:.016,z);
        if(i&&j){
          const n=first+i*(cols+1)+j,a=n-cols-2,b=n-1;
          if(side>0)indices.push(a,b,n,a,n,a+1);
          else indices.push(a,n,b,a,a+1,n);
        }
        if(j<2||cover<.68||track<1.65||noise<.37||mix>.84)continue;
        tufts++;
        // Grounded, low triangular blades. No collision volume or shadow pass.
        for(let m=0;m<7;m++){
          const phi=m*2.4+seed+i,dx=Math.cos(phi),dz=Math.sin(phi);
          const bx=x+dx*.12,bz=z+dz*.12,h=.074+.104*Math.abs(Math.sin(phi*3));
          blades.push(bx-.036*dz,.012,bz+.036*dx,bx+.036*dz,.012,bz-.036*dx,
            bx+dx*h*.62,h+.016,bz+dz*h*.62);
          tints.push(.085,.091,.023,.092,.11,.031,.34+mix*.16,.37,.09);
        }
      }
    }
  }
  for(const {pos,colors,indices,blades,tints} of tiles.values()){
    for(const [positions,rgb,material] of [[pos,colors,earth],[blades,tints,grass]]){
      if(!positions.length)continue;
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      if(material===earth)g.setIndex(indices);
      g.computeVertexNormals();g.computeBoundingSphere();
      const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;
      // Keep the worn paths in their original soil colour. Only the blades
      // take a seasonal tint, independently of the adjacent pavement.
      if(material===grass)mesh.userData.parkTurf=true;
      mesh.userData.vergeFinish=material===grass?'verge-grass':'road-verge';
      mesh.name=material===earth?'顺城南路 · 路肩土径':'顺城南路 · 零星草丛';
      root.add(mesh);
    }
  }
  root.userData={metres,tufts,sections:runs.length,estimated:true};
  return root;
}
