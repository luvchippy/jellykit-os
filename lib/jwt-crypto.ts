export const JWT_ALGS = [
  'HS256', 'HS384', 'HS512',
  'RS256', 'RS384', 'RS512',
  'PS256', 'PS384', 'PS512',
  'ES256', 'ES384', 'ES512',
  'EdDSA',
] as const;

export type JwtAlg = (typeof JWT_ALGS)[number];

export function isJwtAlg(value: string): value is JwtAlg {
  return (JWT_ALGS as readonly string[]).includes(value);
}

export function b64urlFromBytes(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function b64urlEncodeText(text: string): string {
  return b64urlFromBytes(new TextEncoder().encode(text));
}

export function b64urlToBytes(input: string): Uint8Array {
  const normalized = input.replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function b64urlDecodeText(input: string): string {
  return new TextDecoder().decode(b64urlToBytes(input));
}

export function splitToken(token: string): { header: string; payload: string; signature: string } {
  const clean = token.trim().replace(/^Bearer\s+/i, '');
  const [header = '', payload = '', signature = ''] = clean.split('.');
  return { header, payload, signature };
}

export function decodeJsonPart(encoded: string): { ok: true; value: unknown; text: string } | { ok: false; error: string } {
  try {
    const text = b64urlDecodeText(encoded);
    const value = JSON.parse(text);
    return { ok: true, value, text };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

function hashFor(alg: string): 'SHA-256' | 'SHA-384' | 'SHA-512' {
  if (alg.endsWith('384')) return 'SHA-384';
  if (alg.endsWith('512')) return 'SHA-512';
  return 'SHA-256';
}

function hashLength(hash: string): number {
  return hash === 'SHA-384' ? 48 : hash === 'SHA-512' ? 64 : 32;
}

function pemToBuffer(pem: string): ArrayBuffer {
  const body = pem
    .replace(/-----BEGIN [^-]+-----/g, '')
    .replace(/-----END [^-]+-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

function keyBytes(key: string, base64: boolean): Uint8Array {
  if (!base64) return new TextEncoder().encode(key);
  try { return b64urlToBytes(key); } catch { return new TextEncoder().encode(key); }
}

function algParams(alg: JwtAlg, usage: 'verify' | 'sign'): { algorithm: AlgorithmIdentifier | RsaPssParams | EcdsaParams | HmacImportParams; importAlg: AlgorithmIdentifier | HmacImportParams | EcKeyImportParams | RsaHashedImportParams } {
  const hash = hashFor(alg);
  if (alg.startsWith('HS')) {
    return { algorithm: { name: 'HMAC', hash }, importAlg: { name: 'HMAC', hash } };
  }
  if (alg.startsWith('RS')) {
    return { algorithm: { name: 'RSASSA-PKCS1-v1_5', hash }, importAlg: { name: 'RSASSA-PKCS1-v1_5', hash } };
  }
  if (alg.startsWith('PS')) {
    return { algorithm: { name: 'RSA-PSS', saltLength: hashLength(hash) }, importAlg: { name: 'RSA-PSS', hash } };
  }
  if (alg.startsWith('ES')) {
    const namedCurve = alg === 'ES384' ? 'P-384' : alg === 'ES512' ? 'P-521' : 'P-256';
    return { algorithm: { name: 'ECDSA', hash }, importAlg: { name: 'ECDSA', namedCurve } };
  }
  return { algorithm: { name: 'Ed25519' } as AlgorithmIdentifier, importAlg: { name: 'Ed25519' } as AlgorithmIdentifier };
}

async function importJwtKey(alg: JwtAlg, key: string, usage: 'verify' | 'sign', keyIsBase64: boolean): Promise<CryptoKey> {
  const params = algParams(alg, usage);
  if (alg.startsWith('HS')) {
    return crypto.subtle.importKey('raw', keyBytes(key, keyIsBase64) as BufferSource, params.importAlg, false, [usage === 'verify' ? 'verify' : 'sign']);
  }
  const trimmed = key.trim();
  if (trimmed.startsWith('{')) {
    const jwk = JSON.parse(trimmed);
    return crypto.subtle.importKey('jwk', jwk, params.importAlg, false, [usage]);
  }
  const format = usage === 'verify' ? 'spki' : 'pkcs8';
  return crypto.subtle.importKey(format, pemToBuffer(trimmed), params.importAlg, false, [usage]);
}

export async function verifyJwtSignature(parts: { header: string; payload: string; signature: string }, alg: JwtAlg, key: string, keyIsBase64: boolean): Promise<{ ok: boolean; error?: string }> {
  try {
    const sig = b64urlToBytes(parts.signature);
    const data = new TextEncoder().encode(parts.header + '.' + parts.payload);
    const params = algParams(alg, 'verify');
    const cryptoKey = await importJwtKey(alg, key, 'verify', keyIsBase64);
    const valid = await crypto.subtle.verify(params.algorithm, cryptoKey, sig as BufferSource, data as BufferSource);
    return { ok: valid };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function signJwtParts(parts: { header: string; payload: string }, alg: JwtAlg, key: string, keyIsBase64: boolean): Promise<string> {
  const data = new TextEncoder().encode(parts.header + '.' + parts.payload);
  const params = algParams(alg, 'sign');
  const cryptoKey = await importJwtKey(alg, key, 'sign', keyIsBase64);
  const signature = await crypto.subtle.sign(params.algorithm, cryptoKey, data as BufferSource);
  return b64urlFromBytes(new Uint8Array(signature));
}

export function formatJwtTime(value: unknown): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  const date = new Date(value * 1000);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toISOString().slice(0, 19).replace('T', ' ') + ' UTC';
}
