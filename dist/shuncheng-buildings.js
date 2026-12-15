import * as T from 'three';
import {nearestShuncheng} from './west-road-layout.js';
import {projectOnSegment, sample, segments} from './geography.js';
import {resolveBuildingHeight} from './building-heights.js';
import {createUrbanBatch} from './urban-batch.js';
import {westGroundHeight} from './west-terrain.js';

const shunchengWallColors = ['#bdad98', '#c8bcaa', '#b7afa2', '#baaa93', '#c6b9a6'];

function shunchengRoadPoint(x, z) {
  const {line, t} = nearestShuncheng([x, z]);
  return sample(line, t);
}

function shunchengOrientedRing(input, outer) {
  let ring = input;
  const first = ring[0], last = ring.at(-1);
  if (first[0] === last[0] && first[1] === last[1]) ring = ring.slice(0, -1);
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length];
    area += p[0] * q[1] - q[0] * p[1];
  }
  return (area > 0) === outer ? ring : [...ring].reverse();
}

// A door belongs to an exterior edge facing the mapped carriageway. Longer
// edges win over tiny chamfers at the corners of the same frontage.
function shunchengEdges(ring, roadPoint) {
  return segments([...ring, ring[0]]).map(line => {
    const [mx, mz] = sample(line, .5);
    const tx = (line.end[0] - line.start[0]) / line.length;
    const tz = (line.end[1] - line.start[1]) / line.length;
    const rx = roadPoint[0] - mx, rz = roadPoint[1] - mz;
    const distance = Math.hypot(rx, rz);
    const facing = (rx * tz - rz * tx) / Math.max(.01, distance);
    const rank = Math.max(0, facing) * Math.min(line.length, 16) / (distance + 5);
    return {...line, nx:tz, nz:-tx, yaw:Math.atan2(tz, -tx), rank};
  });
}

// Split only roofs with a visible, traced ridge. Retain every outline vertex
// and insert the two points where the ridge crosses the gable ends.
function shunchengRoofPlanes(ring, ridge, rise, peak) {
  const [[ax,az],[bx,bz]] = ridge;
  const offset = ([x,z]) => (bx-ax)*(z-az) - (bz-az)*(x-ax);
  const distances = ring.map(offset), left = [], right = [], walls = [];
  const lo = Math.min(...distances), hi = Math.max(...distances);
  if (lo >= 0 || hi <= 0) return null;
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], j = (i + 1) % ring.length, q = ring[j];
    const d = distances[i], e = distances[j];
    walls.push(p);
    if (d <= 0) left.push(p);
    if (d >= 0) right.push(p);
    if (d * e < 0) {
      const t = d / (d-e);
      const crossing = [p[0]+t*(q[0]-p[0]), p[1]+t*(q[1]-p[1])];
      walls.push(crossing); left.push(crossing); right.push(crossing);
    }
  }
  return {rings:[walls], faces:[[left],[right]], elevation:p => {
    const d = offset(p);
    return peak - rise * (d < 0 ? d/lo : d/hi);
  }};
}

function shunchengShell(buffer, rings, top, wallColor, roofColor, planes, deck, skipWall) {
  const tint = new T.Color();
  const vertex = (x, y, z) => {
    buffer.positions.push(x, y, z);
    buffer.colors.push(tint.r, tint.g, tint.b);
  };
  const elevation = planes?.elevation ?? (() => top);
  tint.set(roofColor);
  for (const face of planes?.faces ?? [rings]) {
    const [outline, ...holes] = face.map(ring => ring.map(([x,z]) => new T.Vector2(x,-z)));
    const triangles = T.ShapeUtils.triangulateShape(outline, holes);
    const start = buffer.positions.length / 3;
    for (const p of [outline, ...holes].flat()) vertex(p.x, elevation([p.x,-p.y]), -p.y);
    for (const tri of triangles) buffer.indices.push(start + tri[0], start + tri[1], start + tri[2]);
  }
  tint.set(wallColor);
  for (const ring of planes?.rings ?? rings) {
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i+1)%ring.length];
      if (skipWall?.(p,q)) continue;
      const [x,z] = p, [xx,zz] = q;
      const start = buffer.positions.length / 3;
      vertex(x, deck ?? westGroundHeight(x,z)-.08, z);
      vertex(x, elevation(p), z);
      vertex(xx, elevation(q), zz);
      vertex(xx, deck ?? westGroundHeight(xx,zz)-.08, zz);
      buffer.indices.push(start, start+1, start+2, start, start+2, start+3);
    }
  }
}

function shunchengFacade(batch, edge, front, base, heightRecord, shops, infill) {
  const {length, yaw, nx, nz} = edge;
  const {height, floors, buildingType} = heightRecord;
  const floorHeight = height / floors;
  const item = (kind, color, t, y, width, h, depth) => {
    const [x, z] = sample(edge, t);
    batch[kind](color, x + nx * depth / 2, base + y, z + nz * depth / 2, width, h, depth, yaw);
  };
  if (length < 1.6) return;
  item('box', '#aca696', .5, height - .13, length, .18, .12);
  if (length < 3) return;
  const industrial = ['industrial', 'warehouse', 'shed', 'garage'].includes(buildingType);
  const retail = front && (shops.length || ['commercial', 'retail', 'shop'].includes(buildingType));
  const bays = Math.max(1, Math.round(length / (industrial ? 7 : retail ? 4.7 : 4.1)));
  const bayWidth = length / bays;
  const seed=Math.abs(Math.round(edge.start[0]*13+edge.end[1]*9));
  const trim=['#6a3830','#35575c','#7e5141','#545861','#466150','#9c6847'];
  for (let floor = 0; floor < floors; floor++) {
    if (floor && industrial) break;
    for (let i = 0; i < bays; i++) {
      const t = (i + .5) / bays;
      const door = front && !floor && i === Math.floor(bays / 2);
      const storefront = !floor && retail;
      const glassHeight = Math.min(floorHeight * (door || storefront ? .70 : .48), door || storefront ? 2.8 : 1.75);
      const width = Math.min(bayWidth * (storefront ? .83 : .57), door && !storefront ? industrial ? 3.8 : 1.5 : 4.2);
      const sill = door ? .07 : storefront ? .28 : industrial ? floorHeight * .41 : .87;
      const y = floor * floorHeight + sill + glassHeight / 2;
      if (y + glassHeight / 2 > height - .14) continue;
      item('box', '#a19c90', t, y, width + .14, glassHeight + .14, .075);
      item(industrial && door ? 'box' : 'window', industrial && door ? '#686b67' : '#526871',
        t, y, width, glassHeight, .13);
      if (storefront || width > 1.75) item('box', '#a3a395', t, y, .075, glassHeight, .17);
      if(!infill||!front||industrial)continue;
      // Anonymous shop fascias and window hoods. Keep every projection
      // within the reserved 55 cm setback around the interpreted roof.
      if(storefront){
        const color=trim[(seed+Math.floor(i/2))%trim.length];
        const band=Math.min(floorHeight-.21,sill+glassHeight+.33);
        item('box',color,t,band,bayWidth-.09,.47,.29);
        item('box','#c9bda5',t,band-.24,bayWidth-.07,.058,.48);
        if(!door)item('box','#796d5f',t,.16,width+.1,.21,.24);
        else item('box','#dccbb0',t,.99,.23,.45,.19);
      }else if(door){
        item('box',trim[seed%trim.length],t,sill+glassHeight+.15,width+.6,.17,.48);
        item('box','#6c6052',t,.08,width+.34,.14,.33);
      }else if(floor&&(seed+i+floor)%3===0){
        item('box','#c7c0aa',t,sill+floor*floorHeight-.33,.88,.49,.34);
        item('box','#686d66',t,sill+floor*floorHeight-.33,.63,.3,.36);
      }else if(floor&&(seed+i)%2===0){
        item('box','#a99b88',t,sill+floor*floorHeight-.08,width+.19,.12,.31);
      }
    }
  }
  if (retail && !infill) item('box', '#86796a', .5, Math.min(floorHeight * .89, 3.25), length * .96, .38, .23);
}

function shunchengBoards(root, edge, shops, base, height, namedBoard) {
  if (!namedBoard || !shops.length || edge.length < 2) return;
  const ordered = shops.map(shop => ({shop, t:projectOnSegment([shop.x, shop.z], edge).t}))
    .sort((a,b) => a.t - b.t);
  const bay = edge.length / ordered.length;
  ordered.forEach(({shop, t}, i) => {
    const width = Math.min(bay * .9, Math.max(2.8, shop.name.length * .66));
    const middle = Math.max(i * bay + width / 2, Math.min((i + 1) * bay - width / 2, t * edge.length));
    const [x, z] = sample(edge, middle / edge.length);
    namedBoard(root, shop.name, x + edge.nx * .18, base + Math.min(3.2, height - .5),
      z + edge.nz * .18, width, .72, edge.yaw, '#625a51', '#f3ecdc');
  });
}

export function addShunchengBuildings(scene, buildings, {namedBoard, addressesByBuilding = new Map(), replaceFront, groupName='顺城路沿街建筑'} = {}) {
  const root = new T.Group();
  root.name = groupName;
  root.userData.heightRecords = [];
  scene.add(root);
  const shells = new Map();
  const batch = createUrbanBatch(root, {chunkSize:240});
  for (const building of buildings) {
    const {id, x, z, ring} = building;
    const rings = [shunchengOrientedRing(ring, true),
      ...(building.holes ?? []).map(hole => shunchengOrientedRing(hole, false))];
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]);
    const w = Math.max(...xs) - Math.min(...xs), d = Math.max(...zs) - Math.min(...zs);
    const record = resolveBuildingHeight({x, z, w, d, buildingType:building.buildingType ?? 'unknown',
      height:building.height, levels:building.levels, source:building.heightSource,
      fallbackFloors:1, preferRasterHeight:true});
    // The register combines remote sensing, photo interpretation and inferred
    // storey counts. None of these heights is a surveyed vertical measurement.
    if (building.footprintEstimated || building.heightSource?.startsWith('GBA.')) {
      record.estimated = record.approximate = true;
      record.confidence = Math.min(record.confidence, building.heightSource?.startsWith('GBA.') ? .4 : .3);
    }
    const base = Math.max(westGroundHeight(x, z), ...ring.map(p => westGroundHeight(...p)));
    const palette = Math.abs(Math.round(x * 7 + z * 13)) % shunchengWallColors.length;
    const key = building.roadPoint ? Math.floor(x/240)+','+Math.floor(z/240) : Math.floor(z / 240);
    if (!shells.has(key)) shells.set(key, {positions:[], colors:[], indices:[]});
    const buffer = shells.get(key), wall = building.wallColor ?? shunchengWallColors[palette];
    const detail = building.roofDetail, rooms = detail?.rooms ?? [];
    const peak = base + record.height;
    const relief = Math.min(record.height * .35, detail?.rise ?? Math.max(0, ...rooms.map(p => p.height)));
    const planes = detail?.ridge && rings.length === 1 ? shunchengRoofPlanes(rings[0], detail.ridge, relief, peak) : null;
    const deck = peak - (planes || rooms.length ? relief : 0);
    const skipWall = replaceFront && ((p,q)=>replaceFront(id,p,q));
    shunchengShell(buffer, rings, deck, wall, building.roofColor ?? '#85837b', planes, undefined, skipWall);
    for (const room of rooms) {
      shunchengShell(buffer, [shunchengOrientedRing(room.ring,true)], deck + Math.min(room.height, relief),
        wall, room.roofColor, null, deck);
    }
    const facade = {...record, height:deck-base};
    const edges = shunchengEdges(rings[0], building.roadPoint ?? shunchengRoadPoint(x, z));
    const front = edges.reduce((best, edge) => edge.rank > best.rank ? edge : best);
    const shops = addressesByBuilding.get(id) ?? [];
    const edgeShops = new Map();
    for (const shop of shops) {
      const samePoint = (p, q) => p[0] === q[0] && p[1] === q[1];
      const edge = edges.find(({start, end}) => shop.facadeEdge &&
        shop.facadeEdge.some(p => samePoint(p, start)) && shop.facadeEdge.some(p => samePoint(p, end))) ?? front;
      if (!edgeShops.has(edge)) edgeShops.set(edge, []);
      edgeShops.get(edge).push(shop);
    }
    for (const edge of edges) {
      if (skipWall?.(edge.start,edge.end)) continue;
      const tenants = edgeShops.get(edge) ?? [];
      shunchengFacade(batch, edge, edge === front || tenants.length > 0, base, facade, tenants, !!building.roadPoint);
      shunchengBoards(root, edge, tenants, base, facade.height, namedBoard);
    }
    root.userData.heightRecords.push({...building, ...record, w, d, footprint:ring,
      addresses:shops.map(shop => shop.id), facadeEstimated:true});
  }
  const material = new T.MeshStandardMaterial({vertexColors:true, roughness:.94});
  for (const [key, buffer] of shells) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(buffer.positions, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(buffer.colors, 3));
    geometry.setIndex(buffer.indices);
    geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, material);
    mesh.name = (groupName==='顺城路沿街建筑'?'顺城路楼体':groupName) + ' ' + key;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
  batch.finish();
  return root;
}
