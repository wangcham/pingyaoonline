import test from 'node:test';
import assert from 'node:assert/strict';
import {createActivities} from '../server/activities.mjs';

test('only preset emoji can be sent and each player has an independent cooldown',()=>{
  let now=0;
  const messages=[],answers=[];
  const games=createActivities(()=>now,m=>messages.push(m));
  const a={id:5},b={id:6};
  const act=(p,data)=>games.action(p,data,m=>answers.push(m));
  for(const data of [{signal:'hi'},{signal:4},{signal:-1},{signal:1,text:'hello'},
    {signal:0,id:6},{rally:true},{tea:6},{highFive:6},{claim:true},{race:true}]){
    assert.equal(act(a,data),false);
  }
  assert.ok(act(a,{signal:0}));
  assert.ok(act(b,{signal:2}));
  now=1499;assert.ok(act(a,{signal:3}));
  assert.deepEqual(answers,[{wait:'signal'}]);
  now=1500;assert.ok(act(a,{signal:3}));
  assert.deepEqual(messages,[{signal:[5,0]},{signal:[6,2]},{signal:[5,3]}]);
});
