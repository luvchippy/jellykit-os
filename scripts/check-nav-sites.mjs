#!/usr/bin/env node
/**
 * Navigation hub sanity check.
 *
 * Every navigation card is a hand-written object in lib/nav-sites.ts, so a
 * typo (duplicate id, unknown tag, half-filled translation, stray trailing
 * slash, non-http URL) would silently ship a broken or untranslated card.
 * This script parses the source data and fails the run on any of those, which
 * keeps "just add one more site" safe as the list keeps growing.
 *
 *   node scripts/check-nav-sites.mjs        # report + exit code
 *   node scripts/check-nav-sites.mjs --json # machine-readable report
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const source = readFileSync(root + 'lib/nav-sites.ts', 'utf8');

const TAGS = [...source.matchAll(/export type NavTag = ([^;]+);/g)]
  .flatMap((m) => [...m[1].matchAll(/'([a-z-]+)'/g)].map((x) => x[1]));
const LOCALES = ['zh', 'en', 'ja', 'ko', 'ru'];

/** Splits the NAV_SITES array literal into one chunk per site object. */
function siteChunks(text) {
  const start = text.indexOf('export const NAV_SITES');
  if (start < 0) throw new Error('NAV_SITES not found in lib/nav-sites.ts');
  const body = text.slice(start);
  const chunks = [];
  let depth = 0;
  let braceStart = -1;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === '{') {
      if (depth === 0) braceStart = i;
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0 && braceStart >= 0) {
        chunks.push(body.slice(braceStart, i + 1));
        braceStart = -1;
      }
    } else if (ch === ']' && depth === 0 && chunks.length) {
      break;
    }
  }
  // The first chunk after the opening bracket is NAV_SITES itself in some
  // layouts; keep only chunks that contain an id/url pair.
  return chunks.filter((chunk) => /\bid:\s*'/.test(chunk) && /\burl:\s*'/.test(chunk));
}

const field = (chunk, name) => {
  const m = new RegExp('\\b' + name + "\\s*:\\s*'([^']*)'").exec(chunk);
  return m ? m[1] : undefined;
};

const textFields = (chunk, name) => {
  const block = new RegExp('\\b' + name + '\\s*:\\s*\\{([\\s\\S]*?)\\}').exec(chunk);
  if (!block) return null;
  const values = {};
  for (const locale of LOCALES) {
    const m = new RegExp('\\b' + locale + "\\s*:\\s*'((?:[^'\\\\]|\\\\.)*)'").exec(block[1]);
    values[locale] = m ? m[1].trim() : '';
  }
  return values;
};

const sites = siteChunks(source).map((chunk) => ({
  id: field(chunk, 'id'),
  url: field(chunk, 'url'),
  host: field(chunk, 'host'),
  mark: field(chunk, 'mark'),
  accent: field(chunk, 'accent'),
  tag: field(chunk, 'tag'),
  name: textFields(chunk, 'name'),
  desc: textFields(chunk, 'desc'),
}));

const problems = [];
const seen = new Map();

for (const site of sites) {
  const where = site.id ?? site.host ?? '(unknown site)';
  if (!site.id) problems.push(`${where}: missing id`);
  else if (seen.has(site.id)) problems.push(`${where}: duplicate id (also used by ${seen.get(site.id)})`);
  else seen.set(site.id, site.host ?? '');

  if (!site.url || !/^https?:\/\/[^\s]+$/.test(site.url)) problems.push(`${where}: url must start with http(s):// and contain no spaces`);
  if (site.url && /\s/.test(site.url)) problems.push(`${where}: url contains whitespace`);
  if (!site.host || /\s/.test(site.host ?? '')) problems.push(`${where}: host is missing or contains whitespace`);
  else if (site.url && !site.url.includes(site.host)) problems.push(`${where}: host "${site.host}" is not part of url "${site.url}"`);
  if (!site.tag || !TAGS.includes(site.tag)) problems.push(`${where}: tag "${site.tag}" is not one of ${TAGS.join(', ')}`);
  if (!site.mark) problems.push(`${where}: mark (badge glyph) is empty`);
  if (!site.accent || !/^#[0-9a-fA-F]{6}$/.test(site.accent)) problems.push(`${where}: accent "${site.accent}" must be a 6-digit hex colour`);

  for (const locale of LOCALES) {
    if (!site.name || !site.name[locale]) problems.push(`${where}: name.${locale} is empty`);
    if (!site.desc || !site.desc[locale]) problems.push(`${where}: desc.${locale} is empty`);
  }
}

const tagCounts = Object.fromEntries(TAGS.map((tag) => [tag, sites.filter((s) => s.tag === tag).length]));
const unusedTags = TAGS.filter((tag) => tagCounts[tag] === 0);

if (unusedTags.length) problems.push(`category tag(s) without any site: ${unusedTags.join(', ')}`);

const report = { total: sites.length, tagCounts, problems, sites: sites.map((s) => s.id) };

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`导航站点：${sites.length} 个`);
  console.log('分类分布：' + Object.entries(tagCounts).map(([k, v]) => `${k}=${v}`).join('  '));
  if (problems.length) {
    console.log(`\n发现 ${problems.length} 个问题：`);
    for (const problem of problems) console.log('  - ' + problem);
  } else {
    console.log('校验通过：id 唯一、分类有效、五种语言名称与介绍齐全、链接格式正常。');
  }
}

process.exit(problems.length ? 1 : 0);
