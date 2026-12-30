# 网上平遥

首页为 `/`。在线浏览使用 `/browse`，无需登录。多人联机使用 `/walk.html`，沿用原账号、注册、邀请与存档规则。部署本版本需要用发布包重新构建镜像。天气和时间分别访问 api.open-meteo.com 和 quan.suning.com 的 HTTPS 接口，仅发送固定地点或时间请求，不传玩家信息。网络不可用时会使用服务器时钟及最近的天气，天气过期后暂用晴天。

### 管理员注册与撤权

将独立的 `ADMIN_APPLY_CODE` 写入服务器的 `deploy/.env` 或 systemd 的 `/etc/pingyao.env`，重启服务或重建容器。公网请使用长随机识别码，与普通邀请码分开保管。注册时填写正确的识别码即成为管理员，可注册多个管理员。普通注册留空，错误识别码会阻止注册。同一 IP 在 15 分钟内填错 5 次将暂时无法使用识别码。登录、改名和后台操作都无法授予权限。

管理员从首页或角色页进入「联机管理」或访问 `/admin/`（带尾斜杠）。本机运维页 `/admin`、`/status` 和 `/qr` 保持原有隔离。后台不提供密钥和存档。撤销其他管理员权限后，该账号下一次管理请求立即失效。不能对自己撤权或封禁，也不能直接封禁管理员。识别码可重复使用，撤权时如对方仍持有码，请同步更换或清空配置并重启，避免对方重新注册新账号。已有管理员身份随账号保留。

已有 PostgreSQL 版本 1–4 需在部署前按[存档说明](../server/SAVES.md)备份、停写，运行 `npm run db:migrate -- --upgrade-exploration` 升级至版本 5。首次建库和从 SQLite 导入直接生成版本 5。

实拍更新使用 sharp 重新编码图片和 fflate 打包资料。运行 `npm ci` 或重新构建镜像，保留对应平台的可选依赖。反向代理需允许 `/api/photos` 及子路径的 GET、POST 和最大 8 MiB 的请求体，禁止缓存照片和工单。实拍和游戏截图存入数据库，按私有资料保护数据库备份及下载的 ZIP，监测磁盘用量。玩家提交的文字与位置均需核实。

本机体验可运行 `npm ci` 后设置 `LOCAL_ACCOUNTS=1`、`ADMIN_APPLY_CODE` 并运行 `npm start`，打开 http://127.0.0.1:4188/ 。局域网访客模式不申请管理员。发布包不含密钥。

## 联机服

这是可单独部署的 Node.js 服务。发布包带联机客户端、角色、车辆、预生成街区、服务端和测试。按单机单进程、一个街区设计，公网服使用 PostgreSQL，本地预览可用 SQLite。请使用 64 位 Linux 和支持 node:sqlite 的 Node.js 22.14 或更高版本。开发机验证版本为 22.14.0。需要 npm、systemd 和 Caddy。发布包不带账号、二维码、旧单机版或 node_modules。

## 账号与邀请配置

先在 deploy/.env 中设置 `INVITE_CODE`，取值为 4–32 位字母、数字、下划线或短横线。只放在服务器上。更改会让旧登录失效，已有存档不受影响。使用 systemd 时将同一项写入 /etc/pingyao.env，文件仅管理员可读。注册和登录均校验，已登录会话可以直接进入。

新玩家从登录页点「去注册」，在单独的注册页填写账号、昵称、密码、确认密码和邀请码。已有账号直接登录。验证成功后选择搭配，点「加入街区」进入游戏。

画质默认「均衡」。附近的校园、下西关街路面和绿化按需载入原模型，周边商铺使用原招牌。其他街景按区加载，远处用简化轮廓。也可在「加入街区」上方选「原版」，使用原版全城模型和材质，首次进入耗时更久、占用更多内存。购车只通过平遥中学东南门附近的界面操作。

注册和改名共用 server/nicknames.mjs 的格式检查。昵称去掉首尾空白后须为 1–32 位，按 JavaScript 字符串长度计，不可包含半角尖括号、ASCII 控制字符或 DEL。保留原有字形，不按词库或姓名名单过滤。平遥仍要求昵称唯一。登录名不用于街区展示。

如果需要先人工复核，再在 deploy/.env 设置 `NICKNAME_REVIEW=manual` 并重新创建游戏容器。管理员在容器内执行 `node server/review.mjs list` 查看申请，用 `node server/review.mjs approve 玩家编号 完整昵称` 批准，或将 approve 换为 reject 拒绝、revoke 撤销已生效的昵称。处理后玩家刷新并重新进街生效。已有玩家改名待审期间保留原昵称。

## Docker Compose 部署

常驻三个容器。Caddy（`proxy`）只发布 HTTPS 端口，Node（`game`）与它共享网络并监听 127.0.0.1:4188。PostgreSQL 16（`db`）只在 Compose 网络内提供服务，数据写入 `pgdata` 命名卷。`migrate` 复用游戏镜像，仅在手动建库或迁移时运行。

在解压后的新版发布包根目录执行下列命令，使用 Docker Compose v2。源码仓库需已有完整的 `.mobile-cache`，缺少时先按项目说明准备街区缓存。使用同一项目名和配置文件执行每一步。测试环境请另用 `-p` 项目名和 HTTPS 端口。

### 1. 配置并构建

在 `deploy/.env` 中保留原有 `INVITE_CODE`、域名及其他设置，增加两个独立随机密码。下面的命令仅用于首次设置两个数据库密码，已配置时跳过。全新站点还需按上文设置邀请码。

```sh
umask 077
touch deploy/.env
chmod 600 deploy/.env
if ! grep -Eq '^(POSTGRES_PASSWORD|PGPASSWORD)=' deploy/.env; then
  printf '\nPOSTGRES_PASSWORD=%s\nPGPASSWORD=%s\n' "$(openssl rand -hex 32)" "$(openssl rand -hex 32)" >> deploy/.env
fi
docker compose -f deploy/compose.yaml config --quiet
docker compose -f deploy/compose.yaml build game
docker compose -f deploy/compose.yaml up -d --wait db
```

`POSTGRES_PASSWORD` 仅传给数据库容器。`PGPASSWORD` 供普通用户 `pingyao` 连接和迁移。数据库首次启动时执行 `init-db.sql` 创建该用户。已有数据卷不会重新执行初始化，修改配置文件也不会自动更改库内密码。妥善保管配置文件及其备份。

默认游戏镜像为 `wangcham/pingyao-online:1.1.0-rc4`。使用已发布镜像时，将构建步骤换成 `docker compose -f deploy/compose.yaml pull game`。旧版 1.1.0-rc3 镜像不能用于这套配置。多人联机采用账号模式，在线浏览可免登录。

仅有 Docker 时，可以在空目录中提取部署文件。以下命令不会启动游戏。随后按本节配置独立的 `deploy/.env` 并拉取镜像，按下一节选择建库或导入存档。注册管理员需同时填写普通邀请码和管理员识别码，登录后访问 `/admin/`。无需继续注册管理员时清空 `ADMIN_APPLY_CODE` 并重建游戏容器，已注册管理员保留权限。

```sh
docker pull wangcham/pingyao-online:1.1.0-rc4
container=$(docker create wangcham/pingyao-online:1.1.0-rc4)
docker cp "$container:/opt/pingyao/deploy" ./deploy
mkdir -p server
docker cp "$container:/opt/pingyao/server/SAVES.md" ./server/SAVES.md
docker rm "$container"
```

### 2. 首次建库或迁移，二选一

已有新版数据库时跳过整节。只有确认没有旧玩家数据的新站点才能执行空库初始化。

```sh
docker compose -f deploy/compose.yaml run --rm migrate --empty
```

从旧 SQLite 服升级时，先按 [存档迁移说明](../server/SAVES.md) 停写并备份，保留旧版 `players` 卷、原配置和镜像。旧 Compose 服可在**旧发布目录**用原项目名执行下列命令。它复制停服后的整个数据目录，保留可能存在的 WAL 文件，随后用本机 SQLite 生成独立备份。备份目录应位于仓库和发布目录之外。

```sh
umask 077
backup_dir=$(mktemp -d "$HOME/pingyao-backup.XXXXXXXX")
docker compose -f deploy/compose.yaml stop game &&
docker compose -f deploy/compose.yaml cp game:/var/lib/pingyao/. "$backup_dir/" &&
test -s "$backup_dir/players.sqlite" &&
sqlite3 "$backup_dir/players.sqlite" ".backup '$backup_dir/import.sqlite'" &&
sqlite3 "$backup_dir/import.sqlite" 'PRAGMA journal_mode=DELETE; PRAGMA integrity_check;'
```

确认输出为 `delete` 和 `ok`，再在同一个终端切换到**新版发布目录**，将备份以只读方式挂载。迁移程序在事务内核对每行数据。已存在 `pingyao` 模式时会拒绝再次导入。

```sh
docker compose -f deploy/compose.yaml run --rm --user "$(id -u):$(id -g)" \
  -v "$backup_dir/import.sqlite:/backup.sqlite:ro" migrate --from /backup.sqlite
docker compose -f deploy/compose.yaml exec -T db psql -U postgres -d pingyao \
  -c 'SELECT count(*) AS players, sum(coins) AS coins FROM pingyao.players;'
```

核对账号数量、余额和迁移输出。失败时保留旧库排查，切勿改用空库初始化。

### 3. 启动和日常运维

```sh
docker compose -f deploy/compose.yaml up -d --no-build --wait
docker compose -f deploy/compose.yaml ps
docker compose -f deploy/compose.yaml cp proxy:/data/caddy/pki/authorities/local/root.crt ./test-ca.crt
curl --cacert ./test-ca.crt -fsS https://localhost:18443/healthz
```

默认仅绑定本机 127.0.0.1，最后两条命令用本地 CA 验证测试站，正常应返回 `ok`。独立服务器可在配置中设置 `SITE=实际域名`、`HTTPS_PORT=443` 和 `BIND_IP=服务器监听地址`。域名不含协议、路径或默认端口，Caddy 需能直接接收 443 端口连接。公网使用实际 HTTPS 域名验证。上线前核对原账号和存档、双设备互联及备份恢复。

常规停服使用 `docker compose -f deploy/compose.yaml down`，不要加 `-v`。重新启动时保留原项目名、数据库卷、证书卷和配置。更新前备份到受限目录，在隔离库中验证恢复，随后构建或拉取新镜像并执行上面的启动命令。不要同时运行 systemd 方案。

```sh
umask 077
docker compose -f deploy/compose.yaml exec -T db pg_dump -U postgres -d pingyao -Fc > "$HOME/pingyao-$(date +%F-%H%M%S).dump"
```

## systemd 公网部署

1. 选择域名，将 DNS 指向服务器。准备 80、443 端口，游戏进程只监听 127.0.0.1:4188。示例假设 Caddy 直接接收外部连接。
2. 将发布包解压到新的 /opt/pingyao 目录，确保服务用户能读取文件。目录本身和代码归部署管理员管理。在该目录执行下列命令。

```sh
npm ci --omit=dev --ignore-scripts
npm test
npm run test:live
```

3. 在 /etc/pingyao.env 配置 PostgreSQL 连接和邀请码。先按 [存档迁移说明](../server/SAVES.md) 准备目标库，使用同一组连接参数运行迁移命令，确认模式已创建。将 deploy/pingyao.service 和 deploy/Caddyfile 中的 play.example.org 换成同一个域名。PUBLIC_ORIGIN 使用 https 开头且末尾无斜杠。按服务器的 Node.js 安装位置更新 ExecStart，默认 /usr/bin/node。将站点块合并到 Caddy 配置中，保留原有站点。以下操作适用于 systemd 的 Caddy 服务。

```sh
sudo install -m 0644 deploy/pingyao.service /etc/systemd/system/pingyao.service
sudo systemctl daemon-reload
sudo systemctl enable --now pingyao
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
curl -fsS https://play.example.org/healthz
```

4. 健康检查应返回 ok。使用两台设备分别注册，确认能互相看见、驾驶、购买、重新登录。公网模式禁用 /admin、/status 和 /qr。Caddy 需透传 WebSocket 升级，并覆盖客户端来源地址、主机和协议头。不要将游戏端口直接对外开放。不要使用 --lan 启动公网服务。
5. 查看日志用 `journalctl -u pingyao`。定期使用 PostgreSQL 的 `pg_dump` 备份并验证恢复。更新前备份，停服后替换程序并重新安装依赖，保留数据库和连接配置。不要让多个进程共用同一街区。

## 游玩与验收

- 公网注册使用 3–24 位英文字母、数字或下划线，密码为 10–128 位。账号不区分大小写。登录有效期 30 天，同一账号同时只允许一处在线。尚未提供自助找回密码功能。
- 每人免费拥有电驴。电脑右下角显示当前快捷键。走到停稳或慢行的街头汽车旁按 F 临时驾驶，再按 F 下车。靠近其他玩家停好的车按 F 申请搭乘。按 R 或点左上角「骑电驴」使用免费电驴。临时驾驶不会把车加入车库，公交车和静态布景车不支持驾驶。配送中须先完成或取消订单才能下车。点「前往购车」或按 V 到平遥中学东南门，选电驴（含货运三轮）、汽车、直升机或自行车。汽车有五款轿车、SUV、双排皮卡和双座跑车。选好车型和车色可以旋转预览，购买后自动换乘。已购车辆免费换色和切换，服务器按账号和车型保存配色。配送中需先完成或取消才能换车。价格和座位数见 `dist/fleet.js`。
- 直升机按住空格上升，Q 下降，W / S 前飞或后退，A / D 转向，松开后悬停。C 切换驾驶舱与外景。手机用「＋ 上升」「－ 下降」「座舱」和摇杆。自由飞行时先在空地降落才能离机。联机版限制滑橇的世界高度为 30 米，建筑碰撞取自简化的街区数据。空中配送限时内飞到收货点上方即可签收，无需落地。
- 订单按玩家独立派发。即使收货点相同，也各自计时、签收、累计每日进度并结算。换单、取消、离线只影响自己。多人可共用道路和站点，重叠的车辆会临时隐藏。同一账号同时只保留一个连接，联机请使用不同账号。
- 点击「限时送货」或按 T，系统会从 16 个收货点中随机派单，可点「换一单」。接单后车辆在景林江米油糕店门口装货，服务器开始计时。用 W 加速，S 刹车或倒车，A / D 自由转向，手机用摇杆。小地图上方为北，箭头为车头，金点指示收货位置。点「同行」看全图。路线自选，限时内从任意方向进入收货点 9 米范围即自动结算。取消、超时、离线和切到后台不会发放未完成订单的报酬。
- 新玩家从 0 金币起步。基础运费按收货点确定，每单 1 万至 10.4 万金币。每天送达 4 个不同收货点额外获得 6 万金币，每天仅一次，按北京时间零点重置。运费和地点定义在 dist/street-games.js。
- 点击「资产」或按 J 查看商店和最近 10 笔流水。14 项资产价格 58 万至 98 万金币，平遥二中 68 万。学校、店铺和地标按账号独立持有，每项限购一次，每单加成 1,200 至 3,200 金币，可叠加。价格和加成定义在 server/store.mjs。旧存档的金币数量和已购资产保留。
- 属于单街区版本，设置了 64 名在线玩家的准入上限。已做 32 个本机连接的协议测试，实际容量取决于目标服务器、网络和设备。车辆使用街区建筑轮廓检查碰撞，不处理车辆之间的碰撞。正式开放前应在目标环境实测容量，并核对地图及素材的使用范围。
- 本地试用可用 npm start 后打开 http://127.0.0.1:4188/admin ，或在可信 Wi-Fi 下运行 npm run lan。此模式仅用于试用，未设置 INVITE_CODE 时每次启动随机生成六位邀请码，按浏览器 Cookie 保存身份。清除 Cookie 将失去本地访客存档入口。默认目录 .game-data/local.sqlite 与公网库隔离。
- 地图包含来自 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright) 的数据，项目内的建筑高度资料包括 [GlobalBuildingAtlas](https://doi.org/10.14459/2025mp1782307)（CC BY-NC 4.0）。Three.js 许可见 dist/vendor/THREE-LICENSE.txt。

## 取货店与馅料记录

取货点为平遥二中北门旁的景林江米油糕。[门头照片](https://aos-comment.amap.com/B0FFFY2Y9H/comment/f8384801a820e41803a7f011269549d8_2048_2048_80.jpg)和[内墙标签照片](https://aos-comment.amap.com/B0FFFY2Y9H/comment/aba3e9e555247554aaaabc6147fa0622_2048_2048_80.jpg)同属高德地点 B0FFFY2Y9H。墙上可辨认黄米枣泥豆沙馅、白糖芝麻花生馅、长山药馅，复合名称保留原样。[携程附近美食](https://gs.ctrip.com/html5/you/foods/poiAround/365/16219396-32539201-food.html)也列出了黄米枣泥豆沙。

[本店探店记录](https://www.toutiao.com/article/7446017027325608482/)另提到枣泥、豆沙、绿豆，并提及长山药。红豆馅来自源码项目 data/jinglin-detail-review.json 中的用户校对记录和 dist/jinglin-shop.js 的托盘标牌。游戏按来源展示这些名称，可能存在同馅不同叫法，不能据此判断当前在售种类或完整菜单。未把同一街道其他未署名店铺的口味纳入订单。
