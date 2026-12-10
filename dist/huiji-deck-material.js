import * as T from 'three';

// The 2013-08-25 07:50:55 deck photograph shows long, unevenly sized
// crosswise slabs with rounded edges and sand in the wider joints.
// Make one field for the full span so a player never passes the same stone twice.
let huijiDeckTextures;
function makeHuijiDeckTextures(){
  const width=256,height=3072,metresX=8,metresY=84;
  const colour=new Uint8ClampedArray(width*height*4),relief=new Uint8ClampedArray(colour.length);
  let seed=240517140;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const between=(low,high)=>low+(high-low)*random();
  function field(spacing){
    const stride=Math.ceil(width/spacing)+2,rows=Math.ceil(height/spacing)+2;
    const grid=Float32Array.from({length:stride*rows},()=>between(-1,1));
    return (x,y)=>{
      const u=x/spacing,v=y/spacing,ix=Math.floor(u),iy=Math.floor(v),fx=u-ix,fy=v-iy,index=iy*stride+ix;
      const a=grid[index]*(1-fx)+grid[index+1]*fx,b=grid[index+stride]*(1-fx)+grid[index+stride+1]*fx;
      return a+(b-a)*fy;
    };
  }
  const wash=field(25),grain=field(4);
  const courses=[];
  for(let start=-4;start<height+3;){
    const end=start+Math.round(between(.45,.76)*height/metresY),slabs=[];
    for(let left=-60*random()-4;left<width+3;){
      const right=left+between(.72,1.67)*width/metresX;
      slabs.push({left,right,tone:between(-13,13),warm:between(-7,8),
        corner:between(1.4,3.6),gap:between(.36,1.0),tilt:between(-.047,.047)});
      left=right;
    }
    courses.push({start,end,slabs});
    start=end;
  }
  let nominal=0;
  for(let y=0;y<height;y++){
    if(y>=courses[nominal].end)nominal++;
    for(let x=0;x<width;x++){
      const k=(y*width+x)*4,m=wash(x,y),g=grain(x,y),speck=random()-.5;
      // Both neighbours use the same undulating bed joint; colour and relief
      // transition to recessed sandy fill at exactly the same contour.
      const py=y+.5+m*1.25+g*.74,px=x+.5+g*.76;
      const row=courses[nominal+(py<courses[nominal].start?-1:py>=courses[nominal].end?1:0)];
      const localY=py-(row.start+row.end)/2;
      let i=0;
      while(i+1<row.slabs.length && px>=row.slabs[i].right+row.slabs[i].tilt*localY)i++;
      const slab=row.slabs[i];
      const dx=Math.min(px-slab.left-(row.slabs[i-1]?.tilt??0)*localY,slab.right+slab.tilt*localY-px);
      const dy=Math.min(py-row.start,row.end-py),r=slab.corner;
      const border=dx<r&&dy<r?r-Math.hypot(r-dx,r-dy):Math.min(dx,dy);
      const edge=border-slab.gap+speck*.38;
      const face=Math.max(0,Math.min(1,edge+.5)),bevel=Math.max(0,Math.min(1,edge/1.8));
      const sand=158+m*9+g*8+speck*22;
      const stone=163+slab.tone+m*10+g*6+speck*11-(1-bevel)*22;
      const value=sand+(stone-sand)*face,warm=slab.warm*face;
      colour[k]=value+12-warm*.65;
      colour[k+1]=value+3*face;
      colour[k+2]=value-16+face*7+warm;
      colour[k+3]=255;
      relief[k]=47+face*(35+bevel*117)+g*7+speck*12;
      relief[k+1]=247-face*(15+bevel*24)+g*5;
      relief[k+2]=0;relief[k+3]=255;
    }
  }
  function texture(pixels,colorSpace){
    const tex=new T.DataTexture(new Uint8Array(pixels.buffer),width,height);
    tex.colorSpace=colorSpace;tex.generateMipmaps=true;
    tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.anisotropy=4;
    // The mesh UVs are metres across / 10.4 and metres along / 5.6.
    tex.repeat.set(10.4/metresX,5.6/metresY);tex.offset.set(.5,.5);
    tex.needsUpdate=true;return tex;
  }
  return {colour:texture(colour,T.SRGBColorSpace),surface:texture(relief,T.NoColorSpace)};
}

export function createHuijiDeckMaterial(){
  huijiDeckTextures??=makeHuijiDeckTextures();
  const map=huijiDeckTextures.colour.clone(),bumpMap=huijiDeckTextures.surface.clone();
  const material=new T.MeshStandardMaterial({map,bumpMap,roughnessMap:bumpMap,
    bumpScale:.014,roughness:1,side:T.DoubleSide});
  material.name='惠济桥大条石';
  return material;
}
