// Compare the playable storefront catalogue to archived Amap results by POI ID.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {mercuryPOI} from '../dist/mercury-window.js';
import {campusCommerceShops} from '../dist/campus-commerce-data.js';
import {gutaoShops} from '../dist/gutao-shops-data.js';
import {tiansenRetailFronts,xinhuaBookstoreSurvey} from '../dist/tiansen-life-data.js';
const sourceDir=new URL('../dist/',import.meta.url);
const references=new Map();
for(const file of readdirSync(sourceDir).sort()){
 if(!file.endsWith('.js')||file==='campus-commerce-data.js')continue;
 for(const id of new Set(readFileSync(new URL(file,sourceDir),'utf8').match(/\bB[A-Z0-9]{9}\b/g)??[])){
  if(!references.has(id))references.set(id,[]);
  references.get(id).push(file);
 }
}
const models=new Map(campusCommerceShops.map(p=>[p.id,p]));
const additional=new Map([
 [mercuryPOI.id,{name:'水星(柳根西街店)',coordinate:mercuryPOI.gcj,facadePhotoReviewed:true}],
 ...gutaoShops.map(s=>[s.id,s]),...tiansenRetailFronts.map(s=>[s.poi,s]),
 [xinhuaBookstoreSurvey.source.split('/').at(-1),xinhuaBookstoreSurvey]
]);
const dir=new URL('../data/',import.meta.url),pois=new Map();
function collect(p,file){
 if(!p||typeof p!=='object')return;
 if(/^B[A-Z0-9]{9}$/.test(p.id)&&p.name&&typeof p.location==='string'&&
   (models.has(p.id)||additional.has(p.id)||/^(05|06|07|10)/.test(p.typecode)||/^(餐饮|购物|生活|住宿)服务/.test(p.type))){
  const row=pois.get(p.id)??{names:new Set(),points:new Set(),photos:new Set(),files:new Set()};
  row.names.add(p.name);row.points.add(p.location);row.files.add(file);
  for(const photo of p.photos??[])if(photo.url)row.photos.add(photo.url.replace(/^http:/,'https:'));
  pois.set(p.id,row);
 }
 for(const child of Object.values(p))collect(child,file);
}
for(const file of readdirSync(dir).sort())if(/(pois|shop-evidence|shop-audit|shop-keyword-checks).*json$/.test(file))
 collect(JSON.parse(readFileSync(new URL(file,dir),'utf8')),file);
const extraTotals={};
const totals={},lines=['高德ID\t地图名称\tGCJ02\t校园商铺库比对\t模型偏移米\t既有门面图审阅记录\t照片数\t高德页面\t首张参考图\t资料文件\t其他模型比对\t其他模型名称\t其他代码引用'];
for(const id of [...new Set([...pois.keys(),...models.keys()])].sort()){
 const row=pois.get(id),shop=models.get(id);
 const match=!row?'缺原始记录':!shop?'需跨库核对':!row.names.has(shop.name)?'名称需核对':
 ![...row.points].some(loc=>loc.split(',').every((s,i)=>Math.abs(Number(s)-shop.coordinate[i])<.000001))?'坐标需核对':'名称坐标一致';
 totals[match]=(totals[match]??0)+1;
 const other=additional.get(id);
 const normalize=name=>name.normalize('NFKC').replace(/\s/g,'');
 const extra=shop?'校园库':!other?(references.has(id)?'有代码引用待核实':'未找到其他ID引用'):
  ![...row.points].some(loc=>loc.split(',').every((s,i)=>Math.abs(Number(s)-other.coordinate[i])<.000001))?'其他库坐标需核对':
  [...row.names].some(name=>normalize(name)===normalize(other.name))?'其他库名称坐标一致':'其他库坐标一致，店名需核对';
 extraTotals[extra]=(extraTotals[extra]??0)+1;
 lines.push([id,row?[...row.names].join('|'):shop.name,row?[...row.points].join('|'):shop.coordinate.join(','),match,shop?.offsetMetres??'',(shop??other)?.facadePhotoReviewed?'有':'',row?.photos.size??0,'https://www.amap.com/place/'+id,row?.photos.values().next().value??'',row?[...row.files].join('|'):'待补',extra,other?.name??'',references.get(id)?.join('|')??'—'].map(s=>String(s).replace(/[\t\r\n]/g,' ')).join('\t'));
}
console.log({pois:pois.size,photoPOIs:[...pois.values()].filter(p=>p.photos.size).length,models:models.size,totals,extraTotals});
writeFileSync(new URL('shop-coverage.tsv',dir),'\uFEFF'+lines.join('\n')+'\n');
