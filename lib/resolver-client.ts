export interface ResolvedMedia {
  type: 'video' | 'image' | 'audio' | 'hls' | string;
  quality?: string;
  label?: string;
  url: string;
  downloadUrl: string;
  filename: string;
}

export interface ResolvedResult {
  ok: boolean;
  platform?: string;
  platformName?: string;
  title?: string;
  desc?: string;
  author?: string;
  thumbnail?: string;
  media?: ResolvedMedia[];
  sourceUrl?: string;
  notice?: string;
  error?: string;
}

declare global {
  interface Window { __JK_RESOLVER_BASE__?: string; }
}

/**
 * Base URL of the Cloudflare Worker. `public/resolver-config.js` can set it at
 * runtime; the build-time `resolver_base` environment variable (next.config.mjs)
 * is used as a fallback for self-hosters that prefer deployment env over editing
 * the file.
 */
export function resolverBase(): string {
  if (typeof window === 'undefined') return '';
  const raw = window.__JK_RESOLVER_BASE__ || process.env.JK_RESOLVER_BASE || '';
  return raw.replace(/\/$/, '');
}

export async function resolveUrl(url: string): Promise<ResolvedResult> {
  // Empty base = same-origin /api/resolve (the default deployment is one Worker
  // that serves both the static site and the API). A non-empty base points at
  // a separately deployed API Worker (public/resolver-config.js or resolver_base).
  const base = resolverBase();
  const endpoint = (base || '') + '/api/resolve';
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
  } catch {
    throw new Error('无法连接解析服务，请检查网络或服务端配置');
  }
  // A static-only host has no /api/resolve and answers 404: surface the friendly
  // "not configured" message instead of a JSON parse error.
  if (!base && response.status === 404) throw new Error('RESOLVER_NOT_CONFIGURED');
  let data: ResolvedResult;
  try { data = await response.json(); } catch { throw new Error('解析服务返回了无法读取的内容'); }
  if (!response.ok && data.ok !== false) return { ok: false, error: '解析服务返回 HTTP ' + response.status };
  return data;
}
