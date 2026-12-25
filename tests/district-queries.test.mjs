import test from 'node:test';
import assert from 'node:assert/strict';
import {xiguanBuildings,isXiguanBuilding} from '../dist/xiguan-corridor-layout.js';
import {westNeighbourBlocks,isWestNeighbourhood} from '../dist/west-neighbourhood-data.js';
import {stationParking,stationGreenZones,stationFieldZones,stationLocal,stationDetailedParcel} from '../dist/gucheng-station-data.js';
import {pointInRing,segments,projectOnSegment} from '../dist/geography.js';

test('Xiguan index matches the rotated footprint check through and beyond the grid padding',()=>{
  for(const {x,z,w,d,angle} of xiguanBuildings){
    const c=Math.cos(angle),s=Math.sin(angle);
    for(const pad of [0,.3,3,16,17,30])for(const delta of [-.001,.001]){
      for(const [u,v] of [[w/2+pad+delta,-d/2-pad-delta],[-w/2-pad-delta,d/2+pad+delta]]){
        const a=x+u*c+v*s,b=z-u*s+v*c;
        const expected=xiguanBuildings.some(p=>{
          const dx=a-p.x,dz=b-p.z,ca=Math.cos(p.angle),sa=Math.sin(p.angle);
          return Math.abs(dx*ca-dz*sa)<p.w/2+pad&&Math.abs(dx*sa+dz*ca)<p.d/2+pad;
        });
        assert.equal(isXiguanBuilding(a,b,pad),expected);
      }
    }
  }
});

test('west neighbourhood index retains outlying roofs and padded parcel edges',()=>{
  for(const block of westNeighbourBlocks){
    const points=[...block.boundary,...block.buildings.flatMap(p=>[[p.x,p.z],...p.ring])];
    for(const [a,b] of points)for(const pad of [0,1.5,30]){
      const x=a+pad,z=b-pad*.5;
      const expected=westNeighbourBlocks.some(q=>q.query.contains(x,z,pad)||
        q.buildings.some(p=>Math.abs(x-p.x)<p.w+p.d+pad&&Math.abs(z-p.z)<p.w+p.d+pad&&p.query.contains(x,z,pad)));
      assert.equal(isWestNeighbourhood(x,z,pad),expected);
    }
  }
});

test('station queries preserve the original strict setback around every surveyed edge',()=>{
  const plots=[...stationParking,...stationGreenZones,...stationFieldZones];
  for(const {ring} of plots)for(const [a,b] of ring)for(const pad of [-1,0,.3,4,30]){
    for(const dx of [0,pad-.001,pad,pad+.001]){
      const x=a+dx,z=b,[u,v]=stationLocal(x,z);
      const expected=(Math.abs(u)<242+pad&&v> -76-pad&&v<65+pad)||
        plots.some(p=>pointInRing(x,z,p.ring)||pad>0&&segments([...p.ring,p.ring[0]]).some(e=>projectOnSegment([x,z],e).distance<pad));
      assert.equal(stationDetailedParcel(x,z,pad),expected);
    }
  }
});
