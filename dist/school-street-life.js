import * as T from 'three';
import {createSurveySurfaces} from './survey-surfaces.js';
import {addPingnanFurniture} from './pingnan-street-furniture.js';
import {addSchoolStreetApproaches} from './school-street-approaches.js';
import {schoolStreetFixtures,schoolStreetPaving} from './school-street-layout.js';
import {schoolGateForecourt,schoolSites,schoolWorld} from './school-sites-data.js';
import {clearancePolygonsOverlap,clearanceRect} from './road-clearance.js';

const schoolStreetVocationalSite=schoolSites.find(site=>site.id==='vocational');
const schoolStreetVocationalApron=schoolGateForecourt(schoolStreetVocationalSite).map(point=>schoolWorld(schoolStreetVocationalSite,...point));

function schoolStreetFixtureVisible(fixture) {
  if(fixture.school!=='vocational'||fixture.shopId)return true;
  // The planted pit is narrower than the rendered crown. Use the canopy's
  // envelope when checking if a generic tree encroaches on the entrance.
  const footprint=fixture.kind==='tree'?clearanceRect(fixture.x,fixture.z,5.2,5.2):fixture.ring;
  return !clearancePolygonsOverlap(footprint,schoolStreetVocationalApron);
}

// Tile size in the world is 3.0 m for poured concrete and .96 m for brick.
// Each clay paver measures .24 x .12 m, with alternating half-brick offsets.
function schoolStreetPavementTexture(kind) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=kind==='brick'?'#8b7867':'#e4e3df';
  ctx.fillRect(0,0,256,256);
  if(kind==='brick'){
    const clay=['#c6b3a5','#dbb7a2','#d0ac96','#c7aa95','#d6b4a3'];
    for(let row=0;row<8;row++)for(let col=-1;col<4;col++){
      ctx.fillStyle=clay[(row*7+(col+2)*3)%clay.length];
      ctx.fillRect(col*64+(row%2)*32+1,row*32+1,62,30);
    }
  }else if(kind==='concrete'){
    ctx.fillStyle='#a8aba7';ctx.fillRect(0,0,256,1.2);ctx.fillRect(0,0,1.2,256);
    ctx.fillStyle='#f0ede7';ctx.fillRect(1.2,1.2,255,1);ctx.fillRect(1.2,1.2,1,255);
  }
  // Fixed mineral flecks give close views texture without a repeated pattern at street scale.
  let seed=4417;
  const fraction=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<2600;i++){
    ctx.fillStyle=i%3?'rgba(72,66,56,.07)':'rgba(255,254,238,.15)';
    ctx.fillRect(fraction()*256,fraction()*256,1.1,1.1);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
  return map;
}

// The new brick strip and tree-pit apron sit above the old grass.
export function yiyuanParkFurniture(p){
  if(p.school!=='vocational'||p.shopId)return p;
  const x=p.x+643.25,z=p.z-2564.8,c=Math.cos(.18),s=Math.sin(.18);
  const u=x*c-z*s,v=x*s+z*c;
  if(u<63||u>142||v<18||v>27)return p;
  return {...p,y:v<23?.167:.132};
}

export function addSchoolStreetLife(parent) {
  const root=new T.Group();root.name='校门外沿街生活与铺装';parent.add(root);
  const controllers=[],surfaces=[];
  const colors={concrete:'#c6c5bc',brick:'#bd8e78','edge-line':'#e5e2ce'};
  const schoolIds=new Set([...schoolStreetPaving,...schoolStreetFixtures].map(p=>p.school));
  for(const school of schoolIds){
    const group=new T.Group();group.name=school==='pingyao'?'平南路南门街景':'艺苑街职中街景';
    group.userData.school=school;root.add(group);
    const paving=createSurveySurfaces(group,{
      textureFactory:schoolStreetPavementTexture,
      tileScale:kind=>kind==='brick'?.96:3,
    });
    for(const p of schoolStreetPaving.filter(p=>p.school===school)){
      paving.polygon(p.ring,colors[p.kind],p.kind==='edge-line'?.156:.18,p.kind);
    }
    surfaces.push(paving.finish());
    controllers.push(addPingnanFurniture(group,schoolStreetFixtures.filter(p=>p.school===school&&schoolStreetFixtureVisible(p)).map(yiyuanParkFurniture)));
  }
  const approaches=addSchoolStreetApproaches(root);
  let disposed=false;
  return {root,streetLights:controllers.flatMap(c=>c.streetLights),
    update(camera){
      let changed=false;
      for(const controller of controllers)if(controller.update(camera))changed=true;
      return changed;
    },
    setNight(night){for(const controller of controllers)controller.setNight(night);},
    dispose(){
      if(disposed)return;
      disposed=true;
      for(const controller of controllers)controller.dispose();
      for(const surface of surfaces)surface.dispose();
      approaches.dispose();
      root.removeFromParent();
    },
  };
}
