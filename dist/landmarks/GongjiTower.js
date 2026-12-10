import * as T from 'three';

// The 2016 court-side photograph and 2018 aerial show one two-storey
// pavilion with three eaves. Its lower two roofs wrap the building; they
// are not complete roofs stacked through the upper gallery.
export function addGongjiTower(a,p){
  const deck=p.deckY??10.70,c=Math.cos(p.angle),s=Math.sin(p.angle);
  const point=(u,y,v)=>[p.x+c*u+s*v,deck+y,p.z-s*u+c*v];
  const box=(mat,x,y,z,w,h,d,fine=false)=>a.box(mat,...point(x,y,z),w,h,d,p.angle,fine);
  const post=(x,y,z,h,r,mat,fine=false)=>a.column(...point(x,y,z),h,r,mat,fine);
  const beam=(mat,from,to,width,fine=true)=>a.beam(point(...from),point(...to),width,mat,fine);
  const add=(g,mat,x=0,y=0,z=0,fine=false,yaw=0)=>a.add(g,mat,point(x,y,z),[1,1,1],p.angle+yaw,fine);
  function mesh(positions,mat,fine=false){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.computeVertexNormals();
    add(g,mat,0,0,0,fine);g.dispose();
  }
  const quad=(list,a,b,c,d)=>list.push(...a,...b,...c,...a,...c,...d);
  function band(mat,w,d,y,h,thickness,fine=false){
    for(const side of [-1,1]){
      box(mat,0,y,side*d/2,w,h,thickness,fine);
      box(mat,side*w/2,y,0,thickness,h,d,fine);
    }
  }
  function columns(w,d,base,head,r,lower){
    const xs=Array.from({length:6},(_,i)=>(i/5-.5)*w);
    const coords=xs.flatMap(x=>[[x,-d/2],[x,d/2]]);
    for(const side of [-1,1])for(let i=1;i<4;i++)coords.push([side*w/2,(i/4-.5)*d]);
    for(const [x,z] of coords){
      if(lower){
        box('stone',x,base+.055,z,.57,.11,.57);
        post(x,base+.105,z,.105,.28,'stone');
        post(x,base+.205,z,.08,.231,'stone');
      }
      const foot=base+(lower?.28:.06);
      post(x,foot,z,head-foot,r,'wood');
      // Transverse beams and arms take the roof load at each column head.
      for(let k=0;k<3;k++){
        box('wood',x,head-.085+k*.155,z,.42+k*.29,.135,.41+k*.25,true);
        if(Math.abs(z)>d*.49){
          const dir=Math.sign(z);
          beam('wood',[x,head-.13+k*.14,z+dir*.10],[x,head+.12+k*.14,z+dir*(.39+k*.28)],.125);
        }
      }
    }
    band('wood',w+.35,d+.30,head-.085,.28,.21);
    band('paint',w+.40,d+.35,head-.09,.054,.07,true);
  }
  function rail(w,d,y){
    band('wood',w,d,y+.09,.14,.12);
    band('wood',w,d,y+.59,.095,.115);
    band('wood',w,d,y+.78,.115,.14);
    for(const side of [-1,1]){
      for(let i=0;i<=16;i++)box('wood',(i/16-.5)*w,y+.43,side*d/2,.074,.70,.09,true);
      for(let i=1;i<10;i++)box('wood',side*w/2,y+.43,(i/10-.5)*d,.09,.70,.074,true);
    }
  }
  function wallWithRoundWindow(x,front,width,bottom,top,cy,radius){
    const shape=new T.Shape();
    shape.moveTo(-width/2,bottom);shape.lineTo(width/2,bottom);
    shape.lineTo(width/2,top);shape.lineTo(-width/2,top);shape.closePath();
    const hole=new T.Path();hole.absarc(0,cy,radius,0,Math.PI*2,true);shape.holes.push(hole);
    const g=new T.ExtrudeGeometry(shape,{depth:.21,bevelEnabled:false,curveSegments:18});
    add(g,'plaster',x,0,front);g.dispose();
    // A real reveal runs into the room. Keep its centre clear and draw the
    // rim only; a dark disk would close the opening when viewed obliquely.
    const rim=new T.RingGeometry(radius-.005,radius+.062,48);
    add(rim,'wood',x,cy,front-.012,true,Math.PI);rim.dispose();
  }
  const roofSkirt=(...dimensions)=>addGateTowerRoofSkirt({beam,mesh},...dimensions);

  // Lower column grid is five bays wide and four deep. Photo-estimated
  // set-backs preserve a shaded walk between those posts and the plaster.
  box('stone',0,.10,0,14.28,.20,10.60);
  columns(13.72,10.04,.20,4.17,.192,true);
  const front=-3.56,back=3.56,outer=5.22,jamb=1.04;
  for(const side of [-1,1]){
    const x=side*(outer+jamb)/2;
    box('brick',x,.78,front,outer-jamb,1.16,.26);
    box('plaster',x,2.56,front,outer-jamb,2.40,.26);
    box('wood',x,1.36,front-.143,outer-jamb,.078,.052,true);
    box('wood',side*(jamb+.065),1.90,front-.03,.13,3.41,.34);
    box('brick',side*outer,.78,0,.27,1.16,7.16);
    box('plaster',side*outer,2.56,0,.27,2.40,7.16);
  }
  box('wood',0,3.58,front,2*jamb+.22,.34,.34);
  box('wood',0,3.96,front,10.64,.36,.29);
  // The south-facing elevation is not documented head-on. Use an enclosing
  // wall behind the open room; the north elevation alone carries round lights.
  box('brick',0,.78,back,10.46,1.16,.26);
  box('plaster',0,2.56,back,10.46,2.40,.26);
  // The photo shows an unlit room beyond the bright porch. Put the shade
  // on actual interior faces, at the back, sides and ceiling of that space.
  const inside=outer-.145,near=front+.145,far=back-.145,lo=.20,hi=3.78;
  const shade=[];
  quad(shade,[-inside,lo,far],[-inside,hi,far],[inside,hi,far],[inside,lo,far]);
  quad(shade,[-inside,lo,near],[-inside,hi,near],[-inside,hi,far],[-inside,lo,far]);
  quad(shade,[inside,lo,near],[inside,lo,far],[inside,hi,far],[inside,hi,near]);
  quad(shade,[-inside,hi,near],[inside,hi,near],[inside,hi,far],[-inside,hi,far]);
  mesh(shade,'dark',true);
  band('wood',14.26,10.49,4.59,.19,.23);
  roofSkirt(17.05,12.35,5.02,12.28,8.25,1.38,.56);
  band('wood',12.30,8.27,6.70,.59,.25);
  band('paint',12.32,8.29,6.65,.32,.256,true);
  for(const side of [-1,1])for(let i=-4;i<=4;i++){
    const x=i*1.31;
    box('wood',x,7.13,side*3.84,.34,.38,.52);
    beam('wood',[x,6.94,side*3.55],[x,7.35,side*4.24],.175);
  }
  box('wood',0,7.44,0,12.64,.27,8.64);
  box('stone',0,7.62,0,12.70,.12,8.70);
  rail(12.14,8.18,7.68);
  columns(11.86,7.91,7.68,10.34,.112,false);
  const upperFront=-2.95,upperBack=2.85,windowY=9.31,windowR=.72;
  wallWithRoundWindow(-3.08,upperFront,3.40,7.68,10.78,windowY,windowR);
  wallWithRoundWindow(3.08,upperFront,3.40,7.68,10.78,windowY,windowR);
  for(const side of [-1,1]){
    box('wood',side*1.37,9.14,upperFront,.12,2.92,.24);
    box('wood',side*4.78,9.20,0,.19,3.04,5.83);
  }
  box('wood',0,10.61,upperFront,2.82,.34,.23);
  box('wood',0,9.20,upperBack,9.61,3.04,.21);
  roofSkirt(14.15,10.03,10.88,10.16,6.50,1.17,.54);
  band('wood',10.21,6.55,12.25,.41,.24);
  for(const side of [-1,1]){
    for(let j=-4;j<=4;j++){
      const x=j*1.14;
      box('wood',x,12.60,side*3.36,.32,.28,.53);
      beam('wood',[x,12.44,side*3.16],[x,12.84,side*3.93],.16);
    }
  }
  // Upper hip-and-gable: the lower part rises on four sides; the two
  // remaining slopes meet the short ridge above the exposed gable ends.
  roofSkirt(12.97,8.62,12.91,7.10,3.54,1.31,.56);
  roofSkirt(7.10,3.54,14.22,7.10,.10,1.24,0,true);
  for(const side of [-1,1]){
    const u=side*3.536,verts=[[u,14.17,-1.77],[u,15.47,0],[u,14.17,1.77]];
    mesh([...verts.flat(),...verts.toReversed().flat()],'wood');
    for(const z of [-1.25,-.69,0,.69,1.25]){
      const h=1.20*(1-Math.abs(z)/1.77);
      box('wood',u+side*.042,14.2+h/2,z,.082,h,.069,true);
    }
  }
  box('tile',0,15.57,0,7.32,.25,.29);
  for(const side of [-1,1]){
    const points=[[3.36,15.56],[3.63,15.62],[3.78,15.82],[3.72,16.00],[3.57,16.045],[3.50,15.95],[3.57,15.87]];
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],[xx,yy]=points[i];
      beam('tile',[side*x,y,0],[side*xx,yy,0],.18);
    }
  }
}

export function addGateTowerRoofSkirt({beam,mesh},w,d,y,innerW,innerD,rise,lift,upperSlopes=false){
    const quad=(list,a,b,c,d)=>list.push(...a,...b,...c,...a,...c,...d);
    const shells=[],rolls=[],edges=[];
    for(let side=0;side<(upperSlopes?2:4);side++){
      const long=side<2,direction=side%2?1:-1;
      const outside=(long?w:d)/2,inside=(long?innerW:innerD)/2;
      const span=t=>outside+(inside-outside)*t;
      const at=(u,t,up=0)=>{
        const across=((long?d:w)*(1-t)+(long?innerD:innerW)*t)/2;
        const h=y+rise*(.43*t+.57*t*t)+lift*Math.abs(u)**6*(1-t)**2+up;
        return long?[u*span(t),h,direction*across]:[direction*across,h,u*span(t)];
      };
      for(let j=0;j<6;j++)for(let i=0;i<20;i++){
        const u=i/10-1,v=(i+1)/10-1,t=j/6,n=(j+1)/6;
        quad(shells,at(u,t),at(v,t),at(v,n),at(u,n));
      }
      for(let i=0;!upperSlopes&&i<28;i++){
        const u=i/14-1,v=(i+1)/14-1;
        const face=[at(u,0,-.035),at(v,0,-.035),at(v,0,-.155),at(u,0,-.155)];
        quad(edges,...(side===1||side===2?face.reverse():face));
      }
      // Keep tile courses parallel as they meet the diagonal hip, instead
      // of fanning the entire row toward a single point at the top.
      const n=Math.floor(outside/.255);
      for(let k=-n;k<=n;k++){
        const along=k*.255;
        const end=outside===inside?1:Math.min(1,(outside-Math.abs(along)-.055)/(outside-inside));
        if(end<=0)continue;
        const profile=(t,dx,h)=>at((along+dx)/span(t),t,h);
        for(let j=0;j<4;j++){
          const t=end*j/4,v=end*(j+1)/4;
          for(const sign of [-1,1]){
            quad(rolls,profile(t,sign*.054,.014),profile(v,sign*.054,.014),profile(v,0,.084),profile(t,0,.084));
          }
        }
        // The visible ends of the rolls form a band of green glazed noses.
        const tip=at(along/outside,0,.012);
        const back=at(along/span(.07),.07,.027);
        if(!upperSlopes&&Math.abs(along)<outside-.14)beam('paint',tip,back,.115);
      }
      if(side<2)for(const sign of [-1,1]){
        for(let j=0;j<5;j++)beam('tile',at(sign,j/5,.10),at(sign,(j+1)/5,.10),.165);
        if(!upperSlopes){
          const tip=at(sign,0,.09),mid=at(sign,.09,.09);
          const end=[tip[0]+sign*.21,tip[1]+.16,tip[2]+direction*.16];
          beam('tile',mid,tip,.13);beam('tile',tip,end,.14);
        }
      }
    }
    mesh(shells,'tile');mesh(rolls,'tile',true);if(edges.length)mesh(edges,'paint',true);
  }
