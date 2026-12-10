import test from 'node:test';
import assert from 'node:assert/strict';
import {segments,projectOnSegment} from '../dist/geography.js';
import {yingxunTreeRows,planYingxunPlanting,canPlantYingxun} from '../dist/yingxun-park-data.js';

test('garden tree rows follow their mapped bends and leave the pedestrian approach open',()=>{
  const plan=planYingxunPlanting();
  for(const [way,path] of yingxunTreeRows){
    const trunks=plan.rowTrees.filter(p=>p.row===way);
    assert.ok(trunks.length>=3,'mapped row '+way);
    for(const p of trunks){
      assert.ok(segments(path).some(s=>projectOnSegment([p.x,p.z],s).distance<1e-6));
      assert.ok(canPlantYingxun(p.x,p.z,3.2));
      assert.ok(plan.trees.every(q=>p===q||Math.hypot(q.x-p.x,q.z-p.z)>=3.2));
    }
  }
  assert.ok(plan.trees.length>1100&&plan.trees.length<1500);
});
