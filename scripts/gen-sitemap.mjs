#!/usr/bin/env node
/**
 * Emits out/sitemap.xml (and a sitemap index once the list gets large).
 * Static export cannot ship a runtime sitemap route, so we generate it after build.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const origin = (process.env.SITE_ORIGIN || 'https://example.com').replace(/\/$/, '');
const root = fileURLToPath(new URL('..', import.meta.url));
const registry = readFileSync(root + 'lib/registry.ts', 'utf8');
const ids = [...registry.matchAll(/t\("([a-z0-9-]+)"/g)].map((m) => m[1]);
const cats = ['images', 'pdf', 'data', 'developer', 'text', 'design', 'business', 'social', 'security', 'files', 'utilities', 'media'];
const locales = [...readFileSync(root + 'lib/i18n.ts', 'utf8').matchAll(/\{ code: '([a-z]{2})'/g)].map((m) => m[1]);

const urls = new Set();
urls.add('/');
urls.add('/docs/');
for (const cat of cats) urls.add('/' + cat + '/');
for (const id of ids) urls.add('/tools/' + id + '/');
for (const code of locales) {
  if (code === 'zh') continue;
  urls.add('/' + code + '/');
  urls.add('/' + code + '/docs/');
  for (const cat of cats) urls.add('/' + code + '/' + cat + '/');
  for (const id of ids) urls.add('/' + code + '/tools/' + id + '/');
}

const list = [...urls];
const chunks = [];
for (let i = 0; i < list.length; i += 40000) chunks.push(list.slice(i, i + 40000));
const out = root + 'out/';
if (!existsSync(out)) { console.error('out/ not found - run next build first'); process.exit(1); }

const head = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
const body = (items) => items.map((p) => '  <url><loc>' + origin + p + '</loc></url>').join('\n');
const write = (name, content) => writeFileSync(out + name, content);

if (chunks.length === 1) {
  write('sitemap.xml', head + body(chunks[0]) + '\n</urlset>\n');
  console.log('sitemap.xml', list.length, 'urls');
} else {
  chunks.forEach((items, i) => write('sitemap-' + (i + 1) + '.xml', head + body(items) + '\n</urlset>\n'));
  write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + chunks.map((_, i) => '  <sitemap><loc>' + origin + '/sitemap-' + (i + 1) + '.xml</loc></sitemap>').join('\n') + '\n</sitemapindex>\n');
  console.log('sitemap index', chunks.length, 'files', list.length, 'urls');
}
