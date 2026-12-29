# jellykit-os

[English](./README.md) | [简体中文](./README.zh.md)

[![License: MITNC-1.1](https://img.shields.io/badge/License-MITNC--1.1-red.svg)](https://github.com/the-shop/mitnc/blob/v1.1/LICENSE)

一个**源码开放（source-available）、可自托管**的浏览器工具箱：**552 个工具**覆盖图片、PDF、数据、代码、文本、设计、商务、社交、安全、文件、实用、媒体与导航。所有工具都**完全在你的浏览器中运行**：不上传文件、不需要账号、没有后端。

> **v0.5** — 分类配色的卡片描边与渐变、霞鹜新致宋 + 霞鹜新晰黑自托管字体、首页悬挂式留言板、顶栏个性化菜单与液态玻璃皮肤（蓝色水玻璃悬停光晕）、悬浮的回到顶部/回到底部 + 留言板停靠栏，以及更宽松的「全部工具」网格。分类首页现在与首页共用居中内容宽度，工具工作区保持全宽。546 个目录工具现在使用从上游 ToolBox 复刻的完整实现（MIT，位于 `toolbox/`），图片编辑器与截图工作室也按原站的前后对比流程重做。
>
> **v0.4** — 全部 552 个工具都有自己的独立页面组件（不再使用通用 Runner 兜底），带有原站风格的布局、五语界面文案、GIF/LaTeX/PDF 分析器，以及原先只是占位实现的浏览器端录制/编码功能。
>
> **v0.1 · 内测 0.1** — 确立视觉语言（暖灰纸张底 + 暖调蓝强调色、明亮分类色、更圆的圆角、深色主题）和站点的导航模型：可折叠的侧栏工具分组、带精选/热门/可搜索全部内容的分类首页、浏览器内图片编辑器，以及站内文档页。

## 亮点

- **552 个工具**：每个工具在 `tools/pages/` 下都有自己的独立页面组件
- **侧栏树**：每个顶层工具分组都可以展开，显示最常用的子工具
- **分类首页**：代表性配色的 Hero 区、精选卡片、热门标签，以及支持搜索、排序和格式筛选的*全部工具*
- **图片编辑器**：裁剪、旋转/翻转、滤镜、亮度/对比度/饱和度/色温/模糊、画笔和文字、撤销/重做、导出 PNG 或 JPG，全部在 Canvas 中完成
- **PlantUML 编辑器**：用 `@plantuml/core` 在浏览器本地渲染 PlantUML 图表，支持 SVG/PNG 实时预览、示例模板、深色图表、导入导出与分享链接
- **导航分类**：新增「导航」分类，聚合精选实用网站卡片（资源、CTF、开发工具、学习、娱乐），点击卡片即可跳转
- **五种界面语言**：English、简体中文、日本語、한국어、Русский（按语言生成页面，缺失文案回退英文）
- **100% 客户端运行**：没有上传、没有账号
- **纯静态导出**：可作为单个 Cloudflare Worker（Static Assets）部署，也可以部署到任意静态主机；不需要 VPS
- **离线可用**：Service Worker + Web App Manifest
- **站内文档**：`/docs/`（以及 `/<locale>/docs/`）介绍技术栈、部署方式与许可协议

## 技术栈

| 层 | 选择 |
| --- | --- |
| 框架 | Next.js 15 App Router，`output: 'export'`，React 19，TypeScript |
| 样式 | 手写 CSS 设计令牌，位于 `app/globals.css`（无 Tailwind 运行时） |
| 工具引擎 | `lib/ops/*` 纯函数 + `lib/specs/*` 声明式工具规格 |
| 工具页面 | `tools/pages/<category>/<id>.tsx`（一工具一页，动态导入）+ `tools/*.tsx` 中保留的旧版展示组件 |
| 重计算 | Canvas、WebCrypto、WebAudio、pdf-lib、PDF.js、fflate、jsQR、JsBarcode、qrcode、lucide-react |
| 多语言 | `lib/i18n.ts`，`en / zh / ja / ko / ru` |
| 部署 | 带 Static Assets 的 Cloudflare Worker（根目录 `wrangler.toml`，`npx wrangler deploy`），或任意静态主机 |

## 目录结构

```
app/
  page.tsx                 English home (/)
  docs/page.tsx            English docs (/docs/)
  [slug]/page.tsx          /<locale>/ and /<category>/
  [slug]/[sub]/page.tsx    /<locale>/<category>/, /<locale>/tools/, /<locale>/docs/
  [slug]/tools/[tool]/     /<locale>/tools/<id>/
  tools/[slug]/page.tsx    /tools/<id>/
  not-found.tsx            404 with categories and popular tools
components/
  ShellClient.tsx          sidebar tree, topbar, palette, theme
  CategoryPageView.tsx     category hub: hero / featured / popular / searchable all
  HomePageView.tsx         landing page
  DocsView.tsx             docs page content
  ToolShell.tsx, ToolCard.tsx, Runner.tsx, DropZone.tsx, ...
lib/
  registry.ts              552 catalogue entries (id, category, en/zh title + description)
  categories.ts            category order, colours, icons, taglines, featured & popular ids
  specs/*.ts               declarative tool specs (input kind, fields, run())
  ops/*.ts                 engines: text, codec, json, csv, units, calc, date, color, css, net,
                           ids, image, pdf, archive, qr, audio, video, doc
  i18n.ts                  en / zh / ja / ko / ru dictionaries
tools/                     legacy hand-built showcase tools (dynamic imports)
tools/pages/               one standalone page component per tool (535 new pages)
```

## 添加一个工具

1. 在 `lib/specs/<category>.ts` 里选择引擎类型并添加一条记录：

```ts
'my-tool': textSpec('sample input', (c) => ({ text: c.text.toUpperCase() }), [f.num('size', 'Size', 12)]),
```

2. 如果需要新引擎，在 `lib/ops/` 下添加纯函数并导入即可。
3. 工具页面、搜索索引、分类列表、sitemap 和多语言都会自动生成——只需要 `lib/registry.ts` 中已有该 id。

带自定义界面的展示型工具放在 `tools/` 下，并在 `tools/index.tsx` 注册。

## 本地运行

```bash
npm ci
npm run dev        # http://localhost:3000
npm run build      # static export → out/
npm run gen:sitemap
npx serve out      # or: python3 -m http.server -d out 4190
```

需要 Node.js 22+。

## 部署到 Cloudflare Workers

默认部署方式是**一个 Cloudflare Worker**（仓库根目录的 `wrangler.toml`）：Worker 通过 `ASSETS` 绑定提供 `out/` 中的静态页面，并自己处理 `/api/resolve`、`/api/download`、`/api/message` 和 `/health`。不再需要 Cloudflare Pages 项目，也不需要单独部署解析 Worker。

**命令行部署（推荐）：**

```bash
npm ci
npm run build
npm run gen:sitemap
npx wrangler deploy
```

前端构建期变量（在 `npm run build` 前设置，例如 Cloudflare 构建变量或 GitHub Actions 仓库变量）：

| 变量 | 用途 |
| --- | --- |
| `SITE_ORIGIN` | `npm run gen:sitemap` 使用的站点正式地址 |
| `imagebed` | 首页「图床」按钮地址；未设置或非法时默认 `https://img.luvz.top`（dev 分支自带的地址） |
| `message_webhook` | 可选的浏览器直连 Webhook 地址（仅适用于公开且支持 CORS 的接收端，见下文）。需要保密密钥的接收端请改用 Worker Secret `MESSAGE_WEBHOOK_URL` / `MESSAGE_WEBHOOK_SECRET` |
| `resolver_base` | 可选：单独部署的 API Worker 地址；站点和 API 是同一个 Worker 时留空 |

Worker 绑定（可选覆盖项；留言板默认已转发到作者的公开 Webhook，见[留言板与 Webhook](#留言板与-webhook)）：

```bash
npx wrangler secret put DOWNLOAD_SECRET          # /api/resolve 与 /api/download 需要
npx wrangler secret put MESSAGE_WEBHOOK_URL      # 可选：把留言板改发到你自己的 Webhook
npx wrangler secret put MESSAGE_WEBHOOK_SECRET   # 可选：你的 Webhook 通道密钥（与 URL 同时设置）
npx wrangler secret put TELEGRAM_BOT_TOKEN      # 可选：仅在 MESSAGE_WEBHOOK_DISABLED = "1" 时使用
```

如果想改用 Telegram 而不是 Webhook，在 `wrangler.toml` 的 `[vars]` 中设置 `MESSAGE_WEBHOOK_DISABLED = "1"`，并同时设置 `TELEGRAM_CHAT_ID`。`MESSAGE_WEBHOOK_USER_ID` 可以覆盖 Webhook 收件箱中默认的 `jellykit-message-board` 标签。自定义域名在 Cloudflare 控制台的 Workers & Pages → 你的 Worker → Settings → Domains & Routes 中配置。

> **部署说明（dev 分支）。** `dev` 分支是作者本人的线上分支：每次 push 都会由 [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) 自动构建并部署到 Cloudflare Worker。要发布你自己的副本，请 Fork 仓库，在 GitHub Actions 里添加两个 Secret：`CLOUDFLARE_API_TOKEN`（Workers Scripts:Edit）和 `CLOUDFLARE_ACCOUNT_ID`；如果不想和作者的 Worker 重名，把 `wrangler.toml` 里的 `name` 改成 `jellykit-os-<你的名字>`；然后再 push。

**Git 集成：** 推送到工作流监听的分支（[`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml)，即 `dev`），GitHub Actions 就会构建并部署这个 Worker。构建命令 `npm run build` 后再跑 `npm run gen:sitemap`，部署命令 `npx wrangler deploy`，`NODE_VERSION=22`，并填写上面的构建期变量。Cloudflare 自带的 *Connect to Git*（Workers Builds）也能用，但需要 Cloudflare 的 GitHub App 获得这个仓库的授权——Cloudflare 面板里仓库旁边出现 ✕ 就代表每次构建都被跳过，线上一直是旧版本。

**任意静态主机**也可以：上传 `out/` 目录即可；但此时 API 路由需要另外部署可选的 API Worker（`worker/wrangler.toml`）。

### 留言板与 Webhook

留言板始终把 `{"message":"..."}` POST 到站点同源的 `/api/message`，然后由 Worker 选择以下投递方式：

1. **签名转发到 Webhook（本仓库默认）。** [`worker/src/index.js`](./worker/src/index.js) 和 [`functions/api/message.js`](./functions/api/message.js) 内置了作者的公开默认配置：URL 为 `https://webhook-inbox.zht93060-7b7.workers.dev/hooks/https-luvz-top`，并附带对应通道密钥。这是有意为之——发送端代码是公开的，任何没有覆盖该配置的部署都会把留言板消息投递到作者的 Webhook 收件箱。Worker 会构造 JSON 请求体 `{"userId":"jellykit-message-board","content":"...","contentType":"text/plain","attachments":[]}`，并带上以下请求头：
   - `X-Webhook-Timestamp`：Unix 秒
   - `X-Webhook-Signature`：`sha256=` + hex(HMAC_SHA256(secret, timestamp + "." + rawBody))
   - `X-Delivery-Id`：随机 UUID（用于幂等投递）
   - `Content-Type: application/json`

   这与 Node.js / Python / PHP 发送端示例是同一套协议，只是在 Worker 里用 Web Crypto 在服务端实现。密钥不会发送到浏览器。接收端返回 HTTP 2xx 且 JSON 为 `{"ok":true}` 时视为发送成功；其他情况返回 HTTP 502 和错误说明。**要使用你自己的接收端**，请同时设置 Worker Secret `MESSAGE_WEBHOOK_URL`（例如 `https://your-webhook.example.com/hooks/your-channel`）和 `MESSAGE_WEBHOOK_SECRET`，它们会覆盖默认值；`MESSAGE_WEBHOOK_USER_ID` 可覆盖 `userId` 标签。如果只设置了其中一个，`/api/message` 会返回 503，而不会把你的配置与默认值混用。如果接收端是同一个 Cloudflare 账号 / `*.workers.dev` 区域下的另一个 Worker，站点 Worker 必须开启 `global_fetch_strictly_public` 兼容性标志（`wrangler.toml` 已开启）；否则 Cloudflare 会让子请求返回 HTTP 404 和 `error code: 1042`。
2. **Telegram 兜底（可选）。** 在 `wrangler.toml` 的 `[vars]` 中设置 `MESSAGE_WEBHOOK_DISABLED = "1"` 后，Worker 会用 `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` 把留言转发到 Telegram。
3. **浏览器直连 Webhook（仅公开接收端）。** 构建时设置 `message_webhook`（或在 `public/feedback-config.js` 中设置 `window.__JK_FEEDBACK__.endpoint`），浏览器会直接向该地址 POST `{"message":"..."}`，绕过 Worker 的投递逻辑。这会把地址暴露在前端产物里，并且接收端必须支持 CORS（`Access-Control-Allow-Origin`）和 `OPTIONS` 预检，所以**不要**用于带密钥的接收端。

Telegram 自己的“Webhook”与此无关：它是 Telegram 把机器人收到的更新推给你的服务器。留言板只需要出站请求（你的 Webhook 或 Bot API 的 `sendMessage`）。

## 隐私

文件通过浏览器 File API 读取，并用 Canvas、WebAssembly 和 Web Workers 处理。工具本身没有后端；只会在 `localStorage` 中保存偏好设置（主题、语言、最近使用和收藏）。你可以自行验证：打开开发者工具 → Network，运行任意本地工具，不会看到文件上传请求。

## 许可协议

本项目采用 **MIT + No Capture License（MITNC-1.1）**，这是一份源码可用许可（不是 OSI 认证的开源许可）。它保留 MIT 式的使用、复制、修改、合并、发布、分发、再许可和销售权利，同时对“拿公开作品训练 AI，却限制公众研究，或把前沿模型做 VIP 门槛”的 AI 实验室保留权利。不属于 Excluded Party 的个人和公司可以自由商用、Fork 和转售。完整条款和常见问题见 [LICENSE](./LICENSE) 与 [MITNC 项目](https://github.com/the-shop/mitnc)。

`toolbox/` 下复刻的上游代码仍保留其自身的 MIT 许可（见 [`toolbox/LICENSE`](./toolbox/LICENSE)）。

## 来源说明

视觉语言和信息系统参考自 jellykit.site。没有复制原站源码——原站未开源，只提供压缩后的客户端 bundle。目录中的工具标题和描述是关于公开工具页的事实元数据。

## Star

如果这个项目对你有帮助，欢迎在 GitHub 点一个 Star：
https://github.com/luvchippy/jellykit-os
