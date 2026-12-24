# jellykit-os

An **open-source, self-hostable browser toolbox** — 550 tools for images, PDFs, data, code, text,
design, business, social, security, files, utilities and media. Every tool runs **entirely in your
browser**: no uploads, no accounts, no backend.

> **v0.5** — category-tinted card borders and gradients, LXGW Neo ZhiSong (霞鹜新致宋) + Neo XiHei (霞鹜新晰黑) self-hosted fonts, a hanging message-board widget on the home page, a top-bar personalization menu with a Liquid Glass skin (blue water-glass hover glow), a floating back-to-top / back-to-bottom + message-board dock, and a roomier All Tools grid. Category hub pages now share the home page's centred content width, while tool workspaces stay full-bleed. The 546 catalogue tools now use the full upstream ToolBox implementations vendored under `toolbox/` (MIT), and Photo Editor + Screenshot Studio were rebuilt to match the live site's before/after workflows.
>
> **v0.4** — all 550 tools now render their own standalone page component (no generic Runner fallback), with original-site-style layouts, 5-language UI copy, GIF/LaTeX/PDF analysers, and real browser recording/encoding where the engine was previously a placeholder.
>
> **v0.1 · 内测 0.1** — establishes the visual language (warm grey paper + warm blue accent, bright
> category colours, rounder corners, dark theme) and the site's navigation model: collapsible
> sidebar tool groups, a category hub with featured / popular / searchable-all sections, a
> in-browser photo editor, and an in-site docs page.

## Highlights

- **550 tools**, each with its own standalone page component under `tools/pages/`
- **Sidebar tree** — every top-level tool group expands to show its most used sub-tools
- **Category hub** — representative-colour hero, Featured cards, Popular chips, and *All tools*
  with search, sort and format filters
- **Photo Editor** — crop, rotate/flip, filters, brightness/contrast/saturation/warmth/blur,
  brush and text, undo/redo, export PNG or JPG, all in Canvas
- **Five UI languages** — English, 简体中文, 日本語, 한국어, Русский (per-locale pages, missing strings fall back to English)
- **100% client-side** — no API routes, no uploads, no accounts
- **Static export** — deploys to Cloudflare Pages or any static host; no VPS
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
| Deploy | Cloudflare Pages (`wrangler pages deploy out`) or any static host |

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
  registry.ts              550 catalogue entries (id, category, en/zh title + description)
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

## Deploy to Cloudflare Pages

**Git integration:**

1. Push this repository to GitHub.
2. Cloudflare Dashboard → Workers & Pages → Create → Pages → **Connect to Git**.
3. Framework preset **Next.js (Static HTML Export)**; build command
   `npm run build && npm run gen:sitemap`; output directory `out`.
4. Environment variables: `SITE_ORIGIN=https://your.domain`, `NODE_VERSION=22`.
   Optional build-time values: `imagebed=https://your-image-host.example.com` (homepage
   image-host button; defaults to `https://example.com` when unset) and
   `resolver_base=https://your-worker.workers.dev` (alternative to editing
   `public/resolver-config.js`).
   For the message board, set `TELEGRAM_BOT_TOKEN` (secret) and `TELEGRAM_CHAT_ID` as
   Cloudflare Pages environment variables (read by `functions/api/message.js`).
5. Add your custom domain in Pages → Custom domains.

**CLI:**

```bash
npm ci
npm run build
npm run gen:sitemap
npx wrangler pages deploy out --project-name jellykit-os --branch main
```

Any static host works the same way — upload the `out/` directory.

## Privacy

Files are read with the browser File API and processed with Canvas, WebAssembly and Web Workers.
There is no backend. Only preferences (theme, language, recent and favourites) are stored in
`localStorage`. Verify it yourself: open DevTools → Network and run any tool.

## Licence

MIT — free to fork, modify, self-host and contribute. See [LICENSE](./LICENSE).

## Attribution

The visual language and information architecture are studied from jellykit.site. No source code
was copied — the original site is closed and ships only minified client bundles. Catalogue
titles and descriptions are factual metadata about public tool pages.

## Star

If this project helps you, please give it a star on GitHub:
https://github.com/luvchippy/jellykit-os
