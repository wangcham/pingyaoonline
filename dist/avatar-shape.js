import * as T from 'three';

// Append a small skinned detail to an indexed avatar without another draw
// call. All original vertex indices (in particular the soles) stay stable.
export function appendAvatarDetail(g,points,triangles){
  const start=g.attributes.position.count;
  for(const [name,attr] of Object.entries(g.attributes)){
    const length=(start+points.length)*attr.itemSize;
    const expanded=new T.BufferAttribute(new attr.array.constructor(length),attr.itemSize,attr.normalized);
    // glTF pads RGB triples to a four-byte stride. Copy just the channels.
    if(attr.isInterleavedBufferAttribute){
      const {stride}=attr.data;
      for(let i=0;i<start;i++)for(let j=0;j<attr.itemSize;j++)
        expanded.array[i*attr.itemSize+j]=attr.array[i*stride+attr.offset+j];
    }else expanded.array.set(attr.array);
    for(const [i,{xyz,tint,bone,normal}] of points.entries()){
      const k=start+i;
      if(name==='position')expanded.setXYZ(k,...xyz);
      if(name==='color')expanded.setXYZ(k,tint.r,tint.g,tint.b);
      if(name==='skinIndex')expanded.setXYZW(k,bone,0,0,0);
      if(name==='skinWeight')expanded.setXYZW(k,1,0,0,0);
      if(name==='normal')expanded.setXYZ(k,...normal);
    }
    g.setAttribute(name,expanded);
  }
  g.setIndex([...g.index.array,...triangles.map(i=>start+i)]);
}

const women=new WeakMap();
export function femaleGeometry(source,mascot=false){
  if(women.has(source))return women.get(source);
  const g=new T.BufferGeometry();
  for(const [name,attr] of Object.entries(source.attributes))g.setAttribute(name,attr);
  g.setIndex(source.index);
  const points=[],triangles=[];
  // Rings run from bottom to top in the head's rest pose. The figure
  // and the mascot both bind their head to joint 2.
  function lock(rows,shade,sides=10){
    const start=points.length;
    for(const [j,[y,x,z,rx,rz]] of rows.entries()){
      for(let i=0;i<sides;i++){
        const a=i*2*Math.PI/sides,s=Math.sin(a),c=Math.cos(a);
        const tint=shade.clone().multiplyScalar(.91+.09*c+.07*Math.cos(a*3));
        points.push({xyz:[x+s*rx,y,z+c*rz],normal:[s,0,c],tint,bone:2});
        if(j){
          const u=start+j*sides+i,v=start+j*sides+(i+1)%sides;
          triangles.push(u-sides,v-sides,u,v-sides,v,u);
        }
      }
    }
  }
  const ribbon=new T.Color('#b44355');
  if(mascot){
    // Keep the yellow mascot's face and silhouette, with a double bow.
    for(const side of [-1,1])lock([
      [1.634,.108+side*.060,.108,0,0],[1.67,.108+side*.046,.108,.052,.033],
      [1.712,.108+side*.055,.106,.048,.031],[1.746,.108+side*.075,.107,0,0]
    ],ribbon);
    lock([[1.65,.108,.136,0,0],[1.681,.108,.14,.029,.027],[1.71,.108,.136,0,0]],new T.Color('#ffb067'));
  }else{
    const {position:p,color,skinIndex}=source.attributes;
    // Distinguish hair, face and expression ink by their authored channels.
    // Use the original ink for the four expressions and retain grey hair.
    const head=i=>skinIndex.getX(i)===2;
    const ink=i=>Math.round(color.getX(i)*255)===5;
    const isHair=i=>head(i)&&!ink(i)&&color.getX(i)<.65;
    const old=source.index.array,kept=[];
    let grey=0;
    for(let i=0;i<old.length;i+=3){
      if(isHair(old[i]))grey=Math.max(grey,color.getX(old[i]));
      else if(!head(old[i])||ink(old[i]))kept.push(old[i],old[i+1],old[i+2]);
    }
    g.setIndex(kept);
    const hair=grey>.2?new T.Color(grey,grey*.98,grey*.94):new T.Color('#482f2c');
    const dark=hair.clone().multiplyScalar(.67),light=hair.clone().multiplyScalar(1.38);
    // A curved side part sweeps across the forehead. Taper the cap in
    // towards the nape, with the hairline tucked under the outer layer.
    const segments=36;
    const cap=[[.092,.082,0,1],[.111,.103,.028,.87],[.117,.111,.118,.42],
      [.108,.104,.174,.12],[.077,.081,.203,.03],[.038,.047,.215,0],[0,0,.219,0]];
    for(const [j,[width,depth,h,mix]] of cap.entries())for(let i=0;i<segments;i++){
      const a=i*2*Math.PI/segments,s=Math.sin(a),c=Math.cos(a),back=Math.max(0,-c);
      const part=Math.exp(-((s+.43)**2)*13);
      const edge=.02+Math.max(0,c)*(.092+.04*part-.025*s)-.095*back;
      const fold=Math.cos(12*a+j*.65),radius=1-.27*back*mix**3+.012*fold;
      const tint=hair.clone().multiplyScalar(.94+.14*fold+.13*Math.sin(a*5)+.09*j);
      points.push({xyz:[width*s*radius-.012*(1-mix),1.49+h+edge*mix,-.004+depth*c*radius],
        normal:[s,0,c],tint,bone:2});
      if(j){
        const u=j*segments+i,v=j*segments+(i+1)%segments;
        triangles.push(u-segments,v-segments,u,v-segments,v,u);
      }
    }
    // The tied hair and temple strands are bound to the head and stay
    // clear of the animated shoulders and scarf.
    lock([[1.434,.025,-.156,0,0],[1.447,.028,-.166,.022,.015],[1.47,.031,-.178,.037,.026],[1.525,.018,-.193,.048,.039],
      [1.598,0,-.174,.059,.048],[1.62,-.004,-.156,.045,.04],[1.639,0,-.125,0,0]],hair,14);
    lock([[1.59,0,-.118,0,0],[1.62,0,-.126,.055,.04],[1.642,0,-.128,.056,.046],
      [1.659,0,-.111,0,0]],ribbon);
    for(const side of [-1,1]){
      lock([[1.454,.075*side,.019,0,0],[1.477,.091*side,.03,.009,.015],
        [1.51,.099*side,.026,.016,.036],[1.566,.096*side,.037,.019,.031],
        [1.616,.085*side,.035,.022,.039],[1.656,.045*side,.03,0,0]],hair);
      lock([[1.486,.073*side,.051,0,0],[1.538,.087*side,.055,.008,.012],
        [1.588,.086*side,.047,.013,.027],[1.631,.068*side,.055,0,0]],light,7);
    }
    // A pair of short gold slides, set into the swept fringe.
    for(const dy of [0,.014])lock([[1.57+dy,-.104,.052,0,0],[1.572+dy,-.1,.057,.004,.005],
      [1.599+dy,-.074,.081,.004,.005],[1.602+dy,-.071,.082,0,0]],new T.Color('#f4b962'),6);
    const pos=p.clone();
    g.setAttribute('position',pos);
    // Round the cheeks and jaw with a denser profile. Keep the eyes and
    // animated mouth just above the same elliptical surface.
    const profile=[[1.443,0,0,.024],[1.45,.034,.035,.023],[1.461,.055,.052,.018],
      [1.48,.074,.067,.012],[1.508,.089,.082,.006],[1.536,.098,.089,.002],
      [1.565,.1,.09,0],[1.607,.097,.088,0],[1.65,.074,.073,0],[1.672,0,0,0]];
    const tone=new T.Color('#ecc1a2'),blush=new T.Color('#e29280');
    const start=points.length,n=24;
    for(const [j,[y,w,d,z]] of profile.entries())for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n,x=Math.sin(a)*w,c=Math.cos(a);
      const rose=c>0?Math.exp(-(((Math.abs(x)-.056)/.022)**2+((y-1.536)/.015)**2)):0;
      const tint=tone.clone().lerp(blush,rose);
      points.push({xyz:[x,y,z+c*d],normal:[Math.sin(a),0,c],tint,bone:2});
      if(j){
        const u=start+j*n+i,v=start+j*n+(i+1)%n;
        triangles.push(u-n,v-n,u,v-n,v,u);
      }
    }
    function faceDepth(x,y){
      const k=profile.findIndex(r=>r[0]>=y),a=profile[k-1],b=profile[k];
      const z=r=>r[3]+r[2]*Math.sqrt(Math.max(0,1-(x/r[1])**2));
      return T.MathUtils.lerp(z(a),z(b),(y-a[0])/(b[0]-a[0]));
    }
    for(let i=0;i<p.count;i++){
      const joint=skinIndex.getX(i),y=p.getY(i),x=p.getX(i);
      if(head(i)&&ink(i)){
        if(y<1.54){
          const u=x*.61,v=1.508+(y-1.495)*.57;
          pos.setXYZ(i,u,v,faceDepth(u,v)+.0007);
        }else{
          const u=Math.sign(x)*.036+(x-Math.sign(x)*.039)*1.19;
          pos.setXYZ(i,u,y-.004,faceDepth(u,y-.004)+.0016);
        }
      }else if(joint===1&&skinIndex.getY(i)===2){
        pos.setX(i,x*.9);
      }else if(joint===1&&skinIndex.getY(i)===1){
        const waist=1-Math.min(1,Math.abs(y-1.024)/.21);
        pos.setX(i,x*(.96-.07*waist));
      }else if([3,4,8,9].includes(joint)){
        pos.setX(i,x*.942);
      }
    }
    // Small face details sit on the facets, following the existing wink.
    function oval(cx,cy,rx,ry,tint,lift){
      const start=points.length;
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6,x=cx+rx*Math.cos(a),y=cy+ry*Math.sin(a)-(tint===dark?.0035*Math.cos(a)**2:0);
        points.push({xyz:[x,y,faceDepth(x,y)+lift],normal:[0,0,1],tint,bone:2});
        if(j>1)triangles.push(start,start+j-1,start+j);
      }
    }
    for(const side of [-1,1]){
      let open=false;
      for(let i=0;i<p.count;i++)if(head(i)&&ink(i)&&p.getX(i)*side>0&&p.getY(i)>1.575)open=true;
      if(open)oval(side*.036-.003,1.568,.0032,.0038,new T.Color('#fff7e7'),.003);
      oval(side*.036,1.588,.013,.0022,dark,.0018);
    }
  }
  appendAvatarDetail(g,points,triangles);
  g.computeBoundingBox();g.computeBoundingSphere();
  women.set(source,g);
  return g;
}
