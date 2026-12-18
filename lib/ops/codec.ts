const bytesToBinary = (bytes: Uint8Array): string => Array.from(bytes, (b) => String.fromCharCode(b)).join('');

export const b64encode = (text: string): string => btoa(bytesToBinary(new TextEncoder().encode(text)));
export const b64decode = (text: string): string => new TextDecoder().decode(Uint8Array.from(atob(text.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

export const hexEncode = (text: string): string => [...new TextEncoder().encode(text)].map((b) => b.toString(16).padStart(2, '0')).join(' ');
export const hexDecode = (text: string): string => new TextDecoder().decode(Uint8Array.from(text.trim().split(/[\s,]+/).filter(Boolean).map((h) => parseInt(h, 16))));

export const binaryEncode = (text: string): string => [...new TextEncoder().encode(text)].map((b) => b.toString(2).padStart(8, '0')).join(' ');
export const binaryDecode = (text: string): string => new TextDecoder().decode(Uint8Array.from(text.trim().split(/\s+/).filter(Boolean).map((b) => parseInt(b, 2))));

export const octalEncode = (text: string): string => [...new TextEncoder().encode(text)].map((b) => b.toString(8)).join(' ');
export const octalDecode = (text: string): string => new TextDecoder().decode(Uint8Array.from(text.trim().split(/\s+/).filter(Boolean).map((b) => parseInt(b, 8))));

const MORSE: Record<string, string> = { a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..', '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.' };
export const morseEncode = (text: string): string => text.toLowerCase().split('').map((c) => (c === ' ' ? '/' : MORSE[c] ?? '')).join(' ');
export const morseDecode = (text: string): string => {
  const reverse = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));
  return text.trim().split(/\s+/).map((c) => (c === '/' ? ' ' : reverse[c] ?? '')).join('');
};

export const htmlEncode = (text: string): string => text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const HTML_MAP: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };
export const htmlDecode = (text: string): string => text.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e: string) => HTML_MAP[e] ?? '&' + e + ';');

export const rot13 = (text: string): string => text.replace(/[a-zA-Z]/g, (c) => String.fromCharCode((c <= 'Z' ? 90 : 122) >= c.charCodeAt(0) + 13 ? c.charCodeAt(0) + 13 : c.charCodeAt(0) - 13));

export const unicodeEscape = (text: string): string => [...text].map((c) => (c.charCodeAt(0) > 126 ? '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0') : c)).join('');
export const unicodeUnescape = (text: string): string => text.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));

export function codePoints(text: string): string {
  return [...text].map((c) => 'U+' + c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0') + ' ' + c).join('\n');
}

export function asciiTable(): string {
  const rows = ['DEC HEX OCT BIN CHR'];
  for (let i = 0; i < 128; i++) {
    rows.push(String(i).padStart(3) + ' ' + i.toString(16).padStart(2, '0') + ' ' + i.toString(8).padStart(3, '0') + ' ' + i.toString(2).padStart(7, '0') + ' ' + (i < 33 ? '·' : String.fromCharCode(i)));
  }
  return rows.join('\n');
}

export const escapeJsonString = (text: string): string => JSON.stringify(text).slice(1, -1);
export const unescapeJsonString = (text: string): string => {
  try { return JSON.parse('"' + text.replace(/"/g, '\\"') + '"'); } catch { return text; }
};
