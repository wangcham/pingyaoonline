import {clearanceRect} from './road-clearance.js';

// All coordinates are measured in the same local frame as the traced roofs.
// Keep isolated records so each part of the compound can be checked on its own.
export function createZiyuechenYard(site,ground){
 const {box,part,fixtureGlass}=site;
 const pads=[],items=[],paths=[],cars=[],trees=[];
 const stone='#9b9a8e',slate='#515f5b',dark='#354947',cream='#d6d2c1',teak='#8c5d40';
 const slab=(x,z,w,d,t,y=.295,kind='paving',a=0)=>{
  const q=clearanceRect(x,z,w,d,a);
  ground.polygon(q,t,y,kind);
  pads.push(q);
 };
 const item=(kind,x,z,w,d)=>items.push({kind,x,z,ring:clearanceRect(x,z,w,d)});
 function tree(x,z,i){
  site.trees.tree({x,z,height:5.727+i%4*.74,crown:3.74+i%3*.654,base:.367},318+i*47);
  part('stem','#dfd9cb',x,.991,z,.526,1.244,.526);
  trees.push([x,z]);
 }
 function bed(x,z,w,d,n=1){
  const i=items.length;
  item('garden',x,z,w,d);
  slab(x,z,w,d,i%2?'#788e50':'#6d8648',.371,'ground');
  for(const k of [-1,1]){
   box(stone,x,.422,z+k*(d/2-.079),w,.231,.157);
   box(stone,x+k*(w/2-.086),.422,z,.171,.23,d-.329);
  }
  for(let j=0;j<n;j++)tree(x+w*((j+.5)/n-.5),z,i+j);
  const count=Math.floor((w-.337)/.911);
  for(let j=0;j<count;j++){
   const u=x+(j-(count-1)*.5)*.91;
   if(d<2.8&&trees.some(([tx,tz])=>Math.abs(tx-u)<.755&&Math.abs(tz-z)<.73))continue;
   const v=z+(d>2.8?d/2-.759:.12*Math.sin(j)),y=.614+.096*((i+j)%4);
   part('foliage',j%3?'#4f7140':'#718849',u,.393+y*.413,v,1.146,y,Math.min(1.205,d-.415));
   if(j%2)for(let k=-1;k<=1;k++){
    part('globe',['#cf7c65','#deb65f','#bc6277'][(i+j)%3],u+.172*k,.364+y-.082*k*k,v+.153*k*k,.201,.191,.192);
   }
  }
 }
 function bench(x,z,s=1){
  item('seat',x,z,2.43,.87);
  for(const k of [-1,1]){
   box(dark,x+k*.854,.546,z,.117,.493,.584);
   box(dark,x+k*.854,1.031,z-s*.291,.087,.884,.09);
   box(teak,x+k*.854,1.02,z,.125,.077,.625);
   box(dark,x+k*.854,.91,z+s*.247,.061,.275,.077);
  }
  for(let j=-2;j<=2;j++)box(teak,x,.796,z+j*.124,2.402,.071,.11);
  for(let j=0;j<3;j++)box(teak,x,1.046+j*.143,z-s*.288,2.41,.124,.079);
 }
 function lamp(x,z){
  item('lamp',x,z,.596,.599);
  part('stem',slate,x,2.411,z,.131,4.27,.131);
  part('stem',dark,x,.708,z,.295,.849,.295);
  box(dark,x,4.546,z,.543,.081,.537);
  site.lampGlass('#f1d697',x,4.839,z,.432,.54,.446);
  for(const k of [-1,1])for(const h of [-1,1])box(dark,x+.226*k,4.825,z+.223*h,.035,.533,.035);
  part('roof',dark,x,5.133,z,.702,.182,.703);
 }
 function bins(x,z){
  item('bins',x,z,1.715,.845);
  for(const k of [-1,1]){
   const a=x+.365*k;
   box(k>0?'#3d6355':'#315f74',a,.926,z,.676,1.168,.631);
   box(dark,x+.78*k,1.037,z,.081,1.422,.691);
   for(const s of [-1,1]){
    box('#273633',a,1.246,z+s*.333,.476,.183,.032);
    box(cream,a,.925,z+s*.338,.254,.155,.027);
    box('#93ac9a',a,.754,z+s*.341,.195,.038,.03);
   }
  }
  box(slate,x,1.769,z,1.698,.106,.82);
 }
 function entrance(x,z,end){
  paths.push([x,z-1.85,x,end]);
  slab(x,(z+end-.067)/2,2.719,z-end-.067,'#bcb49f',.311);
  for(const k of [-1,1])slab(x+k*1.257,(z+end-.067)/2,.067,z-end-.067,'#766d61',.32);
  box(stone,x,.36,z-.937,2.824,.129,1.738);
  box('#b4b19e',x,.321,z-1.907,3.111,.071,.342);
  const a=x-2.093;
  item('letterbox',a,z-.33,1.286,.614);
  box('#525f57',a,1.596,z-.324,1.16,1.408,.517);
  for(let i=0;i<4;i++)for(const k of [-1,1]){
   const u=a+k*.276,y=1.103+i*.33;
   box(i%2?'#a4afa1':'#949f96',u,y,z-.604,.53,.297,.054);
   box(dark,u,y+.064,z-.641,.347,.045,.026);
   box(cream,u-.04,y-.065,z-.645,.146,.058,.031);
  }
 }
 // A small sheltered waiting area with a steel frame and timber slats.
 function arbor(x,z){
  item('arbor',x,z,8.285,5.269);
  slab(x,z,8.837,5.814,'#af987d',.341);
  for(const k of [-1,1]){
   for(const t of [-1,1]){
    box(stone,x+3.423*k,.628,z+2.088*t,.494,.572,.526);
    box(dark,x+3.423*k,2.055,z+2.088*t,.17,2.992,.176);
    for(let i=0;i<6;i++)part('foliage',i%2?'#4f6a3b':'#6e884d',x+3.423*k+.124*Math.cos(i*1.691),1.09+i*.397,z+2.088*t+.116*Math.sin(i*1.691),.346,.499,.367);
   }
   box(slate,x,3.474,z+k*2.088,8.095,.263,.181);
   box(slate,x+k*3.423,3.397,z,.157,.252,5.142);
   box(dark,x+k*2.848,.605,z,.423,.571,2.359);
   for(let j=-2;j<=2;j++)box(teak,x+k*2.848+j*.121,.931,z,.109,.079,2.697);
   fixtureGlass('#fbdc9d',x,3.315,z+k*2.087,1.851,.087,.157);
  }
  for(let j=-12;j<=12;j++){
   box('#946849',x+.329*j,3.704,z,.151,.216,5.246);
   if(j%3!==0)for(const k of [-1,1])part('foliage',j%2?'#536b32':'#6b7c47',x+.329*j,3.881,z+k*(2.154+.168*Math.cos(j)),1.267,.502,1.314);
  }
 }
 // Parcel lockers with recessed touch panels, several door sizes and a
 // mail return shelf. These are generic facilities without a tenant name.
 function lockers(x,z){
  item('locker',x,z,6.072,1.642);
  box('#495758',x,1.542,z,5.901,2.366,.937);
  for(let j=-5;j<=5;j++){
   if(!j){
    box('#1e3031',x,1.933,z-.5,.437,.774,.079);
    box('#6eafad',x,1.973,z-.55,.352,.525,.034);
    box('#c4cbc0',x,1.393,z-.581,.472,.087,.295);
    box('#9b9e92',x,.931,z-.537,.466,.67,.054);
   }else{
    const n=Math.abs(j)>3?3:6;
    for(let i=0;i<n;i++){
     const u=x+j*.523,y=.432+2.177*(i+.5)/n;
     box((i+j)%4?'#b6bdb1':'#558782',u,y,z-.491,.502,2.177/n-.022,.052);
     box('#364440',u+.186,y,z-.537,.066,.086,.044);
    }
   }
  }
  box('#2e625c',x,2.804,z-.147,6.041,.177,1.308);
  fixtureGlass('#f3d6a6',x,2.677,z-.658,4.893,.052,.062);
  site.sign('自助取件',x,2.813,z-.806,1.246,.16,Math.PI,'#2e625c','#ecebd1');
 }
 function gamesTable(x,z){
  item('table',x,z,3.936,3.919);
  part('stem','#6e7874',x,.817,z,.479,.921,.475);
  box('#978f7a',x,1.269,z,1.442,.172,1.439);
  box('#cbb68a',x,1.369,z,1.178,.049,1.196);
  for(let j=-6;j<=6;j++){
   box('#5e4a3e',x+j*.085,1.397,z,.009,.006,1.031);
   box('#5e4a3e',x,1.397,z+j*.085,1.031,.006,.009);
  }
  for(const [i,[u,v]] of [[3,-3],[-3,3],[-3,-3],[3,3],[0,0],[1,0],[1,1],[1,-1]].entries())
   part('globe',i%2?'#e1dfcd':'#33302f',x+u*.085,1.415,z+v*.085,.081,.045,.081);
  for(let j=0;j<4;j++){
   const u=x+1.335*Math.cos(j*Math.PI/2),v=z+1.335*Math.sin(j*Math.PI/2);
   part('stem',slate,u,.601,v,.378,.549,.38);
   part('stem','#b6aa91',u,.879,v,.61,.112,.61);
  }
 }
 return {pads,items,paths,cars,trees,slab,item,tree,bed,bench,lamp,bins,entrance,arbor,lockers,gamesTable};
}
