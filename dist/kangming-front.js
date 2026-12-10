import * as T from 'three';

// The hospital's own street and entrance photographs show this older tiled
// elevation. The six-storey rendering on a different page is not a survey.
export function addKangmingFacades(site,main){
  const {base,h,w,u,v,d}=main,front=v+d/2;
  const block=(colour,x,y,out,width,height,depth,pitch=0)=>
    site.box(colour,u+x,base+y,front+out,width,height,depth,0,pitch);
  const glass=(colour,x,y,out,width,height,depth=.08)=>
    site.glass(colour,u+x,base+y,front+out,width,height,depth);
  function sheet(name,geometry,material,x,y,out){
    const mesh=new T.Mesh(geometry,material);
    mesh.name=name;mesh.position.set(u+x,base+y,front+out);mesh.receiveShadow=true;
    site.root.add(mesh);return mesh;
  }
  function paintedSurface(name,x,y,out,width,height,pixels,draw){
    const canvas=document.createElement('canvas');[canvas.width,canvas.height]=pixels;
    draw(canvas.getContext('2d'),canvas.width,canvas.height);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const material=new T.MeshStandardMaterial({map,roughness:.82});
    material.addEventListener('dispose',()=>map.dispose());
    return sheet(name,new T.PlaneGeometry(width,height),material,x,y,out);
  }

  // Small ceramic face tiles, with bond lines scaled in the building frame.
  const tiles=paintedSurface('康明眼科 · 贴面砖',0,h/2,.055,w,h,[256,256],(c)=>{
    c.fillStyle='#bfbeb2';c.fillRect(0,0,256,256);
    for(let row=0;row<16;row++)for(let col=0;col<16;col++){
      const value=218+(row*37+col*9)%7;
      c.fillStyle='rgb('+value+','+(value-1)+','+(value-7)+')';
      c.fillRect(col*16+1,row*16+1,15,15);
    }
  });
  const tileMap=tiles.material.map;
  tileMap.wrapS=tileMap.wrapT=T.RepeatWrapping;tileMap.repeat.set(w/2.56,h/2.56);
  const ivory='#deded4',metal='#a4ada9',shadow='#535e60',blue='#28638b';
  function window(x,y,ww,hh,out,green=false){
    block('#bfc5bd',x,y,out,ww+.12,hh+.14,.15);
    glass(green?'#608783':'#53696e',x,y,out+.095,ww,hh);
    block(metal,x,y,out+.15,.065,hh,.06);
    block(metal,x,y+hh*.20,out+.15,ww,.055,.06);
  }
  // Narrow left block with individually framed windows, air conditioners and
  // an upright name. The right-hand windows sit behind broad projecting sills.
  const step=h/5;
  for(let level=0;level<5;level++){
    const y=(level+.52)*step;
    window(-7.35,y,2.25,1.92,.22);
    window(-10.25,y,1.24,1.63,.19);
    if(level>0&&level<4){
      block('#b0b4ad',-11.27,y-.66,.42,.93,.65,.6);
      for(let i=0;i<6;i++)block('#76807c',-11.6+i*.12,y-.66,.735,.038,.41,.025);
    }
  }
  paintedSurface('康明眼科 · 竖向院名',-13.32,h*.57,.2,2.53,h*.82,[192,960],(c,cw,ch)=>{
    c.fillStyle='#dedfd6';c.fillRect(0,0,cw,ch);c.fillStyle='#1c789e';c.strokeStyle='#267aa1';c.lineWidth=6;
    c.beginPath();c.ellipse(cw/2,75,49,24,0,0,Math.PI*2);c.stroke();
    c.beginPath();c.arc(cw/2,75,12,0,Math.PI*2);c.fill();
    c.font='bold 108px "Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle';
    [...'康明眼科医院'].forEach((ch,i)=>c.fillText(ch,cw/2,197+i*131));
  });

  const wingLeft=-4.9,wingRight=w/2-.4,span=wingRight-wingLeft;
  for(const level of [1,2,3]){
    const y=(level+.56)*step;
    for(let j=0;j<5;j++){
      const x=wingLeft+(j+.5)*span/5;
      window(x,y,span/5-.29,1.82,.16,true);
    }
    // At the first upper window row the stone sill stops at the side of the
    // entrance sign. Extending it across the doorway would bury the red LED.
    const x0=level===1?6.95:level===2?1.8:wingLeft,ww=wingRight-x0;
    block(ivory,(wingRight+x0)/2,level*step+.35,.67,ww,.5,1.22);
    block('#aaa995',(wingRight+x0)/2,level*step+.10,.68,ww,.09,1.29);
  }
  // The coloured triangles cap the individual top windows, seen clearly in
  // the front view. Keep them below the existing flat roof parapet.
  const triangles=[];
  for(let j=0;j<5;j++){
    const x=wingLeft+(j+.5)*span/5,ww=2.06,yy=h-2.47;
    window(x,yy,ww,1.21,.2);
    triangles.push(x-ww*.54,yy+.66,.38,x+ww*.54,yy+.66,.38,x,yy+1.42,.38);
  }
  const caps=new T.BufferGeometry();
  caps.setAttribute('position',new T.Float32BufferAttribute(triangles,3));caps.computeVertexNormals();
  sheet('康明眼科 · 顶层红色三角窗楣',caps,new T.MeshStandardMaterial({color:'#a02642',roughness:.85}),0,0,0);

  const centre=.75,entry=8.15,top=.63;
  // A single bank of dark glazed doors and sidelights is set back beneath
  // the light-coloured fascia. The exact leaf widths are photo estimates.
  block(shadow,centre,2.17,.23,entry+.4,3.67,.38);
  for(let i=0;i<6;i++){
    const dx=centre+entry*((i+.5)/6-.5);
    glass(i===0||i===5?'#4d6669':'#31474c',dx,2.12,.47,entry/6-.085,2.90);
    block(metal,dx,3.24,.53,entry/6-.08,.055,.075);
    if(i===2||i===3)block('#bcc8c7',dx+(i===2?.45:-.45),1.74,.58,.04,.47,.09);
  }
  for(let i=0;i<=6;i++)block('#626d70',centre+entry*(i/6-.5),2.11,.53,.075,3.05,.10);
  block('#292f31',centre,3.94,.53,entry+.25,.52,.22);
  for(let i=0;i<34;i++){
    const dx=centre-3.35+i*.20;
    block('#b3483b',dx,3.97,.655,.12,.037,.016);
    block('#9b3e35',dx+(i%3-1)*.025,3.90,.655,.052,.065,.016);
  }
  block(ivory,centre,5.68,.40,entry+.51,2.27,.60);
  // This particular sign has tall, closely set raised letters. Use the
  // site's illuminated sign material with the photographed two-line layout.
  const nameplate=site.sign('',u+centre,base+5.74,front+.72,entry-.11,1.92,0,'#dce1dc','#087ca9');
  nameplate.name='康明眼科 · 入口双语院名';
  const nameMap=nameplate.material.map,nameCanvas=nameMap.image;
  nameCanvas.width=1024;nameCanvas.height=248;
  const lettering=nameCanvas.getContext('2d');
  lettering.fillStyle='#dce1dc';lettering.fillRect(0,0,1024,248);
  lettering.textAlign='center';lettering.textBaseline='middle';
  lettering.font='900 146px "Microsoft YaHei",sans-serif';
  lettering.fillStyle='#849da5';lettering.fillText('康明眼科医院',515,97,970);
  lettering.fillStyle='#0872a7';lettering.fillText('康明眼科医院',512,93,970);
  lettering.font='bold 69px Arial,sans-serif';lettering.fillStyle='#11699b';
  lettering.fillText('KANG MING EYE HOSPITAL',512,197,970);
  nameMap.needsUpdate=true;
  // Slender brackets stay visible through the real projecting glass canopy.
  for(const x of [centre-3.58,centre-1.23,centre+1.23,centre+3.58])
    block('#73847f',x,4.57,1.39,.075,.10,1.80);
  block('#788981',centre,4.59,2.26,entry+.19,.077,.08);
  sheet('康明眼科 · 玻璃雨棚',new T.BoxGeometry(entry+.17,.062,1.72),
    new T.MeshStandardMaterial({color:'#a7cfbf',transparent:true,opacity:.43,depthWrite:false,roughness:.21,side:T.DoubleSide}),centre,4.66,1.45);

  const fin=centre+entry/2+1.25;
  block(ivory,fin,3.88,.80,2.13,7.76,1.58);
  paintedSurface('康明眼科 · 门侧视标',fin,4.02,1.608,1.9,7.35,[224,768],(c,cw,ch)=>{
    c.fillStyle='#dce0d9';c.fillRect(0,0,cw,ch);
    c.fillStyle='#39464c';
    for(let row=0;row<7;row++){
      const n=Math.min(5,row+1),sz=58/(1+row*.32);
      c.font='bold '+sz+'px Arial';c.textAlign='center';c.textBaseline='middle';
      for(let j=0;j<n;j++){
        c.save();c.translate(cw/2+(j-(n-1)/2)*sz*1.21,89+row*40);
        c.rotate(Math.PI/2*((row*3+j*7)%4));c.fillText('E',0,0);c.restore();
      }
    }
    c.fillStyle='#2a7296';c.beginPath();c.moveTo(112,461);c.lineTo(164,513);c.lineTo(112,565);c.lineTo(60,513);c.closePath();c.fill();
    c.fillStyle='#e5e6dc';c.font='bold 48px Arial';c.fillText('M',112,516);
  });
  for(const x of [9.3,12.85])window(x,1.97,2.55,1.92,.2);
  // Interior landing and three visible tread levels share top edges. The
  // shelf returns to the outer stone apron without a gap below the risers.
  const stairs=new T.InstancedMesh(new T.BoxGeometry(1,1,1),
    new T.MeshStandardMaterial({roughness:.93}),4);
  stairs.name='康明眼科 · 门前踏步与平台';stairs.userData.walkableStairs=true;
  stairs.receiveShadow=true;site.root.add(stairs);
  function tread(i,out,depth,height,tint){
    const transform=new T.Matrix4().makeScale(entry+2.12,height+.03,depth);
    transform.setPosition(u+centre,base+(height-.03)/2,front+out);
    stairs.setMatrixAt(i,transform);stairs.setColorAt(i,new T.Color(tint));
  }
  tread(0,1.02,1.36,top,'#9d998a');
  for(let i=0;i<3;i++){
    const y=top-(i+1)*.15,out=1.70+(i+.5)*.37;
    tread(i+1,out,.37,y,'#aca799');
  }
  for(const side of [-1,1]){
    const x=centre+side*(entry/2+.85);
    for(const [out,y] of [[.74,top],[1.62,top],[2.78,top-.44]])
      block(metal,x,y+.41,out,.055,.82,.055);
    for(const y of [.45,.85]){
      block(metal,x,top+y,1.17,.06,.055,.94);
      block(metal,x,top+y-.22,2.20,.06,.055,1.30,.36);
    }
  }
  site.pad(u+centre,front+5.04,entry+4.30,4.52,'#aaa694',.165,'pavers');
  site.root.userData.kangmingFront={entrance:[u+centre,front+.55],width:w,levels:5,roofWindows:5,
    entranceWidth:entry,landingTop:base+top,photoDate:null,estimated:true};
}
