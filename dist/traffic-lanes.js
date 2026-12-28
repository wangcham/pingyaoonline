import {makeGrid,segments,createRingQuery} from './geography.js';
import {mapData} from './map-data.js';
import {roadEvidenceFor} from './road-evidence.js';
import {surveyedPavingWidth} from './street-survey.js';
import {walkingGateSites} from './walking-street-gates.js';

export function riderRoads(roads,connect=false){
  const starts=new Map(),entries=[];
  const grid=makeGrid(80),town=createRingQuery(mapData.wall);
  for(const road of roads){
    const [kind,,name,points]=road;
    if(!['primary','secondary','tertiary','residential','unclassified'].includes(kind)||!name)continue;
    const width=surveyedPavingWidth(road);
    if(width<5||name==='顺城路 × 下西关街')continue;
    const one=roadEvidenceFor(road).oneway;
    for(const motor of width>=7?[false,true]:[false])for(const sign of one==='yes'?[1]:one==='-1'?[-1]:[1,-1]){
      const path=sign===1?points:points.slice().reverse();
      const lines=segments(path);
      // Offset shared vertices once, so the route stays continuous around bends.
      const edge=lines.map(({start:[x,z],end:[a,b],length})=>[(z-b)/length,(a-x)/length]);
      if(!lines.length)continue;
      const lane=[lines[0].start,...lines.map(l=>l.end)].map(([x,z],i)=>{
        const a=edge[i-1]??edge[i],b=edge[i]??a;
        const margin=motor?(one==='yes'||one==='-1'?0:name==='下西关街'?1.8:Math.min(1.85,width*.16)):
          town.contains(x,z)?width*.16:name==='下西关街'?4.02:width/2-.98;
        const f=margin/Math.max(1,1+a[0]*b[0]+a[1]*b[1]);
        return [x+(a[0]+b[0])*f,z+(a[1]+b[1])*f];
      });
      const runs=segments(lane);
      let length=0;
      for(const line of runs){
        const {start:[x,z],end:[a,b]}=line;
        line.at=length;length+=line.length;
        line.dx=(a-x)/line.length;line.dz=(b-z)/line.length;
        line.yaw=Math.atan2(-line.dx,-line.dz);
        line.town=town.contains((x+a)/2,(z+b)/2);
      }
      if(length<(connect?4:48))continue;
      const gate=walkingGateSites.find(g=>g.street===name);
      const route={runs,length,name,motor,gate,width,oneWay:one==='yes'||one==='-1',junction:name==='下西关街'||name==='顺城北路'};
      for(const [index,line] of runs.entries()){
        const {start:[x,z],end:[a,b]}=line;
        if(motor&&(line.town||town.contains(x,z)||town.contains(a,b)))continue;
        const entry={line,index,route};
        if(connect){
          const key=p=>Number(motor)+':'+p[0].toFixed(2)+','+p[1].toFixed(2);
          const start=key(lines[index].start);
          if(!starts.has(start))starts.set(start,[]);
          starts.get(start).push(entry);
          entry.end=key(lines[index].end);
          entries.push(entry);
        }
        grid.add(entry,Math.min(x,a)-92,Math.min(z,b)-92,Math.max(x,a)+92,Math.max(z,b)+92);
      }
    }
  }
  // Connect original survey vertices, never overlapping flyovers or the
  // visually offset lane endpoints. Reject U-turns and wrong-way entries.
  for(const e of entries){
    const dot=q=>e.line.dx*q.line.dx+e.line.dz*q.line.dz;
    e.next=(starts.get(e.end)??[]).filter(q=>dot(q)>-.62).sort((a,b)=>dot(b)-dot(a));
  }
  return grid;
}
