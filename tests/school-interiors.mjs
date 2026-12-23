import assert from 'node:assert/strict';
import {schoolVisits,schoolActionAt,buildSchoolInterior,createSchoolGuide} from '../dist/school-interiors.js';
const noop=()=>{};
const icons=new Set(),hints=new Set();
globalThis.Path2D=class {constructor(d){assert.match(d,/^M/);icons.add(d);}};
globalThis.document={createElement:()=>{
  const text=[];
  const ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop}),fillText:s=>text.push(s)},
    {get:(target,key)=>target[key]??noop});
  return {text,getContext:()=>ctx};
}};
const tours=schoolVisits();
assert.equal(tours.length,4);
for(const stop of tours){
  const near=({eye:[x,,z]},height=2)=>schoolActionAt(tours,{x,z},height);
  assert.equal(near(stop).inside,true);
  assert.equal(near(stop,100),null);
  const {x,z,yaw,crossed}=stop.entry;
  const dx=Math.sin(yaw),dz=Math.cos(yaw);
  const pt=(depth,side=0)=>({x:x+depth*dx+side*dz,z:z+depth*dz-side*dx});
  assert.ok(Math.abs(Math.hypot(x-stop.eye[0],z-stop.eye[2])-4.3)<.001);
  assert.ok(crossed(pt(-.25),pt(.25)));
  assert.ok(crossed(pt(-.28,1.18),pt(.21,1.32)));
  assert.ok(!crossed(pt(.25),pt(-.25)),'walking out cannot trigger entry');
  assert.ok(!crossed(pt(-.5),pt(-.1)));
  assert.ok(!crossed(pt(-.25,1.5),pt(.25,1.5)),'beside marker');
  assert.ok(!crossed(pt(-.03,-.2),pt(.03,.2)),'lateral pass');
  assert.ok(!crossed(pt(-4),pt(5)),'a jump or fast flyover skips the transition');
  assert.ok(!crossed(pt(0),pt(0)));
  for(const gate of stop.gates)assert.deepEqual(near(gate),{stop,inside:false});
  for(const night of [true,false]){
    const tour=buildSchoolInterior(stop,night);
    const p=tour.camera.position;
    const map=document.createElement('canvas');map.setAttribute=noop;map.hidden=true;
    const guide=createSchoolGuide(stop,map);
    guide.draw(tour.camera);assert.equal(guide.count,0);
    assert.match(guide.hint(tour.room,true),/拖动/);
    for(const room of [...stop.rooms,'二层 · '+stop.upper,'二层 · '+stop.annex]){
      const hint=guide.hint(room,false);
      assert.ok(hint.length<=20);
      assert.equal(guide.hint(room,true),hint);
      hints.add(hint);
    }
    assert.ok(tour.clear(p.x,p.z));
    if(stop.school==='古陶二中'){
      assert.deepEqual(stop.rooms,['地理教室','几何教室','计算机教室']);
      assert.equal(tour.scene.getObjectByName('532 班'),undefined);
      assert.equal(tour.scene.getObjectByName('信息技术课 · 数据图表').count,18);
      for(const [x,name,board] of [[-10,'地理教室','等高线黑板'],[0,'几何教室','勾股定理黑板'],
        [10,'计算机教室'],[23.5,'二层 · 图书阅览室'],[33,'二层 · 美术教室','山水画示范']]){
        tour.walk(x-p.x,0);tour.walk(0,-6);
        assert.equal(tour.room,name);
        assert.ok(Math.abs(p.y-(x>=20?5.41:1.61))<.01);
        guide.draw(tour.camera);
        if(board){
          const map=tour.scene.getObjectByName(board).material.map,start=map.version;
          assert.match(tour.action,/1\/3/);
          tour.interact();assert.match(tour.action,/2\/3/);
          tour.interact();assert.match(tour.action,/3\/3/);
          tour.interact();assert.match(tour.action,/1\/3/);
          assert.equal(map.version,start+3);
        }else if(x===10){
          tour.interact();assert.match(tour.action,/柱状图/);tour.endInspection();
        }else{
          assert.match(tour.action,/立体书/);tour.interact();
          assert.equal(tour.view.name,'古城立体书特写');tour.endInspection();
        }
        tour.walk(0,4.25-p.z);
      }
      assert.equal(guide.count,5);
      tour.walk(-p.x,0);tour.walk(0,3);assert.ok(tour.atExit);
      tour.dispose();
      continue;
    }
    const second=stop.school==='平遥二中';
    const lobby=second?'一层大厅 · 2023 级报到场景':'参观走廊';
    assert.equal(tour.room,lobby);
    const emblems=tour.scene.getObjectsByProperty('name','门楣纹章');
    assert.equal(emblems.length,2);assert.deepEqual(emblems[0].material.map.image.text,[]);
    tour.walk(0,1.85);assert.equal(tour.room,'门厅 · 通往校园');
    assert.ok(!tour.atExit);guide.draw(tour.camera);assert.equal(guide.count,0);
    tour.walk(2,0);assert.ok(p.x<.8,'door jamb stops lateral travel');
    tour.walk(-p.x,0);tour.walk(0,4.25-p.z);assert.equal(tour.room,lobby);
    for(const name of ['报到卡领取','衔接教材领取','532 班'])
      assert.equal(!!tour.scene.getObjectByName(name),second);
    for(const [title,count] of [['毛笔笔锋',24],['书法米字格',6],['文房用具',126]]){
      const tools=tour.scene.getObjectByName(title);
      assert.equal(tools?.count??0,second?count:0);
      if(!tools)continue;
      assert.ok(tools.instanceMatrix.array.every(Number.isFinite));
      if(title==='书法米字格'){
        assert.deepEqual(tools.material.map.image.text,[]);
        for(let j=0;j<count;j++){
          const [x,y,z]=tools.instanceMatrix.array.slice(j*16+12,j*16+15);
          assert.ok(y>.806&&y<.815&&!tour.clear(x,z));
          assert.ok(tour.clear(x+Math.sign(-10-x)*1.74,z),'open aisle beside writing desk');
        }
      }
    }
    const strip=tour.scene.getObjectByName('八法笔势示范');
    assert.equal(!!strip,second);
    if(strip)assert.deepEqual(strip.material.map.image.text,[]);
    const screens=tour.scene.getObjectByName('信息技术课 · 数据图表');
    assert.equal(screens?.count??0,second?18:0);
    assert.equal(tour.scene.getObjectsByProperty('name','个性化学习长廊').length,second?2:0);
    if(second){
      assert.ok(screens.instanceMatrix.array.every(Number.isFinite));
      for(const side of [-1,1]){
        for(const j of [-1,0,1]){
          assert.ok(!tour.clear(side*6.7+j*1.02,2.195));
          assert.ok(tour.clear(side*6.7+j*1.02,3.01));
        }
        tour.walk(side*6.7,0);assert.equal(tour.room,'个性化学习长廊');
        tour.walk(-side*6.7,0);assert.equal(tour.room,lobby);
        assert.equal(tour.clear(side*2.87,2.04),false);
        assert.equal(tour.clear(side*2.87,2.93),true);
      }
    }
    assert.equal(tour.scene.getObjectsByProperty('name','楼梯扶手').length,2);
    const stairWorks=['星空圆饰','体育圆饰','飘漆扇面'];
    const kind=stairWorks[tours.indexOf(stop)];
    const prints=stairWorks.flatMap(name=>tour.scene.getObjectsByProperty('name',name));
    assert.equal(prints.length,3);
    assert.equal(new Set(prints.map(item=>item.material.map)).size,3);
    for(const [n,item] of prints.entries()){
      assert.equal(item.name,kind);
      assert.deepEqual(item.material.map.image.text,[],'stair artwork contains no labels');
      assert.ok(item.position.y>1.6&&(!n||item.position.y>prints[n-1].position.y+1));
      assert.ok(item.position.z<1.4&&tour.clear(item.position.x,1.88));
      if(kind==='飘漆扇面'){
        assert.equal(item.geometry.index.count,32*6);
        assert.ok(item.geometry.getAttribute('normal').array.every(Number.isFinite));
        assert.ok(item.geometry.getAttribute('position').getZ(2)>.04);
      }
    }
    const ribs=tour.scene.getObjectsByProperty('name','漆扇扇骨');
    assert.equal(ribs.reduce((total,fan)=>total+fan.count,0),kind==='飘漆扇面'?51:0);
    assert.equal(tour.scene.getObjectByName('星轨铜钉')?.count??0,kind==='星空圆饰'?18:0);
    assert.ok(tour.scene.getObjectByName(stop.upper));
    const upperFloor=tour.scene.getObjectByName('二层地面');
    assert.equal(upperFloor.position.y,3.8);
    assert.equal(upperFloor.material.map.image.width,1000);
    const docking=tour.scene.getObjectByName('神舟九号与天宫一号交会对接模型');
    assert.equal(!!docking,stop.school==='平遥中学');
    if(docking){
      assert.equal(docking.children.length,16);
      assert.ok(!tour.clear(docking.position.x,docking.position.z));
      for(let z=-5.9;z<0;z+=.1)assert.ok(tour.clear(-7.61,z),'both exhibits leave a viewing aisle');
    }
    const beads=tour.scene.getObjectByName('书院算盘珠');
    assert.equal(beads?.count??0,stop.upper==='超山书院'?3*13*7:0);
    if(beads)assert.ok(beads.instanceMatrix.array.every(Number.isFinite));
    const start=p.clone();
    tour.walk(14,0);
    for(let i=0;i<95;i++){
      const y=p.y;
      tour.walk(.1,0);
      assert.ok(p.y>=y&&p.y-y<.06,'continuous climb');
      if(i===52){
        const z=p.z;tour.walk(0,-4);
        assert.ok(p.z>1.6,'no shortcut through stair wall');tour.walk(0,z-p.z);
      }
    }
    assert.equal(tour.room,'二层平台');
    assert.ok(Math.abs(p.y-5.41)<.001);
    if(beads){
      const original=beads.instanceMatrix.array.slice(),row=i=>beads.instanceMatrix.array[i*16+14];
      const readDesk=k=>{
        let value=0;
        for(let i=0;i<273;i++){
          const delta=row(i)-original[i*16+14];
          if(Math.abs(delta)<.0001)continue;
          assert.equal(Math.floor(i/91),k,'only the nearest desk changes');
          const rod=Math.floor(i%91/7);
          assert.ok([5,6].includes(rod));
          assert.ok(i%7===1?delta>0:delta<0,'counted beads approach the beam');
          value+=(rod===5?10:1)*(i%7===1?5:1);
        }
        return value;
      };
      tour.walk(0,.69-p.z);
      for(const [k,x,a,b] of [[2,22.14,24,-7],[1,19.52,8,6],[0,16.9,3,4]]){
        tour.walk(x-p.x,0);assert.ok(Math.abs(p.x-x)<.01);
        const originalEye=p.clone();
        assert.match(tour.action,/珠算/);
        tour.interact();tour.animate(.2);
        assert.equal(tour.view.name,'珠算特写');
        assert.ok(Math.abs(tour.view.position.x-x)<.01);
        assert.equal(tour.action,'拨珠中');
        tour.interact();tour.animate(.3);assert.equal(readDesk(k),a);
        tour.camera.aspect=.45;assert.equal(tour.view.aspect,.45);
        tour.interact();tour.animate(.5);assert.equal(readDesk(k),a+b);
        assert.equal(tour.action,(a+b)+' · 归零');
        tour.interact();assert.ok(p.equals(originalEye)&&tour.view===tour.camera);
        assert.deepEqual(beads.instanceMatrix.array,original);
      }
      tour.interact();tour.animate(.1);
      tour.walk(23.5-p.x,0);assert.ok(tour.view===tour.camera);
      assert.deepEqual(beads.instanceMatrix.array,original);
      tour.walk(0,start.z-p.z);
    }
    tour.walk(0,stop.upper==='超山书院'?-8.32:-7.4);
    assert.equal(tour.room,'二层 · '+stop.upper);
    guide.draw(tour.camera);assert.equal(guide.count,1);
    assert.equal(map.text.length,0);
    map.hidden=false;guide.draw(tour.camera);assert.equal(guide.count,1);
    assert.ok(map.text.some(label=>label.includes('1 / 5')));
    assert.ok(map.text.includes(stop.upper));
    assert.ok(p.z< -3);
    if(second){
      const here=p.clone();
      for(const [x,title] of [[21.19,'城隍庙戏楼'],[17.43,'县衙大门']]){
        tour.walk(x-p.x,0);assert.equal(tour.action,'立体书 · '+title);
        const leaves=tour.scene.getObjectsByProperty('name',title+'纸景');
        assert.equal(leaves.length,3);
        assert.ok(leaves.every(leaf=>leaf.rotation.x===Math.PI/2&&leaf.material.map.image.text.length===0));
        tour.interact();tour.animate(.55);
        assert.equal(tour.action,'合上 · '+title);
        assert.equal(tour.view.name,'古城立体书特写');
        assert.ok(leaves[0].rotation.x<leaves[1].rotation.x&&leaves[1].rotation.x<leaves[2].rotation.x);
        tour.animate(.51);assert.ok(leaves.every(leaf=>leaf.rotation.x===0));
        for(const aspect of [.47,1.85]){
          tour.camera.aspect=aspect;
          const close=tour.view;close.updateMatrixWorld();
          for(const leaf of leaves){
            leaf.updateMatrixWorld();
            const pos=leaf.geometry.attributes.position;
            for(let n=0;n<pos.count;n++){
              const v=leaf.localToWorld(p.clone().fromBufferAttribute(pos,n)).project(close);
              assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<=1,'paper leaf inside the frame');
            }
          }
        }
        tour.interact();assert.ok(tour.view===tour.camera);
        tour.interact();tour.animate(.29);tour.walk(.12,0);
        assert.ok(tour.view===tour.camera&&leaves.every(leaf=>leaf.rotation.x===Math.PI/2));
      }
      tour.walk(here.x-p.x,0);
    }
    const glass=tour.scene.getObjectByName('练功房镜墙');
    assert.equal(!!glass,stop.upper==='舞蹈练功房');
    let targetReleases=0;
    if(glass){
      const lights=tour.scene.getObjectByName('练功房八拍灯');
      assert.equal(lights.count,16);
      const colors=()=>lights.instanceColor.array.slice();
      const idle=colors();
      assert.match(tour.action,/80/);
      tour.interact();const first=colors();assert.notDeepEqual(first,idle);
      tour.animate(.75);assert.notDeepEqual(colors(),first);
      tour.animate(.75*7);assert.deepEqual(colors(),first);
      tour.interact();tour.animate(.5);assert.notDeepEqual(colors(),first);
      tour.interact();assert.deepEqual(colors(),idle);
      const previous={},probe={target:previous,getRenderTarget(){return this.target;},
        setRenderTarget(next){this.target=next;},frames:0,
        render(scene,eye){
          if(!this.frames)this.target.addEventListener('dispose',()=>targetReleases++);
          this.frames++;assert.equal(glass.visible,false);
          assert.equal(this.target.texture,glass.material.map);
          assert.ok(Math.abs(eye.position.z+p.z-2*glass.position.z)<.0001);
          eye.updateMatrixWorld();
          for(const sign of [-1,1]){
            const corner=glass.position.clone();
            corner.x+=sign*glass.geometry.parameters.width/2;
            corner.y+=sign*glass.geometry.parameters.height/2;
            corner.project(eye);
            assert.ok(Math.abs(corner.x+sign)<.0001&&Math.abs(corner.y-sign)<.0001);
          }
        }};
      tour.prepareView(probe);tour.prepareView(probe);
      assert.equal(probe.frames,1,'stationary mirror reuses the frame');
      assert.ok(glass.visible&&probe.target===previous);
      tour.interact();tour.prepareView(probe);assert.equal(probe.frames,2);
      tour.walk(-.1,0);
      assert.throws(()=>tour.prepareView({...probe,render(){throw Error('probe');}}),/probe/);
      assert.ok(glass.visible);tour.walk(.1,0);
    }
    tour.walk(-3.9,0);
    assert.ok(p.x<20&&Math.abs(p.y-5.41)<.001,'upper room walking height');
    tour.walk(23.5-p.x,0);
    tour.walk(0,start.z-p.z);
    assert.equal(tour.room,'二层平台');
    if(glass){
      tour.animate(.02);
      tour.walk(0,-4.4);assert.match(tour.action,/80/);tour.walk(0,start.z-p.z);
    }
    assert.ok(map.text.includes(stop.annex));
    assert.equal(tour.scene.getObjectByName('二层东厅地面').position.y,3.8);
    tour.walk(3,0);assert.equal(tour.room,'二层连廊');
    tour.walk(0,-7);assert.ok(p.z>1.5,'no step into light well');
    tour.walk(0,3.2-p.z);tour.walk(33-p.x,0);
    tour.walk(0,-8.6);
    assert.equal(tour.room,'二层 · '+stop.annex);
    assert.ok(p.z< -5.3&&Math.abs(p.y-5.41)<.001);
    guide.draw(tour.camera);assert.equal(guide.count,2);
    assert.ok(!tour.clear(30.52,-5.3)&&!tour.clear(35.48,-5.3),'east room furniture stops walking');
    assert.ok(!tour.clear(28,-4)&&!tour.clear(38,-4));
    assert.ok(tour.clear(33,-5.3),'open aisle through annex');
    const projection=tour.scene.getObjectByName('校园纪事投影');
    assert.equal(!!projection,second);
    if(projection){
      assert.equal(tour.scene.getObjectByName('会议室茶盏').count,40);
      const map=projection.material.map,bar=tour.scene.getObjectByName('幕布底杆');
      const top=bar.position.y,height=projection.geometry.parameters.height;
      assert.equal(tour.action,'放下幕布');assert.equal(projection.visible,false);
      for(const title of ['新生报到','就业实践基地签约','优质生源基地授牌']){
        map.image.text.length=0;tour.interact();tour.animate(.36);
        assert.ok(projection.visible&&map.image.text.includes(title));
        if(title==='新生报到')assert.ok(Math.abs(projection.scale.y-.5)<1e-6);
        assert.equal(map.repeat.y,projection.scale.y);
        assert.ok(Math.abs(projection.position.y+projection.scale.y*height/2-top)<1e-6);
        tour.animate(.36);assert.equal(projection.scale.y,1);
        assert.ok(Math.abs(top-height-bar.position.y)<1e-6);
      }
      assert.equal(tour.action,'收起幕布');
      tour.interact();tour.animate(.9);
      assert.ok(!projection.visible&&bar.position.y===top);
      assert.equal(projection.material.map,map);
    }
    const folio=tour.scene.getObjectByName('平遥风物图册');
    assert.equal(!!folio,stop.annex==='古籍室');
    if(folio){
      const {position,uv}=folio.geometry.attributes;
      const initial=position.array.slice(),layout=uv.array.slice();
      const map=folio.material.map;
      assert.deepEqual(map.image.text,[]);
      assert.equal(tour.action,'翻页 · 市楼金井');
      for(const title of ['河桥野望','超峰晓月','书院弦歌','市楼金井']){
        tour.interact();tour.animate(.325);tour.interact();
        assert.equal(tour.action,'翻阅中');
        assert.ok(position.array.every(Number.isFinite));
        assert.ok(Math.max(...position.array.filter((_,j)=>j%3===1))>5.2);
        assert.deepEqual(position.array.slice(initial.length/4),initial.slice(initial.length/4));
        tour.animate(.325);
        assert.equal(tour.action,'翻页 · '+title);
        assert.ok(uv.array.every(v=>v>=0&&v<=1));
        assert.equal(folio.material.map,map);
      }
      assert.deepEqual(position.array,initial);assert.deepEqual(uv.array,layout);
      tour.walk(.55,0);
      assert.equal(tour.action,'翻页 · 超峰晓月','nearest volume is selected');
      tour.walk(-.55,0);
    }
    const bed=tour.scene.getObjectByName('客房练习床');
    assert.equal(!!bed,stop.annex==='客房实训室');
    if(bed){
      const demo=tour.scene.getObjectByName('客房示范床');
      const names=['铺单','套被','整枕'];
      const runner=bed.getObjectByName('团花床尾巾');
      assert.deepEqual(runner.material.map.image.text,[]);
      bed.traverse(o=>{
        if(o.isMesh)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
      });
      for(const stage of [0,1,2,3]){
        assert.equal(tour.action,stage===3?'已完成 · 重练':'左床'+names[stage]+' '+(stage+1)+'/3');
        names.forEach((name,i)=>{
          assert.equal(bed.getObjectByName(name).visible,i<stage);
          assert.ok(demo.getObjectByName(name).visible);
        });
        tour.interact();
      }
      assert.equal(tour.action,'左床铺单 1/3');
      assert.ok(!bed.getObjectByName('铺单').visible);
    }
    assert.ok(stop.keywords.includes(stop.annex));
    tour.walk(0,3.4-p.z);tour.walk(5,0);assert.ok(p.x<37.7);
    tour.walk(23.5-p.x,0);tour.walk(0,start.z-p.z);
    tour.walk(-23.5,0);
    assert.ok(p.distanceTo(start)<.001,'walk down and return to lobby');
    const batch=tour.scene.getObjectByName('室内建筑与家具');
    assert.ok(batch.count>250);
    assert.ok(tour.scene.getObjectByName('校舍地面').material.map);
    const leaves=tour.scene.getObjectsByProperty('name','四联山水漆屏');
    assert.equal(leaves.length,stop.rooms.includes('漆器展厅')?4:0);
    for(const [i,leaf] of leaves.entries()){
      assert.deepEqual(leaf.material.map.image.text,[]);
      assert.equal(Math.sign(leaf.rotation.y),i%2?1:-1);
      assert.ok(!tour.clear(leaf.position.x,leaf.position.z));
      assert.ok(tour.clear(leaf.position.x,-6.54));
    }
    const dishes=tour.scene.getObjectsByProperty('name','推光漆盘');
    assert.equal(dishes.length,stop.rooms.includes('漆器展厅')?3:0);
    for(const dish of dishes){
      assert.equal(dish.count,3);
      assert.deepEqual(dish.material.map.image.text,[]);
      assert.ok(dish.geometry.attributes.uv.array.every(v=>v>=0&&v<=1));
      for(const i of [1,2]){
        const [x,y,z]=dish.instanceMatrix.array.slice(i*16+12,i*16+15);
        assert.ok(y>.8&&y<.81&&!tour.clear(x,z));
        assert.ok(tour.clear(Math.sign(x)*.7,z),'central workshop aisle');
      }
    }
    assert.equal(tour.scene.getObjectByName('漆艺画笔与调色碟')?.count??0,dishes.length?132:0);
    if(stop.rooms.includes('漆器展厅')){
      const lids=tour.scene.getObjectsByProperty('name','描金漆盒盖');
      assert.equal(lids.length,12);
      for(const lid of lids)assert.deepEqual(lid.material.map.image.text,[]);
    }
    const studies=tour.scene.getObjectsByProperty('name','艺术教育馆图案');
    assert.deepEqual(studies.map(m=>m.userData.motif),stop.rooms.includes('艺术教育馆')?
      ['梅枝','松鹤','古城雪景','水乡','荷塘拱桥']:[]);
    for(const picture of studies){
      assert.deepEqual(picture.material.map.image.text,[]);
      assert.ok(tour.clear(picture.position.x,-6.98),'gallery viewing space');
    }
    const pictures=tour.scene.getObjectsByProperty('name','室内画面');
    assert.ok(pictures.length>2);
    for(const picture of pictures){
      const labels=picture.material.map.image.text;
      if(labels.length)assert.match(labels[0],/数学|导游实训/,'only teaching materials use text');
    }
    assert.ok(batch.instanceMatrix.array.every(Number.isFinite));
    for(const [index,name] of stop.rooms.entries()){
      const x=(index-1)*10;
      tour.walk(x-p.x,0);
      assert.ok(Math.abs(p.x-x)<.01);
      if(name==='校史展厅'){
        tour.walk(0,-9);assert.ok(p.z< -2&&p.z> -2.5,'stop at temple model');
        tour.walk(2.32,0);tour.walk(0,-4);
        assert.ok(p.z< -5.9,'walk around display');
        tour.walk(0,-1.25-p.z);tour.walk(x-p.x,0);
        tour.walk(0,4.25-p.z);
      }
      tour.walk(0,-5.5);
      if(name==='校史展厅')tour.walk(-2.32,0);
      tour.walk(0,-3.5);
      assert.ok(p.z< -4.5);
      assert.equal(tour.room,name);
      const lesson={
        校史展厅:['百年校史年表','校史',['励志中学创办','获赠神舟九号与天宫一号对接模型','励志园落成']],
        普通教室:['三角函数黑板','函数图像',['y = sin x','y = cos x','y = sin 2x']],
        文旅实训室:['导游实训投影','课件',['古城墙','日昇昌票号','文庙学宫']]
      }[name];
      if(lesson){
        const [title,subject,topics]=lesson;
        const display=tour.scene.getObjectByName(title).material.map;
        const version=display.version;
        assert.equal(tour.action,subject+' 1/3');
        for(const next of [2,3,1]){
          display.image.text.length=0;
          tour.interact();assert.equal(tour.action,subject+' '+next+'/3');
          assert.ok(display.image.text.includes(topics[next-1]));
        }
        assert.equal(display.version,version+3);
      }else if(name==='艺术教育馆'||name==='推光漆艺工坊'){
        const gallery=name==='艺术教育馆';
        const works=gallery?studies:dishes;
        const pos=p.clone(),label=gallery?'看展画':'赏漆盘';
        assert.equal(tour.action,label);
        for(const [i,work] of works.entries()){
          tour.interact();tour.animate(.57);
          assert.ok(tour.action.includes(work.userData.motif+' '+(i+1)+'/'+works.length));
          assert.equal(tour.view.name,gallery?'展画特写':'漆盘特写');
          for(const aspect of [.47,1.78]){
            tour.camera.aspect=aspect;
            const eye=tour.view;
            eye.updateMatrixWorld();work.updateMatrixWorld();
            const point=p.clone(),matrix=work.matrixWorld.clone();
            if(!gallery)work.getMatrixAt(1,matrix);
            const attr=work.geometry.getAttribute('position');
            for(let j=0;j<attr.count;j++){
              point.fromBufferAttribute(attr,j).applyMatrix4(matrix).project(eye);
              assert.ok(Math.max(Math.abs(point.x),Math.abs(point.y),Math.abs(point.z))<1);
            }
          }
        }
        tour.interact();assert.equal(tour.action,label);
        assert.ok(tour.view===tour.camera&&p.equals(pos));
        tour.interact();
      }else if(name==='书法教室'){
        const brush=tour.scene.getObjectByName('示范毛笔'),ink=tour.scene.getObjectByName('八法临写');
        const map=ink.material.map;
        assert.equal(tour.action,'八法示范');
        tour.interact();
        assert.equal(tour.view.name,'八法特写');
        const start=map.version;
        for(let j=0;j<8;j++){
          tour.animate(.32);
          assert.ok(tour.action.includes((j+1)+'/8'));
          assert.ok(brush.visible&&ink.visible);
          assert.ok(Math.abs(brush.position.x-ink.position.x-(j-3.5)*.1398)<.07);
          assert.ok(Math.abs(brush.position.y-.812)<.001);
          tour.animate(.5);
        }
        tour.animate(.01);assert.equal(tour.action,'完成 · 收起');
        assert.ok(ink.visible&&!brush.visible&&map.version>start);
        assert.deepEqual(map.image.text,[]);
        tour.interact();assert.ok(!ink.visible&&!brush.visible&&tour.view===tour.camera);
        tour.interact();
      }else if(name==='藏书馆'){
        const covers=tour.scene.getObjectsByProperty('name','赠书主题封面');
        assert.deepEqual(covers.map(m=>m.material.map.image.text[0]),['太岳革命根据地教育简史','中国著名中学']);
        assert.deepEqual(tour.scene.getObjectByName('镇尺嵌花').material.map.image.text,[]);
        for(const title of ['太岳革命根据地教育简史','中国著名中学','镇尺']){
          tour.interact();assert.equal(tour.view.name,'藏书特写');
          assert.ok(tour.action.includes(title));
        }
        tour.interact();assert.ok(tour.view===tour.camera);tour.interact();
      }else if(name==='计算机教室'){
        const tex=screens.material.map;
        const version=tex.version;
        for(const label of ['柱状图','折线图','环形图']){
          tex.image.text.length=0;
          tour.interact();assert.ok(tour.action.includes(label));
          assert.equal(tour.view.name,'数据图表特写');
          assert.deepEqual(tex.image.text,['15%','25%','10%','30%','20%']);
        }
        tour.interact();assert.equal(tex.version,version+4);
        assert.ok(tour.view===tour.camera);tour.interact();
      }else if(name==='漆器展厅'){
        const hinge=tour.scene.getObjectByName('首饰盒铰盖');
        const trays=tour.scene.getObjectsByProperty('name','首饰盒抽屉');
        const start=trays[0].position.z;
        assert.equal(trays.length,2);assert.equal(hinge.rotation.x,0);
        tour.interact();assert.equal(tour.view.name,'首饰盒特写');
        tour.interact();tour.animate(.23);
        assert.ok(hinge.rotation.x<0&&hinge.rotation.x>-1.86);
        tour.animate(.45);assert.equal(hinge.rotation.x,-1.86);
        for(let j=0;j<2;j++){
          assert.equal(trays[j].position.z,start);
          tour.interact();tour.animate(.6);assert.ok(trays[j].position.z>start+.16);
        }
        assert.ok(trays[0].position.z>trays[1].position.z);
        tour.interact();assert.ok(tour.view===tour.camera);
        assert.ok(trays.every(m=>m.position.z===start)&&hinge.rotation.x===0);
        tour.interact();tour.interact();tour.animate(.32);
      }else assert.fail('missing room activity for '+name);
      guide.draw(tour.camera);assert.equal(guide.count,index+3);
      tour.walk(0,3.5);
      assert.ok(tour.view===tour.camera,'walking closes the inspection lens');
      if(name==='校史展厅')tour.walk(2.32,0);
      tour.walk(0,5.5);
      assert.equal(tour.room,index===1?lobby:'参观走廊');
      assert.equal(tour.action,undefined);
      tour.walk(2,0);tour.walk(0,-20);
      assert.ok(p.z>1,'solid wall beside doorway');
      tour.walk(0,20);assert.ok(p.z<4.7);
      tour.walk(0,4.25-p.z);
    }
    tour.walk(-p.x,0);tour.walk(0,-3.98);
    tour.walk(0,-1.75);tour.walk(4,0);
    assert.ok(p.x<2,'furniture blocks the player');
    tour.walk(0,4.25-p.z);tour.walk(-p.x,0);tour.walk(0,12);
    assert.ok(tour.atExit&&p.z<7.08);
    tour.dispose();tour.dispose();
    assert.equal(targetReleases,glass?1:0);
  }
  console.log(stop.name,'day/night, doorways, furniture, walls and return passed');
}

for(const [mode,season] of [['rain','autumn'],['snow','winter'],['storm','summer'],['fog','spring'],['clear','winter']]){
  const tour=buildSchoolInterior(tours[0],false,mode,season);
  const panes=tour.scene.getObjectsByProperty('name','窗外树影');
  assert.ok(panes.length>=13);
  const fx=tour.scene.getObjectByName('窗外飞雪')||tour.scene.getObjectByName('窗外雨丝');
  assert.equal(!!fx,['rain','snow','storm'].includes(mode));
  assert.equal(tour.scene.getObjectByName('雨天撑伞'),undefined);
  if(fx){
    assert.equal(fx.name,mode==='snow'?'窗外飞雪':'窗外雨丝');
    assert.equal(fx.geometry.index.count,panes.length*6);
    const p=fx.geometry.attributes.position;
    for(const [i,pane] of panes.entries()){
      const {width,height}=pane.geometry.parameters;
      for(let j=0;j<4;j++){
        const local=pane.worldToLocal(pane.position.clone().fromBufferAttribute(p,i*4+j));
        assert.ok(Math.abs(local.z-.005)<.0001);
        assert.ok(Math.abs(local.x)<=width/2+.0001&&Math.abs(local.y)<=height/2+.0001);
      }
    }
    const texture=fx.material.map;let disposed=false;
    texture.addEventListener('dispose',()=>disposed=true);
    tour.animate(.1);assert.ok(texture.offset.y>0);
    tour.dispose();assert.equal(disposed,true);
  }else{tour.animate(.1);tour.dispose();}
}
console.log('Indoor rain, snow, fog and storm use window boundaries and release resources');

// A second visit must not inherit a rain texture, a changed lesson or a
// disposed backing store. Count source RGBA pixels, not driver allocations.
for(const stop of tours){
  const previous=new Set();
  for(const mode of ['rain','snow']){
    const visit=buildSchoolInterior(stop,mode==='snow',mode);
    const releases=new Map(),textures=new Set(),windows=new Set();
    let references=0,bytes=0;
    visit.scene.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const map=mesh.material.map;
      if(map){
        references++;
        assert.ok(!previous.has(map));
        if(map.isCanvasTexture&&!textures.has(map))bytes+=map.image.width*map.image.height*4;
        textures.add(map);
        if(mesh.name==='窗外树影'){
          assert.ok(!windows.has(map),'each window retains its own view');
          windows.add(map);
        }
      }
      for(const object of [mesh.geometry,mesh.material,map,mesh.isInstancedMesh?mesh:null]){
        if(!object||releases.has(object))continue;
        releases.set(object,0);
        object.addEventListener('dispose',()=>releases.set(object,releases.get(object)+1));
      }
    });
    assert.ok(references>textures.size,'identical prints share their texture');
    assert.ok(bytes<100*1024*1024,'source textures below 100 MiB per visit');
    if(mode==='rain')console.log(stop.school,'rain canvas RGBA estimate:',(bytes/1048576).toFixed(1),'MiB');
    visit.dispose();visit.dispose();
    assert.ok([...releases.values()].every(n=>n===1),'release each resource once');
    for(const map of textures){
      if(map.isRenderTargetTexture)assert.equal(map.image.width*map.image.height,864*320);
      else assert.equal(map.image.width*map.image.height,1);
      previous.add(map);
    }
  }
}

// A click to turn in the building must never select the exterior behind it.
const {attachLandmarkUI}=await import('../dist/landmarks/LandmarkManager.js');
const canvas=new EventTarget();
canvas.getBoundingClientRect=()=>({left:0,top:0,width:800,height:600});
globalThis.document=Object.assign(new EventTarget(),{createElement:()=>({}),getElementById:()=>new EventTarget()});
let picks=0,indoors=true;
attachLandmarkUI({manager:{entries:new Map(),pick(){picks++;}},canvas,world:{append:noop},canPick:()=>!indoors});
function click(){
  for(const type of ['pointerdown','pointerup'])
    canvas.dispatchEvent(Object.assign(new Event(type),{isPrimary:true,button:0,pointerId:3,clientX:250,clientY:160}));
}
click();assert.equal(picks,0);
indoors=false;click();assert.equal(picks,1);
console.log('Indoor artwork, lecture boards and exterior picking isolation passed');

assert.equal(icons.size,18);assert.equal(hints.size,18);
