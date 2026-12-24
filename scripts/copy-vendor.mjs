#!/usr/bin/env node
/** Copies the PDF.js worker into public/ so /vendor/pdfjs works on a static host. */
import { copyFileSync, cpSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';

const root = process.cwd();
const targets = [
  ['node_modules/pdfjs-dist/build/pdf.worker.min.mjs', 'public/vendor/pdfjs/pdf.worker.min.mjs'],
  ['node_modules/pdfjs-dist/build/pdf.min.mjs', 'public/vendor/pdfjs/pdf.min.mjs'],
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
