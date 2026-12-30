"""Build a self-contained online release with the current precomputed street tiles."""
import json
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
cache = root / '.mobile-cache'
out = root.parent / 'pingyao-online-server.zip'
modules = set()
imports = re.compile(r"""(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)['"](\.{1,2}/[^'"]+\.js)['"]""")

def include_module(path):
    path = path.resolve()
    path.relative_to(root / 'dist')
    if path in modules:
        return
    modules.add(path)
    for match in imports.findall(path.read_text(encoding='utf-8')):
        include_module(path.parent / match)

files = [root / name for name in [
    'package-lock.json', 'dist/walk.html', 'dist/walk.css', 'dist/explorer.css', 'tests/exploration.test.mjs', 'tests/website.mjs', 'tests/admin.test.mjs',
    'tests/online-state.test.mjs', 'tests/storage.test.mjs', 'tests/shared-crowd.test.mjs', 'server/SAVES.md',
    'dist/home.html', 'dist/home.css', 'dist/gate.png', 'dist/admin-entry.css', 'dist/photos.css', 'tests/photos.test.mjs',
    'dist/travel.js', 'dist/travel.css', 'dist/pingyao-night.jpg',
    'dist/index.html', 'dist/style.css', 'dist/avatar/naiwa.glb',
    'dist/avatar/figure.glb', 'dist/avatar/naiwa-mobile.glb',
    'dist/vendor/THREE-LICENSE.txt', 'server/admin.html', 'server/console.html',
    'deploy/Caddyfile', 'deploy/pingyao.service', 'deploy/README.md',
    'deploy/Dockerfile', 'deploy/compose.yaml', 'deploy/init-db.sql', 'deploy/Caddyfile.docker',
    'tests/nicknames.test.mjs', 'tests/live-session.mjs', 'tests/production.mjs', 'tests/street-games.test.mjs',
    'tests/taxi.test.mjs', 'tests/online-map.test.mjs', 'tests/street-cash.test.mjs', 'tests/street-impact.test.mjs',
    '.mobile-cache/index.json', '.mobile-cache/far-v6.json'
]]
files.extend((root/'server').glob('*.mjs'))
files.extend([root/'dist/race.css',root/'tests/races.test.mjs',root/'tests/online-traffic.test.mjs',root/'tests/street-social.test.mjs'])
for name in ['home', 'city', 'walk', 'online', 'admin-entry', 'vendor/three.module.min', 'vendor/loaders/GLTFLoader']:
    include_module(root/'dist'/(name+'.js'))
for path in (root/'server').glob('*.mjs'):
    for name in imports.findall(path.read_text(encoding='utf-8')):
        include_module(path.parent / name)
files.extend(modules)
tiles = json.loads((cache/'index.json').read_text())
for tile in tiles:
    assert re.fullmatch(r'-?\d+_-?\d+',tile)
    files.append(cache/(tile+'.gz'))
for region in json.loads((cache/'far-v6.json').read_text()):
    assert re.fullmatch(r'far_-?\d+_-?\d+',region)
    files.append(cache/(region+'.gz'))
package = json.loads((root/'package.json').read_text())
package['scripts'] = {k:v for k,v in package['scripts'].items() if k in ('start','lan','test','test:live','test:online-unit','db:migrate')}
with ZipFile(out.with_suffix('.tmp'), 'w', compression=ZIP_DEFLATED) as archive:
    # zipfile's default 0600 prevents a separate service user reading the manifest.
    manifest = ZipInfo.from_file(root/'package.json', 'package.json')
    manifest.external_attr = 0o100644 << 16
    archive.writestr(manifest,json.dumps(package,indent=2)+'\n',compress_type=ZIP_DEFLATED)
    for file in sorted(files):
        assert not file.is_symlink()
        archive.write(file,file.relative_to(root))
out.with_suffix('.tmp').replace(out)
print(out,len(modules),'modules,',len(tiles),'tiles')
