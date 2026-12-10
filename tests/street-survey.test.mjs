import test from 'node:test';
import assert from 'node:assert/strict';
import {roadEvidenceFor} from '../dist/road-evidence.js';
import {citySurfaceRoads} from '../dist/city-extension.js';
import {surveyedZebras} from '../dist/street-survey.js';
import {createAvatarClearance} from '../dist/street-character.js';

test('source attributes match ordered scene vertices, including different carriageways',()=>{
  const wenjing=citySurfaceRoads.find(r=>roadEvidenceFor(r).id===306205980);
  assert.equal(roadEvidenceFor(wenjing).lanes,3);
  assert.equal(roadEvidenceFor(wenjing).oneway,'yes');
  assert.equal(roadEvidenceFor(wenjing).surface,'asphalt');
  assert.deepEqual(roadEvidenceFor([...wenjing.slice(0,3),wenjing[3].toReversed()]),{});
});

test('only the crossing with zebra evidence is painted, inside its roadway',()=>{
  assert.deepEqual(surveyedZebras.map(c=>c.id),[13591574048]);
  const [{point:[x,z],heading:[dx,dz],roadWidth,bars}]=surveyedZebras;
  assert.ok(bars.length>1);
  for(const bar of bars) assert.ok(Math.abs((bar.x-x)*dz-(bar.z-z)*dx)+bar.width/2<roadWidth/2);
});

test('courtyard voids stay walkable while their surrounding building blocks movement',()=>{
  const outer=[[0,0],[10,0],[10,10],[0,10]],inner=[[3,3],[3,7],[7,7],[7,3]];
  const blocked=createAvatarClearance([[outer,6,[inner]]],()=>0);
  assert.ok(blocked(1,1.7,5));
  assert.ok(!blocked(5,1.7,5));
});
