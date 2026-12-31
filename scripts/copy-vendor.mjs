#!/usr/bin/env node
/** Copies the PDF.js worker into public/ so /vendor/pdfjs works on a static host. */
import { copyFileSync, cpSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';

const root = process.cwd();
const targets = [
  ['node_modules/pdfjs-dist/build/pdf.worker.min.mjs', 'public/vendor/pdfjs/pdf.worker.min.mjs'],
  ['node_modules/pdfjs-dist/build/pdf.min.mjs', 'public/vendor/pdfjs/pdf.min.mjs'],
  // PlantUML browser engine (@plantuml/core, MIT). Loaded on demand by the
  // PlantUML tool page: viz-global.js as a classic script, plantuml.js via a
  // native dynamic import; themes/emoji/openiconic are fetched lazily by the
  // engine from PLANTUML_STDLIB_BASE.
  ['node_modules/@plantuml/core/plantuml.js', 'public/vendor/plantuml/plantuml.js'],
  ['node_modules/@plantuml/core/viz-global.js', 'public/vendor/plantuml/viz-global.js'],
  ['node_modules/@plantuml/core/themes.js', 'public/vendor/plantuml/themes.js'],
  ['node_modules/@plantuml/core/emoji.js', 'public/vendor/plantuml/emoji.js'],
  ['node_modules/@plantuml/core/openiconic.js', 'public/vendor/plantuml/openiconic.js'],
  // 7-Zip WASM engine (LGPL / unRAR restriction): powers archive creation and
  // extraction for ZIP, 7Z, TAR, GZIP, TAR.GZ, RAR, XZ, BZIP2 and more.
  ['node_modules/7z-wasm/7zz.wasm', 'public/vendor/7z/7zz.wasm'],
];

for (const [from, to] of targets) {
  const src = join(root, from);
  if (!existsSync(src)) {
    console.warn('skip missing', from);
    continue;
  }
  mkdirSync(dirname(join(root, to)), { recursive: true });
  copyFileSync(src, join(root, to));
  console.log('copied', to, (statSync(join(root, to)).size / 1024).toFixed(0) + ' KB');
}

const dirs = [
  ['node_modules/pdfjs-dist/cmaps', 'public/vendor/pdfjs/cmaps'],
  ['node_modules/pdfjs-dist/standard_fonts', 'public/vendor/pdfjs/standard_fonts'],
  ['node_modules/pdfjs-dist/wasm', 'public/vendor/pdfjs/wasm'],
];
for (const [from, to] of dirs) {
  const src = join(root, from);
  if (!existsSync(src)) {
    console.warn('skip missing dir', from);
    continue;
  }
  mkdirSync(join(root, to), { recursive: true });
  cpSync(src, join(root, to), { recursive: true });
  console.log('copied dir', to);
}
