import assert from 'node:assert/strict';
import * as T from 'three';
import {createCityWeather} from '../dist/weather.js';

const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,16/9,.25,17500);
camera.position.set(0,4,0);camera.lookAt(0,2,-20);
const floor=new T.Mesh(new T.PlaneGeometry(50,50),new T.MeshStandardMaterial({color:'#888888'}));floor.rotation.x=-Math.PI/2;scene.add(floor);
const windowMat=new T.MeshStandardMaterial({emissive:'#ffe1a6'});windowMat.userData.windowBrightness=.9;
scene.add(new T.Mesh(new T.BoxGeometry(1,1,.1),windowMat));
const playerMat=new T.MeshStandardMaterial();
playerMat.userData.playerSkin=true;
scene.add(new T.Mesh(new T.BoxGeometry(),playerMat));
let currentTarget=null,passes=0,throwRender=false;
const renderer={domElement:{height:720},shadowMap:{needsUpdate:true},getRenderTarget:()=>currentTarget,setRenderTarget:t=>currentTarget=t,render(){passes++;if(throwRender)throw Error('test render failure');}};
const weather=createCityWeather(scene,renderer,camera),particles=weather.root.getObjectByName('雨滴与雪花');
const seeds=particles.geometry.attributes.position,seedCopy=seeds.array.slice(),seedVersion=seeds.version;
weather.setMode('rain');weather.update(0,false);
const wetShader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
floor.material.onBeforeCompile(wetShader,renderer);
floor.material.onBeforeCompile(wetShader,renderer);
assert.equal(wetShader.vertexShader.match(/varying vec3 weatherWorld;/g).length,1,'nested materials apply weather once');
assert.equal(playerMat.onBeforeCompile,T.Material.prototype.onBeforeCompile,'rain reflections stay off clothing');
const initialWaterTime=wetShader.uniforms.weatherClock.value;
assert.ok(particles.visible&&particles.geometry.drawRange.count>1000);
assert.equal(currentTarget,null);assert.equal(renderer.shadowMap.needsUpdate,true);assert.equal(weather.root.visible,true);
const firstPasses=passes;for(let i=1;i<=60;i++)weather.update(i*16,false);
assert.ok(wetShader.uniforms.weatherClock.value>initialWaterTime+.9,'water keeps moving in a stationary view without another reflection render');
assert.equal(passes,firstPasses,'a stationary view reuses its puddle reflection');
for(let i=1;i<=60;i++){camera.position.x+=.25;weather.update(1000+i*16,false);}
const highPasses=passes-firstPasses;
assert.ok(highPasses>=3&&highPasses<=5,'moving high-quality rain refreshes reflections at most four times per second');
weather.setQuality(.85);const balancedCount=particles.geometry.drawRange.count;
const beforeBalanced=passes;for(let i=1;i<=60;i++){camera.position.x+=.25;weather.update(2100+i*16,false);}
assert.ok(passes-beforeBalanced<=3,'balanced reflections use a lower refresh budget');
weather.setQuality(.7);const beforeLow=passes;
for(let i=1;i<=60;i++){camera.position.x+=.25;weather.update(3200+i*16,false);}
assert.ok(passes-beforeLow>=1&&passes-beforeLow<=2,'low quality retains reflections at a sparse refresh rate');
const afterLow=passes;
assert.ok(particles.geometry.drawRange.count<balancedCount&&particles.geometry.drawRange.count>=600,'low quality retains visible rainfall');
weather.setMode('snow');weather.update(4300,true);
assert.equal(playerMat.onBeforeCompile,T.Material.prototype.onBeforeCompile,'snow does not recolour clothing');
assert.equal(particles.material.uniforms.kind.value,2);assert.ok(particles.visible);
assert.ok(particles.material.uniforms.dark.value===1);
const snowCount=particles.geometry.drawRange.count;weather.setQuality(1);assert.ok(particles.geometry.drawRange.count>snowCount);
weather.update(4350,false);const clock=particles.material.uniforms.clock.value;weather.update(90000,false);
assert.ok(particles.material.uniforms.clock.value-clock<=.051,'tab suspension does not make flakes teleport');
assert.equal(passes,afterLow,'snow needs no reflection pass');
assert.equal(seeds.version,seedVersion);assert.deepEqual(seeds.array,seedCopy,'motion stays on the GPU without per-frame particle uploads');
assert.equal(windowMat.onBeforeCompile,T.Material.prototype.onBeforeCompile,'room windows keep their own light instead of weather coating');
weather.setMode('rain');weather.update(90100,false);camera.aspect=1;camera.updateProjectionMatrix();weather.update(90500,false);
assert.ok(passes>beforeLow,'changing weather and viewport refreshes puddles');
weather.invalidate();throwRender=true;
assert.throws(()=>weather.update(90600,false),/test render failure/);
assert.equal(currentTarget,null);assert.equal(weather.root.visible,true);assert.equal(renderer.shadowMap.needsUpdate,true,'failed reflections restore renderer state');throwRender=false;
let stamp=90600;
for(const mode of ['storm','rain','snow']){
  weather.setMode(mode);
  const full=particles.geometry.drawRange.count,before=passes;
  for(let i=0;i<30;i++){camera.position.x+=.5;weather.update(stamp+=40,false);}
  assert.equal(weather.root.userData.quality,'low');
  assert.ok(particles.geometry.drawRange.count>0&&particles.geometry.drawRange.count<full);
  assert.ok(passes-before<=5);
  if(mode==='storm')assert.ok(weather.flash(5240)>0);
  for(let i=0;i<245;i++)weather.update(stamp+=16,false);
  assert.equal(weather.root.userData.quality,'high');
  assert.equal(particles.geometry.drawRange.count,full);
}
for(const mode of ['clear','cloudy','fog']){weather.setMode(mode);const before=passes;weather.update(stamp+=16,false);assert.equal(particles.visible,false);assert.equal(particles.geometry.drawRange.count,0);assert.equal(passes,before);}
console.log(JSON.stringify({particleBuffer:seeds.count,highReflectionPassesPerSecond:highPasses,balancedParticles:balancedCount,lowSnowParticles:snowCount,checks:'quality budgets, idle reflection reuse, low-quality water retention, GPU-only motion, mode switching, renderer restoration passed'}));
