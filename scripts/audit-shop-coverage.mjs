// Compare the playable storefront catalogue to archived Amap results by POI ID.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {campusCommerceShops} from '../dist/campus-commerce-data.js';
const dir=new URL('../data/',import.meta.url),pois=new Map();
function collect(p,file){
 if(!p||typeof p!=='object')return;
 if(/^B[A-Z0-9]{9}$/.test(p.id)&&p.name&&typeof p.location==='string'&&
   (/^(05|06|07|10)/.test(p.typecode)||/^(餐饮|购物|生活|住宿)服务/.test(p.type))){
  const row=pois.get(p.id)??{names:new Set(),points:new Set(),photos:new Set(),files:new Set()};
  row.names.add(p.name);row.points.add(p.location);row.files.add(file);
  for(const photo of p.photos??[])if(photo.url)row.photos.add(photo.url.replace(/^http:/,'https:'));
  pois.set(p.id,row);
 }
 for(const child of Object.values(p))collect(child,file);
}
for(const file of readdirSync(dir).sort())if(/(pois|shop-evidence|shop-audit|shop-keyword-checks).*json$/.test(file))
 collect(JSON.parse(readFileSync(new URL(file,dir),'utf8')),file);
const models=new Map(campusCommerceShops.map(p=>[p.id,p]));
const totals={},lines=['高德ID\t地图名称\tGCJ02\t校园商铺库比对\t模型偏移米\t既有门面图审阅记录\t照片数\t高德页面\t首张参考图\t资料文件'];
for(const id of [...new Set([...pois.keys(),...models.keys()])].sort()){
 const row=pois.get(id),shop=models.get(id);
 const match=!row?'缺原始记录':!shop?'需跨库核对':!row.names.has(shop.name)?'名称需核对':
 ![...row.points].some(loc=>loc.split(',').every((s,i)=>Math.abs(Number(s)-shop.coordinate[i])<.000001))?'坐标需核对':'名称坐标一致';
 totals[match]=(totals[match]??0)+1;
 lines.push([id,row?[...row.names].join('|'):shop.name,row?[...row.points].join('|'):shop.coordinate.join(','),match,shop?.offsetMetres??'',shop?.facadePhotoReviewed?'有':'',row?.photos.size??0,'https://www.amap.com/place/'+id,row?.photos.values().next().value??'',row?[...row.files].join('|'):'待补'].map(s=>String(s).replace(/[\t\r\n]/g,' ')).join('\t'));
}
console.log({pois:pois.size,photoPOIs:[...pois.values()].filter(p=>p.photos.size).length,models:models.size,totals});
writeFileSync(new URL('shop-coverage.tsv',dir),'\uFEFF'+lines.join('\n')+'\n');
