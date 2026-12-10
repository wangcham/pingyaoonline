"""Build the offline Shuncheng Road building register from the GBA LoD1 GeoParquet.

Requires pyarrow and shapely >= 2. With no argument, read intersecting row groups
from the public tile. An optional local copy of the same tile works offline.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path

import pyarrow.compute as pc
import pyarrow.dataset as ds
import pyarrow.fs as fs
from shapely import from_wkb
from shapely.geometry import LineString, Polygon
from shapely.strtree import STRtree
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent.parent
TILE = 'e110_n40_e115_n35.parquet'
PRODUCT = 'tge-labs/globalbuildingatlas-lod1'
LON, LAT = 112.1815, 37.204
X_SCALE = 111320 * math.cos(math.radians(LAT))
BAND = 65


def at_z(path, z):
    if z <= path[0][1]:
        return path[0][0]
    for (x1, z1), (x2, z2) in zip(path, path[1:]):
        if z <= z2:
            return x1 + (z-z1) * (x2-x1) / (z2-z1)
    return path[-1][0]


def route_geometry(data):
    carriageways = data['shunchengWays']
    street = unary_union([LineString(path) for path in carriageways] +
                         [LineString(data['roundabout'] + data['roundabout'][:1])])
    center = []
    for pair in (carriageways[:2], carriageways[2:]):
        paths = []
        for path in pair:
            points = path if path[0][1] < path[-1][1] else path[::-1]
            # Stop at the turnaround where the carriageway doubles back.
            paths.append([p for i, p in enumerate(points) if i == 0 or p[1] > points[i-1][1]])
        zs = sorted({z for path in paths for _, z in path})
        center.extend([(sum(at_z(path, z) for path in paths) / 2, z) for z in zs])
    return street, LineString(center)


def read_rows(street, local):
    minx, minz, maxx, maxz = street.buffer(BAND).bounds
    xmin, xmax = LON + minx/X_SCALE, LON + maxx/X_SCALE
    ymin, ymax = LAT - maxz/111320, LAT - minz/111320
    if local:
        dataset = ds.dataset(str(local), format='parquet')
    else:
        store = fs.S3FileSystem(anonymous=True, region='us-west-2')
        dataset = ds.dataset(f'us-west-2.opendata.source.coop/{PRODUCT}/{TILE}',
                             filesystem=store, format='parquet')
    within = ((pc.field('bbox', 'xmax') >= xmin) & (pc.field('bbox', 'xmin') <= xmax) &
              (pc.field('bbox', 'ymax') >= ymin) & (pc.field('bbox', 'ymin') <= ymax))
    return dataset.to_table(columns=['id', 'source', 'geometry', 'height'], filter=within).to_pylist()


def project_ring(coords):
    return [[round((lon-LON)*X_SCALE, 2), round((LAT-lat)*111320, 2)] for lon, lat in list(coords)[:-1]]


def locate(record, footprint, street, center):
    anchor = footprint.centroid
    chainage = center.project(anchor)
    axis = center.interpolate(chainage)
    tangent = center.interpolate(min(center.length, chainage+.5))
    before = center.interpolate(max(0, chainage-.5))
    side = (anchor.x-axis.x)*(tangent.y-before.y) - (anchor.y-axis.y)*(tangent.x-before.x)
    return dict(record, x=round(anchor.x, 2), z=round(anchor.y, 2), chainage=round(chainage, 2),
                side='east' if side >= 0 else 'west', setback=round(footprint.distance(street), 2))


def make_records(rows, street, center):
    records = []
    for row in rows:
        geom = from_wkb(row['geometry'])
        parts = geom.geoms if geom.geom_type == 'MultiPolygon' else [geom]
        for i, part in enumerate(parts):
            ring = project_ring(part.exterior.coords)
            holes = [project_ring(h.coords) for h in part.interiors]
            footprint = Polygon(ring, holes)
            setback = footprint.distance(street)
            if setback > BAND:
                continue
            key = f"shuncheng-gba-{row['source']}-{row['id']}" + (f'-{i+1}' if len(parts)>1 else '')
            record = dict(id=key, ring=ring, holes=holes, footprintSource='GBA.LoD1', sourceLayer=row['source'],
                          footprintEstimated=row['source'] != 'osm')
            if row['height'] is not None and math.isfinite(row['height']) and row['height'] > 0:
                record.update(height=round(row['height'], 2), heightSource='GBA.LoD1')
            records.append(locate(record, footprint, street, center))
    return records


def apply_roof_traces(records, street, center):
    source_shapes = [Polygon(b['ring'], b['holes']) for b in records]
    index = STRtree(source_shapes)
    source_ids = {b['id'] for b in records}
    skips = set()
    roofs = []
    for section in ('north', 'middle', 'south'):
        traces = json.loads((ROOT/f'data/shuncheng-roof-traces-{section}.json').read_text())
        skips.update(traces['replace'])
        for trace in traces['roofs']:
            row = {'holes': [], 'footprintSource': 'Amap satellite roof trace',
                   'footprintEstimated': True, **trace}
            shape = Polygon(row['ring'], row['holes'])
            if not shape.is_valid or shape.area <= 0:
                raise ValueError(f"Invalid roof polygon {row['id']}")
            # Transfer height only when an atlas feature covers most of this roof.
            # A split roof can share its parent block's height estimate.
            candidates = [(shape.intersection(source_shapes[i]).area / shape.area, int(i))
                          for i in index.query(shape) if records[i].get('height', 0) >= 2.5]
            if candidates and 'height' not in row and 'levels' not in row:
                overlap, i = max(candidates)
                if overlap >= .55:
                    row.update(height=records[i]['height'], heightSource='GBA.LoD1-overlap',
                               heightSourceId=records[i]['id'], heightOverlap=round(overlap, 2))
            roofs.append(locate(row, shape, street, center))
    if skips - source_ids:
        raise ValueError(f'Unknown source footprints in replace list: {skips-source_ids}')
    roofs.extend(b for b in records if b['id'] not in skips)
    footprints = [Polygon(b['ring'], b['holes']) for b in roofs]
    checked = STRtree(footprints)
    for i, polygon in enumerate(footprints):
        for j in checked.query(polygon):
            if j < i and polygon.intersection(footprints[j]).area > .1:
                raise ValueError(f"Roof outlines overlap: {roofs[i]['id']}, {roofs[j]['id']}")
    return sorted(roofs, key=lambda r: (r['chainage'], r['side'], r['id']))


def footprint_key(row):
    coordinates = json.dumps([row['ring'], row['holes']], separators=(',', ':'))
    return hashlib.sha256(coordinates.encode()).hexdigest()[:16]


def sample_height_pixels(records, raster):
    import numpy as np
    import rasterio
    from rasterio.features import geometry_mask, geometry_window
    from rasterio.errors import WindowError
    from rasterio.warp import transform_geom

    samples = {}
    with rasterio.open(raster) as src:
        for row in records:
            if row.get('levels') or row.get('height'):
                continue
            # Ignore boundary pixels, including along courtyard and party walls.
            inset = Polygon(row['ring'], row['holes']).buffer(-1.5)
            if inset.geom_type != 'Polygon' or inset.is_empty:
                continue
            rings = [inset.exterior, *inset.interiors]
            wgs = {'type': 'Polygon', 'coordinates': [
                [(LON+x/X_SCALE, LAT-z/111320) for x, z in ring.coords] for ring in rings]}
            geom = transform_geom('EPSG:4326', src.crs, wgs)
            try:
                win = geometry_window(src, [geom], boundless=True)
            except WindowError:
                continue
            if win.col_off < 0 or win.row_off < 0 or win.col_off+win.width > src.width or win.row_off+win.height > src.height:
                continue
            data = src.read(1, window=win, masked=True)
            inside = geometry_mask([geom], out_shape=data.shape, transform=src.window_transform(win), invert=True)
            pixels = data[inside].compressed()
            valid = pixels[np.isfinite(pixels) & (pixels >= 2.5)]
            if len(valid) < 6 or len(valid) < .7 * inside.sum():
                continue
            q25, median, q75 = (float(v) for v in np.quantile(valid, [.25, .5, .75]))
            if q75-q25 > max(2.5, median*.3):
                continue
            samples[row['id']] = dict(footprint=footprint_key(row), height=round(median, 1),
                                      validPixels=len(valid), interiorPixels=int(inside.sum()),
                                      q25=round(q25, 1), q75=round(q75, 1))
    return samples


def apply_height_samples(records, raster):
    dest = ROOT/'data/shuncheng-roof-height-samples.json'
    if raster:
        samples = sample_height_pixels(records, raster)
        metadata = dict(dataset='GlobalBuildingAtlas GBA.Height', doi='https://doi.org/10.14459/2025mp1782307',
                        authors='Zhu, Chen, Zhang, Shi and Wang (2025)', license='CC BY-NC 4.0',
                        archive='Height/asiaeast/e110_n40_e115_n35.zip', source='https://mediatum.ub.tum.de/1782307',
                        imageryYears=[2018,2019], tile='Height/asiaeast/e110_n40_e115_n35/112.0_37.2_112.2_37.0_sr_ss.tif',
                        rasterSha256=hashlib.sha256(raster.read_bytes()).hexdigest(), samples=samples)
        dest.write_text(json.dumps(metadata, ensure_ascii=False, indent=1)+'\n')
    samples = json.loads(dest.read_text())['samples']
    for row in records:
        match = samples.get(row['id'])
        if match and match['footprint'] == footprint_key(row) and not row.get('height') and not row.get('levels'):
            row.update(height=match['height'], heightSource='GBA.Height-roof-median-2019',
                       heightSampleCount=match['validPixels'], heightInteriorPixels=match['interiorPixels'])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('tile', nargs='?', type=Path)
    parser.add_argument('--height-raster', type=Path, help='Refresh the cached per-roof sample statistics using the original GBA.Height TIFF (requires rasterio).')
    args = parser.parse_args()
    data = json.loads((ROOT/'dist/map-data.js').read_text().split('export const mapData = ')[1].rstrip(';\n'))
    street, center = route_geometry(data)
    records = make_records(read_rows(street, args.tile), street, center)
    atlas_count = len(records)
    records = apply_roof_traces(records, street, center)
    apply_height_samples(records, args.height_raster)
    if not records or len({r['id'] for r in records}) != len(records):
        raise ValueError('Empty register or duplicate source features')
    compact = lambda value: json.dumps(value, ensure_ascii=False, separators=(',', ':'))
    meta = dict(dataset='GlobalBuildingAtlas LoD1', authors='Zhu, Chen, Zhang, Shi and Wang (2025)',
                doi='https://doi.org/10.14459/2025mp1782307', distribution=f'https://source.coop/{PRODUCT}',
                tile=f'https://data.source.coop/{PRODUCT}/{TILE}', sourceCrs='EPSG:4326',
                footprintSources={'ours2':'TUM image-derived footprints', 'osm':'© OpenStreetMap contributors'},
                licenses='https://github.com/zhu-xlab/GlobalBuildingAtlas#license-notice',
                bandMeters=BAND, bandReference='distance from polygon to the nearest OSM carriageway centerline or roundabout',
                routeLengthMeters=round(center.length, 1), atlasFeatureCount=atlas_count,
                roofReference='https://www.amap.com', roofImageryDate=None,
                traceMethod='Manual roof interpretation from Amap satellite imagery, GCJ-02 transformed to local metres.')
    (ROOT/'dist/shuncheng-buildings-data.js').write_text(
        '// Generated by scripts/import_shuncheng_buildings.py. Heights are remote-sensing estimates.\n' +
        'export const shunchengBuildingSource=' + compact(meta) + ';\n' +
        'export const shunchengBuildings=[\n' + ',\n'.join(map(compact, records)) + '\n];\n')
    print(f'{len(records)} building polygons in the {BAND} m corridor along {center.length:.0f} m of road.')


if __name__ == '__main__':
    main()
