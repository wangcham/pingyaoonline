import {buildLandTile,landPatch,reviewedHomes,residentialRoofThickness,courtyardRoofRise} from '../dist/open-land.js';
import {atlasFootprintRows} from '../dist/atlas-footprints-data.js';
import {pointInRing} from '../dist/geography.js';
import {clearanceRect,clearancePolygonsOverlap as overlaps} from '../dist/road-clearance.js';
import {tileAt,tileKey} from '../dist/tile-grid.js';

export {reviewedHomes};

function unpackRing(flat){
  const ring=[];
  for(let i=0;i<flat.length;i+=2)ring.push([flat[i]/10,flat[i+1]/10]);
  return ring;
}

export function verifyPlot(x,z,index,id,tiles,floors=2){
  const [source,height,visible,[flat,...holes]]=atlasFootprintRows[index],ring=unpackRing(flat);
  const lot=clearanceRect(x,z,23,23),[i,j]=tileAt(x,z);
  const conflict=kind=>{throw Error('Review residential plot '+index+' against '+kind);};
  // A large outline can contain a courtyard or a passage. Test the full
  // lot with an extra two metres of clearance on each side of the yard.
  const passage=clearanceRect(x,z,27,27);
  if(holes.some(hole=>overlaps(passage,unpackRing(hole))))conflict('interior ring');
  // Atlas heights are in decimetres. Compare to the 3.1 m storeys or
  // the top of the actual roof slab, excluding the small rooftop unit.
  // For slab-only matches, require full roof and parcel containment.
  const yard=floors===1;
  // A single-storey courtyard has a pitched roof. Check its ridge height
  // and full parcel, including the entrance walls, against the outer ring.
  const heightDelta=height-31*floors-(yard?10*courtyardRoofRise:0);
  if(heightDelta< -10||heightDelta>10+(yard?0:10*residentialRoofThickness))
    throw Error('Review changed residential source '+index);
  const slabOnly=heightDelta>10;
  if((holes.length||slabOnly||yard)&&(!lot.every(p=>pointInRing(...p,ring))||
    ring.some((p,k)=>overlaps(lot,[p,ring[(k+1)%ring.length]]))))conflict('outer edge');
  let coverage=0;
  for(let a=-8;a<=8;a++)for(let b=-4;b<=4;b++)if(pointInRing(x+a,z-3+b,ring))coverage++;
  const cell=landPatch((x-12)/24,(z-12)/24);
  if(source!==id||visible||coverage<(slabOnly||yard?153:150)||cell?.kind!==(yard?'yard':'residential')||
    cell.x!==x||cell.z!==z||(!yard&&2+Math.floor(cell.rand()*5)!==floors))throw Error('Review changed residential source '+index);
  // Keep all lots clear of existing objects, openings, roads and planting.
  // The only allowed surface is the continuous meadow underlay.
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
    const tile=tiles.get(tileKey(u,v));if(!tile)continue;
    const trees=tile.trees??[];
    for(let k=0;k<trees.length;k+=5){
      const dx=Math.max(0,Math.abs(x-trees[k]/1000)-11.5);
      const dz=Math.max(0,Math.abs(z-trees[k+2]/1000)-11.5);
      if(Math.hypot(dx,dz)<=trees[k+4]/1000)conflict('tree');
    }
    for(const [wall] of tile.walls)if(overlaps(lot,wall))conflict('wall');
    for(const sign of tile.signs)if(overlaps(lot,[3,6,12,9].map(n=>[sign[n]/1000,sign[n+2]/1000])))conflict('sign');
    const g=tile.ground;
    for(let k=0;k<g.length;k+=10){
      if(g[k]===0x609451&&g[k+2]===-130&&g[k+5]===-130&&g[k+8]===-130)continue;
      if(overlaps(lot,[1,4,7].map(n=>[g[k+n]/1000,g[k+n+2]/1000])))conflict('ground');
    }
    const p=tile.parts;
    for(let k=0;k<p.length;k+=14){
      const extent=a=>(Math.abs(p[k+a])+Math.abs(p[k+a+3])+Math.abs(p[k+a+6]))/2000;
      if(Math.abs(x-p[k+11]/1000)<11.5+extent(2)&&Math.abs(z-p[k+13]/1000)<11.5+extent(4))conflict('part');
    }
  }
  return tiles.get(tileKey(i,j));
}

export function exportReviewedHomes(tiles){
  for(const [x,z,index,id,floors] of reviewedHomes){
    const tile=verifyPlot(x,z,index,id,tiles,floors);
    const model=buildLandTile(Math.floor(x/192),Math.floor(z/192),p=>p.x===x&&p.z===z);
    // Store a complete parcel in its centre block. No trim filtering, box
    // approximation, regenerated seed, or extra collision records.
    const batches=tile.homes??={};
    for(const mesh of model.children[0].children){
      const kind=mesh.geometry.type,level=mesh.material.userData.windowBrightness;
      const key=kind==='BoxGeometry'?(level===undefined?'box':'window'+level):
        kind==='CylinderGeometry'?'stem':kind==='IcosahedronGeometry'?'foliage':
        kind==='ExtrudeGeometry'&&floors===1?'roof':null;
      if(!key||!mesh.isInstancedMesh||!mesh.instanceColor)throw Error('Unsupported residential detail '+kind);
      const batch=batches[key]??={matrices:[],colors:[]};
      batch.matrices.push(...mesh.instanceMatrix.array);
      batch.colors.push(...mesh.instanceColor.array);
    }
    for(const tree of model.children[0].userData.seasonTrees){
      (tile.trees??=[]).push(...[tree.x,tree.y,tree.z,tree.height,tree.crown].map(value=>Math.round(value*1000)));
    }
  }
}
