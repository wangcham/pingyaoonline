"""Extract the Pingyao area from the Source Cooperative GBA LoD1 GeoParquet tile.

Install pyarrow and shapely, then run with the tile path and a temporary JSON
destination. Pass that JSON to scripts/plan_atlas_footprints.mjs.
"""
import argparse
import json
from pathlib import Path

import pyarrow.parquet as parquet
from shapely import from_wkb


def extract(tile):
    data = parquet.ParquetFile(tile)
    extent = (112.123, 37.145, 112.231, 37.230)
    columns = {data.schema.column(i).path: i for i in range(len(data.schema))}
    for index in range(data.num_row_groups):
        group = data.metadata.row_group(index)
        bounds = [group.column(columns["bbox." + name]).statistics
                  for name in ("xmin", "ymin", "xmax", "ymax")]
        if (bounds[0].min > extent[2] or bounds[1].min > extent[3]
                or bounds[2].max < extent[0] or bounds[3].max < extent[1]):
            continue
        table = data.read_row_group(index, columns=["source", "id", "height", "geometry"])
        for row in table.to_pylist():
            if row["source"] != "ours2":
                continue
            shape = from_wkb(row["geometry"])
            if shape.geom_type != "Polygon":
                continue
            lon, lat = shape.exterior.coords[0]
            if extent[0] < lon < extent[2] and extent[1] < lat < extent[3]:
                rings = [list(ring.coords) for ring in (shape.exterior, *shape.interiors)]
                yield [row["source"], row["id"], row["height"], rings]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tile", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    args.destination.write_text(json.dumps(list(extract(args.tile)), separators=(",", ":")), encoding="utf-8")
