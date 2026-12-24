# Vendored ToolBox tool implementations

This directory contains the tool definitions, UI components and canvas/WebAssembly engines copied from the open-source ToolBox project:

- Source: https://github.com/jellykitsite/jellykitsite.github.io
- License: MIT (see `toolbox/LICENSE`)
- Vendor date: 2026-12-23

`toolbox/registry.ts` statically imports the batch definition files so Next.js can map a Jellykit tool id to its upstream `ToolDefinition`. `components/ToolboxTool.tsx` loads the matching batch UI module and renders it inside the Jellykit tool workspace. Jellykit's own `components/ShellClient.tsx` and `components/ToolShell.tsx` still provide the navigation, header, status bar and SEO docs; `app/toolbox.css` maps the upstream design tokens onto Jellykit's warm-paper palette and Liquid Glass skin.

Local modifications made after copying:

- `toolbox/utils/assets.ts`: removed the Vite-only `import.meta.env.BASE_URL` lookup.
- `toolbox/components/shell/ToolShell.tsx`: reduced to the `useToolShell` context provider required by tool components.
- PDF.js public asset paths changed from `/pdfjs/...` to `/vendor/pdfjs/...` (assets are copied by `scripts/copy-vendor.mjs`).
- TypeScript compatibility patches for pdfjs-dist 6 and gifenc/omggif/upng-js (`toolbox/vendor.d.ts`).
- `next.config.mjs` aliases `blake3-wasm/browser.js` to `toolbox/utils/blake3-shim.ts` (same alias the upstream Vite config uses).
