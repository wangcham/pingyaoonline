import {roadEvidenceData} from './road-evidence-data.js';

const roadEvidenceCache = new WeakMap();
export function roadEvidenceFor(road) {
  if (roadEvidenceCache.has(road)) return roadEvidenceCache.get(road);
  let hash = 2166136261;
  for (const point of road.osmPoints??road[3]) {
    for (const meters of point) hash = Math.imul(hash ^ Math.round(meters * 10), 16777619);
  }
  const key = road[0] + '/' + (hash >>> 0).toString(16);
  const record = roadEvidenceData.roads[key] ?? {};
  roadEvidenceCache.set(road, record);
  return record;
}
