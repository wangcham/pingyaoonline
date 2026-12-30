"""Build the shareable HTML from the same files used by the local preview."""
import re
import subprocess
import base64
import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent
dist = root / 'dist'


def inline_module(name):
    module_file = dist / name
    source = module_file.read_text(encoding='utf-8')
    for specifier in re.findall(r"""^import [^\n]+? from ['"](\.[^'"]+)['"];""", source, flags=re.MULTILINE):
        dependency = (module_file.parent / specifier).resolve()
        if dependency not in bundled_paths:
            raise ValueError(f'{name} imports {specifier}, missing from the standalone module list')
    if name == 'street-character.js':
        files = re.findall(r"file:'([\w-]+\.glb)'", source)
        marker = 'const embeddedStreetModels={};'
        if not files or source.count(marker) != 1:
            raise ValueError('Missing avatar catalog or standalone embed marker')
        models = {name: base64.b64encode((dist / 'avatar' / name).read_bytes()).decode('ascii') for name in files}
        source = source.replace(marker, f'const embeddedStreetModels={json.dumps(models)};')
    source = re.sub(r'^import .+;\n', '', source, flags=re.MULTILINE)
    exports = re.findall(r'^export (?:function|const) (\w+)', source, flags=re.MULTILINE)
    source = re.sub(r'^export (?=(?:async )?function\b|const )', '', source, flags=re.MULTILINE)
    if name in {'vehicle-body.js', 'walk-contact.js', 'avatar-shape.js', 'seasonal-clothing.js', 'pedestrian-life.js', 'life-actions.js', 'life-motion.js', 'life-weather.js', 'city-activity.js'}:
        names = ','.join(exports)
        return 'const {' + names + '}=(()=>{\n' + source + '\nreturn {' + names + '};})();'
    if name in {'beijing-calendar.js','festival-fireworks.js','ziyuechen-north.js','ziyuechen-yard.js','ziyuechen-middle.js','ziyuechen-south.js','ziyuechen-east.js','theater-lobby.js','theater-plaza.js','liugen-hop.js','liugen-edge.js','liugen-rim.js','liugen-north.js','liugen-east.js','liugen-west.js','liugen-garden.js','green-lanes.js','green-rim.js','green-north.js','green-middle.js','green-east.js','green-yards.js','green-south-row.js','green-estate.js','kerbside-cars.js','yiyuan-parking.js','yiyuan-forecourt.js','yiyuan-east-end.js','yiyuan-meals.js','yiyuan-markets.js','yiyuan-drinks.js','yiyuan-xipin.js','yiyuan-backyard.js','yiyuan-rally.js','yiyuan-park.js','yiyuan-courts.js','shuguang-east.js','yiyuan-kaikai.js','shuguang-lane.js','shuguang-south.js','shuguang-soup.js','shuguang-noodles.js','shuguang-tea.js','shuguang-agency.js','shuguang-pastry.js','shuguang-dessert-fronts.js','shuguang-dessert-court.js','shuguang-west-court.js','shuguang-west-fronts.js','market-yard.js','liugen-market.js','yongan-south.js','yongan-hoops.js','mercury-window.js','yongan-courts.js','xiguan-rows.js','bakery-basket.js','yongan-north.js','xinhua-walk.js','xinhua-residence.js','xinhua-front.js','shangxiguan-court.js','shuncheng-gallery.js','pingyao-hotel.js','wenhua-hotel.js','light-hotel.js','tiansen-opposite.js','tiansen-apron.js','shuncheng-island.js','tiansen-corner.js','tiansen-east.js','liuxi-corner.js','liuxi-clinic.js','liuxi-fronts.js','community-courts.js','town-trails.js','pingyao-mornings.js','yingxun-show.js','open-land.js','wenjing-fields.js', 'wenjing-roadside.js', 'yiyuan-stationery-row.js', 'guanyun-factory-gate.js',
                'fixed-lighting.js', 'yingxun-inner-lane.js', 'landmarks/YingxunCourtEaves.js'}:
        names = ','.join(exports)
        return 'const {' + names + '}=(()=>{\n' + source + '\nreturn {' + names + '};})();'
    return source


def safe_script(source):
    # Map names are external strings. Keep them inside the script element.
    return re.sub(r'</script', lambda match: r'<\/' + match[0][2:], source, flags=re.IGNORECASE)


page = (dist / 'index.html').read_text(encoding='utf-8')
# The standalone preview has no web entry or loading assets.
page = page.replace('<link rel="stylesheet" href="./travel.css">', '').replace('<script src="./travel.js"></script>', '')
style = (dist / 'style.css').read_text(encoding='utf-8')
modules = ['map-data.js', 'city-extension-data.js', 'city-extension.js', 'geography.js', 'landmarks/coordinates.js', 'road-clearance.js', 'school-sites-data.js', 'qixiang-block-data.js', 'city-survey-progress.js', 'city-plan-data.js', 'city-plan.js', 'pingyao-school-data.js', 'civic-sites-data.js', 'west-neighbourhood-data.js', 'west-sites-data.js', 'render-stability.js', 'flight-pointer.js', 'west-building-height-data.js', 'building-heights.js', 'west-elevation.js', 'west-block-data.js', 'west-terrain.js', 'survey-surfaces.js', 'paving.js', 'urban-batch.js', 'road-adjusted-commercial.js', 'west-road-layout.js', 'vegetation.js', 'pingyao-school.js', 'modern-site.js', 'school-appearance.js', 'school-sites.js', 'civic-sites.js', 'west-neighbourhood.js', 'tiansen.js', 'pingyao-third-school.js', 'west-green-survey.js', 'yufeng-block.js', 'junction-jewelry.js', 'west-district.js', 'west-link-survey.js', 'yingxun-park-data.js', 'west-link-district.js', 'south-city-survey.js', 'south-city.js', 'yingxun-greenery.js', 'shuncheng.js', 'west-corridor.js', 'theater.js', 'west-greenery.js', 'west-block-layout.js', 'west-blocks.js', 'west-experience.js', 'street-detail.js', 'landmarks/survey.js', 'landmarks/data.js', 'old-town-layout.js', 'old-town.js', 'landmarks/architecture.js', 'landmarks/PingyaoCityWall.js', 'landmarks/PingyaoBellTower.js', 'landmarks/Rishengchang.js', 'landmarks/PingyaoCountyYamen.js', 'landmarks/PingyaoConfucianTemple.js', 'landmarks/LandmarkManager.js', 'regional-survey-data.js', 'regional-survey.js', 'regional-districts.js', 'gucheng-station.js', 'qixiang-block.js', 'model.js', 'sky.js', 'city.js']
modules[modules.index('school-sites.js'):modules.index('school-sites.js')]=['local-commerce-materials.js','school-ground-layout.js','school-ground-details.js']
modules.insert(modules.index('pingyao-school.js'), 'pingyao-school-details.js')
modules.insert(modules.index('school-sites-data.js'), 'gutao-shops-data.js')
modules.insert(modules.index('school-sites-data.js'), 'gutao-second-data.js')
modules.insert(modules.index('school-sites-data.js'), 'hecheng-school-data.js')
modules.insert(modules.index('school-sites-data.js'), 'town-school-data.js')
modules.insert(modules.index('urban-batch.js'),'bike-parking.js')
modules.insert(modules.index('school-sites.js'), 'campus-refinement.js')
modules.insert(modules.index('school-sites-data.js'), 'moat-data.js')
modules.insert(modules.index('school-sites-data.js'), 'gate-approaches.js')
modules.insert(modules.index('west-sites-data.js'), 'tiansen-life-data.js')
modules.remove('city-plan.js')
modules.insert(modules.index('model.js'), 'moat.js')
modules.insert(modules.index('model.js'), 'shuncheng-life.js')
modules.insert(modules.index('model.js'), 'shuncheng-verges.js')
modules.insert(modules.index('model.js'), 'street-roof-rows.js')
modules.insert(modules.index('model.js'), 'shuanglin-boulevard.js')
modules.insert(modules.index('model.js'), 'frontage-paving.js')
modules.insert(modules.index('moat.js'), 'small-south-bridge.js')
modules.insert(modules.index('street-detail.js'), 'yingxun-waterfront.js')
modules.insert(modules.index('street-detail.js'), 'ring-commerce.js')
modules.insert(modules.index('street-detail.js'), 'gucheng-station-data.js')
for name in ['gucheng-station-sign.js', 'gucheng-station-cladding.js', 'gucheng-station-facade.js', 'gucheng-station-forecourt.js', 'gucheng-station-details.js']:
    modules.insert(modules.index('gucheng-station.js'), name)
modules.insert(modules.index('school-sites.js'), 'gutao-shopfronts.js')
modules.insert(modules.index('street-detail.js'), 'second-school.js')
modules[modules.index('tiansen.js'):modules.index('tiansen.js')]=['street-scooters.js','tiansen-street-details.js','tiansen-corner.js','tiansen-east.js','xinhua-front.js','tiansen-street-life.js']
modules[:0]=['station-crowd.js','meadow.js','signal-cycle.js','signal-lamps.js']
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
modules.insert(modules.index('moat-terrain.js'),'huiji-bridge.js')
modules.insert(modules.index('huiji-bridge.js'),'huiji-deck-material.js')
modules.insert(modules.index('urban-batch.js'),'building-lighting.js')
modules.insert(modules.index('building-lighting.js'),'fixed-lighting.js')
modules[modules.index('south-city-survey.js'):modules.index('south-city-survey.js')] = ['south-landmark-data.js', 'south-landmarks.js']
modules.insert(modules.index('model.js'), 'west-shopping-route.js')
modules[modules.index('city.js'):modules.index('city.js')]=['weather-quality.js','weather.js','beijing-calendar.js','festival-fireworks.js','spring-festival.js','seasons.js']
modules.insert(0,'campus-commerce-data.js')
modules.insert(modules.index('ring-commerce.js'),'campus-commerce.js')
modules.insert(modules.index('campus-commerce.js'),'xiguan-shop-pair.js')
modules.insert(modules.index('campus-commerce.js'),'shuguang-soup.js')
modules.insert(modules.index('campus-commerce.js'),'shuguang-noodles.js')
modules.insert(modules.index('campus-commerce.js'),'shuguang-tea.js')
modules.insert(modules.index('campus-commerce.js'),'shuguang-agency.js')
modules.insert(modules.index('campus-commerce.js'),'shuguang-pastry.js')
modules.insert(modules.index('campus-commerce.js'),'shuguang-dessert-fronts.js')
modules.insert(modules.index('campus-commerce.js'),'shuguang-west-fronts.js')
modules.insert(modules.index('campus-commerce.js'),'shuguang-shopfronts.js')
modules.insert(modules.index('campus-commerce.js'),'chunlei-noodle-front.js')
modules.insert(modules.index('south-landmarks.js'),'kangming-front.js')
modules.insert(modules.index('west-link-district.js'),'wenjing-median.js')
modules.insert(modules.index('geography.js'),'gongji-gates.js')
modules.insert(modules.index('geography.js'),'fengyi-layout.js')
modules.insert(modules.index('gate-approaches.js'),'gongji-layout.js')
modules[modules.index('landmarks/PingyaoCityWall.js'):modules.index('landmarks/PingyaoCityWall.js')] = ['landmarks/GongjiStonework.js','landmarks/GongjiTower.js']
modules.insert(0,'campus-neighbourhood-data.js')
modules.insert(1,'campus-neighbourhood-reservations.js')
modules.insert(2,'yongan-crossing.js')
modules.insert(3,'yongan-corner-shops.js')
modules.insert(3,'shuguang-south.js')
modules.insert(3,'shuguang-lane.js')
modules.insert(3,'shuguang-east.js')
modules.insert(modules.index('model.js'),'campus-neighbourhood.js')
school_street_modules = [
    'school-street-layout.js', 'school-street-views.js', 'school-street-approaches.js',
    'pingnan-street-furniture.js', 'school-street-life.js',
]
modules[modules.index('campus-neighbourhood.js'):modules.index('campus-neighbourhood.js')] = school_street_modules
modules.insert(modules.index('city.js'), 'avatar-shape.js')
modules.insert(modules.index('city.js'), 'seasonal-clothing.js')
modules.insert(modules.index('city.js'), 'vehicle-body.js')
modules.insert(modules.index('city.js'), 'walk-contact.js')
modules.insert(modules.index('city.js'), 'street-character.js')
modules.insert(modules.index('city.js'), 'seated-avatar.js')
modules.insert(modules.index('city.js'), 'walking-street-gates.js')
modules[modules.index('city.js'):modules.index('city.js')] = ['car-surfaces.js', 'sedan-fascias.js', 'sedan-trim.js', 'utility-sedan.js', 'electric-bicycle.js', 'helicopter.js', 'helicopter-flight.js', 'car-wheels.js', 'tour-cart.js', 'local-business.js', 'tour-stations.js', 'car-models.js', 'car-effects.js', 'vehicle-condition.js', 'driving.js']
modules[modules.index('city.js'):modules.index('city.js')] = ['street-life-rules.js', 'bike-traffic.js', 'street-audio.js', 'west-meals.js', 'supply-depot.js', 'shop-purchase.js', 'junction-life.js', 'school-crowd.js', 'pedestrian-dialogue.js', 'pedestrians.js']
modules.insert(modules.index('bike-traffic.js'), 'traffic-lanes.js')
modules.insert(modules.index('school-sites-data.js'), 'xiguan-corridor-data.js')
modules.insert(modules.index('street-detail.js'), 'green-estate.js')
modules.insert(modules.index('street-detail.js'), 'green-south-row.js')
modules.insert(modules.index('street-detail.js'), 'green-east.js')
modules.insert(modules.index('street-detail.js'), 'green-yards.js')
modules.insert(modules.index('street-detail.js'), 'green-middle.js')
modules.insert(modules.index('street-detail.js'), 'green-north.js')
modules.insert(modules.index('street-detail.js'), 'green-rim.js')
modules.insert(modules.index('street-detail.js'), 'green-lanes.js')
modules.insert(modules.index('street-detail.js'), 'liugen-garden.js')
modules.insert(modules.index('street-detail.js'), 'liugen-west.js')
modules.insert(modules.index('street-detail.js'), 'liugen-east.js')
modules.insert(modules.index('street-detail.js'), 'liugen-north.js')
modules.insert(modules.index('street-detail.js'), 'liugen-rim.js')
modules.insert(modules.index('theater.js'), 'theater-lobby.js')
modules.insert(modules.index('theater.js'), 'theater-plaza.js')
modules.insert(modules.index('street-detail.js'), 'liugen-edge.js')
modules.insert(modules.index('street-detail.js'), 'ziyuechen-east.js')
modules.insert(modules.index('street-detail.js'), 'ziyuechen-yard.js')
modules.insert(modules.index('street-detail.js'), 'ziyuechen-south.js')
modules.insert(modules.index('street-detail.js'), 'ziyuechen-middle.js')
modules.insert(modules.index('street-detail.js'), 'ziyuechen-north.js')
modules[modules.index('model.js'):modules.index('model.js')]=['xiguan-corridor-layout.js','xiguan-corridor.js']
modules.insert(modules.index('campus-refinement.js'),'town-school-facades.js')
modules[modules.index('school-sites.js'):modules.index('school-sites.js')] = [
    'gutao-second-details.js', 'town-school-villages.js', 'town-school-streets.js',
]
modules.insert(modules.index('paving.js') + 1, 'street-surfaces.js')
modules[modules.index('model.js'):modules.index('model.js')] = [
    'road-evidence-data.js', 'road-evidence.js', 'street-survey.js', 'road-surfaces.js', 'arterials.js',
    'atlas-footprints-data.js', 'atlas-footprints.js', 'tagged-road-edges.js', 'rail-crossings.js', 'north-gate-hotel.js',
]
modules.insert(modules.index('landmarks/architecture.js'),'landmarks/ChenghuangMountainGate.js')
modules.insert(modules.index('landmarks/architecture.js'),'landmarks/FengyiGate.js')
modules.insert(modules.index('model.js'),'guanfeng-tower.js')
modules.insert(modules.index('landmarks/PingyaoCityWall.js'),'landmarks/NewEastPassage.js')
modules.insert(modules.index('west-link-district.js'),'xuefu-pair.js')
modules.insert(modules.index('west-link-district.js'),'licun-layout.js')
modules.insert(modules.index('campus-commerce.js'),'shuanglin-market-pair.js')
modules.insert(modules.index('campus-commerce.js'),'chunlei-grocers.js')
modules.insert(modules.index('moat-terrain.js'),'pingyao-interchange.js')
modules.insert(modules.index('pingyao-interchange.js'),'pingyao-toll-plaza.js')
modules.insert(modules.index('west-neighbourhood-data.js'),'xingping-entrance.js')
modules.insert(modules.index('old-town-streets-data.js'),'mijia-courtyard.js')
modules.insert(modules.index('old-town-streets.js'),'market-tower-road.js')
modules.insert(modules.index('south-city-survey.js'),'changyuan-shop-row.js')
modules.insert(modules.index('street-survey.js'),'southwest-passage.js')
modules.insert(modules.index('model.js'),'licun-temple.js')
modules.insert(modules.index('model.js'),'liugen-underpass.js')
modules.insert(modules.index('old-town-streets-data.js'),'changshengyuan-winery.js')
modules.insert(modules.index('old-town-streets.js'),'landmarks/WenmiaoStreetScreen.js')
modules.insert(modules.index('west-neighbourhood-data.js'),'shulin-frontage.js')
modules.insert(modules.index('regional-survey.js'),'yuebi-school-gate.js')
modules.insert(modules.index('model.js'),'xianghe-village-court.js')
modules.insert(modules.index('gate-approaches.js'),'yingxun-layout.js')
modules.insert(modules.index('old-town-streets-data.js'),'yingxun-inner-lane.js')
modules.insert(modules.index('moat-data.js'),'yingxun-moat-bridge.js')
modules.remove('landmarks/GongjiStonework.js')
modules[modules.index('landmarks/architecture.js'):modules.index('landmarks/architecture.js')] = ['landmarks/GongjiStonework.js', 'landmarks/YingxunStonework.js']
modules.insert(modules.index('landmarks/PingyaoCityWall.js'),'landmarks/YingxunTower.js')
modules.insert(modules.index('campus-neighbourhood.js'),'shuguang-garden-front.js')
modules.insert(modules.index('model.js'),'guanyun-factory-gate.js')
modules.insert(modules.index('campus-commerce.js'),'yiyuan-kaikai.js')
modules.insert(modules.index('campus-commerce.js'),'yiyuan-park.js')
modules.insert(modules.index('campus-commerce.js'),'yiyuan-backyard.js')
modules.insert(modules.index('campus-commerce.js'),'yiyuan-courts.js')
modules.insert(modules.index('campus-commerce.js'),'kerbside-cars.js')
modules.insert(modules.index('campus-commerce.js'),'yiyuan-parking.js')
modules.insert(modules.index('campus-commerce.js'),'yiyuan-forecourt.js')
modules.insert(modules.index('campus-commerce.js'),'yiyuan-east-end.js')
modules.insert(modules.index('campus-commerce.js'),'yiyuan-meals.js')
modules.insert(modules.index('campus-commerce.js'),'yiyuan-markets.js')
modules.insert(modules.index('campus-commerce.js'),'yiyuan-drinks.js')
modules.insert(modules.index('campus-commerce.js'),'yiyuan-xipin.js')
modules.insert(modules.index('campus-commerce.js'),'yiyuan-stationery-row.js')
modules.insert(modules.index('wenjing-median.js'),'wenjing-roadside.js')
modules.insert(modules.index('model.js'),'wenjing-fields.js')
modules.insert(modules.index('landmarks/YingxunStonework.js'),'landmarks/YingxunCourtEaves.js')
modules.insert(modules.index('moat-terrain.js'),'yingxun-square.js')
modules.insert(modules.index('street-detail.js'), 'shuncheng-buildings.js')
modules.insert(modules.index('street-detail.js'), 'shuncheng-island.js')
modules.insert(modules.index('street-detail.js'), 'tiansen-apron.js')
modules.insert(modules.index('street-detail.js'), 'shuncheng-buildings-data.js')
modules.insert(modules.index('street-detail.js'), 'tiansen-opposite.js')
modules.insert(modules.index('street-detail.js'), 'light-hotel.js')
modules.insert(modules.index('street-detail.js'), 'wenhua-hotel.js')
modules.insert(modules.index('street-detail.js'), 'pingyao-hotel.js')
modules.insert(modules.index('street-detail.js'), 'shuncheng-gallery.js')
modules.insert(modules.index('street-detail.js'), 'shangxiguan-court.js')
modules.insert(modules.index('street-detail.js'), 'xinhua-walk.js')
modules.insert(modules.index('street-detail.js'), 'xinhua-residence.js')
modules.insert(modules.index('street-detail.js'), 'bakery-basket.js')
modules.insert(modules.index('street-detail.js'), 'shuguang-dessert-court.js')
modules.insert(modules.index('street-detail.js'), 'shuguang-west-court.js')
modules.insert(modules.index('street-detail.js'), 'market-yard.js')
modules.insert(modules.index('street-detail.js'), 'liugen-market.js')
modules.insert(modules.index('street-detail.js'), 'yongan-south.js')
modules.insert(modules.index('street-detail.js'), 'mercury-window.js')
modules.insert(modules.index('street-detail.js'), 'yongan-hoops.js')
modules.insert(modules.index('street-detail.js'), 'yongan-courts.js')
modules.insert(modules.index('street-detail.js'), 'xiguan-rows.js')
modules.insert(modules.index('street-detail.js'), 'yongan-north.js')
modules[modules.index('model.js'):modules.index('model.js')] = [
    'shuncheng-addresses.js', 'shuncheng-layout.js', 'shuncheng-guide.js',
]
modules.insert(modules.index('city.js'),'school-interiors.js')
modules[modules.index('moat-terrain.js'):modules.index('moat-terrain.js')]=['open-land-data.js','neighbourhood-corners.js','open-land.js']
modules[modules.index('city.js'):modules.index('city.js')]=['pingyao-mornings.js','yingxun-show.js','community-courts.js','yiyuan-rally.js','liugen-hop.js','town-trails.js','yingxun-audience.js']
modules.insert(modules.index('gutao-shopfronts.js'),'liuxi-fronts.js')
modules.insert(modules.index('liuxi-fronts.js'),'liuxi-clinic.js')
modules.insert(modules.index('liuxi-fronts.js'),'liuxi-corner.js')
modules.insert(modules.index('model.js'),'fringe-detail.js')
for dependency in ['life-actions.js','life-motion.js','life-weather.js','city-activity.js','pedestrian-life.js']:
    if dependency not in modules:
        modules.insert(modules.index('pedestrians.js'), dependency)
modules.insert(modules.index('street-audio.js'), 'city-soundscape.js')
bundled_paths = {(dist / name).resolve() for name in modules}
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
(root / '平遥online.html').write_bytes(page.encode('utf-8'))
