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

/** Base URL of the Cloudflare Worker, read from /resolver-config.js at runtime. */
export function resolverBase(): string {
  if (typeof window === 'undefined') return '';
  return (window.__JK_RESOLVER_BASE__ || '').replace(/\/$/, '');
}

export async function resolveUrl(url: string): Promise<ResolvedResult> {
  const base = resolverBase();
  if (!base && typeof window !== 'undefined' && !/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)) {
    throw new Error('RESOLVER_NOT_CONFIGURED');
  }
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
  let data: ResolvedResult;
  try { data = await response.json(); } catch { throw new Error('解析服务返回了无法读取的内容'); }
  if (!response.ok && data.ok !== false) return { ok: false, error: '解析服务返回 HTTP ' + response.status };
  return data;
}
