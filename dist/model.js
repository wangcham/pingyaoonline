import {setWindowNight} from './building-lighting.js';
import {prepareFixedLighting} from './fixed-lighting.js';
import {addArterials} from './arterials.js';
import {addFrontagePaving} from './frontage-paving.js';
import {addPairedBoulevard} from './shuanglin-boulevard.js';
import {addShunchengVerges} from './shuncheng-verges.js';
import {addShunchengLife} from './shuncheng-life.js';
import {createShunchengLayout} from './shuncheng-layout.js';
import {addXiguanCorridor} from './xiguan-corridor.js';
import {xiguanNamedShops,xiguanBuildings,xiguanWestFrontages,xiguanNamedFaceReserved,isXiguanBuilding,xiguanBuildingIntersects} from './xiguan-corridor-layout.js';
import {isXiguanCore,xiguanCoreIntersects} from './xiguan-corridor-data.js';
import {addCampusNeighbourhood} from './campus-neighbourhood.js';
import {addCampusCommerce} from './campus-commerce.js';
import {addMoatTerrain,addGateApproachPaving,moatTerrainGroundHeight} from './moat-terrain.js';
import {addHuijiBridge,addHuijiStream,huijiRoadRun,huijiOwnsWater,huijiBedOffset} from './huiji-bridge.js';
import {wenjingMedianInfill,addWenjingMedian} from './wenjing-median.js';
import {wenjingLanePaint,wenjingRoadsideInfill,addWenjingRoadsides,wenjingFrontReserved,wenjingFrontPoint} from './wenjing-roadside.js';
import {addWenjingFields} from './wenjing-fields.js';
import {pingyaoInterchangeRoadRuns,addPingyaoInterchange,addPingyaoRailCrossing,pingyaoOwnsRail,pingyaoInterchangeReserved} from './pingyao-interchange.js';
import {tollPlazaRoadRuns,tollPlazaReserved,addPingyaoTollPlaza} from './pingyao-toll-plaza.js';
import {addYonganCrossing,yonganReserved,yonganOverlapsPublic} from './yongan-crossing.js';
import {addYuebiSchoolGate,yuebiReplacedAtlasIds} from './yuebi-school-gate.js';
import {addLiugenUnderpass,liugenRoadRuns,liugenReplacesRoadside} from './liugen-underpass.js';
import {createSurveySurfaces} from './survey-surfaces.js';
import {schoolSites,isSchoolSite,schoolSiteIntersects,schoolGateForecourtIntersects} from './school-sites-data.js';
import {addSchoolSite} from './school-sites.js';
import {isWestNeighbourhood,westNeighbourIntersects,westNeighbourBlocks} from './west-neighbourhood-data.js';
import {addWestNeighbourhood} from './west-neighbourhood.js';
import {citySurfaceRoads} from './city-extension.js';
import {cityExtensionData} from './city-extension-data.js';
import {isRegionalBuilding,isRegionalSurveyArea,isGuchengStationParcel,createRegionalLayout} from './regional-survey.js';
import {addRegionalDistricts} from './regional-districts.js';
import {addNorthGateHotel,northGateHotelSite,northGateHotelOccupies} from './north-gate-hotel.js';
import {addGuanyunFactoryGate,guanyunGateApron} from './guanyun-factory-gate.js';
import {addAtlasFootprints,addReviewedGaps} from './atlas-footprints.js';
import {atlasFootprintRows} from './atlas-footprints-data.js';
import {addLicunTemple} from './licun-temple.js';
import {addGuchengStation} from './gucheng-station.js';
import {addQixiangBlock} from './qixiang-block.js';
import {isQixiangBlock} from './qixiang-block-data.js';
import {isSouthCityStudy} from './south-city-survey.js';
import {addSouthCity} from './south-city.js';
import {addSouthLandmarks} from './south-landmarks.js';
import {southLandmarkIntersects} from './south-landmark-data.js';
import {isWestSiteParcel,westSiteIntersectsRing} from './west-sites-data.js';
import {addTiansen} from './tiansen.js';
import {stationStreetIntersects} from './shuncheng.js';
import {addPingyaoThirdSchool} from './pingyao-third-school.js';
import {addCivicSite} from './civic-sites.js';
import {civicSiteSurveys} from './civic-sites-data.js';
import {isWestLinkStudy,westLinkBoundary,westLinkRingsIntersect} from './west-link-survey.js';
import {isYingxunPark,yingxunPonds} from './yingxun-park-data.js';
import {addRingCommerce} from './ring-commerce.js';
import {planWestShoppingFrontages,addWestShoppingBuildings} from './west-shopping-route.js';
import {addYingxunWaterfront} from './yingxun-waterfront.js';
import {addWestLinkDistrict} from './west-link-district.js';
import {addXiangheVillageCourt} from './xianghe-village-court.js';
import {addYingxunGreenery} from './yingxun-greenery.js';
import {addMoatLandscape} from './moat.js';
import {isMoatCorridor,moatBridgeSurface} from './moat-data.js';
import {isGateApproach,visibleGateRoadRuns} from './gate-approaches.js';
import {buildingRoadClearance,clearanceRect} from './road-clearance.js';
import * as T from 'three';
import {createUrbanBatch} from './urban-batch.js';
import {addFringeDetail} from './fringe-detail.js';
import {isPingyaoSchoolParcel} from './pingyao-school-data.js';
import {addPingyaoSchool} from './pingyao-school.js';
import {planStreetRoofRows} from './street-roof-rows.js';
import {addShunchengBuildings} from './shuncheng-buildings.js';
import {resolveBuildingHeight,collectBuildingRecords} from './building-heights.js';
import {mapData} from './map-data.js';
import {addGuanfengTower,guanfengBuilding} from './guanfeng-tower.js';
import {addSouthwestPassage,southwestPassageBuilding} from './southwest-passage.js';
import {surveyedZebras,surveyedPavingWidth} from './street-survey.js';
import {addWestRailCrossings} from './rail-crossings.js';
import {streetSurfaceKey,createStreetSurfaceMaterial} from './street-surfaces.js';
import {roadEvidenceFor} from './road-evidence.js';
import {cityRoadMarkingGaps,cityRoadMarkings,buildCityRoadSurfaces} from './road-surfaces.js';
import {addOldTownCourtyards} from './old-town.js';
import {addOldTownStreetDetails} from './old-town-streets.js';
import {isOldTownDetailParcel,oldTownDetailIntersects} from './old-town-streets-data.js';
import {createOldTownLayout} from './old-town-layout.js';
import {isWestGreenCorridor} from './west-greenery.js';
import {isWestInteriorStudy} from './west-block-layout.js';
import {isLandmarkParcel} from './landmarks/data.js';
import {westGroundHeight} from './west-terrain.js';
import {addStreetDetails, isStreetDetailParcel} from './street-detail.js';
import {locateGates, makeGrid, passageCut, pointInRing, projectOnSegment, sample, segments} from './geography.js';
import {addTaggedRoadEdges} from './tagged-road-edges.js';

export async function buildCity(scene,{onProgress=()=>{},fixedLighting=false}={}) {
  const shunchengLayout=createShunchengLayout();
  const commerceBuildings=[];
  const windowBatch=createUrbanBatch(scene,{ground:westGroundHeight,chunkSize:180});
  const ordinaryHeightRecords=[];
  const checkpoint=async label=>{onProgress(label);await new Promise(resolve=>setTimeout(resolve,0));};
  await checkpoint('正在准备道路与地形…');
  let seed = 8783;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const materials = new Map();
  const geometry = {
    box: new T.BoxGeometry(1, 1, 1),
    globe: new T.IcosahedronGeometry(.5, 1),
  };
  // A pitched roof with an overhanging eave. Geometry is shared by all houses.
  const roofShape = new T.Shape();
  roofShape.moveTo(-.5, 0);
  roofShape.lineTo(-.40, .12);
  roofShape.lineTo(0, 1);
  roofShape.lineTo(.40, .12);
  roofShape.lineTo(.5, 0);
  roofShape.closePath();
  geometry.roof = new T.ExtrudeGeometry(roofShape, {depth: 1, bevelEnabled: false});
  geometry.roof.translate(0, 0, -.5);

  const batches = new Map();
  function part(kind, color, x, y, z, w, h, d, angle = 0, slope = 0) {
    const key = kind + color;
    if (!batches.has(key)) batches.set(key, {kind, color, parts: []});
    batches.get(key).parts.push([x,y,z,w,h,d,angle,slope]);
  }
  const box = (color, ...args) => part('box', color, ...args);

  const brick = ['#b7a88d','#c4b393','#a6ae99','#c9b99c','#b1b29c'];
  const tiles = ['#64716b','#737a6c','#7c796b','#68786e','#84816c'];
  const pick = values => values[Math.floor(random() * values.length)];
  function building(x,z,w,d,h,angle=0,formal=false,base=0) {
    const body = formal ? '#943e2e' : pick(brick);
    const tile = formal ? '#3e5049' : pick(tiles);
    box('#8d8572',x,base+.22,z,w+.55,.44,d+.55,angle);
    box(body,x,base+h/2+.4,z,w,h,d,angle);
    part('roof',tile,x,base+h+.45,z,w+1.3,h*.39+1,d+1.6,angle);
    box('#4d5049',x,base+h*.39+h+1.42,z,.25,.28,d+1,angle);
    for (const offset of [-.26,0,.26]) {
      const local = w*offset;
      const front = d/2+.015;
      const dx = local*Math.cos(angle)+front*Math.sin(angle);
      const dz = front*Math.cos(angle)-local*Math.sin(angle);
      box(formal?'#d89754':'#8e513b',x+dx,base+h*.48,z+dz,w*.12,h*.58,.09,angle);
      if(offset!==0)windowBatch.window('#acaa91',x+dx+.065*Math.sin(angle),base+h*.59,z+dz+.065*Math.cos(angle),w*.095,h*.28,.035,angle);
    }
  }

  function segment(color,a,b,height,width,y) {
    const dx=b[0]-a[0], dz=b[1]-a[1];
    const length=Math.hypot(dx,dz);
    const crossesWest=Math.max(a[0],b[0])>-2160 && Math.min(a[0],b[0])<-1180
      && Math.max(a[1],b[1])>-95 && Math.min(a[1],b[1])<285;
    const steps=crossesWest?Math.ceil(length/7):1;
    const yaw=-Math.atan2(dz,dx);
    for(let i=0;i<steps;i++) {
      const t0=i/steps,t1=(i+1)/steps,t=(t0+t1)/2;
      const x=a[0]+dx*t,z=a[1]+dz*t;
      const y0=westGroundHeight(a[0]+dx*t0,a[1]+dz*t0);
      const y1=westGroundHeight(a[0]+dx*t1,a[1]+dz*t1);
      const slope=Math.atan2(y1-y0,length/steps);
      const normalY=y+(y0+y1)/2-westGroundHeight(x,z);
      box(color,x,normalY,z,Math.hypot(length/steps,y1-y0),height,width,yaw,slope);
    }
  }

  const {wall, gates} = locateGates(mapData);
  const [west, north, east, south] = mapData.bounds;
  const withinMap = (x, z) => x > west && x < east && z > north && z < south;
  addMoatTerrain(scene);
  addGateApproachPaving(scene);
  addHuijiBridge(scene);
  addHuijiStream(scene);

  function surface(ring, color, elevation, height = 0) {
    const shape = new T.Shape(ring.map(([x,z]) => new T.Vector2(x,-z)));
    const geo = height
      ? new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false})
      : new T.ShapeGeometry(shape);
    geo.rotateX(-Math.PI/2);
    const points=geo.attributes.position;
    for(let i=0;i<points.count;i++) {
      points.setY(i,points.getY(i)+westGroundHeight(points.getX(i),points.getZ(i)));
    }
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo,color?.isMaterial?color:new T.MeshStandardMaterial({color,roughness:.94,side:T.DoubleSide}));
    mesh.position.y=elevation;
    mesh.castShadow=height>0;
    mesh.receiveShadow=true;
    scene.add(mesh);return mesh;
  }
  const eastPark=mapData.areas.find(([kind,ring])=>kind==='park'&&ring[0][0]>200&&ring[0][1]<-1300)?.[1];
  for (const [kind, ring] of mapData.areas) {
    if(kind==='water'&&yingxunPonds.includes(ring))continue;
    if(kind==='park'&&ring.some(p=>isMoatCorridor(...p,6)||huijiBedOffset(...p)<-.1)){const land=createSurveySurfaces(scene,{ground:moatTerrainGroundHeight,maxEdge:16,refineNear:(x,z)=>isMoatCorridor(x,z,8)||huijiBedOffset(x,z)<-.01});land.polygon(ring,'#829468',.025);
      for(const mesh of land.finish().meshes)mesh.userData.parkTurf=true;
    }
    else {
      const patch=surface(ring,kind==='park'?'#829468':'#5f9294',.025);
      if(kind==='park')patch.userData.parkTurf=true;
      if(ring===eastPark)patch.userData.parkLawn=true;
      // The four original ponds share the lawn's plane. Resolve depth ties
      // only for these faces without changing their geometry or elevation.
      if(kind==='water'&&eastPark&&ring.every(([x,z])=>pointInRing(x,z,eastPark))){
        patch.material.polygonOffset=true;
        // Account for the steep depth gradient at walking height. Constant
        // units alone let parts of the seasonal lawn show through the water.
        patch.material.polygonOffsetFactor=-.25;
        patch.material.polygonOffsetUnits=-2;
        patch.material.userData.parkPond=true;
      }
    }
  }
  addLicunTemple(scene);
  addGuanfengTower(scene);
  addSouthwestPassage(scene);
  for (const [name,height,ring,metadata] of mapData.buildings) {
    if(ring===guanfengBuilding[2]||ring===southwestPassageBuilding[2])continue;
    if (shunchengLayout.intersects(ring)||xiguanCoreIntersects(ring)||xiguanBuildingIntersects(ring)||name==='又见平遥剧场'||name==='又见平遥'||oldTownDetailIntersects(ring)) continue;
    const [cx,cz]=ring.reduce((sum,p)=>[sum[0]+p[0]/ring.length,sum[1]+p[1]/ring.length],[0,0]);
    if (stationStreetIntersects(ring) || schoolSiteIntersects(ring) || westNeighbourIntersects(ring) || isQixiangBlock(cx,cz) || isRegionalBuilding(cx,cz) || isSouthCityStudy(cx,cz) || southLandmarkIntersects(ring) || westSiteIntersectsRing(ring) || westLinkRingsIntersect(ring,westLinkBoundary) || isLandmarkParcel(cx,cz) || ring.some(([x,z])=>isLandmarkParcel(x,z)) || isPingyaoSchoolParcel(cx,cz)) continue;
    const mesh=surface(ring,'#948b7b',.035,height);
    commerceBuildings.push({x:cx,z:cz,ring,height});
    if(cx>=-2110&&cx<=-1190&&cz>=-260&&cz<=850){
      mesh.userData.buildingRecord={...metadata,name,x:cx,z:cz,height,footprint:ring};
      mesh.name=name;
    }
  }

  await checkpoint('正在准备街道与基础建筑…');
  const roadGrid=makeGrid(64);
  function indexLine(line, clearance) {
    const {start:[ax,az],end:[bx,bz]}=line;
    roadGrid.add({line,clearance},Math.min(ax,bx)-clearance,Math.min(az,bz)-clearance,
      Math.max(ax,bx)+clearance,Math.max(az,bz)+clearance);
  }
  const roadLines=[],roadRuns=[];
  const markingGaps=cityRoadMarkingGaps(citySurfaceRoads);
  for (const [index,road] of citySurfaceRoads.entries()) {
    const [type,width,name,points]=road,tags=roadEvidenceFor(road),pavedWidth=surveyedPavingWidth(road);
    let distance=0;
    for (const line of segments(points)) {
      const lineStart=distance;
      distance+=line.length;
      const [x,z]=sample(line,.5);
      if(isSchoolSite(x,z)&&isSchoolSite(...line.start)&&isSchoolSite(...line.end))continue;
      if(isWestSiteParcel(x,z)&&isWestSiteParcel(...line.start)&&isWestSiteParcel(...line.end))continue;
      if(isPingyaoSchoolParcel(x,z)&&isPingyaoSchoolParcel(...line.start)&&isPingyaoSchoolParcel(...line.end))continue;
      const inside=pointInRing(x,z,mapData.wall);
      const surface=streetSurfaceKey(type,inside,tags.surface);
      const detailed=['顺城路 × 上西关街','顺城北路','顺城南路','下西关街'].includes(name);
      const publicRun=huijiRoadRun(road,line);
      if (!detailed&&publicRun&&tags.id!==240628385) for(const retained of liugenRoadRuns(tags.id,publicRun))for(const [a,b] of visibleGateRoadRuns(retained,width,moatBridgeSurface)){
        roadRuns.push(...wenjingLanePaint(tags.id,{a,b,width:pavedWidth,surface,tagged:!!tags.surface,layer:Number(tags.layer)||0,
          road:{name,lanes:tags.lanes,oneway:tags.oneway==='-1'?-1:['yes','true','1'].includes(tags.oneway)?1:0,
            major:!inside&&['trunk','primary','secondary','tertiary'].includes(type)&&!['circular','roundabout'].includes(tags.junction)&&tags.lane_markings!=='no'},
          walk:['footway','pedestrian','steps','path','cycleway'].includes(type),markings:cityRoadMarkings(type,pavedWidth,inside,tags),
          chainage:lineStart+Math.hypot(a[0]-line.start[0],a[1]-line.start[1]),gaps:markingGaps[index]}));
      }
      indexLine(line,width/2+34);
      if(!road.osmPoints)roadLines.push({line,width,type,name,inside});
    }
    // Retain the placement stream used by the rest of the city when an
    // outlying surveyed road acquires extra vertices beyond the infill area.
    if(road.osmPoints)for(const line of segments(road.osmPoints)){
      roadLines.push({line,width,type,name,inside:pointInRing(...sample(line,.5),mapData.wall)});
    }
  }
  roadRuns.push(...wenjingMedianInfill(),...wenjingRoadsideInfill(),...pingyaoInterchangeRoadRuns());
  const publicRuns=tollPlazaRoadRuns(roadRuns),arterials=addArterials(scene,publicRuns);
  buildCityRoadSurfaces(scene,publicRuns,{ground:westGroundHeight,materialFor:createStreetSurfaceMaterial});
  addWenjingMedian(scene);
  const wenjingRoadside=addWenjingRoadsides(scene);
  addWenjingFields(scene,wenjingFrontPoint);
  addPingyaoInterchange(scene);
  addPingyaoTollPlaza(scene);
  addYonganCrossing(scene);
  addYuebiSchoolGate(scene);
  addLiugenUnderpass(scene);
  addPingyaoRailCrossing(scene,citySurfaceRoads);
  for (const crossing of surveyedZebras) {
    const paintY=.1075+.016;
    for(const {x,z,length,width,yaw} of crossing.bars) box('#e3e2d9',x,paintY,z,length,.006,width,yaw);
  }
  for (const [width,points] of mapData.water) {
    for (const line of segments(points)) {
      if(points!==mapData.water[1][1]&&points!==mapData.water[3][1]&&!huijiOwnsWater(points,line))segment('#679c9b',line.start,line.end,.035,width,.038);
      indexLine(line,width/2+34);
    }
  }
  const railPaths=[...mapData.rail,...cityExtensionData.rail];
  const detailedTrack=addWestRailCrossings(scene,citySurfaceRoads);
  for (const rail of railPaths) {
    for (const line of segments(rail)) {
      if(!detailedTrack.has(rail)&&!pingyaoOwnsRail(rail,line))segment('#7b7065',line.start,line.end,.09,4,.08);
      indexLine(line,37);
    }
  }

  // LandmarkManager owns the wall and gate geometry; retain road clearance here.
  for (const line of wall) indexLine(line,42);

  const parcelGrid=makeGrid(48);
  const ancientPlots=createOldTownLayout();
  for(const plot of ancientPlots){
    const [x,z]=plot.world,radius=Math.hypot(plot.w,plot.d)/2+1;
    parcelGrid.add({x,z,radius},x-radius-20,z-radius-20,x+radius+20,z+radius+20);
  }
  const occupied = [...mapData.areas.map(([,ring])=>ring),...mapData.buildings.map(([, ,ring])=>ring)];
  const parcels = occupied.map(ring=>{
    const xs=ring.map(([x])=>x), zs=ring.map(([,z])=>z);
    return {ring, bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]};
  });
  function canBuild(x,z,radius) {
    if(isXiguanCore(x,z,radius)||isXiguanBuilding(x,z,radius,true))return false;
    if(isMoatCorridor(x,z,radius)||isGateApproach(x,z,radius))return false;
    if(isOldTownDetailParcel(x,z,radius))return false;
    if (isWestNeighbourhood(x,z,radius)||!withinMap(x,z)||isRegionalSurveyArea(x,z,radius)||isGuchengStationParcel(x,z,radius)||isSouthCityStudy(x,z,radius)||isStreetDetailParcel(x,z,radius)||isLandmarkParcel(x,z,radius)||isWestInteriorStudy(x,z,radius)||isPingyaoSchoolParcel(x,z,radius)||isWestLinkStudy(x,z,radius)||isYingxunPark(x,z,radius)) return false;
    if (gates.some(({center:[gx,gz],normal:[nx,nz]})=>{
      const dx=x-gx,dz=z-gz;
      return Math.abs(dx*nx+dz*nz)<82+radius&&Math.abs(dz*nx-dx*nz)<8+radius;
    })) return false;
    if (parcels.some(({ring,bounds:[l,t,r,b]})=>x>l-radius&&x<r+radius&&z>t-radius&&z<b+radius&&
      (pointInRing(x,z,ring)||segments([...ring,ring[0]]).some(edge=>projectOnSegment([x,z],edge).distance<radius)))) return false;
    if (parcelGrid.at(x,z).some(plot=>Math.hypot(x-plot.x,z-plot.z)<plot.radius+radius)) return false;
    return !roadGrid.at(x,z).some(({line,clearance})=>projectOnSegment([x,z],line).distance<clearance-34+radius+2);
  }
  const plaster=['#c2b6a4','#d4c8b5','#aaa89f','#b8a48d','#a1a399'];
  function modernBuilding(x,z,w,d,h,angle) {
    const color=pick(plaster);
    if(yonganReserved(x,z,Math.hypot(w,d)/2)&&yonganOverlapsPublic(clearanceRect(x,z,w,d,angle)))return false;
    if(pingyaoInterchangeReserved(x,z,Math.hypot(w,d)/2)||tollPlazaReserved(x,z,Math.hypot(w,d)/2))return false;
    if(Math.abs(x-645)<140&&Math.abs(z+577)<120&&[...clearanceRect(x,z,w,d,angle),[x,z]].some(q=>huijiBedOffset(...q)<-.1))return false;
    const ring=clearanceRect(x,z,w,d,angle,.45);
    if(shunchengLayout.surveyed(x,z)||shunchengLayout.intersects(ring)||schoolSiteIntersects(ring))return false;
    commerceBuildings.push({x,z,w,d,angle,height:h});
    box(color,x,h/2,z,w,h,d,angle);
    box('#83857d',x,h+.2,z,w+.22,.4,d+.22,angle);
    const sin=Math.sin(angle), cos=Math.cos(angle);
    for (const side of [-1,1]) {
      const front=(d/2+.05)*side;
      for (let floor=1.75;floor<h-.5;floor+=3.2) {
        const count=Math.max(2,Math.round(w/3.4)),bay=w/count;
        for(let i=0;i<count;i++){
          const u=(i+.5-count/2)*bay;
          windowBatch.window('#687677',x+u*cos+front*sin,floor,z-u*sin+front*cos,bay*.68,1.25,.11,angle);
        }
      }
    }
    return true;
  }
  function tree(x,z,size) {
    const foliage=pick(['#52634a','#69704b','#778258','#526953']);
    if(yonganReserved(x,z)||wenjingFrontReserved(x,z))return;
    if(huijiBedOffset(x,z)<-.1||pingyaoInterchangeReserved(x,z,1)||tollPlazaReserved(x,z,1)||liugenReplacesRoadside(x,z,size*.35))return;
    if(shunchengLayout.contains(x,z,size*.35)||schoolGateForecourtIntersects(clearanceRect(x,z,size*.71,size*.71)))return;
    box('#70513b',x,size*.32,z,.34,size*.64,.34);
    part('foliage',foliage,x,size*.84,z,size*.71,size,size*.71);
    (scene.userData.seasonTrees??=[]).push({x,y:westGroundHeight(x,z),z,height:size,crown:size*.71});
  }
  for (const {line,width,type,inside} of roadLines) {
    if (['steps','path','motorway','trunk'].includes(type)||line.length<8) continue;
    if (!inside && type==='footway') continue;
    const dx=(line.end[0]-line.start[0])/line.length;
    const dz=(line.end[1]-line.start[1])/line.length;
    const angle=-Math.atan2(dz,dx);
    const spacing=inside?13:28;
    for (let distance=4+random()*9;distance<line.length;distance+=spacing) {
      const [cx,cz]=sample(line,distance/line.length);
      for (const side of [-1,1]) {
        if (random()<.13) continue;
        const w=inside?7+random()*5:13+random()*11;
        const d=inside?5+random()*5:10+random()*13;
        const radius=Math.hypot(w,d)/2;
        const offset=(width/2+radius+(inside?3:6))*side;
        const x=cx-dz*offset, z=cz+dx*offset;
        const envelope=clearanceRect(x,z,w,d,inside?angle+Math.PI/2:angle,inside?.85:.45);
        if (inside!==pointInRing(x,z,mapData.wall)||!canBuild(x,z,radius)||!buildingRoadClearance.clear(envelope)) continue;
        const plot={x,z,radius};
        parcelGrid.add(plot,x-radius-20,z-radius-20,x+radius+20,z+radius+20);
        if (inside) building(x,z,w,d,3.8+random()*2.3,angle+Math.PI/2);
        else {
          // Keep the placement RNG sequence stable, but never invent 2–7
          // storeys at random. Unverified infill stays low; measured/surveyed
          // taller blocks are owned by their district modules.
          random();
          const fallbackFloors=w<18||d<13?1:2;
          const heightRecord=resolveBuildingHeight({x,z,w,d,angle,buildingType:'commercial',fallbackFloors,preferRasterHeight:true});
          if(modernBuilding(x,z,w,d,heightRecord.height,angle))ordinaryHeightRecords.push({...heightRecord,x,z,w,d,angle,name:'普通沿街楼房',heightClass:heightRecord.floors===1?'single-storey':heightRecord.floors<=3?'low-rise':heightRecord.floors<=7?'multi-storey':'high-rise',footprint:clearanceRect(x,z,w,d,angle),footprintEstimated:true});
        }
      }
      if (width>=7 && random()<.52) {
        const x=cx-dz*(width/2+2.5), z=cz+dx*(width/2+2.5);
        if(isMoatCorridor(x,z,4))continue;
        if (isSchoolSite(x,z,5)||isWestNeighbourhood(x,z,5)||!withinMap(x,z)||isRegionalSurveyArea(x,z,5)||isSouthCityStudy(x,z,4)||isWestSiteParcel(x,z,4)||isPingyaoSchoolParcel(x,z,4)||isWestLinkStudy(x,z,4)||isYingxunPark(x,z,4)) continue;
        if (!inside) {if(!isWestGreenCorridor(x,z)&&!isWestInteriorStudy(x,z))tree(x,z,3.5+random()*2.5);}
        else {
          box('#5d4537',x,1.4,z,.21,2.8,.21);
          part('globe','#ffbc63',x,3,z,.72,.82,.72);
        }
      }
    }
  }
  for (const [kind,ring] of mapData.areas) {
    if (kind!=='park') continue;
    if ([mapData.theaterGreen,mapData.yongdingPark].some(area=>
      area.length>0 && area[0][0]===ring[0][0] && area[0][1]===ring[0][1])) continue;
    const xs=ring.map(([x])=>x), zs=ring.map(([,z])=>z);
    const l=Math.min(...xs), t=Math.min(...zs), w=Math.max(...xs)-l, d=Math.max(...zs)-t;
    for (let i=0;i<Math.min(100,w*d/95);i++) {
      const x=l+random()*w, z=t+random()*d;
      if(isMoatCorridor(x,z,4))continue;
      if (pointInRing(x,z,ring)&&!isSchoolSite(x,z,5)&&!isWestNeighbourhood(x,z,5)&&!isRegionalSurveyArea(x,z,5)&&!isSouthCityStudy(x,z,5)&&!isWestSiteParcel(x,z,5)&&!isPingyaoSchoolParcel(x,z,5)&&!isWestLinkStudy(x,z,5)&&!isYingxunPark(x,z,5)) tree(x,z,3.2+random()*6);
    }
  }

  windowBatch.finish().name='普通沿街楼房窗灯';
  const transform = new T.Object3D();
  for (const {kind,color,parts} of batches.values()) {
    if (!materials.has(color)) {
      materials.set(color,new T.MeshStandardMaterial({color,roughness:.93}));
    }
    const mesh = new T.InstancedMesh(geometry[kind==='foliage'?'globe':kind],materials.get(color),parts.length);
    if(kind==='foliage')mesh.userData.seasonFoliage=true;
    parts.forEach(([x,y,z,w,h,d,angle,slope],index) => {
      transform.position.set(x,y+westGroundHeight(x,z),z);
      transform.scale.set(w,h,d);
      transform.rotation.set(0,angle,slope,'YZX');
      transform.updateMatrix();
      mesh.setMatrixAt(index,transform.matrix);
    });
    mesh.castShadow = kind !== 'box' || parts.some(part => part[4] > 1);
    mesh.receiveShadow=true;
    scene.add(mesh);
  }
  await checkpoint('正在准备下西关街…');
  const heightInventory=new T.Group();heightInventory.name='普通沿街建筑高度记录';heightInventory.userData.heightRecords=ordinaryHeightRecords;scene.add(heightInventory);
  const streetLighting=addStreetDetails(scene,shunchengLayout,xiguanNamedShops,{packWindows:fixedLighting});
  await checkpoint('正在准备校园与公共建筑…');
  const school=addPingyaoSchool(scene);
  const westSites=[addTiansen(scene,shunchengLayout.intersects),addPingyaoThirdSchool(scene)];
  for(const site of schoolSites){await checkpoint(`正在准备${site.name}与周边街坊…`);westSites.push(addSchoolSite(scene,site));}
  for(const site of civicSiteSurveys){await checkpoint(`正在准备${site.name}…`);westSites.push(addCivicSite(scene,site,{packWindows:fixedLighting}));}
  for(const block of westNeighbourBlocks){await checkpoint(`正在准备${block.name}…`);westSites.push(await addWestNeighbourhood(scene,block,checkpoint));}
  await checkpoint('正在准备西城街坊…');
  const westLink=addWestLinkDistrict(scene,{packWindows:fixedLighting,extraReserved:(x,z,pad)=>isXiguanBuilding(x,z,pad)||shunchengLayout.contains(x,z,pad),excludeRoof:shunchengLayout.intersects});
  await checkpoint('正在准备绿色都城、西关小学与永安街…');
  const xiguanCorridor=addXiguanCorridor(scene);westSites.push(xiguanCorridor);
  for(const site of westSites)if(site.streetLights?.length)streetLighting.registerStreetLights(site.streetLights);
  await checkpoint('正在准备南城街坊…');
  const southCity=addSouthCity(scene,shunchengLayout,{packWindows:fixedLighting});
  const southLandmarks=addSouthLandmarks(scene);
  await checkpoint('正在准备其他片区…');
  let lighting;
  const regionalCity=addRegionalDistricts(scene,{progressive:true,preloadWindows:fixedLighting,excludeRoof:shunchengLayout.intersects,registerStreetLights:streetLighting.registerStreetLights,onInstall:root=>lighting?.bind(root)});
  addXiangheVillageCourt(scene);
  addNorthGateHotel(scene);
  addGuanyunFactoryGate(scene);
  const replacedAtlasIds=new Set(yuebiReplacedAtlasIds);
  for(const [sourceId,,visible,[outer]] of atlasFootprintRows){
    if(!visible)continue;
    const ring=[];
    for(let i=0;i<outer.length;i+=2)ring.push([outer[i]/10,outer[i+1]/10]);
    if(shunchengLayout.intersects(ring))replacedAtlasIds.add(sourceId);
  }
  const atlasBuildings=addAtlasFootprints(scene,replacedAtlasIds);
  const guchengStation=addGuchengStation(scene);
  streetLighting.registerStreetLights(guchengStation.streetLights);
  await checkpoint('正在准备七号巷院落…');
  const qixiangBlock=addQixiangBlock(scene);
  await checkpoint('正在准备古城与公园…');
  const yingxunPark=addYingxunGreenery(scene);
  const waterfront=addYingxunWaterfront(scene);
  const moatLandscape=addMoatLandscape(scene);
  const commerceHosts=[...commerceBuildings,...xiguanCorridor.root.userData.heightRecords,...westLink.root.userData.heightRecords,...southCity.root.userData.heightRecords,...regionalCity.groups.flatMap(g=>g.root.userData.heightRecords??[])];
  const occupiedFrontages=[...commerceHosts,...createRegionalLayout().roofs].map(p=>p.ring??clearanceRect(p.x,p.z,p.w,p.d,p.angle??0));
  const westShopping=planWestShoppingFrontages([...occupiedFrontages,...shunchengLayout.buildings.map(b=>b.ring)]);
  addWestShoppingBuildings(scene,westShopping);
  const ringCommerce=addRingCommerce(scene,commerceHosts,[...westShopping.shops,...xiguanWestFrontages],{reserved:xiguanNamedFaceReserved});
  const campusCommerce=addCampusCommerce(scene);
  const campusNeighbourhood=addCampusNeighbourhood(scene,undefined,shunchengLayout.intersects);
  streetLighting.registerStreetLights(campusNeighbourhood.streetLights);
  // Progressive regional details have not started yet. Let their courtyard
  // builder preserve clear entrances on the faces selected for street retail.
  for(const g of regionalCity.groups){const originalOccupied=g.config.isOccupied,originalClear=g.config.detailClear;g.config.isOccupied=(x,z,pad=0)=>shunchengLayout.contains(x,z,pad)||isXiguanBuilding(x,z,pad)||northGateHotelOccupies(x,z,pad)||originalOccupied(x,z,pad);g.config.detailClear=ring=>!shunchengLayout.intersects(ring)&&!xiguanBuildingIntersects(ring)&&originalClear(ring);}
  for(const g of regionalCity.groups)g.config.retailFrontages=[...ringCommerce.root.userData.shops,...campusCommerce.root.userData.shops,...campusCommerce.root.userData.infill];
  regionalCity.prepareLamps();
  const courtyardLighting=addOldTownCourtyards(scene,ancientPlots);
  const oldTownStreets=addOldTownStreetDetails(scene,{courtyardLanterns:courtyardLighting.lanternPositions});
  const neighbourhoodGround=campusNeighbourhood.root.userData;
  const retailGround=ringCommerce.root.userData;
  const reservedEdges=[
    northGateHotelSite.ring,northGateHotelSite.apron,guanyunGateApron,
    ...occupiedFrontages,...ordinaryHeightRecords.map(r=>r.footprint),
    ...retailGround.shops.flatMap(p=>[p.apron,p.forecourt?.ring]),
    ...retailGround.streetFixtures.map(p=>clearanceRect(p.x,p.z,p.w,p.d,p.angle,.25)),
    ...campusCommerce.root.userData.heightRecords.map(p=>p.ring),
    ...[...neighbourhoodGround.links,...neighbourhoodGround.lanes].map(p=>p.ring),
    ...(scene.userData.seasonTrees??[]).map(p=>clearanceRect(p.x,p.z,1,1)),
  ];
  addTaggedRoadEdges(scene,[...reservedEdges,...neighbourhoodGround.sidewalks.map(p=>p.ring)]);
  const shunchengEdges=[...reservedEdges,...neighbourhoodGround.details.map(p=>p.ring),
    ...neighbourhoodGround.sidewalks.filter(p=>p.road!=='顺城北路').map(p=>p.ring),
    ...shunchengLayout.buildings.map(b=>b.ring)];
  const existingBuildings=collectBuildingRecords(scene);
  const streetRoofs=planStreetRoofRows(existingBuildings,[...shunchengEdges,
    ...neighbourhoodGround.facades.map(p=>clearanceRect(p.view[0],p.view[2],1.2,1.2))]);
  addShunchengBuildings(scene,streetRoofs,{groupName:'县城街道 · 补绘沿街建筑'});
  shunchengEdges.push(...streetRoofs.map(b=>b.ring));
  const boulevardReservations=[...shunchengEdges,...mapData.buildings.map(b=>b[2]),
    ...existingBuildings.map(b=>b.ring??b.footprint??(b.w>0&&b.d>0?clearanceRect(b.x,b.z,b.w,b.d,b.angle??0):null))];
  const boulevards=['双林大道','曙光街'].map(name=>addPairedBoulevard(scene,name,boulevardReservations,neighbourhoodGround.sidewalks));
  const frontagePaving=addFrontagePaving(scene,boulevardReservations);
  addFringeDetail(scene,[...boulevardReservations,...atlasBuildings.userData.heightRecords.map(p=>p.ring),
    ...schoolSites.map(p=>p.boundary),...neighbourhoodGround.sidewalks.map(p=>p.ring)]);
  addShunchengLife(scene,shunchengEdges);
  addShunchengVerges(scene,[...shunchengEdges,...atlasBuildings.userData.heightRecords.map(p=>p.ring),
    ...schoolSites.map(p=>p.boundary),...mapData.buildings.map(b=>b[2])]);
  // Add surveyed infill last, without changing any original placement decisions.
  addReviewedGaps(scene);
  // One list for the standalone scene, the online original and tile capture.
  if(fixedLighting)lighting=prepareFixedLighting(scene);
  function setNight(value,landmarks){
    lighting?.setNight(value);
    const lantern=materials.get('#ffbc63');
    if(lantern){lantern.emissive.set(value?'#ff982f':'#000000');lantern.emissiveIntensity=3.4;}
    for(const controller of [streetLighting,school,...westSites,westLink,southCity,...southLandmarks,
      regionalCity,guchengStation,qixiangBlock,oldTownStreets,landmarks,moatLandscape,ringCommerce,
      campusCommerce,campusNeighbourhood,waterfront,yingxunPark])controller.setNight(value);
    setWindowNight(scene,value);
  }
  return {setNight,lighting,arterials,ancientPlots,yingxunPark,wenjingRoadside,boulevards,frontagePaving,lantern:materials.get('#ffbc63'),gates,streetLighting,school,westSites,westLink,southCity,southLandmarks,regionalCity,guchengStation,qixiangBlock,oldTownStreets,moatLandscape,ringCommerce,campusCommerce,campusNeighbourhood,waterfront};
}
