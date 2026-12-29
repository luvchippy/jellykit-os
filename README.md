# jellykit-os

[English](./README.md) | [简体中文](./README.zh.md)

[![License: MITNC-1.1](https://img.shields.io/badge/License-MITNC--1.1-red.svg)](https://github.com/the-shop/mitnc/blob/v1.1/LICENSE)

A **source-available, self-hostable browser toolbox** — 552 tools for images, PDFs, data, code, text,
design, business, social, security, files, utilities, media and navigation. Every tool runs **entirely in your
browser**: no uploads, no accounts, no backend.

> **v0.5** — category-tinted card borders and gradients, LXGW Neo ZhiSong (霞鹜新致宋) + Neo XiHei (霞鹜新晰黑) self-hosted fonts, a hanging message-board widget on the home page, a top-bar personalization menu with a Liquid Glass skin (blue water-glass hover glow), a floating back-to-top / back-to-bottom + message-board dock, and a roomier All Tools grid. Category hub pages now share the home page's centred content width, while tool workspaces stay full-bleed. The 546 catalogue tools now use the full upstream ToolBox implementations vendored under `toolbox/` (MIT), and Photo Editor + Screenshot Studio were rebuilt to match the live site's before/after workflows.
>
> **v0.4** — all 552 tools now render their own standalone page component (no generic Runner fallback), with original-site-style layouts, 5-language UI copy, GIF/LaTeX/PDF analysers, and real browser recording/encoding where the engine was previously a placeholder.
>
> **v0.1 · 内测 0.1** — establishes the visual language (warm grey paper + warm blue accent, bright
> category colours, rounder corners, dark theme) and the site's navigation model: collapsible
> sidebar tool groups, a category hub with featured / popular / searchable-all sections, a
> in-browser photo editor, and an in-site docs page.

## Highlights

- **552 tools**, each with its own standalone page component under `tools/pages/`
- **Sidebar tree** — every top-level tool group expands to show its most used sub-tools
- **Category hub** — representative-colour hero, Featured cards, Popular chips, and *All tools*
  with search, sort and format filters
- **Photo Editor** — crop, rotate/flip, filters, brightness/contrast/saturation/warmth/blur,
  brush and text, undo/redo, export PNG or JPG, all in Canvas
- **PlantUML editor** — write PlantUML and render UML diagrams locally with `@plantuml/core`:
  live SVG/PNG preview, templates, dark diagrams, import/export and share links
- **Navigation hub** — a new “Navigation” category with a curated grid of useful website cards
  (resources, CTF, developer tools, learning, fun); click a card to open the site
- **Five UI languages** — English, 简体中文, 日本語, 한국어, Русский (per-locale pages, missing strings fall back to English)
- **100% client-side** — no API routes, no uploads, no accounts
- **Static export** — deploys as one Cloudflare Worker (Static Assets) or to any static host; no VPS
- **Offline-ready** — service worker + web app manifest
- **Docs** — `/docs/` (and `/<locale>/docs/`) explains the stack, deployment and licence

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 App Router, `output: 'export'`, React 19, TypeScript |
| Styling | Hand-written CSS design tokens in `app/globals.css` (no Tailwind runtime) |
| Tool engines | `lib/ops/*` pure functions + `lib/specs/*` declarative tool specs |
| Tool pages | `tools/pages/<category>/<id>.tsx` (one page per tool, dynamic imports) + legacy showcase components in `tools/*.tsx` |
| Heavy lifting | Canvas, WebCrypto, WebAudio, pdf-lib, PDF.js, fflate, jsQR, JsBarcode, qrcode, lucide-react |
| i18n | `lib/i18n.ts`, `en / zh / ja / ko / ru` |
| Deploy | Cloudflare Worker with Static Assets (`npx wrangler deploy`, root `wrangler.toml`) or any static host |

## Layout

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

## Add a tool

1. Pick the engine family in `lib/specs/<category>.ts` and add an entry:

```ts
'my-tool': textSpec('sample input', (c) => ({ text: c.text.toUpperCase() }), [f.num('size', 'Size', 12)]),
```

2. If it needs a new engine, add a pure function under `lib/ops/` and import it.
3. The tool page, search index, category listing, sitemap and i18n come for free — the id already
   exists in `lib/registry.ts`.

Showcase tools with a bespoke UI go in `tools/` and get registered in `tools/index.tsx`.

## Run locally

```bash
npm ci
npm run dev        # http://localhost:3000
npm run build      # static export → out/
npm run gen:sitemap
npx serve out      # or: python3 -m http.server -d out 4190
```

Requires Node.js 22+.

## Deploy to Cloudflare Workers

The default deployment is **one Cloudflare Worker** (`wrangler.toml` at the repo root): the Worker
serves the static export from `out/` through the `ASSETS` binding and handles `/api/resolve`,
`/api/download`, `/api/message` and `/health` itself. No Cloudflare Pages project, and no separate
resolver Worker, is required.

**CLI (recommended):**

```bash
npm ci
npm run build
npm run gen:sitemap
npx wrangler deploy
```

Build-time variables for the frontend (set before `npm run build`, e.g. as Cloudflare build
variables or GitHub Actions repository variables):

| Variable | Purpose |
| --- | --- |
| `SITE_ORIGIN` | Canonical site URL used by `npm run gen:sitemap` |
| `imagebed` | Homepage image-host button URL; defaults to `https://img.luvz.top` (the dev deployment's host) when unset/invalid |
| `message_webhook` | Optional browser-direct webhook URL (public/CORS endpoints only; see below). For a secret-bearing receiver use `MESSAGE_WEBHOOK_URL` / `MESSAGE_WEBHOOK_SECRET` Worker secrets instead |
| `resolver_base` | Optional base URL of a separate API Worker; leave empty when the site and API are the same Worker |

Worker bindings (optional overrides; the message board already defaults to the author's public
webhook, see [Message board and webhooks](#message-board-and-webhooks)):

```bash
npx wrangler secret put DOWNLOAD_SECRET          # required by /api/resolve and /api/download
npx wrangler secret put MESSAGE_WEBHOOK_URL      # optional: route the message board to your own webhook
npx wrangler secret put MESSAGE_WEBHOOK_SECRET   # optional: HMAC key for your webhook (set together with the URL)
npx wrangler secret put TELEGRAM_BOT_TOKEN      # optional: only with MESSAGE_WEBHOOK_DISABLED = "1"
```

To fall back to Telegram instead of the webhook, set `MESSAGE_WEBHOOK_DISABLED = "1"` in the
`[vars]` block of `wrangler.toml` and put `TELEGRAM_CHAT_ID` there as well. `MESSAGE_WEBHOOK_USER_ID`
overrides the default `jellykit-message-board` label shown in your webhook inbox. Configure your
custom domain under Workers & Pages → your Worker → Settings → Domains & Routes.

> **Deploy note (dev branch).** The `dev` branch is the author's own deployment: it is built and
> pushed to the Cloudflare Worker automatically by [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml)
> on every push. To publish *your* copy, fork the repo, create the two GitHub Actions secrets
> `CLOUDFLARE_API_TOKEN` (Workers Scripts:Edit) and `CLOUDFLARE_ACCOUNT_ID`, change `name` in
> `wrangler.toml` if you do not want the Worker id `jellykit-os`, and push.
**Git integration:** push to the branch the workflow watches ([`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml),
`dev`) and GitHub Actions builds and deploys the Worker; build command `npm run build`, then
`npm run gen:sitemap`, deploy command `npx wrangler deploy`, `NODE_VERSION=22`, and the build-time
variables above. Cloudflare's own *Connect to Git* (Workers Builds) works too, but it needs the Cloudflare
GitHub App to be authorised with access to the repository — a GitHub ✕ next to the repo in the Cloudflare
dashboard means every build is skipped and the old deployment keeps serving.

**Any static host** works too — upload the `out/` directory; the API routes then need the optional
separate Worker (`worker/wrangler.toml`).

### Message board and webhooks

The message board always POSTs `{"message":"..."}` to the site's own `/api/message`. The Worker
then chooses one of these delivery methods:

1. **Signed forwarding to a webhook (default in this repository).** Both
   [`worker/src/index.js`](./worker/src/index.js) and [`functions/api/message.js`](./functions/api/message.js)
   contain the author's public default: URL
   `https://webhook-inbox.zht93060-7b7.workers.dev/hooks/https-luvz-top` and its channel secret. This is
   intentional — the sender code is public, and any deployment that does not override it will
   deliver message-board notes to the author's webhook inbox. The Worker builds the JSON body
   `{"userId":"jellykit-message-board","content":"...","contentType":"text/plain","attachments":[]}`
   and sends it with:
   - `X-Webhook-Timestamp`: Unix seconds
   - `X-Webhook-Signature`: `sha256=` + hex(HMAC_SHA256(secret, timestamp + "." + rawBody))
   - `X-Delivery-Id`: a random UUID (for idempotent delivery)
   - `Content-Type: application/json`

   This is the same protocol as the Node.js / Python / PHP sender samples, implemented with Web
   Crypto inside the Worker. The secret never reaches the browser. Any receiver success response
   with HTTP 2xx and JSON `{"ok":true}` is treated as sent; anything else returns a 502 error.
   **To use your own receiver**, set both Worker secrets `MESSAGE_WEBHOOK_URL` (e.g.
   `https://your-webhook.example.com/hooks/your-channel`) and `MESSAGE_WEBHOOK_SECRET`; they
   override the defaults. `MESSAGE_WEBHOOK_USER_ID` overrides the `userId` label. If only one of the
   two secrets is set, `/api/message` returns 503 instead of mixing your setting with the default.
   If the receiver is another Worker in the same Cloudflare account / `*.workers.dev` zone, the
   site Worker needs the `global_fetch_strictly_public` compatibility flag (already set in
   `wrangler.toml`); otherwise Cloudflare answers the subrequest with HTTP 404 and
   `error code: 1042`.
2. **Telegram fallback (optional).** Set `MESSAGE_WEBHOOK_DISABLED = "1"` in the `[vars]` block of
   `wrangler.toml`, then the Worker forwards the note to Telegram with `TELEGRAM_BOT_TOKEN` +
   `TELEGRAM_CHAT_ID`.
3. **Browser-direct webhook (for public endpoints only).** Set the build-time variable
   `message_webhook` (or `window.__JK_FEEDBACK__.endpoint` in `public/feedback-config.js`) and
   the browser POSTs `{"message":"..."}` straight to that URL, bypassing the Worker's delivery
   logic. This exposes the URL in the client bundle and requires CORS (`Access-Control-Allow-Origin`
   plus `OPTIONS` preflight) on the receiver, so do **not** use it for a secret-bearing receiver.

Telegram's own "webhook" is unrelated: it is for Telegram pushing bot updates *to* your server.
The message board only needs outbound requests (your webhook or the Bot API `sendMessage`).

## Privacy

Files are read with the browser File API and processed with Canvas, WebAssembly and Web Workers.
There is no backend. Only preferences (theme, language, recent and favourites) are stored in
`localStorage`. Verify it yourself: open DevTools → Network and run any tool.

## Licence

Licensed under the **MIT + No Capture License (MITNC-1.1)** — a source-available licence (not OSI
open source). It keeps MIT-style rights to use, copy, modify, merge, publish, distribute,
sublicense and sell the work, while reserving rights against AI labs that train on public work
and then restrict public research, or VIP-gate frontier models. Commercial use, forks and
resale are free for everyone who is not an Excluded Party. See [LICENSE](./LICENSE) and the
[MITNC project](https://github.com/the-shop/mitnc) for the full text and FAQ.

Vendored upstream code under `toolbox/` keeps its own MIT licence (see [`toolbox/LICENSE`](./toolbox/LICENSE)).

## Attribution

The visual language and information architecture are studied from jellykit.site. No source code
was copied — the original site is closed and ships only minified client bundles. Catalogue
titles and descriptions are factual metadata about public tool pages.

## Star

If this project helps you, please give it a star on GitHub:
https://github.com/luvchippy/jellykit-os
