# jellykit-os

An **open, self-hostable rebuild** of [jellykit.site](https://jellykit.site) — 548 browser tools,
rebuilt from the outside in: the design tokens, the catalogue, the per-tool URL structure and
the "everything runs locally" architecture are reproduced, while every line of code here is new.

- **548 tools** in the catalogue, **hundreds with a working engine** (images, PDF, CSV/JSON, text,
  developer, security, files, media, social, design, business, utilities)
- **23 languages** of UI routes (`/zh/`, `/ja/`, `/ar/` … with RTL support)
- **100% client-side** — no API routes, no uploads, no accounts; verified with a network capture
- **Static export** — deploys to Cloudflare Pages / any static host, no VPS
- **Offline** — service worker + PWA manifest
- **Blue theme** — the original warm-paper palette swapped for a `#1b3bd6` → `#8ea2ff` blue system

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 App Router, `output: 'export'` |
| Styling | Hand-written CSS with the reference site's token vocabulary (no Tailwind runtime) |
| Tool engines | `lib/ops/*` pure functions + `lib/specs/*` declarative tool specs |
| Heavy lifting | Canvas, WebCrypto, WebAudio, pdf-lib, PDF.js, fflate, jsQR, JsBarcode, qrcode |
| i18n | `lib/i18n.ts`, 23 locales, English fallback |
| Deploy | Cloudflare Pages (Git integration or `wrangler pages deploy`) |

## Layout

```
app/
  page.tsx                 English home (/)
  [slug]/page.tsx          /<locale>/ and /<category>/
  [slug]/[sub]/page.tsx    /<locale>/<category>/, /<locale>/tools/
  [slug]/tools/[tool]/     /<locale>/tools/<id>/
  tools/[slug]/page.tsx    /tools/<id>/
lib/
  registry.ts              548 catalogue entries (id, category, en/zh title + description)
  specs/*.ts               declarative tool specs (input kind, fields, run())
  ops/*.ts                 engines: text, codec, json, csv, units, calc, date, color, css, net,
                           ids, image, pdf, archive, qr, audio, video, doc
  i18n.ts                  23 locales + fallback
tools/                     hand-built showcase tools (dynamic imports)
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
npm install
npm run dev        # http://localhost:3000
npm run build      # static export → out/
npm run gen:sitemap
npx serve out      # or: python3 -m http.server -d out 4190
```

## Deploy to Cloudflare Pages

**Git integration (recommended, no VPS):**

1. Push this repository to GitHub.
2. Cloudflare Dashboard → Workers & Pages → Create → Pages → **Connect to Git**.
3. Framework preset **Next.js (Static HTML Export)**; build command
   `npm run build && npm run gen:sitemap`; output directory `out`.
4. Environment variables: `SITE_ORIGIN=https://your.domain`, `NODE_VERSION=22`.
5. Add your custom domain in Pages → Custom domains.

**CLI:**

```bash
npx wrangler pages deploy out --project-name jellykit-os
```

Static export means **no SSR, no API routes, no ISR** — which is exactly what keeps it deployable
on a free static host and keeps every file on the visitor's device.

## Verified behaviour

- Uploading a 96 KB PNG to the image compressor produces **one `blob:` request and no upload**.
- `/ar/` renders with `dir="rtl"` and `lang="ar"`.
- `/vendor/pdfjs/pdf.worker.min.mjs` is self-hosted, so PDF rendering works offline.
- `sw.js` registers in production and caches hashed assets cache-first.

## Attribution

The visual language and information architecture are studied from jellykit.site (by Abhinav Jha).
No source code was copied — the original site is closed and ships only minified client bundles.
Catalogue titles/descriptions are factual metadata about public tool pages.
