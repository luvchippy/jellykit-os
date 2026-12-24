# Jellykit Resolver Worker 配置教程

这个目录是「主流热门平台解析」的服务端：一个**零依赖的 Cloudflare Worker**，负责把分享链接解析成公开元数据与直链下载地址，并代理下载（自动补平台需要的 Referer）。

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
```

- 本地部分：只识别链接、清理 `utm_*` 等跟踪参数、提取内容 ID，**不联网**。
- 点击「解析」后：链接会发到 Worker，Worker 请求平台公开页面/接口，返回 `media` 列表，其中每个媒体都有 `downloadUrl`（带签名、15 分钟有效）。
- 点击「下载」：浏览器访问 `downloadUrl`，Worker 校验签名后代理拉取上游并加上 `Content-Disposition: attachment`，所以会直接保存为文件；平台需要的 Referer/UA 由 Worker 补上。
- 安全：`DOWNLOAD_SECRET` 只存在 Cloudflare，不写进仓库；下载令牌带过期时间；Worker 拒绝内网地址（SSRF 防护）；前端只能通过 Worker 的 CORS 白名单调用。

## 2. 前置条件

- 一个 Cloudflare 账号（免费账号即可）
- Node.js 22 或更新版本（`node -v` 检查）
- 终端：Windows 用 PowerShell，macOS/Linux 用 bash

## 3. 手把手部署（Windows PowerShell）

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
imagebed = "https://example.com"
```

把你的站点域名也加进去（逗号分隔）。改完 `wrangler.toml` 后要重新执行一次 `npx wrangler deploy`。

### 可选：配置首页「图床」按钮（`imagebed` 变量）

首页顶部的「图床」按钮会跳转到 `worker/wrangler.toml` 里 `[vars]` 的 `imagebed`：

```toml
[vars]
imagebed = "https://example.com"
```

把 `https://example.com` 换成你自己搭建的图床地址，再执行一次 `npx wrangler deploy` 即可，**不需要重新构建或重新部署站点**。

- 这是普通明文变量，**不用加密**，不要用 `wrangler secret put`；也可以直接在 Cloudflare 控制台 → Workers & Pages → `jellykit-resolver` → Settings → Variables and Secrets 里修改（类型选 Text）。
- 前端通过 `GET /api/config` 读取它，例如 `{"ok":true,"imagebed":"https://example.com"}`；未配置、地址不是 http/https 或 Worker 不可达时，按钮回退到 `https://example.com`。
- 只支持 `http://` 与 `https://` 开头的绝对地址。
- 站点没有连接 Worker（`public/resolver-config.js` 为空且未设置 `resolver_base`）时，前端会使用构建时环境变量 `imagebed` 的值（也可在 Cloudflare Pages / GitHub Actions 里配置），再不行才用 `https://example.com`。运行时 Worker 的 `imagebed` 优先级最高。

### 第 6 步：重新构建并部署站点

在仓库根目录执行：

```powershell
cd path/to/jellykit-os
npm ci
npm run build
$env:SITE_ORIGIN='https://你的站点域名'; npm run gen:sitemap
npx -y wrangler@4 pages deploy out --project-name jellykit-os --branch main
```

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

### `GET /api/config`

返回站点公开配置：

```json
{ "ok": true, "imagebed": "https://example.com" }
```

`imagebed` 来自 Worker 的明文变量 `imagebed`（`worker/wrangler.toml` 的 `[vars]`），未配置时默认 `https://example.com`。首页的「图床」按钮用这个地址。

### `GET /health`

健康检查，返回服务版本、`imagebed` 配置值和当前时间。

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

**Q：首页「图床」按钮跳转地址不对？**
检查 `worker/wrangler.toml` 的 `imagebed`（或 Cloudflare 控制台的 Variables），改完重新 `npx wrangler deploy`。可用 `curl "$BASE/api/config"` 确认返回值；前端未配置 Worker 地址或请求失败时会显示占位地址 `https://example.com`。

**Q：解析成功但下载 403/502？**
可能是上游直链过期（重新解析即可），或平台拒绝 Worker 的出口 IP。可配置 `UPSTREAM_PARSER_URL` 走自建解析服务。

**Q：如何本地调试 Worker？**
```bash
cd worker
npx wrangler dev
```
然后访问 `http://localhost:8787/health`。

## 8. 安全与合规提醒

- 不要将 `DOWNLOAD_SECRET` 写进仓库或发给别人；它只保存在 Cloudflare。
- 仅用于获取公开内容；不要绕过登录、付费墙或 DRM。
- Worker 已拒绝内网地址和非法协议；如需限制访问频率，可在 Cloudflare 控制台给 Worker 添加 Rate Limiting 规则。
- 下载令牌 15 分钟过期；如泄露可立即重新 `wrangler secret put DOWNLOAD_SECRET` 让旧令牌全部失效。
