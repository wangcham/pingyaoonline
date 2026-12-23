import test from 'node:test';
import assert from 'node:assert/strict';
import {createActivities} from '../server/activities.mjs';
import {stops} from '../dist/street-games.js';

const [startLine]=stops;
function room(){
  let now=0;
  const messages=[],answers=[];
  const games=createActivities(()=>now,m=>messages.push(m));
  const pose=({x,z})=>[x,2.2,z,0];
  const player=id=>({id,pose:pose(startLine)});
  return {games,messages,answers,player,

    at(t){now=t;},
    act(p,data){return games.action(p,data,m=>answers.push(m));}};
}

test('signals and meeting points are fixed choices, rate limited, and tied to a live member',()=>{
  const {games,player,at,act,answers,messages}=room(),p=player(5);
  for(const data of [{signal:'hi'},{signal:4},{signal:-1},{rally:[0,0]},{signal:1,text:'hello'},{race:true},{race:true,time:5}])assert.equal(act(p,data),false);
  assert.ok(act(p,{signal:0}));assert.ok(act(p,{signal:3}));
  assert.deepEqual(messages,[{signal:[5,0]}]);assert.equal(answers[0].wait,'signal');
  assert.ok(act(p,{rally:true}));p.pose=[0,0,0,0];
  assert.deepEqual(games.snapshot().pins,[{id:5,x:startLine.x,z:startLine.z,until:30000}]);
  act(p,{rally:true});assert.equal(answers.at(-1).wait,'rally');
  at(30000);assert.equal(games.snapshot().pins.length,0);
  act(p,{rally:true});games.leave(5);assert.equal(games.snapshot().pins.length,0);
});
