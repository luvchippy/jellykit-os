/** Preview helpers for files extracted from an archive. Pure functions only. */

export type PreviewKind = 'image' | 'audio' | 'video' | 'pdf' | 'markdown' | 'html' | 'json' | 'csv' | 'code' | 'text' | 'binary';

export interface PreviewInfo {
  kind: PreviewKind;
  mime?: string;
  /** highlight.js language id (CodeBlock knows bash, json, python, ...). */
  lang?: string;
}

const IMAGE: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', jfif: 'image/jpeg', gif: 'image/gif',
  webp: 'image/webp', bmp: 'image/bmp', svg: 'image/svg+xml', ico: 'image/x-icon', avif: 'image/avif',
};
const AUDIO: Record<string, string> = {
  mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', oga: 'audio/ogg', m4a: 'audio/mp4',
  flac: 'audio/flac', aac: 'audio/aac', opus: 'audio/ogg',
};
const VIDEO: Record<string, string> = {
  mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', ogv: 'video/ogg', mov: 'video/quicktime',
};
const CODE_LANG: Record<string, string> = {
  js: 'javascript', mjs: 'javascript', cjs: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript',
  json: 'json', xml: 'xml', html: 'xml', htm: 'xml', xhtml: 'xml', svg: 'xml',
  css: 'css', scss: 'css', less: 'css', md: 'markdown', markdown: 'markdown',
  py: 'python', sh: 'bash', bash: 'bash', zsh: 'bash', ps1: 'powershell', bat: 'powershell', cmd: 'powershell',
  sql: 'sql', yml: 'yaml', yaml: 'yaml', ini: 'ini', toml: 'ini', conf: 'ini', cfg: 'ini',
};
const TEXT_EXT = new Set([
  'txt', 'log', 'csv', 'tsv', 'ini', 'conf', 'cfg', 'yml', 'yaml', 'toml', 'xml', 'css', 'scss', 'less',
  'js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx', 'py', 'rb', 'go', 'rs', 'java', 'c', 'h', 'cpp', 'hpp', 'cs', 'php',
  'sh', 'bash', 'zsh', 'ps1', 'bat', 'cmd', 'sql', 'tex', 'env', 'gitignore', 'properties', 'gradle', 'kt', 'swift',
]);

export function extOf(path: string): string {
  const base = path.split('/').pop() ?? path;
  const lower = base.toLowerCase();
  if (lower.endsWith('.tar.gz')) return 'tar.gz';
  if (lower.endsWith('.tar.bz2')) return 'tar.bz2';
  const dot = lower.lastIndexOf('.');
  return dot >= 0 ? lower.slice(dot + 1) : '';
}

export function previewInfoFor(path: string): PreviewInfo {
  const ext = extOf(path);
  if (IMAGE[ext]) return { kind: 'image', mime: IMAGE[ext] };
  if (AUDIO[ext]) return { kind: 'audio', mime: AUDIO[ext] };
  if (VIDEO[ext]) return { kind: 'video', mime: VIDEO[ext] };
  if (ext === 'pdf') return { kind: 'pdf', mime: 'application/pdf' };
  if (ext === 'md' || ext === 'markdown') return { kind: 'markdown', lang: 'markdown' };
  if (ext === 'html' || ext === 'htm' || ext === 'xhtml') return { kind: 'html', lang: 'xml' };
  if (ext === 'json') return { kind: 'json', lang: 'json' };
  if (ext === 'csv' || ext === 'tsv') return { kind: 'csv' };
  if (ext === 'svg') return { kind: 'image', mime: 'image/svg+xml' };
  if (CODE_LANG[ext]) return { kind: 'code', lang: CODE_LANG[ext] };
  if (TEXT_EXT.has(ext)) return { kind: 'text', lang: 'plaintext' };
  // Unknown extension: let the caller sniff the bytes (text vs binary).
  return { kind: 'binary' };
}

const utf8 = new TextDecoder('utf-8', { fatal: false });
const MAX_TEXT_BYTES = 512 * 1024;

/** Decodes a file as UTF-8 text and estimates whether it is actually binary. */
export function decodeArchiveText(data: Uint8Array, maxBytes = MAX_TEXT_BYTES): { text: string; truncated: boolean; binary: boolean } {
  const slice = data.subarray(0, Math.min(data.byteLength, maxBytes));
  let suspicious = 0;
  const scan = Math.min(slice.byteLength, 4096);
  for (let i = 0; i < scan; i++) {
    const b = slice[i];
    if (b === 0) { suspicious += 4; continue; }
    if (b < 7 || (b > 13 && b < 32 && b !== 27)) suspicious += 1;
  }
  const binary = slice.byteLength > 0 && suspicious / Math.max(1, scan) > 0.08;
  return { text: utf8.decode(slice), truncated: data.byteLength > maxBytes, binary };
}

/** Simple CSV/TSV preview parser (handles quoted fields and escaped quotes). */
export function parseDelimitedPreview(text: string, delimiter: string, maxRows = 80, maxCols = 24): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length && rows.length < maxRows; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += ch;
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === delimiter) {
      row.push(cell); cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.length > 1 || row[0] !== '') rows.push(row.slice(0, maxCols));
      row = [];
    } else {
      cell += ch;
    }
  }
  if ((cell !== '' || row.length > 0) && rows.length < maxRows) {
    row.push(cell);
    rows.push(row.slice(0, maxCols));
  }
  return rows;
}
