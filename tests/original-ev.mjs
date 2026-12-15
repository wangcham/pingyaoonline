// node --no-warnings --experimental-loader ./scripts/three-loader.mjs tests/original-ev.mjs
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {GLTFLoader} from '../dist/vendor/loaders/GLTFLoader.js';
import {createSeatedAvatar} from '../dist/seated-avatar.js';
import {createCarModel} from '../dist/car-models.js';
import {utilitySedanSpec} from '../dist/utility-sedan.js';
import {createDriving, findVehicle, vehicleCatalog} from '../dist/driving.js';

const noop = () => {};
const gradient = () => ({addColorStop: noop});
const context = new Proxy({
  createLinearGradient: gradient, createRadialGradient: gradient,
  getTransform: () => ({a: 1, d: 1}), measureText: () => ({width: 30}),
}, {get: (target, key) => target[key] ?? noop});
globalThis.document = {createElement: () => ({getContext: () => context})};

const sedan = {id: 'sedan', aliases: ['汽车', '轿车', 'sedan'], halfTrack: .818, axle: -1.5025, base: 2.89, radius: .365, accel: 6};

function near(actual, expected, message, tolerance = 1e-6) {
  assert.ok(Math.abs(actual - expected) < tolerance, message + ' (' + actual + ' vs ' + expected + ')');
}

function testSedan(config) {
  const {id, aliases, halfTrack, axle, base, radius} = config;
  const spec = utilitySedanSpec;
  const choice = findVehicle(id);
  for (const input of [choice.name, ...aliases]) {
    assert.equal(findVehicle(input)?.id, id, 'Command ' + input);
  }

  const car = createCarModel(id);
  const {root} = car;
  assert.deepEqual(root.position.toArray(), [0, 0, 0]);
  assert.deepEqual(root.scale.toArray(), [1, 1, 1]);
  assert.deepEqual(root.quaternion.toArray(), [0, 0, 0, 1]);

  const tires = root.getObjectsByProperty('name', spec.label + ' · 轮组');
  assert.equal(tires.length, 4);
  const pivots = tires.map(tire => tire.parent);
  for (const x of [-halfTrack, halfTrack]) {
    for (const z of [axle, axle + base]) {
      const target = new T.Vector3(x, radius, z);
      assert.ok(pivots.some(pivot => pivot.position.distanceTo(target) < 1e-6), id + ' wheel centre ' + target.toArray());
    }
  }
  assert.equal(new Set(tires.map(tire => tire.children[0].geometry)).size, 1, 'Four wheels share mesh buffers');
  const bounds = new T.Box3(), materials = new Set();
  let triangles = 0, draws = 0;
  root.updateMatrixWorld(true);
  root.traverseVisible(mesh => {
    if (!mesh.isMesh) return;
    const {geometry, material} = mesh;
    for (const key of ['position', 'normal']) assert.ok(geometry.attributes[key].array.every(Number.isFinite));
    if (geometry.type === 'PlaneGeometry' && material.transparent && !material.map) return; // contact shadow
    geometry.computeBoundingBox();
    bounds.union(geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
    materials.add(material);
    draws++;
    triangles += (geometry.index?.count ?? geometry.attributes.position.count) / 3;
  });
  near(bounds.min.y, 0, 'Tires touch road', .002);
  const size = bounds.getSize(new T.Vector3());
  near(size.z, spec.length, 'Rendered length matches design', .08);
  near(size.y, spec.height, 'Rendered height matches design', .08);
  near(bounds.getCenter(new T.Vector3()).x, 0, 'Body centred on track', .045);
  assert.ok(choice.halfLength >= Math.max(-bounds.min.z, bounds.max.z), 'Footprint encloses both bumpers');
  assert.ok(choice.halfWidth >= Math.max(-bounds.min.x, bounds.max.x), 'Footprint encloses the mirrors');
  near(Math.min(...choice.probeZ), bounds.min.z, 'Front obstacle samples follow the bumper', .06);
  near(Math.max(...choice.probeZ), bounds.max.z, 'Rear obstacle samples follow the bumper', .06);

  const lamp = name => {
    const material = [...materials].find(m => m.name === name);
    assert.ok(material, name + ' is used by the visible sedan');
    return material;
  };
  const drl = lamp('日行灯导光片'), lowBeam = lamp('近光投射透镜'), tail = lamp('尾部灯带');
  assert.ok(drl.emissiveIntensity > 0 && lowBeam.emissiveIntensity === 0, 'Daytime light guides and unlit projector');
  assert.ok(lamp('前灯透明外罩').transparent, 'Can see the optics through the cover');
  car.update(4, .23, false, .1, true);
  const nightTail = tail.emissiveIntensity, nightBeam = lowBeam.emissiveIntensity;
  assert.ok(drl.emissiveIntensity > 0 && nightBeam > 0, 'Projector comes on at night with the position lights');
  for (const tire of tires) {
    near(tire.rotation.x, -4 * .1 / radius, 'Rolling distance follows tire radius');
    near(tire.parent.rotation.y, tire.parent.position.z < 0 ? .23 : 0, 'Front steering and fixed rear axle');
  }
  car.update(-4, 0, true, .1, true);
  for (const tire of tires) near(tire.rotation.x, 0, 'Reverse wheel animation');
  assert.ok(tail.emissiveIntensity > nightTail, 'Brake lamps brighten');
  assert.equal(lowBeam.emissiveIntensity, nightBeam, 'Braking only affects the rear lighting');
  car.update(0, 0, false, 0, false);
  assert.equal(lowBeam.emissiveIntensity, 0, 'Projector switches off again at dawn');

  return {eye: car.eye, stats: {dimensionsXYZ: size.toArray(), min: bounds.min.toArray(), max: bounds.max.toArray(), triangles, draws, materials: materials.size}};
}


function testBicycle() {
  const bike = createCarModel('ebike');
  const {root} = bike;
  assert.deepEqual(root.position.toArray(), [0, 0, 0]);
  const front = root.getObjectByName('ebike-front-wheel');
  const rear = root.getObjectByName('ebike-rear-wheel');
  const fork = root.getObjectByName('ebike-fork');
  const rider = root.getObjectByName('ebike-rider');
  const head = root.getObjectByName('ebike-rider-head');
  const platform = root.getObjectByName('ebike-footboard');
  const seat = root.getObjectByName('ebike-seat');
  const helmet = root.getObjectByName('ebike-helmet');
  const shoes = root.getObjectsByProperty('name', 'ebike-shoe');
  const hands = root.getObjectsByProperty('name', 'ebike-hand');
  for (const part of [front, rear, fork, rider, head, helmet, seat, platform]) assert.ok(part);
  assert.equal(shoes.length, 2);
  assert.equal(hands.length, 2);
  assert.equal(root.getObjectByName('ebike-crank'), undefined);
  assert.equal(root.getObjectByName('ebike-pedal'), undefined);
  assert.ok(head.getObjectByName('ebike-helmet'), 'Helmet stays fitted to rider head');
  assert.equal(front.parent, fork);
  assert.equal(rider.visible, false);
  bike.setRiderMounted(true);
  assert.equal(rider.visible, true);
  assert.equal(head.visible, true);
  bike.setCockpit(true);
  assert.equal(head.visible, false, 'Own head clears the first-person camera');
  bike.setCockpit(false);
  assert.equal(head.visible, true);
  root.updateMatrixWorld(true);
  const centres = [front, rear].map(o => o.getWorldPosition(new T.Vector3()));
  near(centres[0].distanceTo(centres[1]), 1.15, 'Scooter wheelbase');
  for (const p of centres) near(p.y, .222, 'Small scooter wheel radius');
  const feetAtRest = shoes.map(shoe => shoe.getWorldPosition(new T.Vector3()));
  for (const p of feetAtRest) {
    const ray = new T.Raycaster(new T.Vector3(p.x, p.y + .1, p.z), new T.Vector3(0, -1, 0));
    const deck = ray.intersectObject(platform, true)[0];
    assert.ok(deck, 'Floorboard beneath each shoe');
    near(p.y, deck.point.y, 'Foot rests on floorboard', .035);
  }
  const gripTargets = hands.map(hand => fork.worldToLocal(hand.getWorldPosition(new T.Vector3())));
  bike.update(3, .2, false, .2, false);
  const yaws = [fork.rotation.y, rear.rotation.y];
  assert.ok(Math.abs(yaws[0]) > .1 && Math.abs(yaws[1]) < 1e-6, 'Front fork steers; rear stays aligned');
  for (const tire of [front, rear]) near(Math.abs(tire.rotation.x), 3 * .2 / .222, 'Both wheels roll');
  root.updateMatrixWorld(true);
  for (let i = 0; i < 2; i++) {
    near(shoes[i].getWorldPosition(new T.Vector3()).distanceTo(feetAtRest[i]), 0, 'Feet stay planted at speed');
    const handInFork = fork.worldToLocal(hands[i].getWorldPosition(new T.Vector3()));
    near(handInFork.distanceTo(gripTargets[i]), 0, 'Hand follows the turning grip');
  }
  bike.setRiderMounted(false);
  assert.equal(rider.visible, false);
  root.traverse(mesh => {
    if (!mesh.geometry) return;
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite), 'Finite bicycle mesh');
  });
  return bike.eye;
}

async function testOriginalRiderHelmet() {
  const bytes=readFileSync(new URL('../dist/avatar/figure.glb',import.meta.url));
  const asset=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const skin=asset.scene.getObjectByName('StreetAvatar');
  const player=createSeatedAvatar(asset,'traveller',skin);
  const bike=createCarModel('ebike'),head=player.root.getObjectByName('Head');
  const helmet=bike.root.getObjectByName('ebike-helmet');
  function visibleHelmets(){
    let count=0;
    bike.root.traverseVisible(o=>{if(o.name==='ebike-helmet'&&o.children.some(m=>m.isMesh&&m.visible))count++;});
    return count;
  }
  for(let mount=0;mount<2;mount++){
    bike.setRiderMounted(true,player);
    bike.update(5,.24,false,.15,false);
    bike.root.updateMatrixWorld(true);
    assert.equal(visibleHelmets(),1);
    assert.equal(head.getObjectByName('ebike-helmet'),helmet);
    assert.equal(player.root.getObjectByName('StreetAvatar').material,skin.material);
    const hit=(x,y,z,dy,dz)=>new T.Raycaster(
      head.localToWorld(new T.Vector3(x,y,z)),
      new T.Vector3(0,dy,dz).transformDirection(head.matrixWorld)
    ).intersectObject(helmet,true)[0];
    assert.ok(hit(0,.35,0,-1,0)?.distance<.15,'shell covers hair above the crown');
    for(const x of [-.04,.04]){
      const eye=hit(x,.076,.35,0,-1);
      assert.ok(!eye||eye.distance>.28,'eyes stay clear');
    }
    bike.setCockpit(true);
    assert.equal(visibleHelmets(),0);
    bike.setCockpit(false);
    assert.equal(visibleHelmets(),1);
    bike.setRiderMounted(false);
    assert.equal(visibleHelmets(),0);
    assert.equal(head.getObjectByName('ebike-helmet'),undefined);
    assert.equal(bike.root.getObjectByName('ebike-rider-head').getObjectByName('ebike-helmet'),helmet);
  }
  const pedal=createCarModel('bicycle');
  pedal.setRiderMounted(true,player);
  assert.equal(head.getObjectByName('ebike-helmet'),undefined);
  assert.equal(asset.scene.getObjectByName('ebike-helmet'),undefined);
}

function testDriving({id, accel}, eye) {
  const bicycle = id === 'ebike';
  const scene = new T.Scene(), camera = new T.PerspectiveCamera();
  let wall = -Infinity, slope = 0;
  const ground = (x, z) => z * slope;
  const pavement = Object.assign(ground, {blocked: () => false});
  const drive = createDriving({
    scene, camera, roads: [], ground, pavement, blocked: (x, y, z) => z <= wall,
    min: {x: -200, z: -200}, max: {x: 200, z: 200},
  });
  assert.ok(drive.spawn(findVehicle(id), new T.Vector3(), 0, false));
  assert.ok(drive.nearby(drive.position));
  const origin = drive.position.clone();
  assert.ok(drive.contains(origin.x, 1, origin.z));
  assert.ok(!drive.contains(origin.x + 1.5, 1, origin.z));
  assert.ok(!drive.contains(origin.x, 1, origin.z + 3));
  drive.enter();
  const step = (keys, frames = 1) => {
    for (let i = 0; i < frames; i++) drive.update(1 / 60, new Set(keys), false);
  };
  step([]);
  assert.ok(camera.position.distanceTo(drive.position) > 2, 'Chase camera follows car');
  drive.toggleView();
  step([]);
  const root = scene.getObjectByName('玩家车辆 · ' + findVehicle(id).name);
  assert.ok(camera.position.distanceTo(root.localToWorld(eye.clone())) < 1e-6, 'First-person camera matches driver eye');
  step(['KeyW'], 60);
  near(drive.speed, accel, 'Original acceleration');
  assert.ok(drive.position.z < origin.z - accel * .45, 'Forward is negative Z');
  step(['KeyW', 'KeyA'], 20);
  assert.ok(drive.heading > .01, 'Left steering changes heading');
  step(['Space'], 60);
  near(drive.speed, 0, 'Brake to rest');
  step(['KeyS'], 20);
  assert.ok(drive.speed < -1, 'Reverse movement');
  step(['Space'], 20);
  const rider = root.getObjectByName('ebike-rider');
  if (bicycle) {
    drive.toggleView();
    assert.ok(rider.visible, 'Mounted rider returns in chase view');
    assert.ok(!drive.contains(drive.position.x + 1.5, drive.position.y + .8, drive.position.z), 'Bicycle collision width');
  }
  wall = drive.position.z - 6;
  step(['KeyW'], 180);
  near(drive.speed, 0, 'Obstacle stops vehicle');
  const clearance = drive.position.z - wall;
  assert.ok(bicycle ? clearance > .65 && clearance < 1.5 : clearance > 1.9 && clearance < 3.5, 'Nose clearance near obstacle: ' + clearance);
  wall = -Infinity;
  slope = -.018;
  step(['KeyW'], 5);
  assert.ok(Math.abs(root.rotation.x) > .01, 'Chassis follows road pitch');
  drive.park();
  assert.ok(!drive.driving && !drive.cockpit && drive.speed === 0);
  if (bicycle) assert.equal(rider.visible, false, 'Park hides the mounted rider');
}

assert.deepEqual(vehicleCatalog.map(vehicle => vehicle.id).sort(), ['bicycle', 'cart', 'ebike', 'helicopter', 'sedan']);
for (const retired of ['小米 SU7', '小米 YU7', 'Model Y', 'model-y', '特斯拉ModelY', '理想 i6', '理想 L9', '特斯拉 Model 3', '宝马三系']) {
  assert.equal(findVehicle(retired), undefined, 'Removed catalog option: ' + retired);
}
const sedanModel = testSedan(sedan);
testDriving(sedan, sedanModel.eye);
console.log(findVehicle(sedan.id).name, JSON.stringify(sedanModel.stats));
const bike = findVehicle('电动自行车');
assert.equal(bike.id, 'ebike');
testDriving(bike, testBicycle());
await testOriginalRiderHelmet();
console.log('Sedan and e-bike passed geometry, wheel, road, obstacle, camera and original rider helmet checks.');
