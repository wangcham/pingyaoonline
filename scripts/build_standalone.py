"""Build the shareable HTML from the same files used by the local preview."""
import re
import subprocess
import base64
import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent
dist = root / 'dist'


def inline_module(name):
    source = (dist / name).read_text(encoding='utf-8')
    if name == 'street-character.js':
        for constant, filename in [('embeddedAvatar', 'figure.glb'), ('embeddedNaiwa', 'naiwa.glb'),
                                   ('embeddedThanos', 'thanos.glb')]:
            encoded = base64.b64encode((dist / 'avatar' / filename).read_bytes()).decode('ascii')
            marker = f"const {constant}='';"
            if marker not in source:
                raise ValueError(f'Missing avatar embed marker for {filename}')
            source = source.replace(marker, f"const {constant}='{encoded}';")
    source = re.sub(r'^import .+;\n', '', source, flags=re.MULTILINE)
    source = re.sub(r'^export (?=(?:async )?function\b|const )', '', source, flags=re.MULTILINE)
    return source


def safe_script(source):
    # Map names are external strings. Keep them inside the script element.
    return re.sub(r'</script', lambda match: r'<\/' + match[0][2:], source, flags=re.IGNORECASE)


page = (dist / 'index.html').read_text(encoding='utf-8')
style = (dist / 'style.css').read_text(encoding='utf-8')
modules = ['map-data.js', 'city-extension-data.js', 'city-extension.js', 'geography.js', 'landmarks/coordinates.js', 'road-clearance.js', 'school-sites-data.js', 'qixiang-block-data.js', 'city-survey-progress.js', 'city-plan-data.js', 'city-plan.js', 'pingyao-school-data.js', 'civic-sites-data.js', 'west-neighbourhood-data.js', 'west-sites-data.js', 'render-stability.js', 'flight-pointer.js', 'west-building-height-data.js', 'building-heights.js', 'west-elevation.js', 'west-block-data.js', 'west-terrain.js', 'survey-surfaces.js', 'paving.js', 'urban-batch.js', 'road-adjusted-commercial.js', 'west-road-layout.js', 'vegetation.js', 'pingyao-school.js', 'modern-site.js', 'school-appearance.js', 'school-sites.js', 'civic-sites.js', 'west-neighbourhood.js', 'tiansen.js', 'pingyao-third-school.js', 'west-green-survey.js', 'yufeng-block.js', 'junction-jewelry.js', 'west-district.js', 'west-link-survey.js', 'yingxun-park-data.js', 'west-link-district.js', 'south-city-survey.js', 'south-city.js', 'yingxun-greenery.js', 'shuncheng.js', 'west-corridor.js', 'theater.js', 'west-greenery.js', 'west-block-layout.js', 'west-blocks.js', 'west-experience.js', 'street-detail.js', 'landmarks/survey.js', 'landmarks/data.js', 'old-town-layout.js', 'old-town.js', 'landmarks/architecture.js', 'landmarks/PingyaoCityWall.js', 'landmarks/PingyaoBellTower.js', 'landmarks/Rishengchang.js', 'landmarks/PingyaoCountyYamen.js', 'landmarks/PingyaoConfucianTemple.js', 'landmarks/LandmarkManager.js', 'regional-survey-data.js', 'regional-survey.js', 'regional-districts.js', 'gucheng-station.js', 'qixiang-block.js', 'model.js', 'sky.js', 'city.js']
modules[modules.index('school-sites.js'):modules.index('school-sites.js')]=['local-commerce-materials.js','school-ground-layout.js','school-ground-details.js']
modules.insert(modules.index('pingyao-school.js'), 'pingyao-school-details.js')
modules.insert(modules.index('school-sites-data.js'), 'gutao-shops-data.js')
modules.insert(modules.index('school-sites-data.js'), 'gutao-second-data.js')
modules.insert(modules.index('school-sites-data.js'), 'hecheng-school-data.js')
modules.insert(modules.index('school-sites-data.js'), 'town-school-data.js')
modules.insert(modules.index('school-sites.js'), 'campus-refinement.js')
modules.insert(modules.index('school-sites-data.js'), 'moat-data.js')
modules.insert(modules.index('school-sites-data.js'), 'gate-approaches.js')
modules.insert(modules.index('west-sites-data.js'), 'tiansen-life-data.js')
modules.remove('city-plan.js')
modules.insert(modules.index('model.js'), 'moat.js')
modules.insert(modules.index('moat.js'), 'small-south-bridge.js')
modules.insert(modules.index('street-detail.js'), 'yingxun-waterfront.js')
modules.insert(modules.index('street-detail.js'), 'ring-commerce.js')
modules.insert(modules.index('street-detail.js'), 'gucheng-station-data.js')
modules.insert(modules.index('gucheng-station.js'), 'gucheng-station-details.js')
modules.insert(modules.index('school-sites.js'), 'gutao-shopfronts.js')
modules.insert(modules.index('street-detail.js'), 'second-school.js')
modules[modules.index('tiansen.js'):modules.index('tiansen.js')]=['street-scooters.js','tiansen-street-details.js','tiansen-street-life.js']
modules.insert(modules.index('civic-sites.js'), 'outlets-detail.js')
modules.insert(modules.index('civic-sites.js'), 'outlets-context.js')
modules.insert(modules.index('city.js'), 'fullscreen.js')
modules.insert(modules.index('old-town-layout.js'), 'old-town-streets-data.js')
modules.insert(modules.index('model.js'), 'old-town-streets.js')
modules.insert(modules.index('old-town-streets.js'), 'old-town-life.js')
modules.insert(modules.index('west-corridor.js'), 'jinglin-shop.js')
modules.insert(modules.index('west-block-data.js'), 'jinglin-context-data.js')
modules.insert(modules.index('street-detail.js'), 'jinglin-context.js')
# street-detail initializes streetStops immediately. Its old-town data and the
# landmark survey it reads must already exist in the flattened standalone scope.
modules.insert(modules.index('landmarks/survey.js'),'landmarks/extended-survey.js')
modules.insert(modules.index('landmarks/LandmarkManager.js'),'landmarks/HeritageTemples.js')
street_data_dependencies = ['landmarks/extended-survey.js','landmarks/survey.js', 'landmarks/data.js', 'old-town-streets-data.js']
for name in street_data_dependencies:
    modules.remove(name)
modules[modules.index('street-detail.js'):modules.index('street-detail.js')] = street_data_dependencies
modules.insert(modules.index('old-town-streets-data.js'), 'old-town-businesses.js')
modules.insert(modules.index('survey-surfaces.js'),'moat-terrain.js')
modules.insert(modules.index('urban-batch.js'),'building-lighting.js')
modules[modules.index('south-city-survey.js'):modules.index('south-city-survey.js')] = ['south-landmark-data.js', 'south-landmarks.js']
modules.insert(modules.index('model.js'), 'west-shopping-route.js')
modules[modules.index('city.js'):modules.index('city.js')]=['weather-quality.js','weather.js','spring-festival.js','seasons.js']
modules.insert(0,'campus-commerce-data.js')
modules.insert(modules.index('ring-commerce.js'),'campus-commerce.js')
modules.insert(0,'campus-neighbourhood-data.js')
modules.insert(1,'campus-neighbourhood-reservations.js')
modules.insert(modules.index('model.js'),'campus-neighbourhood.js')
school_street_modules = [
    'school-street-layout.js', 'school-street-views.js', 'school-street-approaches.js',
    'pingnan-street-furniture.js', 'school-street-life.js',
]
modules[modules.index('campus-neighbourhood.js'):modules.index('campus-neighbourhood.js')] = school_street_modules
modules.insert(modules.index('city.js'), 'street-character.js')
modules[modules.index('city.js'):modules.index('city.js')] = ['car-models.js', 'driving.js']
modules.insert(modules.index('school-sites-data.js'), 'xiguan-corridor-data.js')
modules[modules.index('model.js'):modules.index('model.js')]=['xiguan-corridor-layout.js','xiguan-corridor.js']
modules.insert(modules.index('campus-refinement.js'),'town-school-facades.js')
modules[modules.index('school-sites.js'):modules.index('school-sites.js')] = [
    'gutao-second-details.js', 'town-school-villages.js', 'town-school-streets.js',
]
app = "import('three').then(async T => {\n" + '\n'.join(map(inline_module, modules)) + '\n})'
# Local preview serves the pinned MIT library from dist/vendor. The shareable
# HTML embeds the same modules as data URLs, so file:// needs no CDN or fetch.
def module_url(source):
    return 'data:text/javascript;base64,' + base64.b64encode(source.encode('utf-8')).decode('ascii')
core = (dist / 'vendor/three.core.min.js').read_text(encoding='utf-8')
three = (dist / 'vendor/three.module.min.js').read_text(encoding='utf-8').replace('./three.core.min.js', 'three/core')
avatar_loader = (dist / 'vendor/loaders/GLTFLoader.js').read_text(encoding='utf-8').replace(
    '../utils/BufferGeometryUtils.js', 'three/geometry-utils')
geometry_utils = (dist / 'vendor/utils/BufferGeometryUtils.js').read_text(encoding='utf-8')
import_map = json.dumps({'imports': {
    'three': module_url(three),
    'three/core': module_url(core),
    'street-avatar-loader': module_url(avatar_loader),
    'three/geometry-utils': module_url(geometry_utils),
}}, separators=(',', ':'))
page = re.sub(r'<script type="importmap">.*?</script>', lambda _: '<script type="importmap">' + import_map + '</script>', page, count=1, flags=re.DOTALL)
license_text = (dist / 'vendor/THREE-LICENSE.txt').read_text(encoding='utf-8').replace('--', '- -')
page = page.replace('</head>', '<!-- Bundled Three.js 0.180.0\n' + license_text + '\n-->\n</head>')
page = page.replace('<link rel="stylesheet" href="./style.css">', '<style>\n' + style + '</style>')
page = page.replace("import('./city.js')", safe_script(app))
for code in re.findall(r'<script type="module">(.*?)</script>', page, re.DOTALL):
    subprocess.run(['node', '--input-type=module', '--check'], input=code, encoding='utf-8', check=True)
(root / '平遥online.html').write_text(page, encoding='utf-8')
