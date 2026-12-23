"""Build a self-contained online release with the current precomputed street tiles."""
import json
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZipFile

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
    'package-lock.json', 'dist/walk.html', 'dist/walk.css',
    'dist/avatar/figure.glb', 'dist/avatar/naiwa-mobile.glb',
    'dist/vendor/THREE-LICENSE.txt', 'server/admin.html',
    'deploy/Caddyfile', 'deploy/pingyao.service', 'deploy/README.md',
    'tests/live-session.mjs', 'tests/production.mjs', 'tests/street-games.test.mjs',
    'tests/taxi.test.mjs', '.mobile-cache/index.json'
]]
files.extend((root/'server').glob('*.mjs'))
for name in ['walk', 'online', 'vendor/three.module.min', 'vendor/loaders/GLTFLoader']:
    include_module(root/'dist'/(name+'.js'))
for path in (root/'server').glob('*.mjs'):
    for name in imports.findall(path.read_text(encoding='utf-8')):
        include_module(path.parent / name)
files.extend(modules)
tiles = json.loads((cache/'index.json').read_text())
for tile in tiles:
    assert re.fullmatch(r'-?\d+_-?\d+',tile)
    files.append(cache/(tile+'.gz'))
package = json.loads((root/'package.json').read_text())
package['scripts'] = {k:v for k,v in package['scripts'].items() if k in ('start','lan','test','test:live')}
with ZipFile(out.with_suffix('.tmp'), 'w', compression=ZIP_DEFLATED) as archive:
    archive.writestr('package.json',json.dumps(package,indent=2)+'\n')
    for file in sorted(files):
        assert not file.is_symlink()
        archive.write(file,file.relative_to(root))
out.with_suffix('.tmp').replace(out)
print(out,len(modules),'modules,',len(tiles),'tiles')
