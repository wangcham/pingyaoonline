# 网上平遥

首页为 `/`。在线浏览使用 `/browse`，无需登录。多人联机使用 `/walk.html`，沿用原账号、注册、邀请与存档规则。部署本版本需要用发布包重新构建镜像。天气和时间分别访问 api.open-meteo.com 和 quan.suning.com 的 HTTPS 接口，仅发送固定地点或时间请求，不传玩家信息。网络不可用时会使用服务器时钟及最近的天气，天气过期后暂用晴天。

### 管理员申请

将独立的 `ADMIN_APPLY_CODE` 写入服务器的 `deploy/.env` 或 systemd 的 `/etc/pingyao.env`，重启服务或重建容器。公网请使用长随机口令，与普通邀请码分开保管。登录后从首页或角色页点击管理员申请，输入口令即可为当前账号开通只读联机统计。清空口令可关闭新申请，已授予的角色保留在 SQLite 的 administrators 表中。管理员无权访问本机运维页、邀请码或玩家存档。

本机体验可运行 `npm ci` 后设置 `LOCAL_ACCOUNTS=1`、`ADMIN_APPLY_CODE` 并运行 `npm start`，打开 http://127.0.0.1:4188/ 。局域网访客模式不申请管理员。发布包不含密钥。

## 联机服

这是可单独部署的 Node.js 服务。发布包带联机客户端、角色、车辆、预生成街区、服务端和测试。按单机单进程、一个街区设计，数据库使用本地 SQLite。请使用 64 位 Linux 和支持 node:sqlite 的 Node.js 22.14 或更高版本。开发机验证版本为 22.14.0。需要 npm、systemd 和 Caddy。发布包不带账号、二维码、旧单机版或 node_modules。

## 1.1.0-rc3 邀请测试

先在 deploy/.env 中设置 `INVITE_CODE`，取值为 4–32 位字母、数字、下划线或短横线。只放在服务器上。更改会让旧登录失效，已有存档不受影响。使用 systemd 时将同一项写入 /etc/pingyao.env，文件仅管理员可读。注册和登录均校验，已登录会话可以直接进入。

新玩家从登录页点「去注册」，在单独的注册页填写账号、昵称、密码、确认密码和邀请码。已有账号直接登录。验证成功后选择搭配，点「加入街区」进入游戏。

画质默认「均衡」。附近的校园、下西关街路面和绿化按需载入原模型，周边商铺使用原招牌。其他街景按区加载，远处用简化轮廓。也可在「加入街区」上方选「原版」，使用原版全城模型和材质，首次进入耗时更久、占用更多内存。购车只通过平遥中学东南门附近的界面操作。

公网账号必须自己填写 2–10 位汉字、字母或数字作为昵称，不能纯数字、重复或冒用系统身份。老玩家登录后补填。返回入口可以改名。昵称在服务器本地通过 sensitive-words-js 1.0.4 中文词库和补充规则筛查。支持部分繁体、全角与夹杂字符，覆盖涉政、仿冒、引流等风险，存在漏判和误判。登录名不用于街区展示。默认不调用第三方 API。

如果需要先人工复核，再在 deploy/.env 设置 `NICKNAME_REVIEW=manual` 并重新创建游戏容器。管理员在容器内执行 `node server/review.mjs list` 查看申请，用 `node server/review.mjs approve 玩家编号 完整昵称` 批准，或将 approve 换为 reject 拒绝、revoke 撤销已生效的昵称。处理后玩家刷新并重新进街生效。已有玩家改名待审期间保留原昵称。

## Docker 试运行

从解压后的联机发布包根目录执行。源码仓库可先运行 `npm run build:mobile` 和 `python3 scripts/package-online.py` 生成发布包。使用 Docker Compose v2，本机无需另装 Node、systemd 或 Caddy。

```sh
docker compose -f deploy/compose.yaml up -d --build --wait
docker compose -f deploy/compose.yaml ps
docker compose -f deploy/compose.yaml cp proxy:/data/caddy/pki/authorities/local/root.crt ./test-ca.crt
curl --cacert ./test-ca.crt -fsS https://localhost:18443/healthz
```

默认仅绑定本机 127.0.0.1，使用生产账号流程。Caddy 给 localhost 签发本地证书，浏览器可能提示未受信任。上面的 curl 仅对这次请求使用本地 CA。Node 和 Caddy 共享容器网络，4188 保持在容器回环接口。不要单独映射游戏端口。会话和存档保存在 players 命名卷，证书保存在 certificates 命名卷。用 `docker compose -f deploy/compose.yaml down` 停服，保留项目名和命名卷即可继续使用原存档。不要同时运行下方 systemd 方案。

使用 Docker Hub 的多架构镜像时执行 `docker compose -f deploy/compose.yaml up -d --no-build --pull always --wait`。默认标签为 wangcham/pingyao-online:1.1.0-rc3。同时需要 caddy:2-alpine 镜像。

在独立测试服务器使用自己的域名时，设定 `SITE=实际域名`、`HTTPS_PORT=443`、`BIND_IP=服务器监听地址`，SITE 不含协议、路径或默认端口。此配置只发布 HTTPS，Caddy 需要直接接收 443 端口的连接。测试和正式环境请用不同的 Compose 项目名（`-p`），防止复用测试数据。上线前在目标环境复测 HTTPS、两台设备互联、备份和恢复。

## systemd 公网部署

1. 选择域名，将 DNS 指向服务器。准备 80、443 端口，游戏进程只监听 127.0.0.1:4188。示例假设 Caddy 直接接收外部连接。
2. 将发布包解压到新的 /opt/pingyao 目录，确保服务用户能读取文件。目录本身和代码归部署管理员管理。在该目录执行下列命令。

```sh
npm ci --omit=dev --ignore-scripts
npm test
npm run test:live
```

3. 将 deploy/pingyao.service 和 deploy/Caddyfile 中的 play.example.org 换成同一个域名。PUBLIC_ORIGIN 使用 https 开头且末尾无斜杠。按服务器的 Node.js 安装位置更新 ExecStart，默认 /usr/bin/node。将站点块合并到 Caddy 配置中，保留原有站点。以下操作适用于 systemd 的 Caddy 服务。

```sh
sudo install -m 0644 deploy/pingyao.service /etc/systemd/system/pingyao.service
sudo systemctl daemon-reload
sudo systemctl enable --now pingyao
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
curl -fsS https://play.example.org/healthz
```

4. 健康检查应返回 ok。使用两台设备分别注册，确认能互相看见、驾驶、购买、重新登录。公网模式禁用 /admin、/status 和 /qr。Caddy 需透传 WebSocket 升级，并覆盖客户端来源地址、主机和协议头。不要将游戏端口直接对外开放。不要使用 --lan 启动公网服务。
5. 服务通过 systemd 的 StateDirectory 保存数据。查看日志用 `journalctl -u pingyao`。数据库文件为 /var/lib/pingyao/players.sqlite。用 SQLite 的在线备份命令定期备份到受限目录并验证恢复，例如以管理员身份执行下列命令。

```sh
umask 077
sqlite3 /var/lib/pingyao/players.sqlite ".backup '/root/pingyao-$(date +%F-%H%M%S).sqlite'"
```

更新前先备份，停服后替换程序并重新安装依赖，保留数据目录。恢复时先停服并保留原库及其 -wal、-shm 文件的副本，在干净的数据目录中恢复备份，沿用原库属主和权限，再启动服务。不要让多个进程共用同一街区。

## 游玩与验收

- 公网注册使用 3–24 位英文字母、数字或下划线，密码为 10–128 位。账号不区分大小写。登录有效期 30 天，同一账号同时只允许一处在线。尚未提供自助找回密码功能。
- 每人免费拥有电驴，步行时点「骑电驴」或按 R 自由驾驶。点「前往购车」或按 V 可直达平遥中学东南门，购买货运三轮（58 万金币）、轿车（88 万金币）或直升机（98 万金币），无需买下学校。购车后自动换乘，已购载具可以免费切换。服务器按账号保存车库和当前载具，载具参数见 dist/fleet.js。配送中需先完成或取消才能换车。
- 直升机按住空格上升，Q 下降，W / S 前飞或后退，A / D 转向，松开后悬停。C 切换驾驶舱与外景。手机用「＋ 上升」「－ 下降」「座舱」和摇杆。自由飞行时先在空地降落才能离机。联机版限制滑橇的世界高度为 30 米，建筑碰撞取自简化的街区数据。空中配送限时内飞到收货点上方即可签收，无需落地。
- 订单按玩家独立派发。即使收货点相同，也各自计时、签收、累计每日进度并结算。换单、取消、离线只影响自己。多人可共用道路和站点，重叠的车辆会临时隐藏。同一账号同时只保留一个连接，联机请使用不同账号。
- 点击「限时送货」或按 F，系统会从 16 个收货点中随机派单，可点「换一单」。接单后车辆在景林江米油糕店门口装货，服务器开始计时。用 W 加速，S 刹车或倒车，A / D 自由转向，手机用摇杆。小地图上方为北，箭头为车头，金点指示收货位置。点「同行」看全图。路线自选，限时内从任意方向进入收货点 9 米范围即自动结算。取消、超时、离线和切到后台不会发放未完成订单的报酬。
- 新玩家从 0 金币起步。基础运费按收货点确定，每单 1 万至 10.4 万金币。每天送达 4 个不同收货点额外获得 6 万金币，每天仅一次，按北京时间零点重置。运费和地点定义在 dist/street-games.js。
- 点击「资产」或按 J 查看商店和最近 10 笔流水。14 项资产价格 58 万至 98 万金币，平遥二中 68 万。学校、店铺和地标按账号独立持有，每项限购一次，每单加成 1,200 至 3,200 金币，可叠加。价格和加成定义在 server/store.mjs。旧存档的金币数量和已购资产保留。
- 属于单街区版本，设置了 64 名在线玩家的准入上限。已做 32 个本机连接的协议测试，实际容量取决于目标服务器、网络和设备。车辆使用街区建筑轮廓检查碰撞，不处理车辆之间的碰撞。正式开放前应在目标环境实测容量，并核对地图及素材的使用范围。
- 本地试用可用 npm start 后打开 http://127.0.0.1:4188/admin ，或在可信 Wi-Fi 下运行 npm run lan。此模式仅用于试用，未设置 INVITE_CODE 时每次启动随机生成六位邀请码，按浏览器 Cookie 保存身份。清除 Cookie 将失去本地访客存档入口。默认目录 .game-data/local.sqlite 与公网库隔离。
- 地图包含来自 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright) 的数据，项目内的建筑高度资料包括 [GlobalBuildingAtlas](https://doi.org/10.14459/2025mp1782307)（CC BY-NC 4.0）。Three.js 许可见 dist/vendor/THREE-LICENSE.txt。

## 取货店与馅料记录

取货点为平遥二中北门旁的景林江米油糕。[门头照片](https://aos-comment.amap.com/B0FFFY2Y9H/comment/f8384801a820e41803a7f011269549d8_2048_2048_80.jpg)和[内墙标签照片](https://aos-comment.amap.com/B0FFFY2Y9H/comment/aba3e9e555247554aaaabc6147fa0622_2048_2048_80.jpg)同属高德地点 B0FFFY2Y9H。墙上可辨认黄米枣泥豆沙馅、白糖芝麻花生馅、长山药馅，复合名称保留原样。[携程附近美食](https://gs.ctrip.com/html5/you/foods/poiAround/365/16219396-32539201-food.html)也列出了黄米枣泥豆沙。

[本店探店记录](https://www.toutiao.com/article/7446017027325608482/)另提到枣泥、豆沙、绿豆，并提及长山药。红豆馅来自源码项目 data/jinglin-detail-review.json 中的用户校对记录和 dist/jinglin-shop.js 的托盘标牌。游戏按来源展示这些名称，可能存在同馅不同叫法，不能据此判断当前在售种类或完整菜单。未把同一街道其他未署名店铺的口味纳入订单。
