import {createArchitecture} from './architecture.js';
import {createRoadClearance,clearanceRect} from '../road-clearance.js';
import {citySurfaceRoads} from '../city-extension.js';
import {heritageWorld} from './data.js';
import {pointInRing} from '../geography.js';

// Site boundaries follow traced imagery. Individual bays, roof heights and
// furniture are intentionally approximate; no people or replacement sculptures.
export function createHeritageTemple(materials,record){
 const a=createArchitecture(materials),{w,d}=record.site,half=d/2,axis=record.id==='shuanglin'?-10:0;
 a.courtyard(w-5,d-5,5,axis);
 const rows=record.id==='chenghuang'
  ?[[half-8,20,8,4.8,'城隍廟'],[half-25,19,10,5.4,null],[5,22,13,5.8,null],[-16,25,14,6.4,'城隍殿'],[-half+11,22,11,5.1,'寢殿']]
  :record.id==='qingxu'
  ?[[half-16,23,9,5.2,'龍虎殿'],[5,20,11,5.3,null],[-18,26,13,6.1,'三清殿'],[-half+9,23,10,5.0,'純陽宮']]
  :record.id==='shuanglin'
  ?[[43,26,10,5.0,'天王殿'],[14,26,11,5.5,'釋迦殿'],[-33,29,15,7.0,'大雄寶殿'],[-59,25,10,5.7,'娘娘殿']]
  :[[half-9,23,10,5,'天王殿'],[0,22,17,5.1,'萬佛殿'],[-half+9,26,11,5.1,null]];
 for(const [z,ww,dd,h,title] of rows){
   const early=record.id==='zhenguo'&&z===0;
   a.hall({x:axis,z,w:ww,d:dd,h,base:early?.65:.5,bays:early?3:5,hip:early||record.id==='chenghuang',through:true,painted:record.id==='chenghuang',wall:early?'red':'brick',mat:record.id==='chenghuang'?'green':'tile'});
   if(title)a.plaque(title,axis,h-.2,z+dd/2+.35,Math.min(5,ww*.22),1.05);
   if(!early&&record.id!=='shuanglin')for(const x of [-ww*.33,ww*.33])a.lamp(x,h-1.1,z+dd/2+.4,.8);
   if(early){
     // Monumental projecting bracket arms and deep timber eaves distinguish the
     // early hall from the smaller later halls. Artistic, not structural detail.
     for(const side of [-1,1])for(const x of [-11,-3.67,3.67,11])for(let level=0;level<5;level++) {
       a.box('wood',x,4.5+level*.23,side*8.3,.45+level*.34,.18,1.0+level*.55,0,true);
       a.box('ivory',x,4.4+level*.23,side*8.3,.25,.12,.75+level*.45,0,true);
     }
   }
 }
 if(record.id==='qingxu')a.gate('清虛觀',0,half-4,9.6,5.1);
 if(record.id==='shuanglin')a.gate('雙林寺',axis,half-5,10,5.1);
 if(record.id==='zhenguo'){
   a.plaque('鎮國寺',0,3.9,half-3.6,4.8,1.0);
   a.hall({z:-half+9,w:20,d:8,h:3.2,base:7.3,bays:5,hip:false});a.plaque('三佛樓',0,9.8,-half+13.3,3.9,.9);
 }
 // Side halls use the same site-specific courtyard spacing, not a tiled city grid.
 const sideX=w/2-7.5,sideRows=record.id==='zhenguo'?[18,-18]:[half-25,4,-half+24];
 for(const s of [-1,1])for(const z of sideRows)a.hall({x:s*sideX,z,w:record.id==='zhenguo'?12:16,d:7,h:3.6,bays:3,yaw:s*Math.PI/2});
 for(let i=0;i<rows.length-1;i++){
   const near=rows[i][0]-rows[i][2]/2-1,far=rows[i+1][0]+rows[i+1][2]/2+1;
   if(near>far)for(const s of [-1,1])a.tree(axis+s*Math.min(9,w*.2),(near+far)/2,record.id==='zhenguo'?9.3:6.1,1.5);
 }
 a.path(axis,0,3.2,d-5);
 for(const s of [-1,1]){a.stele(axis+s*(w*.24),half-13,2.3);a.rail(axis+s*3.0,half-5,axis+s*3.0,half-12,.05,'wood');}
 a.burner(axis+(record.id==='zhenguo'?6:5),rows[1][0]+rows[1][2]/2+2,.12);
 if(record.id==='chenghuang'){
   // Entrance reference: tall vermilion posts, a second green eave and hexagonal windows.
   const z=half-8;
   a.hall({z,w:14,d:5,h:2.1,base:6.25,bays:3,open:true,hip:true,mat:'green',painted:true});
   for(const side of [-1,1]){
     a.column(side*9.1,.4,z+4.35,4.75,.22,'red');
     a.box('stone',side*9.1,.38,z+4.35,.82,.60,.82);
     const x=side*6.2,cy=3.45,v=z+4.17;
     a.box('dark',x,cy,v,1.05,.98,.06,0,true);
     for(let k=0;k<6;k++){
       const aa=k*Math.PI/3,bb=(k+1)*Math.PI/3;
       a.beam([x+.64*Math.cos(aa),cy+.64*Math.sin(aa),v+.06],[x+.64*Math.cos(bb),cy+.64*Math.sin(bb),v+.06],.11,'stone');
     }
     for(let zz=half-4;zz>half-19;zz-=.85)a.box('plaster',side*2.25,.15,zz,.32,.09,.8,0,true);
     a.box('stone',side*7.7,.28,half-3,1.6,.4,1.25);
     a.box('earth',side*7.7,.50,half-3,1.35,.045,1.0);
     a.tree(side*16.5,half-10,5.6,1.5);
   }
 }
 const root=a.finish();root.userData.heritage.approximate=true;
 if(record.site.outside){
   const surround=createArchitecture(materials),roads=createRoadClearance(citySurfaceRoads);
   const toLocal=([x,z])=>{x-=record.position[0];z-=record.position[1];return [x*Math.cos(record.rotation)-z*Math.sin(record.rotation),x*Math.sin(record.rotation)+z*Math.cos(record.rotation)];};
   for(const zone of record.site.context){
     const ring=zone.ring.map(toLocal);surround.groundPolygon(ring,zone.kind,.04);
     const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
     if(zone.kind!=='grass')continue;
     for(let z=Math.min(...zs)+3;z<Math.max(...zs)-2;z+=9)for(let x=Math.min(...xs)+3;x<Math.max(...xs)-2;x+=9){
       const zz=z+Math.sin(x)*1.2,xx=x+Math.cos(z)*1.2;
       if(!pointInRing(xx,zz,ring))continue;
       const [wx,,wz]=heritageWorld(record,xx,0,zz);if(!roads.clear(clearanceRect(wx,wz,4.6,4.6)))continue;
       surround.tree(xx,zz,5.6+((Math.abs(xx+zz)*13)%3),1.7);
     }
   }
   const context=surround.finish();context.name='寺院周边绿化';context.userData.heritageContext=true;root.add(context);
   root.userData.heritage.surroundingTrees=context.userData.heritage.trees;
 }
 return root;
}
