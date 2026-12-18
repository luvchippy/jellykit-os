const HEX = '0123456789abcdef';

export function uuidv4(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-' + hex.slice(12, 16) + '-' + hex.slice(16, 20) + '-' + hex.slice(20);
}

const ALPHABET = 'useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict';
export function nanoid(size = 21): string {
  const bytes = crypto.getRandomValues(new Uint8Array(size));
  return Array.from(bytes, (b) => ALPHABET[b & 63]).join('');
}

export function randomString(length: number, charset: string): string {
  const bytes = crypto.getRandomValues(new Uint32Array(length));
  return Array.from(bytes, (b) => charset[b % charset.length]).join('');
}

export function randomHex(bytes = 16): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, '0')).join('');
}

export const randomBase64 = (bytes = 24): string => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(bytes))));

const WORDS = 'amber anchor apple arrow atlas aurora basil beacon berry birch blaze bloom bolt boulder breeze bridge brook canyon cedar chalk cipher clover comet copper coral creek crest crystal dawn delta drift dusk ember falcon fern field flint forge frost galaxy garnet glacier glade granite harbor hazel heron hollow honey indigo iris ivory jade jasper jungle kettle lagoon lantern lark lava leaf lily linen lunar maple marble meadow meteor mint mirror mist moss nectar nickel night noble north oak ocean olive onyx opal orbit orchid osprey pebble pepper pine pixel plum polar pond prairie prism quartz quill rain raven reef ridge river robin rose ruby sail salt sand sapphire shadow shell silver sky slate snow solar spark spruce star steam steel stone storm summit sun swan tide timber topaz trail tulip tundra umber valley vapor velvet violet wave willow wind winter wolf wood zephyr zinc'.split(' ');

export function passphrase(words = 4, separator = '-'): string {
  const pool = [...WORDS];
  const out: string[] = [];
  const random = crypto.getRandomValues(new Uint32Array(words));
  for (let i = 0; i < words; i++) out.push(pool[random[i] % pool.length]);
  return out.join(separator);
}

export function password(length = 20, opts: { lower: boolean; upper: boolean; digits: boolean; symbols: boolean }): string {
  let charset = '';
  if (opts.lower) charset += 'abcdefghijkmnopqrstuvwxyz';
  if (opts.upper) charset += 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  if (opts.digits) charset += '23456789';
  if (opts.symbols) charset += '!@#$%^&*()-_=+[]{};:,.?/';
  if (!charset) charset = 'abcdefghijkmnopqrstuvwxyz23456789';
  return randomString(length, charset);
}

export function passwordStrength(value: string): { score: number; label: string; entropy: number } {
  let pool = 0;
  if (/[a-z]/.test(value)) pool += 26;
  if (/[A-Z]/.test(value)) pool += 26;
  if (/\d/.test(value)) pool += 10;
  if (/[^\w\s]/.test(value)) pool += 33;
  const entropy = value.length * Math.log2(Math.max(2, pool));
  const score = Math.max(0, Math.min(4, Math.floor(entropy / 25)));
  const labels = ['very weak', 'weak', 'fair', 'strong', 'very strong'];
  return { score, label: labels[score], entropy: Math.round(entropy) };
}

export async function sha(algo: string, data: BufferSource): Promise<string> {
  const buf = await crypto.subtle.digest(algo, data);
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hmac(algo: string, keyText: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(keyText), { name: 'HMAC', hash: algo }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32Encode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}

export async function totp(secret: string, period = 30, digits = 6): Promise<string> {
  const clean = secret.replace(/\s+/g, '').toUpperCase().replace(/=+$/, '');
  const keyBytes: number[] = [];
  let bits = 0;
  let value = 0;
  for (const c of clean) {
    const idx = B32.indexOf(c);
    if (idx < 0) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) { keyBytes.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  const key = await crypto.subtle.importKey('raw', new Uint8Array(keyBytes), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const counter = Math.floor(Date.now() / 1000 / period);
  const buf = new ArrayBuffer(8);
  const view = new DataView(buf);
  view.setUint32(4, counter);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, buf));
  const offset = sig[sig.length - 1] & 15;
  const code = (((sig[offset] & 127) << 24) | (sig[offset + 1] << 16) | (sig[offset + 2] << 8) | sig[offset + 3]) % Math.pow(10, digits);
  return String(code).padStart(digits, '0');
}

export async function aesEncrypt(text: string, pass: string): Promise<string> {
  const enc = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, keyMaterial, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(text)));
  const packed = new Uint8Array(salt.length + iv.length + cipher.length);
  packed.set(salt, 0);
  packed.set(iv, salt.length);
  packed.set(cipher, salt.length + iv.length);
  return 'JK1:' + btoa(String.fromCharCode(...packed));
}

export async function aesDecrypt(payload: string, pass: string): Promise<string> {
  const raw = payload.trim().replace(/^JK1:/, '');
  const bytes = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0));
  const salt = bytes.slice(0, 16);
  const iv = bytes.slice(16, 28);
  const data = bytes.slice(28);
  const keyMaterial = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, keyMaterial, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data));
}

export function decodeJwt(token: string): string {
  const parts = token.trim().split('.');
  if (parts.length < 2) return 'Not a JWT';
  const decode = (part: string) => {
    try {
      const padded = part.replace(/-/g, '+').replace(/_/g, '/');
      return JSON.stringify(JSON.parse(decodeURIComponent(escape(atob(padded)))), null, 2);
    } catch { return '(unreadable)'; }
  };
  return 'HEADER\n' + decode(parts[0]) + '\n\nPAYLOAD\n' + decode(parts[1]) + '\n\nSIGNATURE\n' + (parts[2] ?? '');
}

export async function keyPair(kind: 'rsa' | 'ec'): Promise<string> {
  const algo = kind === 'ec' ? { name: 'ECDSA', namedCurve: 'P-256' } : { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
  const pair = await crypto.subtle.generateKey(algo as RsaHashedKeyGenParams, true, kind === 'ec' ? ['sign', 'verify'] : ['sign', 'verify']);
  const exportKey = async (key: CryptoKey, type: 'spki' | 'pkcs8') => {
    const der = new Uint8Array(await crypto.subtle.exportKey(type, key));
    const b64 = btoa(String.fromCharCode(...der));
    const lines = b64.match(/.{1,64}/g) ?? [];
    return '-----BEGIN ' + (type === 'spki' ? 'PUBLIC' : 'PRIVATE') + ' KEY-----\n' + lines.join('\n') + '\n-----END ' + (type === 'spki' ? 'PUBLIC' : 'PRIVATE') + ' KEY-----';
  };
  return (await exportKey(pair.publicKey, 'spki')) + '\n\n' + (await exportKey(pair.privateKey, 'pkcs8'));
}
