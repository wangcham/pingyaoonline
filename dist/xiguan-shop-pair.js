export const wukaDessertPoi='B0HRJHNC41';
const optics='B0FFFRK5XX',stationery='B0FFH6U4Y3';
export function isXiguanShopPair(id){return id===optics||id===stationery;}

export function paintXiguanShopSign(ctx,x,y,id){
 const books=id===stationery;
 ctx.fillStyle='#655e54';ctx.fillRect(x,y,1024,128);
 // The light grey angular band continues across the join between the two signs.
 ctx.fillStyle='#adaea4';ctx.beginPath();ctx.moveTo(x,y+126);
 for(const [u,v] of [[0,96],[72,96],[107,76],[180,76],[214,114],[855,114],[880,75],[974,75],[1005,96],[1024,96],[1024,126]])ctx.lineTo(x+u,y+v);
 ctx.closePath();ctx.fill();
 if(books){
  ctx.fillStyle='#ab744a';ctx.beginPath();ctx.ellipse(x+204,y+55,23,32,0,0,2*Math.PI);ctx.fill();
 }
 ctx.font='bold 71px "Microsoft YaHei",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 const label=books?'晨光文具':'新光钟表眼镜',center=books?x+557:x+509;
 ctx.save();ctx.translate(center,y);ctx.scale(books?1.8:1,1);
 ctx.fillStyle='#413e39';ctx.fillText(label,4,61);
 ctx.fillStyle=books?'#e4e3d9':'#c59263';ctx.fillText(label,0,57);ctx.restore();
}

function rollerBox(box,u,width){
 box('#283d49',u,2.71,.31,width+.10,.33,.37);
 for(const y of [2.58,2.63,2.68])box('#435967',u,y,.508,width,.026,.035);
}

export function addXiguanShopFront(p,box,tex,sign,at){
 const books=p.id===stationery,w=p.w;
 // Both independently registered ground-floor bays occupy the same low retail row.
 // The fascia has one absolute elevation while each threshold follows its own site.
 const fasciaY=5.15-p.base,bandWidth=w+.060,joinOffset=(books?1:-1)*.030;
 tex('plaster',books?'#345868':'#c18b63',0,1.53,.079,w,3.06,.158);
 box('#685f52',0,.16,.21,w,.16,.38);
 tex('stone','#a39783',0,.078,.39,w,.156,.78);
 tex('stone','#aaa18f',0,.177,.22,w,.05,.44);
 box('#534e46',joinOffset,fasciaY,.28,bandWidth,.91,.34);
 sign(joinOffset,fasciaY,.462,bandWidth,.87);
 box('#b1b1a4',joinOffset,fasciaY-.47,.35,bandWidth,.055,.43);
 if(books){
  const opening=w*.76,doorWidth=1.26;
  box('#353732',0,1.42,.188,opening+.13,2.50,.13);
  tex('glass','#424a47',0,1.48,.263,opening,2.29,.026);
  // Dark entrance and its display racks occupy separate parts of the opening.
  box('#302e28',0,1.25,.295,doorWidth,2.06,.045);
  for(const side of [-1,1]){
   const u=side*w*.323;
   box('#5c5d53',u,.61,.43,.49,.76,.38);
   for(const row of [0,1]){
    const y=.59+row*.36;
    box('#8f8975',u,y,.51,.52,.045,.40);
    for(let i=0;i<4;i++)box(['#a65d4a','#b4ac82','#587482','#be9764'][(i+row+(side>0?1:0))%4],u+(i-1.5)*.102,y+.15,.58,.085,.25,.13);
   }
  }
  box('#7c7569',0,2.26,.306,opening,.055,.08);
  rollerBox(box,0,opening);
  return {goods:16,doorWidth,doorCenter:at(0,0,0),front:'single-stationery-bay'};
 }
 const door=-w*.235,display=w*.235,doorWidth=1.67,displayWidth=2.02;
 box('#5c5443',door,1.42,.19,doorWidth+.21,2.46,.15);
 tex('glass','#525a56',door,1.42,.288,doorWidth,2.32,.045);
 for(const x of [door-doorWidth/2,door,door+doorWidth/2])box('#938675',x,1.39,.342,.048,2.32,.065);
 for(const y of [.25,2.13,2.53])box('#9b8b76',door,y,.342,doorWidth,.050,.070);
 for(const s of [-1,1]){
  box('#b8a785',door+s*.075,1.23,.397,.027,.32,.04);
  box('#ad4639',door+s*(doorWidth/2+.135),1.4,.235,.123,1.58,.05);
 }
 box('#755b47',door,2.33,.343,.54,.18,.035);
 box('#6b5948',display,1.51,.187,displayWidth+.13,1.94,.14);
 tex('glass','#536364',display,1.57,.279,displayWidth,1.71,.048);
 tex('glass','#b5cbc6',display,.99,.312,displayWidth,.49,.030);
 box('#a0886d',display,.698,.31,displayWidth+.08,.065,.11);
 rollerBox(box,door,doorWidth+.18);rollerBox(box,display,displayWidth+.10);
 return {goods:0,doorWidth,doorCenter:at(door,0,0),front:'left-door-right-frosted-display'};
}
