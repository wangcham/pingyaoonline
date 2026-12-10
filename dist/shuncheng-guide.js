import {nearestShuncheng} from './west-road-layout.js';
import {sample} from './geography.js';
import {createShunchengLayout} from './shuncheng-layout.js';
import {commercialPlots} from './west-district.js';
import {shunchengBuildings} from './shuncheng-buildings-data.js';

// A tour number is for browsing. Only POI records supply a street address.
export function createShunchengTour(streetStops) {
  const {buildings, omitted, addressesByBuilding}=createShunchengLayout();
  const sections=[
    [96,'站前至下西关街'],[662,'下西关街至益民街'],[870,'益民街至上西关街'],
    [1220,'上西关街至柳根街'],[1764,'柳根街至曙光街'],[2215,'曙光街至双林大道'],
    [2711,'双林大道至艺苑街'],[Infinity,'艺苑街以南'],
  ];
  const landmarkNames=new Set(['平遥站 · 进站口','家家利超市','万福隆超市总店',
    '田森汇 · 顺城路立面','光大时尚 · 顺城路入口','新华书店 · 田森对面',...commercialPlots.map(p=>p.name),
    ...omitted.map(p=>p.owner)]);
  const entries=streetStops.filter(s=>landmarkNames.has(s.name))
    .map(stop=>({z:stop.target[2],stop}));
  const unnamedExisting=new Set(omitted.filter(p=>['既有影像楼体','已核实的住宅立面'].includes(p.owner)).map(p=>p.id));
  const corridor=[...buildings,...shunchengBuildings.filter(b=>unnamedExisting.has(b.id))];
  for(const b of corridor) {
    const tenants=addressesByBuilding.get(b.id)??[];
    const {line,t}=nearestShuncheng([b.x,b.z]);
    const [roadX,roadZ]=sample(line,t);
    const side=b.side==='east'?'路东':'路西';
    const section=sections.find(([end])=>roadZ<end)[1];
    const height=b.height??(b.levels??1)*3.2;
    const y=b.setback>28?Math.min(58,Math.max(18,height+12)):Math.min(15,3+height*.18);
    const stop={id:b.id,name:'',keywords:tenants.map(p=>p.name+' '+p.address).join(' '),
      address:section+' · '+side+(tenants.length?' · '+[...new Set(tenants.map(p=>p.address))].join('、'):' · 卫星屋顶轮廓'),
      eye:[roadX,y,roadZ],target:[b.x,Math.max(1.6,height*.45),b.z]};
    entries.push({z:roadZ,stop,label:tenants.length?tenants.map(p=>p.name).join('、'):section+' · '+side});
  }
  return entries.sort((a,b)=>a.z-b.z).map(({stop,label},i)=>{
    if(label)stop.name=String(i+1).padStart(3,'0')+' · '+label;
    return stop;
  });
}
