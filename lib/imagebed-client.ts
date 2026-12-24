import { resolverBase } from './resolver-client';

/** Placeholder used until the Worker returns a configured `imagebed` value. */
export const DEFAULT_IMAGEBED = 'https://example.com';

/** Accepts only absolute http(s) URLs; anything else falls back to the placeholder. */
export function normalizeImagebedUrl(raw: unknown): string {
  if (typeof raw !== 'string') return DEFAULT_IMAGEBED;
  const value = raw.trim();
  if (!value) return DEFAULT_IMAGEBED;
  try {
    const url = new URL(value);
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.toString();
  } catch {
    /* invalid URL → fall back */
  }
  return DEFAULT_IMAGEBED;
}

/** Host (with port, when present) shown in the button label. */
export function imagebedHost(url: string): string {
  try {
    return new URL(url).host || 'example.com';
  } catch {
    return 'example.com';
  }
}

/**
 * Reads the homepage image-host link from the Cloudflare Worker (`GET /api/config`).
 * The Worker exposes its plain (non-secret) `imagebed` environment variable there,
 * so site owners can point the button at their own image host without rebuilding
 * the static site. Falls back to DEFAULT_IMAGEBED when the Worker is unreachable
 * or not configured.
 */
export async function fetchImagebed(): Promise<string> {
  const base = resolverBase();
  if (!base) return DEFAULT_IMAGEBED;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(base + '/api/config', { signal: controller.signal });
    if (!response.ok) return DEFAULT_IMAGEBED;
    const data: unknown = await response.json();
    return normalizeImagebedUrl(data && typeof data === 'object' ? (data as { imagebed?: unknown }).imagebed : undefined);
  } catch {
    return DEFAULT_IMAGEBED;
  } finally {
    clearTimeout(timer);
  }
}
