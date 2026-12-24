import { resolverBase } from './resolver-client';

/** Ultimate placeholder when neither the Worker nor the build provides an image host. */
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

/** Optional build-time value from the site build env `imagebed` (next.config.mjs). */
export const FALLBACK_IMAGEBED = normalizeImagebedUrl(process.env.JK_IMAGEBED);

let pending: Promise<string> | null = null;

/**
 * Reads the homepage image-host link from the Cloudflare Worker (`GET /api/config`).
 * The Worker exposes its plain (non-secret) `imagebed` variable there, so the link
 * follows whatever is configured in `worker/wrangler.toml` / the dashboard without
 * rebuilding the static site. Falls back to the build-time `imagebed` env value
 * (if any) and then to DEFAULT_IMAGEBED when the Worker is unreachable or the value
 * is missing or invalid. The request is shared between the homepage button and the
 * About link and cached for the page lifetime.
 */
export function fetchImagebed(): Promise<string> {
  if (pending) return pending;
  pending = (async () => {
    const base = resolverBase();
    if (!base) return FALLBACK_IMAGEBED;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch(base + '/api/config', { signal: controller.signal, cache: 'no-store' });
      if (!response.ok) return FALLBACK_IMAGEBED;
      const data: unknown = await response.json();
      const raw = data && typeof data === 'object' ? (data as { imagebed?: unknown }).imagebed : undefined;
      return raw === undefined || raw === null || raw === '' ? FALLBACK_IMAGEBED : normalizeImagebedUrl(raw);
    } catch {
      return FALLBACK_IMAGEBED;
    } finally {
      clearTimeout(timer);
    }
  })();
  return pending;
}
