import {isMoatCorridor} from './moat-data.js';
import {isGateApproach} from './gate-approaches.js';
import {southLandmarkIntersects} from './south-landmark-data.js';
import {mapData} from './map-data.js';
import {makeGrid,segments,projectOnSegment,sample} from './geography.js';
import {regionalClearanceRoads,regionalOpenGround} from './regional-survey.js';
import {southCityAlleys,southCityOpenGround} from './south-city-survey.js';
import {westLinkOpenGround} from './west-link-survey.js';
import {schoolSites,schoolSiteIntersects} from './school-sites-data.js';
import {clearanceRect,clearancePolygonsOverlap,createRoadClearance} from './road-clearance.js';

// North-up Esri World Imagery. These are manually interpreted roof axes,
// not property boundaries. Depth, use, storeys and internal divisions are estimates.
// Pixel endpoints, depth in pixels, storeys, optional use and number of sections.
const streetRoofFrames=[
  {
    id:'shuguang-west',street:'曙光街',origin:[-2450,1580],scale:1/.9,
    url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=112.153867905,37.185315128,112.169657674,37.189806683&bboxSR=4326&imageSR=3857&size=1260,450&format=jpg&f=image',
    rows:[
      // North. Leave the playing field, landscaped approach and gate aprons open.
      [5,267,85,255,13,5],[5,247,83,235,11,5],[126,119,200,108,10,3],
      [183,202,222,196,13,3],[244,232,291,225,11,4],[238,206,286,199,11,4],
      [304,223,355,216,14,3],[301,197,350,190,12,3],[366,216,448,203,15,4],
      [365,189,421,181,13,4],[466,189,523,181,13,5],[457,152,515,144,13,5],
      [448,114,509,105,13,5],[448,73,500,65,12,4],
      [589,181,648,172,15,5],[588,147,641,139,15,5],[582,116,636,108,14,5],
      [578,83,628,76,13,5],[659,168,721,159,13,5],[653,137,717,128,14,5],
      [648,106,712,97,14,5],[645,74,707,65,14,5],[749,162,802,154,12,3],
      [754,136,805,128,13,3],[762,107,811,100,12,4],[759,81,808,74,12,4],
      [820,147,872,139,13,5],[817,117,868,109,13,5],[814,90,864,83,13,5],
      [811,59,860,52,13,5],[885,131,972,118,15,5],[883,95,896,131,11,4],
      [962,89,966,113,12,4],[1024,115,1070,108,12,3],[1021,84,1065,77,13,3],
      [1087,119,1147,110,14,4],[1081,87,1140,78,14,4],
      [1159,93,1238,81,15,5],[1154,58,1234,46,15,5],
      // South. Separate podiums and blocks at the courtyard openings visible in the image.
      [1,328,33,323,12,3],[54,321,127,310,12,3],[3,375,35,370,12,4],
      [58,371,92,366,13,3],[106,355,146,349,13,3],
      [232,308,285,300,9,2,'commercial',2],[293,299,359,289,9,2,'commercial',3],
      [378,283,435,275,9,2,'commercial',2],[240,353,294,345,15,8],
      [311,347,379,337,16,8],[388,329,443,321,15,8],
      [247,418,308,409,16,8],[316,409,385,399,16,8],[394,391,451,382,15,8],
      [218,335,231,422,11,4],[455,305,531,294,13,5],[460,334,535,323,13,5],
      [465,363,540,352,13,5],[470,392,545,381,13,5],[474,424,550,413,13,5],
      [538,290,549,379,12,4],[612,279,659,271,17,8],[667,269,705,263,15,8],
      [723,259,770,252,15,8],[622,327,674,319,15,8],[649,382,710,373,15,8],
      [658,440,719,431,15,8],[729,320,784,312,15,8],[736,378,791,369,15,8],
      [614,322,632,437,14,5],[783,246,871,233,14,6],[781,276,879,262,14,6],
      [786,309,884,295,14,6],[791,342,889,328,14,6],[796,374,894,360,14,6],
      [891,233,946,225,14,5],[896,263,952,255,14,5],[901,298,957,290,14,5],
      [904,333,962,324,14,5],[910,366,965,358,13,5],[913,397,970,389,13,5],
      [955,249,1001,242,13,4],[960,279,1006,272,13,4],[965,309,1011,302,13,4],
      [1043,225,1095,217,14,4],[1110,229,1167,220,14,4],
      [1174,214,1235,205,14,4],[1108,251,1182,240,10,2,'commercial',3],
    ],
  },
  {
    id:'upper-east',street:'上东关街',origin:[300,40],scale:1/1.45,
    url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=112.184883522,37.198520302,112.194582951,37.203640676&bboxSR=4326&imageSR=3857&size=1247,827&format=jpg&f=image',
    rows:[
      // North of the road, starting after the gate and the open yard.
      [277,472,304,467,15,2,'commercial'],[321,399,327,440,15,2],
      [355,467,421,456,14,2,'commercial',3],[350,441,417,431,13,2,'residential',3],
      [344,416,411,406,13,2,'residential',3],[338,392,404,382,13,2,'residential',3],
      [331,367,399,357,13,2,'residential',3],[270,353,327,344,13,2,'residential',2],
      [432,456,494,446,14,2,'commercial',3],[428,432,490,423,14,2,'residential',3],
      [423,409,487,399,14,2,'residential',3],[420,384,484,374,14,2,'residential',3],
      [416,361,480,351,14,2,'residential',3],[412,338,475,328,14,2,'residential',3],
      [506,444,541,438,13,2,'commercial',2],[502,423,536,418,14,2],
      [498,400,532,395,14,2],[494,378,528,373,13,2],[490,356,524,351,13,2],
      [552,440,652,423,13,2,'commercial',4],[548,418,647,402,14,2,'residential',4],
      [544,396,644,379,14,2,'residential',4],[540,374,640,357,14,2,'residential',4],
      [536,351,636,335,14,2,'residential',4],[532,329,632,312,14,2,'residential',4],
      [662,418,763,400,15,2,'commercial',4],[659,396,759,378,14,2,'residential',4],
      [655,374,755,356,14,2,'residential',4],[651,351,751,334,14,2,'residential',4],
      [647,329,747,311,14,2,'residential',4],[643,307,743,289,14,2,'residential',4],
      [640,284,739,267,14,2,'residential',4],[636,262,735,244,14,2,'residential',4],
      [781,384,820,377,13,2,'commercial'],[778,360,817,353,14,2],
      [774,336,812,329,14,2],[771,312,809,305,14,2],
      [815,312,889,299,19,3],[820,344,895,330,16,3],
      [842,356,848,391,19,2],[865,376,900,370,22,2,'commercial'],
      [900,244,971,232,20,4],[914,343,976,332,18,3],[920,372,979,361,16,3],
      [993,288,1001,342,16,3],[1014,334,1044,329,20,3],
      // South of the street. Respect the bends and passageways between roof bands.
      [285,516,388,499,16,2,'commercial',4],[290,541,394,524,14,2,'residential',4],
      [294,567,399,549,14,2,'residential',4],[299,591,404,573,14,2,'residential',4],
      [405,495,468,485,14,2,'commercial',3],[409,520,473,509,14,2,'residential',3],
      [413,543,477,533,14,2,'residential',3],[417,566,481,556,14,2,'residential',3],
      [471,485,545,473,14,2,'commercial',3],[555,473,619,462,13,2,'commercial',3],
      [634,457,674,450,13,2,'commercial',2],[687,450,765,436,14,2,'commercial',3],
      [691,479,768,465,14,2,'residential',3],[695,505,773,491,17,2,'residential',3],
      [699,530,776,516,16,2,'residential',3],[703,555,780,541,16,2,'residential',3],
      [709,584,786,570,16,2,'residential',3],[714,610,791,596,16,2,'residential',3],
      [778,433,881,415,14,3,'commercial',4],[782,457,886,438,14,2,'residential',4],
      [891,412,958,400,14,3,'commercial',3],[895,435,961,423,14,2,'residential',3],
      [899,457,965,445,14,2,'residential',3],[780,518,853,505,19,5],
      [786,571,862,557,21,5],[793,626,870,612,21,5],[805,679,885,665,21,5],
      [871,498,978,478,20,5],[898,552,994,535,20,5],[907,606,1008,588,20,5],
      [917,661,1017,643,20,5],[1012,409,1104,393,16,3,'commercial',3],
      [1016,433,1107,417,15,3,'commercial',3],[1017,492,1091,479,20,4],
      [1030,546,1104,533,20,5],[1039,598,1113,585,20,5],
    ],
  },
  {
    id:'lower-east',street:'下东关街',origin:[300,-800],scale:1/.9,
    url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=112.184883522,37.204359324,112.208568174,37.211186489&bboxSR=4326&imageSR=3857&size=1890,684&format=jpg&f=image',
    rows:[
      // Small lanes either side of the lower east gate road before the roundabout.
      [61,491,98,484,10,2,'commercial',2],[103,481,147,473,10,2,'commercial',2],
      [155,470,192,462,10,2,'commercial',2],[202,453,241,445,10,2,'commercial',2],
      [73,470,132,458,10,2,'residential',3],[140,455,184,446,10,2,'residential',2],
      [69,451,128,439,10,2,'residential',3],[136,437,181,428,10,2,'residential',2],
      [65,434,124,422,10,2,'residential',3],[132,419,177,410,10,2,'residential',2],
      [61,416,120,404,10,2,'residential',3],[129,402,174,393,10,2,'residential',2],
      [66,530,107,522,10,2,'commercial',2],[118,519,151,512,10,2,'commercial',2],
      [164,509,194,502,10,2,'commercial'],[209,497,242,490,10,2,'commercial'],
      [75,550,111,542,10,2],[121,540,155,532,10,2],[166,528,198,521,10,2],
      [216,517,251,509,10,2],[80,568,114,561,10,2],[126,558,160,551,10,2],
      [170,547,202,540,10,2],[221,536,256,529,10,2],
    ],
  },
  {
    id:'xuefu-west',street:'学府西街',origin:[300,-800],scale:1/.9,
    url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=112.184883522,37.204359324,112.208568174,37.211186489&bboxSR=4326&imageSR=3857&size=1890,684&format=jpg&f=image',
    rows:[
      // Both banks of the broad riverbed remain clear. Compact housing to the south.
      [327,465,371,458,10,2,'commercial',2],[383,460,428,453,10,2,'commercial',2],
      [441,454,533,440,11,2,'commercial',4],[444,473,536,459,10,2,'residential',4],
      [447,491,539,477,10,2,'residential',4],[450,509,542,495,10,2,'residential',4],
      [453,527,545,513,10,2,'residential',4],[456,545,548,531,10,2,'residential',4],
      [459,563,551,549,10,2,'residential',4],[389,481,430,475,10,2,'residential',2],
      [392,498,433,492,10,2,'residential',2],[395,517,436,511,10,2,'residential',2],
      [398,535,439,529,10,2,'residential',2],[401,553,442,547,10,2,'residential',2],
      [355,487,375,484,11,2],[359,507,379,504,11,2],[365,541,385,538,11,2],
      [438,413,510,402,10,2,'commercial',3],[441,379,491,371,11,2],
      [654,431,712,422,12,2,'commercial',2],[723,418,757,413,10,2,'commercial'],
      [669,382,699,377,11,2,'commercial'],[704,371,746,365,10,2,'commercial',2],
      [756,359,796,352,14,4],[746,324,789,319,13,5],[741,293,785,288,13,5],
      [737,260,781,255,13,5],[733,229,777,224,13,5],[701,339,738,334,12,5],
      [698,309,735,304,12,5],[693,238,730,233,12,5],[687,203,724,198,12,5],
      [664,271,673,357,11,2,'commercial',4],
    ],
  },
  {
    id:'xuefu-east',street:'学府东街',origin:[300,-800],scale:1/.9,
    url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=112.184883522,37.204359324,112.208568174,37.211186489&bboxSR=4326&imageSR=3857&size=1890,684&format=jpg&f=image',
    rows:[
      // East of the outer ring. Preserve the farm between the shops and courtyard.
      [890,329,964,317,13,3,'commercial',3],[976,315,1044,302,12,2,'commercial',3],
      [1049,301,1094,292,11,2,'commercial',2],[891,295,945,286,16,3],
      [887,239,948,229,13,4],[968,277,1041,264,12,2,'residential',3],
      [1186,273,1247,260,15,5],[1255,260,1323,247,14,5],[1330,245,1385,234,14,5],
      [1390,231,1432,223,13,5],[1181,241,1243,229,14,5],[1252,226,1307,215,14,5],
      [1314,214,1369,203,14,5],[1376,200,1427,190,14,5],
      [1530,179,1597,165,12,5],[1606,164,1691,147,13,5],[1714,143,1741,137,14,5],
      [1751,138,1832,121,14,5],[1517,117,1616,97,14,6],[1688,89,1803,66,14,6],
      [973,377,1028,366,13,5],[1035,363,1091,352,13,5],[1099,350,1157,338,13,5],
      [980,396,1033,385,11,4],[1040,382,1094,371,11,4],[1102,370,1161,358,11,4],
      [914,475,978,461,14,5],[987,460,1046,448,14,5],[1055,447,1111,436,14,5],
      [1120,434,1177,422,14,5],[1361,310,1445,293,13,3],[1372,337,1402,331,13,3],
      [1426,328,1454,322,13,3],[1539,280,1645,258,13,4],[1559,308,1613,297,10,2],
      [1675,317,1714,309,13,4],[1729,246,1764,239,14,3],[1740,288,1772,281,14,3],
      [1774,233,1784,288,19,2,'industrial'],[1796,226,1805,277,11,2,'industrial'],
    ],
  },
  {
    id:'chengnan',street:'城南路',origin:[-260,2080],scale:1,
    url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=112.178567614,37.175433705,112.188492612,37.185315128&bboxSR=4326&imageSR=3857&size=880,1100&format=jpg&f=image',
    rows:[
      // North-west residential court, then the commercial frontage near the two side streets.
      [54,41,139,26,11,2,'residential',4],[60,61,143,46,11,2,'residential',4],
      [64,80,146,65,11,2,'residential',4],[68,99,150,84,11,2,'residential',4],
      [147,23,183,17,10,2],[151,41,185,35,10,2],[155,60,188,54,11,2],
      [158,78,192,72,11,2],[162,97,196,91,11,2],[166,115,200,109,11,2],
      [197,16,222,12,10,2],[204,39,228,35,11,2],[211,62,239,57,11,2],
      [218,85,247,80,11,2],[222,101,255,96,10,2],[250,122,268,161,13,2,'commercial',2],
      [240,117,247,160,12,3],[124,196,184,186,13,3],[201,200,272,187,15,6],
      [215,255,288,242,16,6],[100,320,195,304,15,6],[208,302,299,286,15,6],
      [111,373,212,355,14,6],[223,353,313,335,14,6],
      // Shops facing west. Leave the mapped east-west streets at y=112 and 461.
      [295,60,344,51,10,2,'commercial',2],[309,80,347,73,11,2,'commercial',2],
      [318,102,361,94,11,2,'commercial',2],[345,146,377,140,11,2,'commercial'],
      [348,168,381,162,13,3,'commercial'],[355,194,385,189,12,3,'commercial'],
      [348,222,357,285,10,2,'commercial',3],[362,219,389,214,11,3],
      [366,247,392,242,12,3],[371,271,397,267,13,2,'commercial'],
      [367,295,399,290,14,3,'commercial'],[374,328,405,323,17,3,'commercial'],
      [377,355,411,349,12,2,'commercial'],[381,375,414,369,12,2,'commercial'],
      [384,393,417,387,12,2,'commercial'],[390,415,420,410,13,3,'commercial'],
      [396,449,426,444,11,3,'commercial'],[419,414,424,442,9,3],
      // Individual elongated roof bands behind the street. No fill over the crossing lanes.
      [351,26,412,15,15,5],[421,14,488,4,12,5],[358,67,422,56,15,5],[430,55,496,44,15,5],
      [363,89,430,78,13,5],[437,78,500,68,13,5],
      [383,120,443,110,9,2,'residential',3],[386,137,445,127,9,2,'residential',3],
      [389,154,449,144,10,2,'residential',3],[392,172,451,162,10,2,'residential',3],
      [396,191,455,181,10,2,'residential',3],[399,210,457,200,10,2,'residential',3],
      [402,229,461,219,10,2,'residential',3],[405,248,464,238,10,2,'residential',3],
      [408,266,467,256,10,2,'residential',3],[411,285,470,275,10,2,'residential',3],
      [414,304,474,294,10,2,'residential',3],[418,323,477,313,10,2,'residential',3],
      [421,342,480,332,10,2,'residential',3],[424,361,483,351,10,2,'residential',3],
      [427,381,486,371,10,2,'residential',3],[430,400,489,390,10,2,'residential',3],
      [433,417,492,407,10,2,'residential',3],[436,436,495,426,10,2,'residential',3],
      // East side below Yiyuan. West side remains cultivated and the school track remains open.
      [410,492,467,482,12,5],[416,501,424,542,14,5],[469,493,477,535,13,5],
      [423,558,476,549,12,5],[417,594,489,582,18,3,'commercial',2],
      [431,646,475,639,11,3,'commercial'],[486,592,493,634,12,4],
      [498,516,551,507,13,5],[503,552,557,543,13,5],[509,589,562,580,13,5],
      [515,626,566,617,13,5],[562,506,618,497,13,5],[570,543,624,534,13,5],
      [575,580,628,571,13,5],[580,615,633,606,13,5],
      [443,691,520,677,14,5],[448,704,469,830,11,3,'commercial',6],
      [477,739,529,730,13,5],[483,777,535,768,13,5],[490,813,541,804,13,5],
      [536,673,575,666,16,5],[542,752,591,743,17,5],[551,820,605,810,17,5],
      [492,854,543,846,13,4],[491,868,499,917,13,4],
      [360,1012,421,1002,14,2,'industrial'],[403,1049,431,1044,13,2,'commercial'],
      [475,1062,550,1048,17,2,'industrial'],[540,1011,546,1040,14,2,'industrial'],
    ],
  },
  {
    id:'shuguang',street:'曙光街',origin:[-1100,970],scale:1,
    url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=112.169093753,37.185315128,112.187139203,37.195286382&bboxSR=4326&imageSR=3857&size=1600,1110&format=jpg&f=image',
    rows:[
      // Residential strips north of the landscaped square, west of Kangning.
      [2,689,74,679,16,5],[13,653,67,645,14,5],[86,684,147,675,16,5],
      [179,662,211,657,11,3],[231,650,276,644,14,4],[286,641,333,634,14,4],
      [169,619,218,612,13,4],[223,612,272,605,13,4],[279,604,325,597,13,4],
      [163,584,213,577,12,4],[221,577,271,570,12,4],[277,569,321,563,12,4],
      [155,550,202,543,13,4],[210,542,278,532,13,4],[284,531,319,526,13,4],
      [471,649,564,635,12,5],[464,565,539,554,17,5],[555,567,564,618,12,5],
      // South side, with separate entrances to the apartment blocks.
      [219,778,261,772,11,2,'commercial'],[270,748,307,743,13,3],
      [327,755,379,747,13,3,'commercial',2],[385,733,441,725,13,3,'commercial',2],
      [447,723,479,719,12,3],[494,710,564,700,13,3,'commercial',3],
      [512,735,566,727,13,3],[643,705,698,696,12,3,'commercial',2],
      [714,688,747,683,14,3],[756,676,838,663,15,4],[853,659,941,645,16,5],
      [762,702,845,689,13,5],[770,736,850,723,13,5],[778,772,858,759,13,5],
      [784,808,865,795,13,5],[790,841,874,828,13,5],
      [856,686,932,674,14,5],[862,719,938,707,14,5],[866,752,944,740,14,5],
      [872,785,950,773,14,5],[878,818,956,806,14,5],
      // North-side shop and service roofs, followed by genuinely open land.
      [619,630,673,622,12,3],[694,620,731,615,11,2],[741,619,767,615,12,2],
      [774,609,806,604,16,2],[817,609,870,601,12,2],[894,589,941,582,13,3],
      [1023,575,1040,572,10,1],[1052,570,1076,566,10,1],[1122,564,1141,561,9,1],
      [1245,474,1260,525,11,2],[1261,530,1284,526,9,1],
      // Paired apartments beyond Chengnan Road, retaining the circular garden.
      [1009,653,1100,639,14,5],[1128,635,1228,620,14,5],
      [1015,689,1052,683,12,5],[1064,682,1107,675,12,5],
      [1142,675,1181,669,12,5],[1199,665,1233,660,12,5],
      [1022,726,1081,717,12,5],[1183,700,1242,691,12,5],
      [1027,762,1084,753,12,5],[1150,747,1214,737,12,5],
      [1265,601,1325,591,14,3,'commercial',2],[1268,633,1327,624,16,3],
      [1340,580,1390,572,12,3,'commercial',2],[1346,597,1354,649,12,3],
      [1372,595,1377,632,12,3],
    ],
  },
  {
    id:'kangning',street:'康宁路',origin:[-1100,970],scale:1,
    url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=112.169093753,37.185315128,112.187139203,37.195286382&bboxSR=4326&imageSR=3857&size=1600,1110&format=jpg&f=image',
    rows:[
      // West of the tree-lined car park. Leave the school and parking bays open.
      [455,176,514,167,14,3,'commercial',2],[439,197,516,186,11,2,'residential',3],
      [431,216,519,204,11,2,'residential',3],[436,235,522,222,11,2,'residential',3],
      [441,253,524,240,11,2,'residential',3],[443,272,527,259,11,2,'residential',3],
      [447,291,530,278,11,2,'residential',3],[427,330,512,318,16,5],
      [432,377,533,363,14,4],[618,274,626,323,11,3],[650,265,658,317,11,3],
      [637,723,656,822,12,3,'commercial',4],[656,831,668,918,11,3,'commercial',3],
      [661,746,697,741,11,3],[669,785,704,780,11,3],[678,827,710,822,11,3],
      [682,869,717,864,11,3],[689,913,723,908,11,3],[687,979,726,973,13,4],
      [703,1017,775,1006,16,5],[558,745,577,742,11,2],[568,811,598,806,12,2],
      [560,860,601,854,12,2],[574,894,607,889,12,2],[567,927,613,920,13,2],
      [566,961,618,953,12,2],[579,996,623,989,12,2],[584,1026,630,1019,12,2],
    ],
  },
  {
    id:'shuanglin-east',street:'双林大道',origin:[-200,1380],scale:1/.85,
    url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=112.179244319,37.184776141,112.201801131,37.191603306&bboxSR=4326&imageSR=3857&size=1700,646&format=jpg&f=image',
    rows:[
      // Apartment blocks and shop roofs before the road reaches the fields.
      [3,498,81,484,11,2,'commercial',4],[116,481,175,470,13,4,'commercial',2],
      [193,472,229,465,13,4],[235,458,342,438,12,5,'commercial',3],
      [232,435,335,414,12,5],[198,431,219,427,12,4],
      [370,426,420,418,12,3,'commercial',2],[428,415,485,404,12,2,'commercial',3],
      [365,411,415,402,10,2,'residential',2],[425,399,480,389,10,2,'residential',2],
      [175,530,226,520,13,4],[246,511,311,499,15,4],[249,538,304,528,11,5],
      [310,529,347,522,12,5],[382,482,390,529,13,4],[418,479,428,531,11,4],
      [456,474,466,522,11,4],[479,471,489,518,11,3],
      // Scattered roadside premises. Leave cultivated parcels and the eastern junction empty.
      [788,321,812,317,16,2,'industrial'],[783,344,821,337,8,1],[858,318,875,315,9,1],
      [888,321,898,319,11,2],[1068,277,1132,266,11,2,'commercial',3],
      [1059,261,1125,249,9,2,'residential',3],[1043,241,1102,230,10,2,'residential',3],
      [1189,178,1218,173,10,2],[1219,155,1259,148,11,2],
      [702,426,739,419,10,2],[746,454,804,442,10,2,'commercial',3],
      [813,422,833,418,12,1],[844,403,867,398,13,2],[1011,371,1043,365,9,2],
      [1101,345,1126,340,9,1],[1133,357,1153,353,14,2],[1164,348,1207,340,12,2,'industrial'],
      [1612,150,1622,196,13,2,'industrial'],[1643,189,1684,181,20,2,'industrial'],
    ],
  },
  {
    id:'liugen-west',street:'柳根街',origin:[-1670,710],scale:1,
    url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=112.162665062,37.191333812,112.182966193,37.197621991&bboxSR=4326&imageSR=3857&size=1800,700&format=jpg&f=image',
    rows:[
      // West of the junction with Shuncheng. Keep the park and empty land east of it.
      [14,486,44,490,13,4],[53,489,111,482,13,4],[129,474,180,466,13,4],
      [180,427,219,423,13,5],[109,434,160,429,13,5],[107,397,157,392,12,5],
      [19,451,37,449,12,3],[54,444,96,440,12,3],
      [0,596,29,591,18,2,'commercial'],[41,592,96,583,16,2,'commercial',2],
      [1,622,34,616,14,2,'commercial'],[44,620,97,611,14,2,'commercial',2],
      [0,644,36,638,12,2,'commercial'],[47,644,102,634,14,2,'commercial',2],
      [311,601,358,591,16,3],[365,610,419,598,15,5],
      // Long established rows south of the landscaped promenade. Avoid playing fields,
      // surface parking and the entire moat/city-wall park on the north side.
      [589,523,652,511,16,2,'commercial',3],[598,542,656,532,12,2,'residential',3],
      [601,560,658,550,12,2,'residential',3],[605,579,662,569,11,2,'residential',3],
      [608,597,667,586,11,2,'residential',3],[613,615,671,604,11,2,'residential',3],
      [679,506,751,492,18,2,'commercial',3],[683,525,757,512,13,2,'residential',3],
      [686,543,761,530,11,2,'residential',3],[690,564,764,550,11,2,'residential',3],
      [693,582,766,569,11,2,'residential',3],[697,600,770,588,11,2,'residential',3],
      [763,482,851,466,12,2,'commercial',4],[766,498,855,482,11,2,'residential',4],
      [769,516,858,500,11,2,'residential',4],[773,532,862,516,11,2,'residential',4],
      [776,550,865,534,11,2,'residential',4],[779,567,867,551,11,2,'residential',4],
      [864,461,961,444,12,2,'commercial',4],[867,478,964,460,11,2,'residential',4],
      [870,495,967,477,11,2,'residential',4],[873,513,970,495,11,2,'residential',4],
      [876,530,973,512,11,2,'residential',4],[879,547,976,529,11,2,'residential',4],
      [972,444,1009,437,12,2,'commercial',2],[1018,438,1080,426,17,3,'commercial',2],
      [975,460,1084,441,11,2,'residential',4],[978,478,1087,458,11,2,'residential',4],
      [981,495,1090,476,11,2,'residential',4],[984,512,1093,493,11,2,'residential',4],
      [987,530,1096,510,11,2,'residential',4],
    ],
  },
  {
    id:'shuanglin-west',street:'双林大道',origin:[-1800,1820],scale:1,
    url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=112.161198869,37.182081207,112.179244319,37.187650737&bboxSR=4326&imageSR=3857&size=1600,620&format=jpg&f=image',
    rows:[
      // North, west of Shuncheng. Leave the construction lot and access to the court open.
      [13,427,20,449,10,2],[55,452,171,435,12,2,'commercial',4],
      [52,411,122,402,20,2,'commercial',2],[125,382,184,374,14,2],
      [190,398,235,392,12,2],[244,386,321,378,12,2,'commercial',3],
      [185,348,239,341,16,3],[249,336,321,327,15,3],[344,364,378,359,10,2],
      [411,386,442,381,9,1,'commercial'],[434,346,471,338,12,3],
      // North, east of Shuncheng. The green/setback lots between blocks are intentional.
      [611,307,710,292,14,5,'commercial',2],[724,326,798,313,16,4,'commercial'],
      [721,294,766,287,13,2],[807,286,834,281,14,2],
      [795,255,937,233,12,2,'residential',4],[792,236,933,215,12,2,'residential',4],
      [957,189,1015,181,12,2],[967,227,998,224,16,2,'public'],
      [1028,195,1104,183,12,2,'residential',3],[1117,182,1209,166,12,2,'residential',3],
      [1211,221,1256,213,14,3,'commercial'],[1275,191,1323,183,15,4],
      [1366,176,1438,166,14,5],[1473,167,1550,153,18,5],[1490,137,1568,123,16,5],
      // South. Preserve the park beside the intersection and the school grounds to the east.
      [81,592,163,578,17,3],[193,505,277,491,13,3],[214,559,288,547,14,4],
      [318,582,370,476,12,3,'commercial',4],[377,470,443,457,11,2,'commercial',2],
      [462,508,498,502,13,3],[413,578,470,569,14,5],[349,593,399,585,14,5],
      [649,446,674,442,14,6],[682,416,714,411,20,5],[688,444,734,437,17,4],
      [748,422,809,412,15,9],[819,410,882,398,16,9],[889,395,921,388,19,6],
      [700,496,752,488,14,4],[765,476,822,468,14,4],[843,461,896,453,14,4],
      [911,441,935,437,13,4],[1007,387,1067,375,18,4,'commercial'],
      [1077,334,1086,391,13,2,'commercial'],[1104,340,1113,386,23,2,'industrial'],
      [1134,325,1143,380,14,2,'commercial'],[1163,327,1172,378,13,2,'commercial'],
      [1189,321,1198,371,16,2,'commercial'],[1212,312,1221,363,14,2,'commercial'],
      [1002,430,1070,418,13,3],[1077,416,1192,396,13,2,'commercial',4],
      [1203,393,1258,383,12,2,'commercial',2],[1482,284,1564,270,15,5],
    ],
  },
];

export function streetRoofCandidates(){
  const result=[];
  for(const {id,street,origin:[ox,oz],scale,rows} of streetRoofFrames){
    const lines=regionalClearanceRoads.filter(r=>r[2]===street).flatMap(r=>segments(r[3]));
    for(const [index,[u,v,s,t,depth,levels,buildingType='residential',count=1]] of rows.entries()){
      const angle=-Math.atan2(t-v,s-u),w=Math.hypot(s-u,t-v)*scale/count-.8,d=depth*scale;
      for(let j=0;j<count;j++){
        const f=(j+.5)/count,x=ox+(u+(s-u)*f)*scale,z=oz+(v+(t-v)*f)*scale;
        const closest=lines.map(line=>({line,...projectOnSegment([x,z],line)})).sort((a,b)=>a.distance-b.distance)[0];
        const roadPoint=sample(closest.line,closest.t);
        const roofColor=levels>3?'#898783':['#897e75','#995c51','#7e8380','#82786c'][(index+j)%4];
        result.push({id:'street-roof-'+id+'-'+index+'-'+j,street,x,z,roadPoint,levels,buildingType,roofColor,
          footprintEstimated:true,heightSource:'estimated-storeys',ring:clearanceRect(x,z,w,d,angle),
          envelope:clearanceRect(x,z,w,d,angle,.55)});
      }
    }
  }
  return result;
}

// Roof axes from different dates sometimes run a few metres past the
// mapped lane. Only cut back an end, never move the surviving facade or
// shift the lane. Reject a crossing through the middle of the building.
function streetRoofRoadFit(b,roads){
  if(roads.clear(b.envelope))return b;
  const [a,c,e]=b.ring,w=Math.hypot(c[0]-a[0],c[1]-a[1]),d=Math.hypot(c[0]-e[0],c[1]-e[1]);
  const dx=(c[0]-a[0])/w,dz=(c[1]-a[1])/w,angle=-Math.atan2(dz,dx);
  const limit=Math.min(15,w*.4,w-8);
  for(let cut=1;cut<=limit;cut++){
    for(const side of [1,-1]){
      const x=b.x+side*dx*cut/2,z=b.z+side*dz*cut/2;
      const envelope=clearanceRect(x,z,w-cut,d,angle,.55);
      if(roads.clear(envelope))return {...b,x,z,envelope,ring:clearanceRect(x,z,w-cut,d,angle),trimmedMetres:cut};
    }
  }
  return null;
}

export function planStreetRoofRows(records,reserved=[]){
  const grid=makeGrid(80),rows=[];
  function add(ring){
    if(!ring?.length)return;
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    grid.add(ring,Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs));
  }
  for(const b of records)add(b.ring??b.footprint??(b.w>0&&b.d>0?clearanceRect(b.x,b.z,b.w,b.d,b.angle??0):null));
  for(const r of reserved)add(r);
  for(const b of mapData.buildings)add(b[2]);
  for(const [,r] of mapData.areas)add(r);
  for(const a of [...regionalOpenGround,...southCityOpenGround,...westLinkOpenGround])add(a.ring);
  for(const school of schoolSites)add(school.boundary);
  const roads=createRoadClearance([
    ...regionalClearanceRoads.map(([type,w,name,path])=>['service',w+(/顺城/.test(name)?18:
      ['trunk','primary','secondary','tertiary'].includes(type)?9:3),name,path]),
    ...southCityAlleys.map(a=>['service',a.width+2,'巷道',a.points]),
  ]);
  for(const candidate of streetRoofCandidates()){
    const fit=streetRoofRoadFit(candidate,roads);
    if(!fit)continue;
    const {envelope,...b}=fit;
    if(schoolSiteIntersects(envelope)||southLandmarkIntersects(envelope))continue;
    if(b.street.endsWith('东关街')){
      // A few roof traces predate the landscaped moat. Keep the entire
      // bank and the bridge approaches clear, including long roof edges.
      const banks=segments([...envelope,envelope[0]]);
      if(banks.some(line=>{
        const count=Math.ceil(line.length/2);
        for(let i=0;i<=count;i++){
          const [x,z]=sample(line,i/count);
          if(isMoatCorridor(x,z,2)||isGateApproach(x,z))return true;
        }
        return false;
      }))continue;
    }
    const nearby=new Set(),xs=envelope.map(p=>p[0]),zs=envelope.map(p=>p[1]);
    for(let i=Math.floor(Math.min(...xs)/80);i<=Math.floor(Math.max(...xs)/80);i++)
      for(let j=Math.floor(Math.min(...zs)/80);j<=Math.floor(Math.max(...zs)/80);j++)
        for(const ring of grid.at(i*80,j*80))nearby.add(ring);
    if([...nearby].some(r=>clearancePolygonsOverlap(envelope,r)))continue;
    rows.push(b);
    add(b.ring);
  }
  return rows;
}
