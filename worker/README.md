# Jellykit Resolver Worker 配置教程

这个目录是「主流热门平台解析」的服务端：一个**零依赖的 Cloudflare Worker**，负责把分享链接解析成公开元数据与直链下载地址，并代理下载（自动补平台需要的 Referer）；同时也提供留言板的 Telegram 转发接口。

> 默认部署方式是仓库根目录的 `wrangler.toml`：**同一个 Worker 同时托管整个静态站点（`out/`，通过 `ASSETS` 绑定）和这些 API 路由**，不需要 Cloudflare Pages。本目录的 `wrangler.toml` 仅用于「站点在别处（Pages/静态主机），API 单独部署」的场景。

> 本项目当前已部署的示例地址：`https://jellykit-resolver.<your-subdomain>.workers.dev`
> 前端在 `public/resolver-config.js` 里读取它；你换成自己的 Worker 地址即可。

## 1. 它在整个工具里做什么？

```text
浏览器（本地）                         Cloudflare Worker（服务端）             平台/上游
识别平台/清理参数/提取 ID  ──POST──▶  /api/resolve                          公开页面或 API
                                     ├─ 抖音：分享页 + 无水印直链            ──────▶
                                     ├─ TikTok：页面数据                     ──────▶
                                     ├─ B 站：view/playurl 接口              ──────▶
                                     └─ 其他：og:video / video / oEmbed      ──────▶
                                     ◀── 标题、作者、封面、直链
点击“下载”  ──────────────────────▶  /api/download?token=签名令牌
                                     └─ 带 Referer 拉取上游媒体，流式返回给浏览器
留言板留言  ──────────────────────▶  /api/message
                                     └─ Telegram Bot API sendMessage → 站主
```

- 本地部分：只识别链接、清理 `utm_*` 等跟踪参数、提取内容 ID，**不联网**。
- 点击「解析」后：链接会发到 Worker，Worker 请求平台公开页面/接口，返回 `media` 列表，其中每个媒体都有 `downloadUrl`（带签名、15 分钟有效）。
- 点击「下载」：浏览器访问 `downloadUrl`，Worker 校验签名后代理拉取上游并加上 `Content-Disposition: attachment`，所以会直接保存为文件；平台需要的 Referer/UA 由 Worker 补上。
- 留言板：点击发送后，前端把留言 POST 到 `/api/message`，Worker 调用 Telegram Bot API 把内容发给站主。`TELEGRAM_BOT_TOKEN` 只存在服务端，不写进仓库。
- 安全：`DOWNLOAD_SECRET` 只存在 Cloudflare，不写进仓库；下载令牌带过期时间；Worker 拒绝内网地址（SSRF 防护）；前端只能通过 Worker 的 CORS 白名单调用。

## 2. 前置条件

- 一个 Cloudflare 账号（免费账号即可）
- Node.js 22 或更新版本（`node -v` 检查）
- 终端：Windows 用 PowerShell，macOS/Linux 用 bash

## 3. 手把手部署（Windows PowerShell）

以下 1–5 步是**单独部署 API Worker**（`worker/wrangler.toml`）的流程；如果你使用默认的一体化部署（一个 Worker 同时托管站点与 API），直接看第 6 步在仓库根目录部署即可，API 路由已经包含在根目录 `wrangler.toml` 里。

打开 PowerShell，进入仓库的 `worker` 目录：

```powershell
cd path/to/jellykit-os/worker
```

### 第 1 步：登录 Cloudflare

```powershell
npx -y wrangler@4 login
```

浏览器会弹出授权页面，点 Allow。成功后终端会显示 `Successfully logged in`。

### 第 2 步：生成并写入下载签名密钥

先生成一个随机密钥：

```powershell
[guid]::NewGuid().ToString('N')
```

复制输出的一串字符，然后执行：

```powershell
npx -y wrangler@4 secret put DOWNLOAD_SECRET
```

终端提示 `Enter a secret value:` 时，粘贴刚才的随机串并回车（输入不会显示）。

### 第 3 步：部署 Worker

```powershell
npx -y wrangler@4 deploy
```

成功后终端会打印类似：

```text
https://jellykit-resolver.<你的 workers.dev 子域>.workers.dev
```

把完整地址复制下来。

### 第 4 步：测试服务端

```powershell
$base = 'https://jellykit-resolver.<你的 workers.dev 子域>.workers.dev'
Invoke-RestMethod "$base/health"

$body = '{"url":"https://www.douyin.com/video/7665930064613199114"}'
Invoke-RestMethod -Method Post -Uri "$base/api/resolve" -ContentType 'application/json' -Body $body
```

第二条命令应该返回 `ok : True`、`platform : douyin`、`title`、`media`，其中 `media[0].downloadUrl` 就是下载地址。

### 第 5 步：把前端接到 Worker

打开仓库里的 `public/resolver-config.js`，把地址改成你的 Worker：

```js
window.__JK_RESOLVER_BASE__ = 'https://jellykit-resolver.<你的 workers.dev 子域>.workers.dev';
```

同时检查 `worker/wrangler.toml`：

```toml
[vars]
ALLOWED_ORIGINS = "https://your-site.pages.dev,http://127.0.0.1:4190,http://localhost:4190"
```

把你的站点域名也加进去（逗号分隔）。改完 `wrangler.toml` 后要重新执行一次 `npx wrangler deploy`。

### 留言板转发（默认转发到作者 Webhook，可覆盖或改用 Telegram）

浏览器始终把 `{"message":"..."}` POST 到站点同源的 `/api/message`，由 Worker 决定投递方式：

1. **Worker 签名转发到 Webhook（默认：作者的公开 Webhook）**：`worker/src/index.js` 与 `functions/api/message.js` 中内置了作者的公开默认配置（URL 为 `https://webhook-inbox.zht93060-7b7.workers.dev/hooks/https-luvz-top` 及对应通道密钥）。这是有意公开的发送端配置：任何没有覆盖它的部署都会把留言转发到作者的 Webhook 收件箱。
   如果要换成你自己的接收端，同时配置 Worker Secret `MESSAGE_WEBHOOK_URL`（如 `https://webhook-inbox.zht93060-7b7.workers.dev/hooks/你的通道`）和 `MESSAGE_WEBHOOK_SECRET`（通道密钥）；只设置其中一个时 `/api/message` 会返回 503，不会把自定义值与默认值混用。
   Worker 会构造 `{"userId":"jellykit-message-board","content":"...","contentType":"text/plain","attachments":[]}`（`userId` 可用明文变量 `MESSAGE_WEBHOOK_USER_ID` 覆盖），并用 HMAC-SHA256 签名后发送：
   - `X-Webhook-Timestamp`：Unix 秒
   - `X-Webhook-Signature`：`sha256=` + hex(HMAC_SHA256(secret, timestamp + "." + 原始请求体))
   - `X-Delivery-Id`：随机 UUID（幂等投递）
   - `Content-Type: application/json`

   这与 Node.js / Python / PHP 示例是同一套协议，只是由 Worker 用 Web Crypto 在服务端实现；浏览器拿不到密钥。
   接收端返回 2xx 且 JSON 为 `{"ok":true}` 时，`/api/message` 返回 `{"ok":true}`；否则返回 HTTP 502 和错误说明。
   如果接收端是同一个 Cloudflare 账号 / `*.workers.dev` 区域下的另一个 Worker（例如 `webhook-inbox.xxx.workers.dev`），Worker 必须开启 `global_fetch_strictly_public` 兼容性标志（根目录与 `worker/wrangler.toml` 已开启），否则 Cloudflare 会以 HTTP 404 和 `error code: 1042` 拒绝 Worker 到 Worker 的 `fetch`。
2. **Telegram 兜底（需显式开启）**：在根目录 `wrangler.toml` 的 `[vars]` 中设置 `MESSAGE_WEBHOOK_DISABLED = "1"` 时，Worker 使用 `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` 调用 Telegram Bot API。
3. **浏览器直连 Webhook（仅公开接收端）**：构建时设置 `message_webhook=https://你的接收端/...`，或在 `public/feedback-config.js` 里设置 `window.__JK_FEEDBACK__.endpoint`。浏览器会直接向该地址发送 `POST` JSON `{"message":"..."}`，绕过 Worker 的投递逻辑；接收端返回任意 2xx 即视为成功（返回 JSON `{"ok":false}` 视为失败）。由于是跨域请求，接收端必须返回 `Access-Control-Allow-Origin` 允许站点来源，并处理 `OPTIONS` 预检请求。**不要**用它来发送需要保密的通道密钥（URL 和请求会暴露在浏览器里）。

如需把默认的作者 Webhook 换成你自己的，在仓库根目录（默认的站点+API 一体 Worker）配置签名 Webhook：

```powershell
npx -y wrangler@4 secret put MESSAGE_WEBHOOK_URL
npx -y wrangler@4 secret put MESSAGE_WEBHOOK_SECRET
```

使用 Worker 转发到 Telegram 时，设置 `MESSAGE_WEBHOOK_DISABLED = "1"` 并配置两个变量：

| 变量 | 类型 | 说明 |
| --- | --- | --- |
| `TELEGRAM_BOT_TOKEN` | Secret（加密） | `@BotFather` 创建的机器人 Token |
| `TELEGRAM_CHAT_ID` | 明文变量 | 接收留言的 Telegram 用户/群组 ID（例如你的数字 ID 或 `@channel`） |

在仓库根目录（默认的站点+API 一体 Worker）执行：

```powershell
npx -y wrangler@4 secret put TELEGRAM_BOT_TOKEN
npx -y wrangler@4 deploy
```

并把 `TELEGRAM_CHAT_ID` 写进根目录 `wrangler.toml` 的 `[vars]`（或在 Cloudflare 控制台添加）。如果你使用的是本目录单独部署的 API Worker，则把 `worker/wrangler.toml` 同样配置并在 `worker` 目录执行上述命令。配置完成后可用 `POST /api/message` 测试。

### 第 6 步：重新构建并部署站点

默认方式是一个 Worker 同时托管静态站点和 API（配置见仓库根目录 `wrangler.toml`）。在仓库根目录执行：

```powershell
cd path/to/jellykit-os
npm ci
npm run build
$env:SITE_ORIGIN='https://你的站点域名'; npm run gen:sitemap
npx -y wrangler@4 deploy
```

部署完成后终端会打印 Worker 地址（如 `https://jellykit-os.<你的 workers.dev 子域>.workers.dev`），也可以在 Cloudflare 控制台绑定自定义域名。静态页面来自 `out/`（`ASSETS` 绑定），`/api/resolve`、`/api/download`、`/api/message`、`/health` 由同一个 Worker 处理，前端直接调用同源 `/api/...`，无需 `resolver_base`。

使用解析/下载 API 时，还需要在仓库根目录写入下载签名密钥：

```powershell
npx -y wrangler@4 secret put DOWNLOAD_SECRET
```

如果站点放在 Cloudflare Pages 或其它静态主机、只想单独部署本目录的 API Worker，则在 `worker` 目录执行 `npx -y wrangler@4 deploy`，并把前端指到它（第 5 步）。

打开站点 →「媒体」→「主流热门平台解析」→ 粘贴链接 → 点击「解析并获取下载链接」→ 在结果区点击「下载」。

## 4. macOS / Linux（bash）

```bash
cd ~/code/jellykit-os/worker
npx -y wrangler@4 login
openssl rand -hex 32                       # 复制输出
npx -y wrangler@4 secret put DOWNLOAD_SECRET
npx -y wrangler@4 deploy
```

测试：

```bash
BASE='https://jellykit-resolver.<你的子域>.workers.dev'
curl "$BASE/health"
curl -X POST "$BASE/api/resolve" \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://www.douyin.com/video/7665930064613199114"}'
```

## 5. 接口说明

### `POST /api/resolve`

请求：`{"url":"分享链接或页面链接"}`

成功响应：

```json
{
  "ok": true,
  "platform": "douyin",
  "platformName": "抖音",
  "title": "作品标题",
  "author": "作者",
  "thumbnail": "https://...",
  "media": [
    {
      "type": "video",
      "quality": "720p",
      "label": "MP4 · 720p",
      "url": "上游直链",
      "downloadUrl": "https://.../api/download?token=...",
      "filename": "标题.mp4"
    }
  ],
  "notice": "解析与下载经由 Jellykit Cloudflare Worker 服务端完成，仅用于获取公开内容。"
}
```

失败响应：HTTP 422，`{"ok":false,"error":"原因"}`。

### `GET /api/download?token=...`

校验签名与过期时间后代理上游媒体，支持浏览器 Range 请求（断点续传/拖动进度）。

### `POST /api/message`

请求：`{"message":"留言内容"}`（1–2000 字）。

默认情况下，Worker 会把留言按签名协议转发到代码中内置的作者公开 Webhook（请求体 `{"userId","content","contentType","attachments"}`，请求头 `X-Webhook-Timestamp`、`X-Webhook-Signature`、`X-Delivery-Id`），接收端返回 2xx + `{"ok":true}` 时成功返回 `{"ok":true}`。同时配置了 `MESSAGE_WEBHOOK_URL` 与 `MESSAGE_WEBHOOK_SECRET` 时改为转发到你自己的 Webhook；只配置其中一个时返回 HTTP 503。设置了 `MESSAGE_WEBHOOK_DISABLED = "1"` 时，Worker 使用服务端的 `TELEGRAM_BOT_TOKEN` 与 `TELEGRAM_CHAT_ID` 调用 Telegram Bot API。上游调用失败返回 HTTP 502，并带 `error` 说明。

如果前端配置了 `message_webhook`（或 `public/feedback-config.js` 的 `window.__JK_FEEDBACK__.endpoint`），浏览器会直接请求你的 webhook，不再经过本接口。自建接收端的约定：接收 `POST` JSON `{"message":"..."}`，返回 2xx 即成功；需要允许站点来源的 CORS（`Access-Control-Allow-Origin`）并处理 `OPTIONS` 预检。

### `GET /health`

健康检查，返回服务版本和当前时间。

## 6. 内置支持与限制

| 平台 | 内置实现 | 说明 |
| --- | --- | --- |
| 抖音 | ✅ | 分享页 `_ROUTER_DATA` + `aweme.snssdk.com/aweme/v1/play` 无水印直链；支持视频/图集 |
| TikTok | ✅ | 页面 `__UNIVERSAL_DATA_FOR_REHYDRATION__` 数据提取 |
| B 站 | ✅（受平台风控影响） | 调用公开 `view` / `playurl` 接口；DASH 高清流为音视频分离，会分别给出下载项 |
| 其他平台 | 通用提取 | 抓取页面 `og:video` / `og:image` / `<video src>` 与 noembed 元数据；能否拿到直链取决于平台是否公开 |

有些平台（例如 YouTube、Instagram、部分小红书/快手链接）会登录墙、签名或风控拦截，Worker 拿不到公开直链。这时可以在 `wrangler.toml` 配置可选上游：

```toml
[vars]
UPSTREAM_PARSER_URL = "https://your-parser.example.com/resolve"
```

`UPSTREAM_API_KEY` 用 `npx wrangler secret put UPSTREAM_API_KEY` 写入。上游接口约定：

- 接收 `POST {"url":"..."}`
- 返回 `{"title":"...","author":"...","thumbnail":"...","media":[{"url":"https://...","type":"video","label":"MP4"}]}`

上游可以是自建的 yt-dlp / 开源解析服务（部署在 VPS 或 Docker，不在 Worker 里运行）。

## 7. 常见问题

**Q：前端提示 `RESOLVER_NOT_CONFIGURED` / 服务端尚未配置？**
检查 `public/resolver-config.js` 是否已填 Worker 地址，并且重新构建部署了站点。

**Q：浏览器控制台报 CORS？**
把站点域名加进 `worker/wrangler.toml` 的 `ALLOWED_ORIGINS`，然后重新 `npx wrangler deploy`。

**Q：提示缺少 DOWNLOAD_SECRET？**
重新执行 `npx wrangler secret put DOWNLOAD_SECRET`（在 `worker` 目录）。

**Q：留言发送失败 / 提示留言服务尚未配置？**
如果配置了 Worker 签名转发，检查是否已用 `wrangler secret put` 写入 `MESSAGE_WEBHOOK_URL` 和 `MESSAGE_WEBHOOK_SECRET`，并确认接收端返回的是 2xx 且 JSON 为 `{"ok":true}`（签名错误通常是 401，时间戳偏差超过 5 分钟也会被拒绝）。如果使用前端直连的 `message_webhook`（或 `public/feedback-config.js` 的 `endpoint`），检查该地址是否可访问、是否允许站点来源的 CORS（`Access-Control-Allow-Origin`）、是否处理了 `OPTIONS` 预检，以及是否返回 2xx。如果使用 Telegram 兜底，检查部署的 Worker 是否配置了 `TELEGRAM_BOT_TOKEN`（Secret）和 `TELEGRAM_CHAT_ID`（明文）——在根目录 Worker 用 `wrangler secret put TELEGRAM_BOT_TOKEN` 与根目录 `wrangler.toml` 的 `[vars]`；单独 API Worker 则用 `worker/wrangler.toml`。确认机器人已被你拉进目标会话，且 `TELEGRAM_CHAT_ID` 正确。

**Q：解析成功但下载 403/502？**
可能是上游直链过期（重新解析即可），或平台拒绝 Worker 的出口 IP。可配置 `UPSTREAM_PARSER_URL` 走自建解析服务。

**Q：如何本地调试 Worker？**
```bash
cd worker
npx wrangler dev
```
然后访问 `http://localhost:8787/health`。

## 8. 安全与合规提醒

- 不要将 `DOWNLOAD_SECRET`、`TELEGRAM_BOT_TOKEN` 写进仓库或发给别人；它们只保存在 Cloudflare。
- 留言板默认的作者 Webhook 地址与通道密钥按作者要求公开写在 `worker/src/index.js` 与 `functions/api/message.js` 中（未覆盖配置的部署会把留言发给作者）；如果不想使用该默认值，请同时设置自己的 `MESSAGE_WEBHOOK_URL` 与 `MESSAGE_WEBHOOK_SECRET`。
- 仅用于获取公开内容；不要绕过登录、付费墙或 DRM。
- Worker 已拒绝内网地址和非法协议；如需限制访问频率，可在 Cloudflare 控制台给 Worker 添加 Rate Limiting 规则。
- 下载令牌 15 分钟过期；如泄露可立即重新 `wrangler secret put DOWNLOAD_SECRET` 让旧令牌全部失效。
