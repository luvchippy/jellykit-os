export const toWords = (s: string): string[] => s.match(/[A-Za-z0-9]+|[\u4e00-\u9fff]/g) ?? [];

export function changeCase(text: string, kind: string): string {
  const words = toWords(text);
  switch (kind) {
    case 'upper': return text.toUpperCase();
    case 'lower': return text.toLowerCase();
    case 'title': return text.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
    case 'sentence': return text.toLowerCase().replace(/(^\s*|[.!?]\s+)([a-z])/g, (_, p, c) => p + c.toUpperCase());
    case 'camel': return words.map((w, i) => (i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase())).join('');
    case 'pascal': return words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('');
    case 'snake': return words.map((w) => w.toLowerCase()).join('_');
    case 'kebab': return words.map((w) => w.toLowerCase()).join('-');
    case 'constant': return words.map((w) => w.toUpperCase()).join('_');
    case 'dot': return words.map((w) => w.toLowerCase()).join('.');
    case 'path': return words.map((w) => w.toLowerCase()).join('/');
    default: return text;
  }
}

export function reverseLines(text: string): string {
  return text.split('\n').reverse().join('\n');
}

export function sortLines(text: string, mode = 'asc'): string {
  const lines = text.split('\n');
  lines.sort((a, b) => (mode === 'desc' ? b.localeCompare(a) : a.localeCompare(b)));
  return lines.join('\n');
}

export function shuffleLines(text: string): string {
  const lines = text.split('\n');
  for (let i = lines.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [lines[i], lines[j]] = [lines[j], lines[i]];
  }
  return lines.join('\n');
}

export const dedupeLines = (text: string): string => [...new Set(text.split('\n'))].join('\n');
export const removeEmptyLines = (text: string): string => text.split('\n').filter((l) => l.trim() !== '').join('\n');
export const trimWhitespace = (text: string): string => text.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim();
export const stripHtml = (text: string): string => text.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ');

export function slugify(text: string): string {
  return text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-').replace(/^-+|-+$/g, '');
}

export function extract(text: string, kind: string, unique = true): string {
  const patterns: Record<string, RegExp> = {
    emails: /[\w.+-]+@[\w-]+\.[\w.]+/g,
    urls: /https?:\/\/[^\s)]+/g,
    hashtags: /#[\w\u4e00-\u9fff]+/g,
    mentions: /@[\w.]+/g,
    numbers: /-?\d+(?:\.\d+)?/g,
    phones: /\+?\d[\d\s().-]{6,}\d/g,
  };
  const found = text.match(patterns[kind]) ?? [];
  return (unique ? [...new Set(found)] : found).join('\n');
}

export function stats(text: string) {
  const chars = [...text].length;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const cjk = (text.match(/[\u4e00-\u9fff]/g) ?? []).length;
  return {
    chars,
    noSpaces: text.replace(/\s/g, '').length,
    words,
    cjk,
    lines: text ? text.split(/\r?\n/).length : 0,
    paragraphs: text.split(/\n\s*\n/).filter((p) => p.trim()).length,
    sentences: (text.match(/[.!?。！？]+/g) ?? []).length,
    bytes: new TextEncoder().encode(text).length,
    readingMinutes: Math.max(1, Math.ceil(words / 220)),
  };
}

const WIDE: Record<string, string> = { a: 'ａ', b: 'ｂ', c: 'ｃ', d: 'ｄ', e: 'ｅ', f: 'ｆ', g: 'ｇ', h: 'ｈ', i: 'ｉ', j: 'ｊ', k: 'ｋ', l: 'ｌ', m: 'ｍ', n: 'ｎ', o: 'ｏ', p: 'ｐ', q: 'ｑ', r: 'ｒ', s: 'ｓ', t: 'ｔ', u: 'ｕ', v: 'ｖ', w: 'ｗ', x: 'ｘ', y: 'ｙ', z: 'ｚ', A: 'Ａ', B: 'Ｂ', C: 'Ｃ', D: 'Ｄ', E: 'Ｅ', F: 'Ｆ', G: 'Ｇ', H: 'Ｈ', I: 'Ｉ', J: 'Ｊ', K: 'Ｋ', L: 'Ｌ', M: 'Ｍ', N: 'Ｎ', O: 'Ｏ', P: 'Ｐ', Q: 'Ｑ', R: 'Ｒ', S: 'Ｓ', T: 'Ｔ', U: 'Ｕ', V: 'Ｖ', W: 'Ｗ', X: 'Ｘ', Y: 'Ｙ', Z: 'Ｚ', '0': '０', '1': '１', '2': '２', '3': '３', '4': '４', '5': '５', '6': '６', '7': '７', '8': '８', '9': '９', ' ': '　' };

export const fancy = (text: string, kind: string): string => {
  if (kind === 'wide' || kind === 'small-caps') {
    const table = kind === 'wide' ? WIDE : { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' } as Record<string, string>;
    return [...text].map((c) => table[c] ?? (kind === 'small-caps' ? c.toUpperCase() : c)).join('');
  }
  if (kind === 'upside-down') {
    const map: Record<string, string> = { a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z' };
    return [...text].reverse().map((c) => map[c.toLowerCase()] ?? c).join('');
  }
  if (kind === 'bold' || kind === 'italic' || kind === 'strikethrough' || kind === 'cursive' || kind === 'bubble' || kind === 'dot') {
    const maps: Record<string, string> = {
      bold: '𝐀𝐁𝐂𝐃𝐄𝐅𝐆𝐇𝐈𝐉𝐊𝐋𝐌𝐍𝐎𝐏𝐐𝐑𝐒𝐓𝐔𝐕𝐖𝐗𝐘𝐙',
      italic: '𝐴𝐵𝐶𝐷𝐸𝐹𝐺𝐻𝐼𝐽𝐾𝐿𝑀𝑁𝑂𝑃𝑄𝑅𝑆𝑇𝑈𝑉𝑊𝑋𝑌𝑍',
      cursive: '𝒜𝐵𝒞𝒟𝐸𝐹𝒢𝐻𝐼𝒥𝒦𝐿𝑀𝒩𝒪𝒫𝒬𝑅𝒮𝒯𝒰𝒱𝒲𝒳𝒴𝒵',
      strikethrough: 'A̶B̶C̶D̶E̶F̶G̶H̶I̶J̶K̶L̶M̶N̶O̶P̶Q̶R̶S̶T̶U̶V̶W̶X̶Y̶Z̶',
      bubble: 'ⒶⒷⒸⒹⒺⒻⒼⒽⒾⒿⓀⓁⓂⓃⓄⓅⓆⓇⓈⓉⓊⓋⓌⓍⓎⓏ',
      dot: '🅐🅑🅒🅓🅔🅕🅖🅗🅘🅙🅚🅛🅜🅝🅞🅟🅠🅡🅢🅣🅤🅥🅦🅧🅨🅩',
    };
    const alphabet = maps[kind];
    const letters = [...alphabet];
    return [...text].map((c) => {
      const i = c.toUpperCase().charCodeAt(0) - 65;
      return i >= 0 && i < 26 ? letters[i] : c;
    }).join('');
  }
  return text;
};

export const LOREM = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.';

export function diffLines(a: string, b: string) {
  const left = a.split('\n');
  const right = b.split('\n');
  const rows: { type: 'same' | 'add' | 'del'; text: string }[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length || j < right.length) {
    if (left[i] === right[j]) { rows.push({ type: 'same', text: left[i] }); i++; j++; }
    else if (left[i] === undefined) { rows.push({ type: 'add', text: right[j++] }); }
    else if (right[j] === undefined) { rows.push({ type: 'del', text: left[i++] }); }
    else if (left.slice(i).includes(right[j])) { rows.push({ type: 'del', text: left[i++] }); }
    else { rows.push({ type: 'add', text: right[j++] }); }
  }
  return rows;
}
