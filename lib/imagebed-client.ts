/**
 * Image host used when the build-time `imagebed` env var is unset or invalid.
 * The dev deployment ships the author's own host; override it with the
 * `imagebed` build variable to point at your own.
 */
export const DEFAULT_IMAGEBED = 'https://img.luvz.top';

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
    return new URL(url).host || 'img.luvz.top';
  } catch {
    return 'img.luvz.top';
  }
}

/**
 * Image-host link for the homepage button, taken from the build-time `imagebed`
 * environment variable (see next.config.mjs). Set `imagebed` = https://your-image-host
 * as a build variable (Cloudflare Workers Builds / CI env) — then rebuild and redeploy.
 * When unset or not an http(s) URL, it defaults to https://img.luvz.top
 * (see DEFAULT_IMAGEBED).
 */
export const IMAGEBED_URL = normalizeImagebedUrl(process.env.JK_IMAGEBED);
