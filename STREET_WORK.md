# 平遥街景两小时优化记录

2026-12-14 北京时间 15:03 开始，17:03 截止。每十分钟接续检查与优化，截止后汇总实际结果并停用任务。工程为本目录 pingyaoonline，游戏入口为 平遥online.html。README.md 等文件已有用户改动，请保留。街边设施、磨损和非机动车道细分均为游戏场景设计，位置和尺寸未经实地测量。

## 15:03 首轮

- 在 dist/shuncheng.js 沿原有车流把外侧 2.11 米划出灰青沥青骑行带，内侧加浅色实线，外侧接下凹排水沟、分节路缘和步道砖。步道比骑行带高 12.4 厘米。修复西侧三角面朝下影响脚底采样的问题。dist/street-surfaces.js 与 dist/tagged-road-edges.js 同步区分东南线的独立自行车道与步道。
- dist/city.js、dist/street-life-rules.js、dist/model.js 将已建楼体、古城沿街门面和简化院落轮廓加入步行与驾驶小地图，按附近网格筛选，建筑画在道路和方向标下层。只描外轮廓，未画院内各房间。不改变人物碰撞数据。
- dist/shuncheng-life.js 复用可骑走的电驴模型，按道路方向平行摆放。分块绘制绿化带、双桶垃圾箱、带横担的电杆、同一直线段上的下垂线缆、雨水篦、圆井盖及修补块。避开主要路口、宇峰出入口和已登记的楼体、设施、通道。dist/campus-neighbourhood.js 去掉顺城北路重复的路缘铺装，保留盲道并移到行人线上。scripts/build_standalone.py 已包含新模块。
- 实机检查位置为平遥黄金珠宝城南侧和光大时尚入口，第一次检查发现二中附近步道重复且占位过宽，已据此调整。可用临时脚本 /private/tmp/py-shuncheng-preview.py 在无头 Chromium 内检查离线包，需本机有 Playwright 的 Python。未改变游戏默认视角。
- 新增或扩充 tests/shuncheng-life.test.mjs、tests/street-life.test.mjs、tests/street-surfaces.test.mjs，覆盖两侧通行空间、占位移除、网格边界、材质、朝向和实例化。针对性测试与单文件启动通过。

后续优先检查顺城北路与南路的真实空段，改进过于规律的停车与灌木、无接线的孤立电杆、路面修补形状和车道标记。检查斜坡、路口、树池、店门与校门，避免重复添加；保留视线和人行净空。最终汇报以实际加载统计为准，单独调用 addShunchengLife 不带保留区时会高估数量。

### 15:12 首轮核验

- 已构建平遥online.html。npm test 共 140 项通过。两张首轮实机截图已存 data/street-review。两次离线 WebGL 视角复核可见路缘、骑行道、小地图轮廓、平行停车、架空线与绿化。游戏加载保留区后，“顺城路 · 街边生活”组统计 418 辆电驴、159 段绿化、44 组双桶、89 根电杆、34 跨线缆、214 处雨水篦、86 个圆井盖和 143 处补丁。后续调整可能改变数量。
- 追加运行 node --no-warnings --experimental-loader ./scripts/three-loader.mjs --experimental-loader ./tests/boot-loader.mjs tests/campus-neighbourhood.mjs --standalone。启动、驾驶、骑车、导览通过，后续校园检查第 36 行报 vocational lane overlaps building campus-retail-yiyuan-东侧通窗楼。下一轮请检查并解决职校艺苑东街约 x=-604、z=2540 附近旧巷道铺装与文具店东侧楼体重叠问题。两者分别见 dist/campus-neighbourhood-data.js 和 dist/yiyuan-stationery-row.js，本轮未动这两处数据。不要削弱测试。注意完整场景结果以添加保留区后为准。

## 15:14–15:17 职校艺苑东街后巷

- 查到旧巷道的 3 段铺装进入东侧通窗楼。dist/yiyuan-stationery-row.js 调整含引入段在内的 5 段约 25 米巷道，从北侧原有路面转到楼东，保留约 3.65 米横断面，止于凯凯碗托后侧，不穿过餐馆。dist/campus-neighbourhood.js 让路缘跟随转弯接缝，保持住宅入口相连。未改商铺、楼体、门洞或测试限制。
- tests/yiyuan-stationery-row.test.mjs 新增接缝连续、宽度与楼房和门前空地避让检查，2 项通过，另 13 项道路、地图与街景测试通过。npm run build 已重建平遥online.html。上轮失败的 tests/campus-neighbourhood.mjs --standalone 已通过，覆盖七校 1004 段巷道、89 条入口连接、1088 处设施及单文件启动和驾驶骑行。git diff --check 通过。
- 下轮继续顺城路，优先处理规则矩形路补与缺乏局部细节的排水沟。建议控制重复与额外绘制成本，保留骑行与行人路径。

## 15:24–15:27 顺城路路面磨损和雨水篦

- dist/shuncheng-life.js 将 143 处规则矩形路补换成带深色接缝、不规则缺口、沥青颗粒与局部裂纹的补块，分散在不同车道，避免每次都与排水口成对出现。214 处雨水篦补齐两端压条、区分旧铁和锈色，在其中 173 处沿沟底加零散积沙，跟随路面纵坡和横向落差。
- 复用 1 套网格和材质，分为 17 块实例网格，关闭路补投影。tests/shuncheng-life.test.mjs 逐顶点检查两侧落差与路缘边界，贴面距设计路面约 3.6–6.0 毫米。14 项道路、地图、街景测试和 npm run test:standalone 通过，已重建平遥online.html。无头 Chromium 查看光大时尚与益民街以北两段近景，截图见 data/street-review/顺城北路排水沟与路补.png。
- 后续可优先调整绿化带和电驴成组规律，检查顺城南路远近景。继续保留已完成的校园后巷修正与测试。

## 15:34–15:36 顺城路分层绿化与四季

- dist/shuncheng-life.js 更新 159 段绿化带，改用高低两种树池、分块压顶、错落矮灌木与局部树干支撑。全场景实际新增 101 棵分枝行道树，南段偏多，按树冠空间避让楼房等保留区，窄处只保留低矮绿植。行道树沿人行道外侧分布，沿用已有季节系统的春风、秋叶、冬季落叶后枝干。
- tests/shuncheng-life.test.mjs 的 4 项测试、npm run test:seasons、npm run test:standalone 全部通过。已重建平遥online.html。无保留区的测试场景共 156 个街边生活实例网格，保持在原有 170 上限内。无头 Chromium 复核夏季、秋季，截图见 data/street-review/双林大道以南夏景.png 和 艺苑街以南秋景.png。
- 实机看到顺城南路两侧人行道后仍有大片单色空地。下轮优先处理这一带（双林大道南约 60 米、艺苑街以南约 130 米），在不堵门、不占路、不覆盖已有建筑的前提下，加入不规则地表、行人踩出的斜径或零星草丛。可复用 /private/tmp/py-shuncheng-green.py 的相机位置复查。另留后续轮次处理电驴分布、电杆线缆、车道符号。

## 15:44–15:53 顺城南路空地、顺城路中间绿植与临街房屋

- 用户补充要求按图片和地图核对县城主街两侧，优先补缺失建筑和中央绿植。已更新自动任务，保持 17:03 截止。查阅[顺城路航拍图及道路资料](https://www.uctrl.cn/?p=8612)、[县城南北卫星图](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=112.16401847,37.16860654,112.17270284,37.20220338&bboxSR=4326&imageSR=3857&size=547,2645&format=jpg&f=image)及[双林大道以南局部影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=112.1653718794,37.177230327,112.1704471621,37.1840574919&bboxSR=4326&imageSR=3857&size=900,1520&format=jpg&f=image)。公开图仅用于复核，未打包进游戏。临时参考文件 /private/tmp/py-shuncheng-real.jpg、py-shuncheng-geo.jpg、py-shuncheng-south.jpg。局部图像素到游戏米约 x=-1430+像素横坐标×0.5，z=2220+像素纵坐标×0.5。大图约 x=-1550+横坐标×1.414，z=200+纵坐标×1.414。影像年份未知。
- dist/shuncheng-layout.js 依照影像中的南段长条屋顶追加候选，30 段中 20 段与现有模型重复，实际补建 10 段沿街低楼，接入小地图、建筑碰撞和导览。楼层及用途为近似，未编造店名。dist/shuncheng.js 根据两幅道路的实际间距沿中间加约 3542 米带石边的单双排低绿篱，在交叉口断开。此长度按模型估计，实景道路资料只确认两侧有绿化，中央绿篱按用户要求设计。北段修正两幅沥青相互重叠问题。
- dist/shuncheng-verges.js 在双林大道以南道路两侧无已知占位处加渐变草地、斜向土径与草丛，dist/model.js 接入保留地块，scripts/build_standalone.py 纳入单文件。首版实机艺苑街以南可见，双林大道附近土层过低，调整到 0.016 米，需再复查。tests/shuncheng-verges.test.mjs、tests/street-surfaces.test.mjs 与 tests/shuncheng-life.test.mjs 共 10 项通过。
- 下轮优先核查全城主街两旁长缺口，按实际加载建筑记录统计，继续补建筑。特别检查艺苑街以南和双林大道南侧已有建筑退距大、临街层缺失的问题。尽量复核同机位实机，/private/tmp/py-shuncheng-verge.py 可供复查。别把真实广场或操场填平；有证据的按屋顶描，未核实的作为游戏近似建筑分开标记。
- 15:53 完成 npm run test:standalone，单文件构建、启动、驾驶、骑行及全程导览通过。

## 15:54–16:03 街道两侧核查，双林大道西段和柳根街西段

- 新增 scripts/check-street-frontages.mjs，从游戏实际加载的建筑足迹检查 15 条县城道路。按两侧分开、约每 10 米取一截，单向成对车道只检查外侧。默认看路外 44 米内能否遇到楼房，列出约 80 米以上连续缺口的本地坐标，FRONTAGE_DEPTH=90 可核查退到绿地和停车场之后的建筑。统计包含路口和合法空地，只作为逐段看图的线索。运行方式在脚本首行。
- 参考[双林大道西段卫星图](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=112.161198869,37.182081207,112.179244319,37.187650737&bboxSR=4326&imageSR=3857&size=1600,620&format=jpg&f=image)与[柳根街西段卫星图](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=112.162665062,37.191333812,112.182966193,37.197621991&bboxSR=4326&imageSR=3857&size=1800,700&format=jpg&f=image)，含顺城路两个交叉口。柳根街北面长缺口主要是城墙、护城河与公园，南面有绿道、运动场和停车场。顺城南路东面 z=898–1190 为大块空地和绿地，双林大道口东南有街角公园，均保留。临时图 py-slwest.jpg、py-liugenwest.jpg，北向上，1 米/像素。
- dist/street-roof-rows.js 手描屋顶轴线，207 段候选，避开已有建筑、道路、校门、通道及公园等后实机保留双林大道 48 段、柳根街 32 段。dist/shuncheng-buildings.js、dist/model.js、scripts/build_standalone.py 将估算建筑纳入场景、地图及碰撞，门窗朝向对应道路，未添加虚构地名。双林大道样本长约 4.78 公里，44 米内遇楼的北侧比例从 27% 提到 32%，南侧 34% 到 43%。柳根街南侧只由 8% 到 9%，很多低层住宅在绿道以南较远处。
- 通过 tests/street-roof-rows.test.mjs 两项、模块完整启动与 npm run test:standalone 单文件启动、驾驶、骑行、导览，已重建平遥online.html。无头 Chromium 查看双林大道双向和顺城南路，当前场景临时图 /private/tmp/py-sld0.png 至 py-sld4.png。小地图能看到新增轮廓。双林大道目前路中及两侧黄土很显眼，建议下轮按影像，在双林大道主路之间补断续中央绿带、两边加行道树及步行带。/private/tmp/py-sld.py 可同机位验收。后续优先按图核对曙光街、康宁路、城南路、学府街与东关，继续用 streetRoofFrames 追加人工屋顶，真实开敞地改用绿化等。全城普查临时结果 /private/tmp/py-frontages-new.log。
- 16:03 二次核对。路外 90 米范围的双林大道北侧从 43% 到 53%，南侧从 45% 到 54%，柳根街南侧从 39% 到 41%。当前场景足迹快照 /private/tmp/py-street-roofs-2.json，后续可用 FRONTAGE_DEPTH=90 ROOF_SNAPSHOT=/private/tmp/py-street-roofs-2.json node scripts/check-street-frontages.mjs 快速对照。不能将这个比例当成实景还原率。
- 顺城南路艺苑街以南的渐变路肩已实机确认，截图 data/street-review/顺城南路沿街建筑与秋季绿带.png。双林大道南边的同类草地仍只见草尖，四个采样点都测得 0.016 米网格存在，需后续对包括实例网格在内的实际遮挡面做检查。不要盲目加高。前次截图 /private/tmp/py-sld0.png 可比较。

## 16:04–16:14 双林大道中央与两侧绿带、东段房屋

- 继续参照上一轮西段图及[双林大道东段卫星图](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=112.179244319,37.184776141,112.201801131,37.191603306&bboxSR=4326&imageSR=3857&size=1700,646&format=jpg&f=image)，后者为 /private/tmp/py-sleast.jpg，北向上，x=-200+u/0.85、z=1380+v/0.85。东段多数长空白为农田和林地。在 dist/street-roof-rows.js 依可见屋顶补入交叉口周边和田边已有的零散商业、住宅与厂房，实机双林大道从 48 增至 70 段，即新增 22 段，柳根街维持 32 段，均作估算。
- dist/shuanglin-boulevard.js 按两幅道路的实际线形变化，累计约 1967 米断续中央绿带，206 棵行道树，北侧约 1188 米、南侧约 1378 米外侧绿化和骑行铺装。骑行带与步道高差约 12.6 厘米。零星绿带留步行开口，紧靠辅路处不再叠铺人行道，绕开桥、路口、门前和建筑，农田段不新增外侧铺装。dist/model.js、dist/city.js、scripts/build_standalone.py 接入场景、远近树木切换与单文件。中央绿带具体宽度、灌木和树位是游戏设计。
- tests/shuanglin-boulevard.test.mjs 和 tests/street-roof-rows.test.mjs 四项及 npm run test:standalone 通过。首次无头 Chromium 发现负数种子让部分叶簇误用树干材质，已改正并复查双向街景。截图见 data/street-review/双林大道西段中央绿带.png、顺城路口以东双林大道.png。
- 顺城南路草地遮挡已解决。包含实例网格的射线只命中路肩与其下 14.6 厘米的县城底面，抬高视角或暂时隐藏地面后草地恢复。dist/moat-terrain.js 将南城区原来跨度 30 公里的底面局部改为 128 米网格，保持原标高、材质与单次绘制。重建后 tests/landscape.mjs 通过，离线包同机位复查路肩和渐变草地正常，见 data/street-review/双林大道以南路肩与店面.png。git diff --check 通过。
- 下轮优先看曙光街中东段、康宁路和城南路实景，参照 /private/tmp/py-frontages-new.log 的缺口，能认出建筑处补屋顶，成片田地和公园留空，田地若仍黄土可补作物和树列。留时间覆盖学府街和东关，最后回归并按 17:03 截止汇报。

## 16:15–16:25 曙光街、城南路和康宁路

- 对照[曙光街及康宁路卫星图](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=112.169093753,37.185315128,112.187139203,37.195286382&bboxSR=4326&imageSR=3857&size=1600,1110&format=jpg&f=image)、[城南路卫星图](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=112.178567614,37.175433705,112.188492612,37.185315128&bboxSR=4326&imageSR=3857&size=880,1100&format=jpg&f=image)，北向上每像素 1 米，原点分别为 (-1100,970)、(-260,2080)。实景康宁路东侧是大停车场，曙光街东段北侧、城南路艺苑街以南西侧为大片绿地或农田。沿这些地块只补图上能辨认的建筑。曙光街西段另一次请求超时，尚待核实。
- dist/street-roof-rows.js 加 273 段候选，遇影像与巷道错位时，只在原屋顶内缩短一端，不挪动道路。dist/shuncheng-buildings.js 对补绘楼房增加分色门头、雨檐、窗台和空调外机。各项均为近似。dist/shuanglin-boulevard.js 复用成对车道算法，沿曙光街中东段补中央与两侧绿带，dist/model.js 和 dist/city.js 接入。无头 Chromium 首轮复查发现原校园街道数据给两条单行车道内侧各铺了一条人行道，停车架也放在路中央；dist/campus-neighbourhood.js 清除中间重复铺装与设施，保留外侧既有步道。
- tests/shuanglin-boulevard.test.mjs、tests/street-roof-rows.test.mjs 共 6 项通过，覆盖车道、绿带、建筑与学校保护区、缩短后的轮廓及雷达。单文件整合检查发现一处原有校园街景预览点落在补绘房屋内，dist/model.js 已将预览点加入避让列表。截图见 data/street-review/城南路店面与小地图.png、曙光街东段绿化带与住宅.png。
- 16:25 重新构建平遥online.html，tests/campus-neighbourhood.mjs --standalone 含启动、驾驶、骑行、导览和七校街区回归通过。实机现在五条道路补绘共 216 段（城南路 73、曙光街 27、康宁路 11、双林大道 77、柳根街 28），相较上轮净增 114。曙光街中央绿带约 1188 米，外侧约 930 米，行道树 81 棵。实机 /private/tmp/py-sgnew0.png 可见曙光街部分行人仍在中央路口及树带附近行走，需要检查 NPC 取道。下轮优先核对学府街、东关街两侧和大片缺口，再安排城南路临街铺装及田边景观、行人路线。最后回归要在 17:03 前完成。

## 16:26–16:35 学府街、东关两街和行人路线

- 对照[学府东街、学府西街和下东关街影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=112.184883522,37.204359324,112.208568174,37.211186489&bboxSR=4326&imageSR=3857&size=1890,684&format=jpg&f=image)及[上东关街影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=112.184883522,37.198520302,112.194582951,37.203640676&bboxSR=4326&imageSR=3857&size=1247,827&format=jpg&f=image)。临时文件 /private/tmp/py-xuefu.jpg 的原点为 (300,-800)，每米 0.9 像素，/private/tmp/py-dongguan.jpg 原点为 (300,40)，每米 1.45 像素。学府西街和下东关街之间有宽阔河道，学府东街两侧有田地和学校操场，避免在这些空地上虚构住宅。dist/street-roof-rows.js 新增 360 段判读，避让已有模型、道路、护城河两岸和城门桥头等后，实际增加 200 段，其中上东关街 129、下东关街 25、学府西街 27、学府东街 19。九条街合计现有 416 段补绘建筑，另有先前顺城路的 10 段。
- 重新运行 scripts/check-street-frontages.mjs，见 /private/tmp/py-east-audit.log。以约每 10 米检查路外 44 米内有无楼房为标准，上东关街东西向路段的北侧从 0% 到 88%，南侧 28% 到 87%，下东关街北侧 0% 到 68%，南侧 38% 到 51%，两街都没有超过 80 米的连续空白。学府西街北侧从 13% 到 28%，南侧从 19% 到 59%，学府东街北侧从 37% 到 51%，南侧从 54% 到 58%。这组数字衡量建模疏密，不能解释为和实景的吻合程度。
- dist/pedestrians.js、dist/shuanglin-boulevard.js、dist/model.js 和 dist/city.js 使曙光街、双林大道行人沿实际绘制的外侧铺装和校园步道行进，保留出入口；其他成对车道只在外侧生成步行线。无头 Chromium 复核五个机位，见 data/street-review/上东关街与小地图.png、曙光街步行线路.png。tests/shuanglin-boulevard.test.mjs 和 tests/street-roof-rows.test.mjs 八项、npm run test:street-life（含更新平遥online.html、启动、校园、导览、骑行与驾驶）、git diff --check 通过。
- 16:35 已成功查看[曙光街西段影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=112.153867905,37.185315128,112.169657674,37.189806683&bboxSR=4326&imageSR=3857&size=1260,450&format=jpg&f=image)，/private/tmp/py-sgwestretry.jpg 的原点为 (-2450,1580)，每米 0.9 像素。下一轮可按图补楼并将曙光街绿带向西延伸到 x=-2400，重点留出路口 x=-2270、-1828、-1331。记得把 dist/shuanglin-boulevard.js 的 inShuguangMedian 高程方向范围和街区遮挡范围同步检查。上、下东关街实际房屋已很密，但无头实机 /private/tmp/py-east0.png 至 py-east2.png 可见铺装不足，适合补人行道、树池、停放的电驴和排水，避开护城河。/private/tmp/py-east.py 可同机位核查。后续 16:46 轮可做城南路沿街铺装和农田边缘等，16:56 轮预留完整回归，17:03 按时停止优化。

## 16:36–16:46 曙光街西段及东关、城南路沿街铺装

- dist/street-roof-rows.js 依上轮曙光街西段影像判读 93 段住宅与商铺，净增 43 段，曙光街共补绘 70 段。当前九条街补绘合计 459 段，另有顺城路 10 段。沿街审计见 /private/tmp/py-pave-audit.log，曙光街南北两侧 44 米内遇楼比例为 77%、52%。dist/shuanglin-boulevard.js 将曙光街中央绿带向西延伸到本地 x=-2400，现全段约 2254 米中央绿带，151 棵行道树，避开顺城南路等交叉口。
- 新增 dist/frontage-paving.js。上东关街、下东关街和城南路共约 2425 米步道，95 棵行道树，75 辆可骑电驴，12 个双桶垃圾箱，85 处雨水篦。路口降坡，门前混凝土铺装随可用宽度收窄，保留巷道和南部农田，未侵占城门与护城河。dist/model.js、dist/city.js、dist/pedestrians.js 和 scripts/build_standalone.py 接入，按实际铺装新增城南路行人路线。已重建平遥online.html。
- tests/frontage-paving.test.mjs、tests/shuanglin-boulevard.test.mjs、tests/street-roof-rows.test.mjs 共 11 项通过，校园街区单文件回归、模块启动与导览、git diff --check 通过。无头 Chromium 实机复查东关、曙光街西段和城南路，见 data/street-review/上东关街两侧街景.png、曙光街西段尊鼎嘉园.png。城南路东侧人行道已有人步行，后排仍有宽阔空地，西侧农田仍显单调，见 /private/tmp/py-pave3.png、py-pavecheck1.png。
- 下轮 16:46 重点补顺城南路店前大片黄土地或城南路西侧田垄、地表细节，亦可改善顺城路非机动车道标识和近景。最终 16:56 轮务必提前 npm test、npm run test:standalone 和 git diff --check，核对所有成果及截图，17:03 或后续首次触发时一次汇报并删除自动任务。

## 16:46–16:55 顺城路骑行标记、城南路田边

- dist/shuncheng-life.js 给顺城路南北两段双向骑行带补了 108 组浅色自行车与方向箭头，车轮漆面有小缺口，依坡度紧贴骑行带，避开交叉口、排水篦及主要补丁。无头 Chromium 核验南行、北行和稍高机位，截图见 data/street-review/顺城路骑行标记.png、顺城北路慢行道与盲道.png。实机顺城路街边生活组统计 418 辆电驴、159 段花池绿化、101 棵行道树、44 组双桶垃圾箱、89 根电杆、34 跨接线、214 处雨水篦、86 个井盖、143 块补丁、173 处沟边积沙，另有约 3542 米断续中央绿带。
- 对照前轮城南路卫星图和原有田地范围，dist/frontage-paving.js 在艺苑街以南、城南路西侧加了 13 块近似田垄及 5 段田边草地、车辙土道，留出进地通路。共两次三机位 WebGL 核验，第二次降低远景田垄明暗反差。截图见 data/street-review/城南路西侧田垄与土径.png。远景仍有细纹，部分建筑前空地和田边边缘仍显规整。未把田地替换成楼房。
- tests/shuncheng-life.test.mjs 和 tests/frontage-paving.test.mjs 新增方向、坡面、路口、保护地块与田垄检查。npm run build 已更新平遥online.html，街景专题 28 项测试与 git diff --check -- dist tests scripts 全过。游戏步行与驾驶使用同一张两档比例的街道小地图，两档都绘制建筑，另有室内学校导览图。没有独立的全县平面大地图。
- 下一轮 16:56 预留完整回归，跑 npm test、npm run test:standalone、git diff --check -- dist tests scripts，核对截图及汇报依据。17:03 后首次触发时按记录一次汇报并删除定时任务。需说明补绘是根据影像估算，仍有未核实的空段与实景开放地块，勿声称所有街道都无空白。

## 16:56–17:02 最终回归与建筑核对图

- 游戏入口 [平遥online.html](平遥online.html) 已重建。游戏内步行和驾驶小地图显示简化轮廓。另附独立的[街道建筑核对图](data/street-review/街道建筑核对图.html)，从游戏实际加载的建筑记录、古城院落及道路导出，打开默认定位上东关街。可选 15 条路、拖动、缩放、返回全览，勾选或取消“补绘 469 段”可对比差异。浅绿色和蓝色只显示已有的部分公园、田地及水域边界。补绘房屋的轮廓、层高及部分用途依据卫星图估计，不能当作测绘或现状建筑清单。
- scripts/build-street-review.mjs 与 scripts/street-review.template.html 生成独立核对图。实测载入 10344 段原有轮廓、469 段补绘轮廓、792 条道路记录。无头 Chromium 遍历 15 个选项、切换图层、平移缩放、全览和 390 像素窄屏，无页面错误。[原有平面图](data/street-review/上东关街原有平面图.png) · [补绘平面图](data/street-review/上东关街补绘平面图.png) · [街景](data/street-review/上东关街两侧街景.png) · [顺城路骑行标记](data/street-review/顺城路骑行标记.png)
- npm test 共 159 项，全部通过。npm run test:standalone 通过，含单文件启动、人物落地与碰撞、校园、换车、驾驶、导览、自行车与电动车上下车。git diff --check -- dist tests scripts 平遥online.html 通过。未在实体手机或低配显卡上测帧率。
- 17:01 复跑 scripts/check-street-frontages.mjs。下表按主方向列出两侧路外 44 米内有模型建筑的采样路长占比，保留路口、停车场和开放地在分母内。统计采用场景建筑记录，古城内部另绘的简化院落不计入。用于找大片空白，不能解释为实景吻合率。

|街道|补绘段数|北侧或西侧|南侧或东侧|
|---|---:|---:|---:|
|顺城北路|0|西 90%|东 83%|
|顺城南路|10|西 74%|东 56%|
|双林大道|77|北 41%|南 47%|
|曙光街|70|北 52%|南 77%|
|柳根街|28|北 34%|南 9%|
|康宁路|11|西 44%|东 28%|
|学府东街|19|北 51%|南 58%|
|学府西街|27|北 28%|南 59%|
|永安北路|0|西 75%|东 84%|
|上西关街|0|北 85%|南 92%|
|下西关街|0|北 97%|南 92%|
|南关大路|0|西 0%|东 0%|
|城南路|73|西 41%|东 49%|
|上东关街东西段|129（全街）|北 88%|南 87%|
|下东关街|25|北 68%|南 51%|

顺城北路、上西关街、下西关街、上东关街、下东关街在此次取样内没有连续 80 米以上的空段。顺城南路、双林大道、柳根街、康宁路和城南路等仍有长空段，南关大路在城门前约 276 米的取样范围两面均未遇楼。已查证的公园、河道、停车场和农地保留原用途，不能确定的缺口暂未补满。新增绿带均为场景设计，三条路中央绿带累计约 7.76 公里，交叉口间断。
