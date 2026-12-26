# V圈雷达 · 主播运营情报站

给虚拟主播公会运营做的移动端情报站。每天 3 分钟，扫完近 30 天切片、VTuber Top100（播放/点赞双榜）、二次元热点、全网热梗、翻唱雷达与翻拍潜力、直播工具/素材/常发UP主、24h/7天爆款、V圈急上升/急下降、社区热帖，并能用 B站 UID 查主播的公开直播数据、扫描 TA 最近公开视频/回放里发过的弹幕。支持黑暗/白天模式自由切换。

> 非官方工具，与哔哩哔哩、vtbs.moe、NGA、百度贴吧无隶属关系。数据仅用于公会内部选题参考。

![V圈雷达预览](screenshots/preview.png)

## 已实现的功能

- **切片雷达**：近 30 天发布、当前总播放 ≥ 1 万的虚拟主播切片；支持 24 小时 / 7 天 / 30 天、1 万+ / 5 万+ / 10 万+ / 20 万+、最热 / 最新筛选，以及按出镜主播、标题、标签搜索。
- **VTuber Top100**：切片页内切换「Top100」，只保留上传者匹配 vtbs 主播库的近 30 天视频。可在「按播放」「按点赞」之间切换：两种榜单都从完整候选池分别排序取前 100，不是把播放榜重新排一次。不限于切片，主播自己发的歌回、游戏、杂谈、回放也会进入；每条标注「主播账号」，并同时展示当前总播放与点赞数。
- **V圈风向**：
  - **急上升**：基于 vtbs.moe 的 24 小时粉丝净变化，列出净增加最多的 8 位主播；正数表示净增加，不等同于“24小时涨粉总量”。
  - **急下降**：同一份 vtbs 数据中列出净减少最多的 8 位主播；负数表示净减少，不等同于“24小时掉粉总量”。急上升和急下降都保留 vtbs 原站链接。
  - **爆款**：近 24 小时 / 近 7 天发布、当前总播放 ≥ 10 万的虚拟主播相关视频；可切 10w–50w / 50w+，并区分「主播账号发布」「相关视频」「V圈相关」。
  - **社区资讯**：聚合 NGA Vtuber综合讨论区、百度贴吧 V吧 / 虚拟主播吧 的热门帖标题、首帖摘要和链接，逐条写明来源、回复/浏览数和发帖时间。卡片有排名、加粗标题和「帖子在聊」摘要，不用点进原帖也能先判断热点。
  - **查主播**：输入 B站 UID（支持新的 16 位及最多 20 位数字），查询当前直播状态、本场人气/看过/点赞/大航海数、vtbs 档案，并对开播中的直播间做 5 秒公开弹幕抽样。同时自动扫描 TA 最近公开的直播回放/投稿视频弹幕，按 UID 哈希找出 TA 发过的弹幕；也可在上方可选输入一个 BVID，指定扫描某场视频。B站不公开全站历史弹幕，结果会明确标注覆盖范围。
- **热点与梗**：
  - V圈热点：从近 30 天切片和热梗视频中提取标签共现；
  - **二次元**：B站近 7 天 / 30 天高播放的二次元、动漫、新番相关视频，外加从 B站全站热搜中筛出的二次元话题，以及近 30 天视频标签算出的二次元标签雷达（热搜为空时也能看风向）；
  - B站热搜：获取全站热搜前 20 条，明确标注不等于 V圈；
  - 梗百科：分为「V圈黑话」与「网络热梗」。V圈黑话是 27 条运营常用词条，支持分类和搜索；网络热梗来自 B站近 30 天高播放的“网络热梗 / 热梗科普”视频，附全站热词，支持搜索。
- **翻唱雷达**（独立页面，不再混入翻拍）：
  - 全站热歌：近 30 天发布、当前播放 ≥ 5,000 的翻唱/歌回相关视频，按歌曲聚合成 36 首；页面底部提供近期翻唱实例视频。
  - V圈歌回：单独检索虚拟主播歌回/翻唱，当前播放 ≥ 2,000，聚合 24 首并单独展示更多 V圈实例。
  - 歌风统计：按「二次元/日语、欧美/英文、古风/国风、说唱、摇滚/乐队、民谣/治愈、电子/舞曲、流行」对歌曲做启发式分类，可点击筛选；当前快照没有歌曲命中的歌风不展示。这是运营参考分类，不是官方曲库标签。
- **翻拍潜力**（独立页面，底部导航单独入口）：
  - 近 7 天 / 30 天两档；来源为 B站搜索（真人小剧场、搞笑短剧、全网热梗、整活、剧情、猫meme、二次元、配音、模仿、反转、沙雕动画等）+ B站热门 + 抖音热榜热词；
  - 默认只显示「翻拍适配」：7天当前总播放 ≥ 30 万、30天 ≥ 100 万，时长 ≤ 90 秒，排除舞蹈/变装/卡点/翻跳/大动作，并命中真人小剧场、剧情、整活、全网梗、猫meme、动画等内容信号；允许真人小剧场，不再要求只用猫meme；
  - 页面会显示「翻拍适配」「≤90秒」「高传播」标签和适配理由；可切到「≤90秒」或「全部候选」查看更大范围。全部候选只放宽时长/传播度，仍先排除舞蹈和大动作。
- **直播工具箱**：B站检索近 3 个月（90 天）的直播工具与素材，分为工具（互动玩法、弹幕姬、点歌姬、直播软件）和素材（直播UI、直播背景、直播滤镜、直播素材）两栏；每个分类都保留头部内容，支持搜索与分类。两个小板块顶部都会列出「常发工具UP主 / 常发素材UP主」（近 3 个月命中条数统计），每条工具/素材注明 B站检索来源、发布时间和当前播放。
- **vtbs.moe 主播数据**：全站主播总数、24 小时急上升榜和急下降榜。
- **运营效率**：收藏切片、复制选题信息（标题 / 主播 / 播放 / 发布日 / 原链接）、一键跳转 B站。
- **PWA**：可添加到主屏幕、离线读取上次快照、底部导航、移动端单手操作；桌面端有独立侧栏品牌区。
- **Android APK**：已生成 WebView 壳（`dist/VRadar-android-1.0.0.apk`）。App 内不打包快照，内容从远程服务器实时读取；支持在 App 内修改服务器地址、断连时显示本地设置页、B站/vtbs/NGA/贴吧外链用系统浏览器打开。
- **外观模式**：黑暗模式 / 白天模式可在顶部栏右侧太阳/月亮按钮、或「我的 → 外观模式」中自由切换，选择会记在本地；白天模式对文字、卡片、弹层、导航和媒体角标都做了单独适配。
- **数据口径显式标注**：播放量是当前总播放；爆款是“窗口内发布 + 当前总播放”，不是窗口内新增播放；社区帖是论坛热帖索引，不代表已核实新闻。

当前快照（2026-12-26 15:15 生成）有：79 条切片、0 条 24 小时爆款、7 条 7 天爆款、8 位急上升 + 8 位急下降主播、15 条社区资讯、9,532 位 vtbs 主播、36 首全站热歌 + 24 首 V圈歌回（6 类歌风）、27 条梗百科、14 个热词、20 条 B站热搜、12 条网络热梗、二次元 7天 20 / 30天 20、直播工具 27 + 素材 26（常发UP主 8 + 8）、VTuber Top100 播放 100 + 点赞 100、翻拍 7天 60（翻拍适配 22）+ 30天 60（翻拍适配 32）。这些数字会随刷新变化。

## 界面预览

| Top100 · 按播放 | Top100 · 按点赞 | V圈风向 · 急上升 | V圈风向 · 急下降 |
| --- | --- | --- | --- |
| <img src="screenshots/clips-top100-views-390.png" width="220" alt="Top100 按播放" /> | <img src="screenshots/clips-top100-likes-390.png" width="220" alt="Top100 按点赞" /> | <img src="screenshots/wind-rising-390.png" width="220" alt="24小时粉丝急上升" /> | <img src="screenshots/wind-drops-390.png" width="220" alt="24小时粉丝急下降" /> |

| 翻唱雷达 · 歌风分类 | 翻唱雷达 · V圈歌回 | 翻拍潜力 · 高传播 ≤90秒 | 直播工具箱 · 常发UP主 |
| --- | --- | --- | --- |
| <img src="screenshots/covers-genres-390.png" width="220" alt="翻唱雷达歌风分类统计" /> | <img src="screenshots/covers-vtuber-390.png" width="220" alt="翻唱雷达 V圈歌回" /> | <img src="screenshots/remake-390.png" width="220" alt="翻拍潜力 高传播 90秒 真人小剧场" /> | <img src="screenshots/tools-authors-390.png" width="220" alt="直播工具箱常发UP主" /> |

| 直播素材 · 常发UP主 | 网络热梗 | 二次元热点 | 白天模式 · 首页 |
| --- | --- | --- | --- |
| <img src="screenshots/tools-assets-authors-390.png" width="220" alt="直播素材常发UP主" /> | <img src="screenshots/hot-netmemes-390.png" width="220" alt="网络热梗" /> | <img src="screenshots/hot-anime-390.png" width="220" alt="二次元热点" /> | <img src="screenshots/theme-light-home-390.png" width="220" alt="白天模式首页" /> |

| 桌面端 | 白天模式 · 翻唱 | 歌曲详情 | 小屏 320 |
| --- | --- | --- | --- |
| <img src="screenshots/home-desktop-1440.png" width="260" alt="桌面端" /> | <img src="screenshots/theme-light-covers-390.png" width="220" alt="白天模式翻唱雷达" /> | <img src="screenshots/covers-song-sheet-390.png" width="220" alt="歌曲详情与实例" /> | <img src="screenshots/home-320.png" width="220" alt="320px 小屏" /> |

### 查主播 · 历史弹幕检索

输入 UID 后，除了当前直播数据，还可以扫描 TA 最近公开的直播回放/投稿视频；也可以在查询区填写一个 BVID，只扫描指定视频。下面是 `UID 291774 + BVID BV1xx411c7mD` 的命中验证截图（用于确认 UID 哈希匹配链路可用，不代表该 UID 是虚拟主播）。

<img src="screenshots/uid-history-hit-390.png" width="260" alt="查主播历史弹幕检索命中示例" />

## 运行

需要 Node.js 20+，不需要安装任何 npm 依赖。

```powershell
cd C:\Users\G3360\Desktop\aaa\vradar
node server.mjs
```

启动后打开：

- 电脑：`http://127.0.0.1:5178`
- 手机：与电脑在同一个 Wi-Fi，打开终端打印的局域网地址。例如 `http://192.168.6.150:5178`

在手机上也可以先收藏成普通网页使用。

### 刷新数据

服务端启动时会加载 `data/snapshot.json`，之后每 30 分钟尝试自动刷新一次。手动刷新：

```powershell
node scripts/refresh.mjs
```

刷新会调用 Bilibili 搜索、B站热门、抖音热榜、vtbs.moe、NGA 和百度贴吧的公开数据，通常需要 12-15 分钟（新增歌风/歌回与翻拍查询会多跑一批 B站/抖音相关请求）。脚本已做请求间隔、重试和访客 Cookie 初始化；部分接口有限流，失败时服务端会继续使用旧快照。

可选环境变量：

```powershell
# 关闭后台自动刷新
$env:VRADAR_NO_AUTO_REFRESH = '1'
node server.mjs

# 换端口
$env:PORT = '5179'
node server.mjs
```

## GitHub Pages 静态版（免服务器）

GitHub Pages 只能托管静态文件，不能运行 Node 后端。静态版保留切片、Top100、风向、热点/梗、翻唱、翻拍、工具、社区资讯、vtbs 数据和 PWA 安装；**查主播 UID / 历史弹幕**需要后端，静态版会在界面中隐藏，Android APK 下载也会隐藏。适合先用 GitHub 免费地址公开预览，完整功能仍建议用下面的 Docker + Caddy 部署。

### 地址

当前公开地址（已部署）：

```text
https://misaka6-5.github.io/vradar/
```

如果换成其他仓库，地址通常是 `https://<你的 GitHub 用户名>.github.io/vradar/`；如果仓库名是 `<用户名>.github.io`，地址是根路径 `https://<用户名>.github.io/`。前端资源已改为相对路径，两种仓库名都可以。

### 启用步骤

1. 把本仓库推到 GitHub 的 `main` 分支；
2. 打开仓库 **Settings → Pages**，把 **Build and deployment → Source** 设为 **GitHub Actions**；
3. 在 **Settings → Secrets and variables → Actions → Variables** 新建 `VRADAR_CONTACT_EMAIL`，填公开联系邮箱（隐私页/条款页使用；不填时，GitHub Pages 静态版默认显示本仓库的 **GitHub Issues** 链接）；
4. 打开 **Actions → Deploy VRadar to GitHub Pages**，手动点一次 **Run workflow**（会先抓取新快照，再构建并发布；push 到 `main` 自动触发时只构建发布，不重新抓取）；
5. 状态变绿后打开 `https://<用户名>.github.io/<仓库名>/`。

### 更新方式

- `.github/workflows/pages.yml` 每 2 小时定时运行 `node scripts/refresh.mjs`，成功后重新构建并发布；
- 也可以在 Actions 里手动运行（手动运行会抓取新快照）；push 到 `main` 会触发构建发布，但跳过抓取、直接使用仓库里的 `data/snapshot.json`，以便快速上线；
- 如果当次抓取 B站/抖音失败，workflow 会继续用 `data/snapshot.json` 里上一次成功快照构建，避免整个站点停更；**不会把失败快照写成空数据**；
- 页面会显示快照生成时间，并在“我的 → 数据与口径”注明静态版不含 UID 查询。

### 本地构建验证

```powershell
node scripts/build-pages.mjs
# 生成 dist-pages/；可用任意静态服务器预览，例如：
npx serve dist-pages
```

- 构建脚本会把 `index.html`/`sw.js` 切到静态模式，并把快照复制到 `dist-pages/data/snapshot.json`；
- 联系邮箱通过 `VRADAR_CONTACT_EMAIL` 注入；未配置时静态版默认使用 `VRADAR_CONTACT_URL`（Actions 中自动指向本仓库 Issues），也可在本地这样验证：

```powershell
$env:VRADAR_CONTACT_EMAIL = 'you@example.com'
node scripts/build-pages.mjs
```

### 静态版的限制

- 没有 UID/BVID 查询、实时直播状态、实时弹幕抽样、历史弹幕检索；
- 没有 Android APK 下载（APK 里是同一个 WebView 页面，但它的默认服务器地址是内网地址；需要完整后端时再单独配置）；
- 快照是 GitHub Actions 定时生成的，不是实时；刷新间隔受 Actions 调度延迟影响；
- GitHub Pages 在国内部分网络下可能较慢或被阻断；面向大陆正式运营仍建议国内/香港 VPS + 域名 + ICP 备案；
- 公开仓库里的 `data/snapshot.json` 会被访问者看到，这是公开数据的快照，不要往里放私密信息。

## 公网部署（公开网站）

仓库已经补齐公开站点需要的部署与安全基础，包括按 IP 限流、UID 查询全局并发上限、安全响应头 / CSP、隐私政策页、使用条款页、Docker + Caddy 自动 HTTPS，以及 systemd 示例。真正对所有人开放还需要一个公网入口：**一台 VPS（或云主机）+ 一个域名**。本地电脑直连公网需要端口映射和公网 IP，不适合作为正式站点。

### 方式 A：Docker Compose + Caddy（推荐）

前提：一台 1 核 1G 起步的 VPS、一个域名，域名的 A/AAAA 记录指向 VPS，防火墙开放 80 和 443。

```bash
# 在服务器上
git clone <你的仓库地址> vradar
cd vradar
cp .env.example .env
# 编辑 .env：DOMAIN=你的域名、VRADAR_CONTACT_EMAIL=投诉/隐私联系邮箱
docker compose up -d --build
```

- Caddy 会自动申请 HTTPS 证书并把 HTTP 重定向到 HTTPS。
- 站点地址：`https://你的域名`。
- 查看日志：`docker compose logs -f vradar`。
- 数据持久化：`data/` 以 bind mount 挂进容器，快照刷新会写回 `./data/snapshot.json`；重建容器不会丢快照。
- APK 下载：浏览器打开 `https://你的域名/download/app.apk`。
- 公开时不要映射 5178；只暴露 Caddy 的 80/443。Node 服务只通过 Compose 内网访问。
- 服务器上的 `./data` 需要让容器内 `node` 用户可写；如果权限不对，执行 `sudo chown -R 1000:1000 ./data` 后重启。

### 方式 B：systemd + 独立 Caddy

不使用 Docker 时，把项目放到 `/opt/vradar`，用 Node 20 运行：

```bash
sudo useradd -r -s /usr/sbin/nologin vradar
sudo mkdir -p /opt/vradar
# 把项目文件复制到 /opt/vradar（至少 server.mjs、scripts、web、data、dist、package.json）
sudo chown -R vradar:vradar /opt/vradar
sudo cp deploy/vradar.service /etc/systemd/system/vradar.service
sudo cp .env.example /opt/vradar/.env
# 编辑 /opt/vradar/.env
sudo systemctl daemon-reload
sudo systemctl enable --now vradar
```

Caddy 使用 `deploy/Caddyfile.host`，把 `{$DOMAIN}` 设成你的域名，反代到 `127.0.0.1:5178`；Caddy 自己负责 80/443 和 HTTPS。也可以继续用 Nginx 反代，但必须把 `VRADAR_TRUST_PROXY=1` 并转发 `X-Forwarded-For` / `X-Forwarded-Proto`。

### 公开站点的安全参数

这些环境变量在 `.env.example` 里有注释：

| 变量 | 默认 | 作用 |
| --- | --- | --- |
| `VRADAR_TRUST_PROXY` | `0`（Dockerfile）/ `1`（docker-compose） | 在 Caddy/Nginx/隧道后读取真实客户端 IP；直接暴露 Node 时设为 `0` |
| `VRADAR_UID_RATE_LIMIT` | `6` | 每个 IP 每分钟最多查询 UID 次数 |
| `VRADAR_UID_MAX_INFLIGHT` | `3` | 同时进行的 UID 后台查询上限；避免把 B站接口打爆 |
| `VRADAR_API_RATE_LIMIT` | `120` | 每个 IP 每分钟快照接口请求上限 |
| `VRADAR_CONTACT_EMAIL` | 空 | 显示在 `/privacy`、`/terms` 的联系邮箱；正式公开前必须填写 |

- 所有 `/api/*` 响应都带 `Cache-Control: no-store`；UID 结果只在内存缓存约 2 分钟。
- 服务端已加 CSP、`X-Content-Type-Options`、`X-Frame-Options`、`Referrer-Policy`、`Permissions-Policy`；HTTPS 反代下加 HSTS。
- 公开站点的风险主要来自 UID 历史弹幕查询和 B站接口限流。默认参数适合小规模公开使用；流量变大时应进一步加队列、缓存或限制历史弹幕扫描，并遵守 B站接口条款。
- `/privacy` 和 `/terms` 当前已接入页脚；公开前请补上真实的 `VRADAR_CONTACT_EMAIL`。页面的联系邮箱为空时会显示“部署者尚未配置联系邮箱”，这是为了避免展示假联系方式。
- 面向中国大陆正式公开运营通常还需要 ICP 备案；上架国内应用商店还需要 APP 备案、隐私合规和软著/资质材料。纯 WebView 壳在国内商店也可能被审核要求补充原生功能。海外托管则需按运营主体所在地法律处理隐私、版权与内容合规。

### 只想先临时预览

还没买服务器时，可以先用隧道把本机 `5178` 暴露到公网：

```bash
# 任选其一；电脑需要保持开机
npx tunnelmole 5178
# 或
cloudflared tunnel --url http://localhost:5178
```

隧道地址是随机/临时地址，服务商可能限速或回收；不要在正式运营中依赖。启动 Node 时把 `VRADAR_TRUST_PROXY=1`，限流才能按真实客户端 IP 生效。Tunnelmole 会把客户端 IP 追加到 `X-Forwarded-For` 最后一段，本项目读取最后一段，避免客户端伪造第一段绕过限流。

### 公开后建议

1. 先确认 `https://域名/api/health` 正常、`https://域名/privacy` 能显示真实联系邮箱；
2. 用手机流量访问一次，用 Chrome DevTools 看是否有 CSP/图片加载错误；
3. 把 Android APK 的默认服务器地址改成公网域名，重新打一个 release 签名 APK；
4. 给正式域名配置监控和备份，不要把 `data/snapshot.json` 放到公开仓库里；
5. 如果要给主播公会多人使用，再加一层访问口令或账号，避免完全裸奔。

## 安装成手机 App（PWA）

- **Android Chrome**：打开站点后使用菜单里的「安装应用」或「添加到主屏幕」。
- **iPhone Safari**：分享 → 添加到主屏幕。
- **电脑浏览器**：地址栏右侧的安装图标，或直接用桌面 PWA。

注意：Service Worker 和安装入口只在 **HTTPS 或 localhost** 下可用。通过局域网 `http://192.168.x.x` 访问时，页面仍能正常浏览、收藏和刷新数据，但浏览器可能不显示「安装」入口；这种情况可以直接装下面的 Android APK。

离线时壳页和最近一次快照可打开；封面图、头像仍然从 B站 CDN 加载，断网时可能只剩文字和占位图。

## Android APK（已生成）

文件：`dist/VRadar-android-1.0.0.apk`

- 包名 `com.vradar.app`，版本 `1.0.0`，最低 Android 7.0（API 24），targetSdk 34。
- 这是 **WebView 壳 + 远程后端**，不是把 `snapshot.json` 打进安装包。启动后加载服务器上的 `web/`，所以切片、爆款、热点、翻唱、翻拍、工具、vtbs、UID 查询的刷新逻辑都与网页版一致；**网页端 UI 更新只需更新服务器，不用重装 APK**。只有壳本身（原生设置、外链策略、权限等）改动才需要重新打 APK。
- 默认服务器地址：`http://192.168.6.150:5178`。手机和电脑在同一个 Wi-Fi、电脑运行 `node server.mjs` 时可以直接用。电脑防火墙需要放行 Node 的 5178 端口；手机打不开时先在电脑浏览器打开 `http://127.0.0.1:5178` 和 `http://192.168.6.150:5178` 确认服务正常。
- 修改服务器地址：
  - 已连上时：**我的 → App 服务器 → 切换服务器地址**；
  - 连不上时：App 会自动打开本地设置页，输入新地址后重试；
  - 默认地址也写在 `android/src/com/vradar/app/MainActivity.java` 的 `DEFAULT_URL`。
- 装到手机：
  1. 手机与电脑同一 Wi-Fi，打开 `http://192.168.6.150:5178/download/app.apk` 下载 APK（或把 `dist/VRadar-android-1.0.0.apk` 传到手机）；
  2. Android 设置里允许“安装未知应用”；
  3. 安装后打开，首次加载会连当前服务器。
- 如果离开同一 Wi-Fi：需要把 Node 服务部署到公网 / VPS / 反向代理 / Cloudflare Tunnel，给手机一个 `https://` 地址，然后在 App 内改地址。当前 APK 不能只靠手机流量访问你家电脑的局域网地址。
- 外链行为：B站、vtbs、NGA、贴吧、登录/直播间等会交给系统浏览器打开，返回键先退 WebView 历史。
- 签名：`android/vradar-debug.keystore`，是**自用/内测签名**，不要直接上架；正式分发请换 release keystore。APK 已验证 v2/v3 签名。
- 构建环境：JDK 17、Android build-tools 35、platform android-35。当前机器已下载到仓库上层的 `.android-tools/`，重新构建：

```powershell
cd C:\Users\G3360\Desktop\aaa\vradar\android
powershell -NoProfile -ExecutionPolicy Bypass -File .\build.ps1
```

- 该构建环境没有连接真机/模拟器，当前 APK 已完成资源编译、Java 编译、dex、打包、zipalign、签名和 `aapt2 badging` / `apksigner verify` 校验；壳内设置入口、安装卡片隐藏、外链拦截脚本和本地 `setup.html` 都在浏览器里用模拟 `VRadarShell` 验证过。真机首次安装如遇厂商 WebView/网络权限问题，需要在设置里允许该 App 使用网络。

### 封装成 App 后，内容时效性怎么保证？

封装成 APK / IPA 只改变“外壳”，内容时效性取决于数据放在哪里。这次生成的 Android APK 采用下面的第一种“壳 + 远程数据”：

- **壳 + 远程数据（推荐）**：App 内是 WebView / Capacitor 壳，启动后照常请求现有 `/api/snapshot`、`/api/uid`。内容刷新逻辑、30 分钟快照、UID 按需查询都和浏览器版一样；更新内容**不需要重新发版**。但需要一台能跑 Node 服务的机器（电脑、VPS、NAS 或 Cloudflare Tunnel 后面的内网机器）。
- **把快照打包进 App**：第一次安装能用，但数据会停在打包那一天；除非重新发版或 App 自己连网拉新数据。这种方式不适合“每天看新的 30 天切片/热点”。
- **PWA / Service Worker**：当前 PWA 会缓存壳和最近快照；联网时取新快照，断网时回退到上次缓存。UI 会显示快照生成时间，方便判断是否“稍旧”。

### 不上传服务器，内容还能更新吗？

可以，但要把“服务器”换成“静态数据发布 + 定时生成”：

1. 用 GitHub Actions / 云函数 / 本机计划任务，定时运行 `node scripts/refresh.mjs`；
2. 把生成的 `data/snapshot.json` 发布到 GitHub Pages、Cloudflare Pages/R2、对象存储或任意 CDN；
3. App 启动或下拉刷新时取这个 JSON，并比较版本/生成时间；内容就更新了，**不需要重新提交 App Store / 应用商店**。

代价是仍然需要一个“定时生成器”和“静态文件托管”，只是省掉了自己买服务器、维护常驻 Node 进程。完全不让 App 连任何外部数据、只在手机端现抓 B站/NGA/贴吧并不可靠：B站搜索需要 WBI 签名、Cookie、风控，NGA/贴吧有跨域和反爬，30 多组查询也会让手机耗电和失败率变高。因此“不在自己的服务器上存数据”可以做，“完全没有数据生成/托管环节”不建议。

## 数据来源与口径

### 1. 切片

- 来源：Bilibili 公开搜索接口 `api.bilibili.com/x/web-interface/search/type`，搜索 `虚拟主播 切片`、`虚拟主播 歌切`、`虚拟UP主 切片`、`VUP 切片` 等关键词。
- 筛选：近 30 天发布；标题 / 标签 / 内容描述命中切片关键词；识别虚拟主播线索；当前总播放 ≥ 10,000；按 `bvid` 去重。
- **重要口径**：B站公开接口只给「当前总播放量」，拿不到「近 30 天新增播放量」。所以本应用的「30天破万」准确含义是「近30天发布、当前总播放 ≥ 1万」，不等同于「近30天新增播放破万」。应用内已经把这句口径放在切片页、详情页和「我的」页面。
- 出镜主播通过 vtbs 名单做名称匹配；匹配不到时仍会保留切片，但不标主播。

### 2. 爆款

- 来源：Bilibili 公开搜索接口，按 24 小时 / 7 天发布时间窗口检索 `虚拟主播`、`虚拟UP主`、`VTuber` 等关键词。
- 条件：视频在窗口内发布，当前总播放 ≥ 100,000；24 小时和 7 天分别计算；按当前总播放降序。
- **重要口径**：同样拿不到“窗口内新增播放”，所以榜单是“近 24 小时 / 7 天发布、当前总播放 ≥ 10 万”，不是“24 小时 / 7 天涨了 10 万”。当前总播放可能包含发布后更早的观看，搜索接口也可能有缓存。
- 榜单包含主播账号发布、切片和二创，用「主播账号发布 / 相关视频 / V圈相关」标签区分；不把它伪装成“全部由主播本人发布”。

### 3. vtbs.moe

- 使用 `https://api.vtbs.moe/v1/info` 的主播公开统计：昵称、头像、粉丝数、24 小时粉丝变化、直播间、签名等。
- 急上升 / 急下降均取公开的 24 小时粉丝净变化 `rise`；负数才是净下降。
- 外链保留 `https://vtbs.moe/rise`（急上升）、`https://vtbs.moe/drop`（急下降）和 `https://vtbs.moe/dd`（DD 风云榜）。
- 本项目**不读取或展示**舰长、粉丝归属、消费等用户级数据，只使用主播公开统计，尽量避免碰隐私数据。

### 4. 社区资讯

- 来源：NGA Vtuber综合讨论区（fid `-60204499`）和百度贴吧 `V吧` / `虚拟主播吧` 的热门帖。
- 展示：排名、加粗帖子标题、原帖链接、来源板块、首帖摘要、回复/浏览数和发帖时间。NGA 摘要通过帖子 HTML 的第一楼正文提取（GBK 解码）；贴吧摘要来自列表接口的 `abstract` / `first_post_content`。首帖只有图片或没有可提取文字时，卡片会显示“暂无文字摘要，点开原帖查看”。
- 这些是**论坛热帖索引**，不是已核实新闻；标题和观点均归原帖作者，本工具不证实内容。摘要只做首帖文本清理和截断（最多约 160 字），可能因原帖编辑或接口变化取不到。
- 自动过滤明显无关的招募、水楼、求资源、隐私曝光、辱骂、爆料类标题，但过滤不可能 100% 准确；看到不合适的内容，请以原帖为准。

### 5. 热点、梗、二次元与翻唱

- V圈热词：统计近 30 天切片和热梗视频的标签共现，去掉过于泛化的标签后排序。
- B站热搜：来自 B站公开热搜接口，最多取 20 条，属于全站话题，不全是 V圈。
- 热梗现场：近 30 天高播放的梗相关视频，用于运营看切片选题。
- 网络热梗：B站近 30 天搜索 `网络热梗`、`最新热梗`、`热梗 盘点`、`梗 科普` 的高播放结果，要求当前总播放 ≥ 2 万并命中热梗/梗科普词；取前 12 条。它是“内容雷达”，不是全网完整梗词典。
- 梗百科：**编辑整理**的 27 条 V圈社区通用词条，不是实时榜单，也不是官方定义。
- 二次元：B站近 7 天 / 30 天搜索 `二次元 热点`、`动漫 新番`，取当前总播放 ≥ 3 万的视频，过滤直播回放/录播；再附上 B站全站热搜中筛出的二次元话题（可能为空），并用近 30 天视频标签统计出“二次元标签雷达”，热搜为空时仍能判断风向。
- 翻唱：从视频标题的《》/「」/『』/【】、引号和标签中解析歌曲名，按歌名聚合；同一首可能混有翻唱、歌回和整活二创。已过滤填词二创、游戏梗、合集/歌单、演唱会切片等明显不是单曲的内容，以及 `你大爷还是你大爷` 这类纯梗标题。原唱信息拿不准时不编造，显示「原唱信息待补充」。全站检索 11 组歌风/翻唱词、V圈检索 4 组歌回词；全站门槛当前播放 ≥ 5,000，V圈门槛 ≥ 2,000。歌风由标题、标签和检索词打分归类，只作选题分布参考。

### 5.1 VTuber Top100

- 来源：B站公开搜索 `虚拟主播`、`虚拟UP主`、`VTuber`，每个关键词取 2 页（共约 300 条候选），窗口为近 30 天。
- 条件：只保留上传者匹配 vtbs 主播库的视频（`streamer.isOfficial`），当前总播放 ≥ 1 万。
- 两种排序：`topVtuber` 按当前总播放降序取前 100；`topVtuberByLikes` 从同一批完整候选池按当前点赞降序取前 100，两张榜各取各的 100 条，不是对播放榜重新排序。
- 不限于切片：主播本人发布的歌回、游戏、杂谈、回放也可以进入；数据里的 `matchLabel` 为「主播账号发布」。
- **口径**：仍然是“近 30 天发布 + 当前总播放排序”，不是“近 30 天新增播放”。

### 5.2 翻拍潜力

- 来源：B站公开搜索 `真人 小剧场`、`搞笑 短剧`、`全网 热梗`、`整活 短视频`、`爆火 短视频`、`剧情 短视频`、`搞笑 短视频`、`猫meme`、`二次元 整活`、`动画 短剧`、`配音 搞笑`、`剧情 反转`、`模仿 挑战`、`沙雕 动画`、`虚拟主播 整活`；另加 B站全站热门 2 页，以及抖音热榜中筛出的娱乐/玩梗类热词（每个热词再检索 `热词 + 小剧场`）。分别跑近 7 天（当前播放 ≥ 3 万）和近 30 天（当前播放 ≥ 5 万）。
- 硬过滤：去掉直播回放、录播、新闻、电影/电视剧、广告、赛事、游戏实况/速通/剪辑、电竞、评测、开箱，以及颜值/身材/穿搭/街拍、翻跳/韩舞/街舞/变装/卡点/转场/手势舞/宅舞/大动作/运动/跑酷/武术/体操/健身操等不适合的内容；作者名命中“燃剪 / 混剪 / R6 / 游戏”等也排除；时长超过 600 秒的排除。真人出镜不再一概排除。
- 默认「翻拍适配」的硬条件：7天当前总播放 ≥ 30 万、30天 ≥ 100 万；时长 ≤ 90 秒；无舞蹈/大动作；且命中真人小剧场、剧情、整活、全网梗、猫meme、二次元、动画、配音、模仿等信号。这样默认列表不会全是猫meme，也不会把长视频、舞蹈或低传播内容混进来。
- 分类：真人小剧场、整活、剧情、全网梗、翻拍/模仿、音乐等；`≤90秒` 只看时长和低动作，`全部候选` 保留更长或传播较低的内容供参考。以上都是运营筛选，不是平台官方推荐。
- 页面已从「翻唱」中独立出来，底部导航单独有「翻拍」入口。

### 5.3 直播工具与素材

- 来源：B站公开搜索 `弹幕姬 教程`、`直播 点歌 插件`、`OBS 弹幕 插件`、`直播互动 插件`、`直播抽奖 插件`、`VTube Studio 教程`、`直播UI 模板`、`虚拟主播 直播背景`、`直播滤镜 教程`、`直播 素材包`、`VUP 素材`、`直播 贴图 素材`、`直播浮窗 模板`，窗口为近 3 个月（90 天）。
- 过滤：每个查询有独立的正则接受/拒绝条件，要求标题/标签命中“工具/素材”语境，排除新闻、直播回放、外挂脚本、切片和无关游戏内容；当前总播放 ≥ 100。每个分类保留头部内容，避免背景素材把点歌姬等小众类别挤掉。
- 分类：工具（互动玩法 / 弹幕姬 / 点歌姬 / 直播软件）和素材（直播UI / 直播背景 / 直播滤镜 / 直播素材）。
- 常发UP主：对近 90 天命中的工具/素材视频按作者聚合，优先展示命中 ≥ 2 条的作者（不足时回退到头部作者），最多 8 位，字段包含昵称、头像、命中条数、总播放、常见分类和主页链接；工具/素材两个小板块分别统计。
- 每条都链接回 B站原视频；第三方插件、下载链接和授权请自行确认安全，本工具不提供文件下载。

### 6. 查主播（UID）

- 输入 B站 UID（支持最多 20 位数字，兼容新的 16 位 UID）后，按需请求：
  - B站用户公开资料：昵称、头像、签名、等级、粉丝、投稿数、获赞数；
  - B站直播间公开信息：房间号、是否开播、标题、分区、开播时间、人气/在线、本场看过、本场点赞、大航海数、封面；
  - vtbs.moe 主播档案：24 小时粉丝变化、粉丝、录播数、大航海数；
  - 开播中的直播间：建立短时公开弹幕连接，抽样 5 秒内的公开弹幕；如果被查的 UID 在这 5 秒里发言，会标成「TA」。
  - **历史弹幕检索**：自动取 TA 最近的公开直播回放（优先）/投稿视频，最多扫描 3 个视频的弹幕 XML；视频弹幕中的发送者 UID 是十进制 UID 的 CRC32（8 位 hex），本工具用目标 UID 的哈希匹配。也可在 UID 查询区上方输入一个 BVID，只扫描指定视频。
- 历史弹幕结果只保留命中目标 UID 的 `时间 / 文本 / 视频标题 / BVID`；不会展示其他观众 UID。自动扫描最多 3 个视频，B站会限流，失败时会明确提示重试；**B站不提供按 UID 查询全站历史弹幕的公开接口**，所以这不是全站历史，也不代表 TA 只发过这些。
- 结果服务端最多缓存约 2 分钟；B站本身也可能缓存，因此不是逐秒实时。查询通常需要几秒到十几秒（实时抽样 5 秒 + 历史扫描），离开页面或查询失败会显示对应状态。
- 不存在的 UID 会返回“没有找到这个 UID”；BVID 格式不对会返回“BVID 格式不正确”。

### 7. Laplace / Danmakus

- 需求里提到的 `https://laplace.live/stats/{uid}` 当前在页面里显示“载入错误”，其统计接口 `ukamnads.icu/api/v2/channel` 返回 HTTP 410；`danmakus.com` 域名也无法正常访问。
- 因此本应用**没有伪造**累计弹幕、直播时长或历史直播数据，而是在 UID 查询结果里保留 Laplace / Danmakus 入口，并明确标注“当前不可用”；当前可用的替代方案是 B站公开直播接口 + 5 秒弹幕抽样 + 公开视频弹幕的 UID 哈希检索。
- 公开视频弹幕检索也无法覆盖“全站所有场次”：只能扫到 TA 自己空间里最近公开的直播回放/投稿（自动最多 3 个，或手动指定一个 BVID）。如果以后 Laplace / Danmakus 恢复，或你有稳定的官方接口，可以在 `scripts/uid.mjs` 里新增历史数据读取函数，替换 `laplace` / `links` 相关字段，再把历史字段接到前端。

### 8. 数据更新与时效

- 快照：服务端每 30 分钟尝试自动刷新一次；快照超过 1 小时会在首页提示“稍旧”。Top100（播放/点赞）、二次元、网络热梗、翻唱歌风、翻拍、直播工具/素材/常发UP主、急上升/急下降都在同一份快照里更新。
- 校验：服务端每 5 分钟检查一次快照是否需要刷新。
- 一次全量刷新约 12-15 分钟，期间旧快照仍可访问；刷新失败不会覆盖旧快照。
- UID 查询：按需请求，结果最多缓存约 2 分钟；不参与 30 分钟快照；历史弹幕扫描最多 3 个公开视频，受 B站限流影响。
- 失败不覆盖旧快照；页面会退到浏览器本地缓存。页面会显示快照生成时间、各板块时间窗口和视频发布时间，方便判断时效。
- 数据快照在 `data/snapshot.json`，可以直接看原始字段核对。
- **结论**：这是“准实时”情报站，不是逐秒实时系统。切片/爆款/急上升/急下降/社区资讯/二次元/热梗/翻唱歌风/翻拍/工具素材取决于快照刷新周期；UID 直播数据按需拉取，但受 B站接口缓存和 2 分钟服务端缓存影响。播放量都是“当前总播放”，不是“窗口新增播放”。

## 项目结构

```text
vradar/
├─ server.mjs                  Node 服务：静态资源、/api/snapshot、/api/uid、后台刷新、限流与安全头
├─ package.json                脚本与 Node 版本要求
├─ Dockerfile                  公开部署镜像
├─ docker-compose.yml          Node + Caddy 自动 HTTPS
├─ .env.example                公网部署环境变量模板
├─ deploy/
│  ├─ Caddyfile                Docker 内 Caddy 反代配置
│  ├─ Caddyfile.host           裸机 Caddy 反代配置
│  └─ vradar.service           systemd 示例
├─ data/
│  ├─ memes.json               27 条梗百科人工词库
│  └─ snapshot.json            最新快照（自动生成）
├─ scripts/
│  ├─ refresh.mjs              Bilibili + vtbs + NGA + 贴吧采集、聚合、写快照
│  ├─ uid.mjs                  B站直播/用户公开接口、vtbs 匹配、5 秒弹幕抽样、公开视频弹幕历史检索
│  └─ generate_icons.py        PWA 图标生成
├─ web/
│  ├─ index.html               应用外壳
│  ├─ styles.css               移动优先 + 桌面侧栏样式
│  ├─ app.js                   路由、筛选、弹层、收藏、搜索、UID 查询、PWA
│  ├─ ui.js                    图标、图片、格式化等小工具
│  ├─ sw.js                    Service Worker（壳 + 快照离线回退）
│  ├─ manifest.webmanifest     PWA manifest
│  ├─ privacy.html             隐私政策
│  ├─ terms.html               使用条款与免责声明
│  ├─ robots.txt               爬虫规则
│  ├─ icons/                   PWA / Apple Touch 图标
│  └─ favicon.svg
├─ android/                    Android WebView 壳源码
│  ├─ AndroidManifest.xml
│  ├─ src/com/vradar/app/MainActivity.java
│  ├─ res/                    图标、字符串、网络安全配置
│  ├─ assets/setup.html       断连时的本地服务器设置页
│  ├─ build.ps1               无 Android Studio 的 APK 构建脚本
│  └─ vradar-debug.keystore   自用签名
├─ dist/
│  └─ VRadar-android-1.0.0.apk  已签名 Android APK
├─ screenshots/                手机端 / 桌面截图与 README 预览
└─ README.md
```

## 检查与开发

```powershell
npm run check     # 如果本机 npm 可用
```

当前这台机器上的 PowerShell 执行策略可能拦住 `npm`，可以直接逐文件检查：

```powershell
node --check server.mjs
node --check scripts/refresh.mjs
node --check scripts/uid.mjs
node --check web/app.js
node --check web/ui.js
node --check web/sw.js
```

重新生成图标：

```powershell
python scripts/generate_icons.py
```

重新构建 Android APK（当前机器已下载好 `.android-tools`）：

```powershell
cd C:\Users\G3360\Desktop\aaa\vradar\android
powershell -NoProfile -ExecutionPolicy Bypass -File .\build.ps1
```

## 后续可选

- **iOS / IPA**：目前只打了 Android APK；iPhone 可以先用 PWA「添加到主屏幕」。做 IPA 需要 Mac / Xcode，并建议用远程 HTTPS 数据地址。
- **正式公网上线**：代码、Docker/Caddy 配置、HTTPS 反代、限流、隐私/条款页都已就绪；下一步需要准备域名/VPS、填写 `VRADAR_CONTACT_EMAIL`，再按上面的“公网部署”跑起来。中国大陆正式运营还需要 ICP/APP 备案等合规流程。
- **登录与团队协作**：如果以后要给多个运营共用收藏、选题池，需要再加一层账号或简单口令。
- **Laplace / Danmakus 恢复接入**：当前接口 410 / 域名不可用；恢复后再补历史累计弹幕、直播时长和场次曲线。
- **更多数据源**：可以把 B站直播分区、乐评 / 歌单、主播日程等接入 `scripts/refresh.mjs`，数据结构保持快照格式即可。

## 声明

B站视频封面、头像等素材版权归原作者和 B站所有，本项目只通过公开接口做展示与聚合。社区资讯只索引公开帖子标题和链接，不代表本工具证实其内容。请遵守平台规则，不要抓取或传播不必要的用户隐私信息。
