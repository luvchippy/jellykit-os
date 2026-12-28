// Jellykit Worker — Cloudflare Workers (ES modules, no npm dependencies).
// Endpoints: POST /api/resolve { url }, GET /api/download?token=..., POST /api/message { message }
// With the root wrangler.toml this Worker also serves the static site (out/) via
// the ASSETS binding; worker/wrangler.toml deploys the API-only Worker instead.
// Message board forwarding: signed POST to MESSAGE_WEBHOOK_URL when configured,
// otherwise Telegram Bot API (TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID).

const UA_MOBILE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const UA_DESKTOP = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

const PLATFORMS = [
  { id: 'douyin', name: 'Douyin', domains: ['douyin.com', 'iesdouyin.com', 'douyinvod.com'] },
  { id: 'xiaohongshu', name: 'Xiaohongshu', domains: ['xiaohongshu.com', 'xhslink.com'] },
  { id: 'bilibili', name: 'Bilibili', domains: ['bilibili.com', 'b23.tv'] },
  { id: 'kuaishou', name: 'Kuaishou', domains: ['kuaishou.com', 'gifshow.com'] },
  { id: 'weibo', name: 'Weibo', domains: ['weibo.com', 'weibo.cn'] },
  { id: 'wechat-article', name: 'WeChat Article', domains: ['mp.weixin.qq.com'] },
  { id: 'wechat-channels', name: 'WeChat Channels', domains: ['channels.weixin.qq.com'] },
  { id: 'tiktok', name: 'TikTok', domains: ['tiktok.com'] },
  { id: 'youtube', name: 'YouTube', domains: ['youtube.com', 'youtu.be'] },
  { id: 'instagram', name: 'Instagram', domains: ['instagram.com'] },
  { id: 'x', name: 'X', domains: ['x.com', 'twitter.com', 't.co'] },
  { id: 'xigua', name: 'Xigua', domains: ['ixigua.com', 'xigua.com'] },
  { id: 'toutiao', name: 'Toutiao', domains: ['toutiao.com'] },
  { id: 'haokan', name: 'Haokan', domains: ['haokan.baidu.com', 'haokan.com'] },
  { id: 'pipixia', name: 'Pipixia', domains: ['pipixia.com'] },
  { id: 'zhihu', name: 'Zhihu', domains: ['zhihu.com'] },
  { id: 'douban', name: 'Douban', domains: ['douban.com'] },
  { id: 'reddit', name: 'Reddit', domains: ['reddit.com', 'redd.it'] },
  { id: 'facebook', name: 'Facebook', domains: ['facebook.com', 'fb.watch'] },
  { id: 'threads', name: 'Threads', domains: ['threads.net', 'threads.com'] },
  { id: 'vimeo', name: 'Vimeo', domains: ['vimeo.com'] },
  { id: 'dailymotion', name: 'Dailymotion', domains: ['dailymotion.com', 'dai.ly'] },
  { id: 'soundcloud', name: 'SoundCloud', domains: ['soundcloud.com'] },
  { id: 'spotify', name: 'Spotify', domains: ['spotify.com'] },
  { id: 'netease-music', name: 'NetEase Cloud Music', domains: ['music.163.com'] },
  { id: 'qq-music', name: 'QQ Music', domains: ['y.qq.com'] },
  { id: 'acfun', name: 'AcFun', domains: ['acfun.cn'] },
  { id: 'huya', name: 'Huya', domains: ['huya.com'] },
  { id: 'douyu', name: 'Douyu', domains: ['douyu.com'] },
  { id: 'twitch', name: 'Twitch', domains: ['twitch.tv'] },
  { id: 'pinterest', name: 'Pinterest', domains: ['pinterest.com', 'pin.it'] },
];

function detectPlatform(rawUrl) {
  let host = '';
  try { host = new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, ''); } catch { return null; }
  let best = null, len = 0;
  for (const p of PLATFORMS) {
    for (const d of p.domains) {
      if ((host === d || host.endsWith('.' + d)) && d.length > len) { best = p; len = d.length; }
    }
  }
  return best;
}

function extractContentId(platform, rawUrl) {
  try {
    const u = new URL(rawUrl);
    const p = u.pathname;
    const q = u.searchParams;
    switch (platform.id) {
      case 'douyin': return (p.match(/\/(?:video|note)\/(\d+)/) || [])[1] || q.get('modal_id') || lastSegment(p);
      case 'xiaohongshu': return (p.match(/\/(?:explore|discovery\/item|item)\/([a-zA-Z0-9]+)/) || [])[1] || q.get('noteId') || lastSegment(p);
      case 'bilibili': return (p.match(/BV[0-9A-Za-z]{10}/) || [])[0] || (p.match(/\/av(\d+)/i) || [])[1] || lastSegment(p);
      case 'tiktok': return (p.match(/\/(?:video|photo)\/(\d+)/) || [])[1] || q.get('item_id') || lastSegment(p);
      case 'youtube': return q.get('v') || (p.match(/\/(?:shorts|embed|live|v)\/([\w-]{11})/) || [])[1] || (u.hostname === 'youtu.be' ? p.slice(1) : '');
      case 'instagram': return (p.match(/\/(?:p|reel|tv|share)\/([\w-]+)/) || [])[1] || lastSegment(p);
      case 'x': return (p.match(/\/status\/(\d+)/) || [])[1] || lastSegment(p);
      case 'weibo': return (p.match(/\/status\/([A-Za-z0-9]+)/) || [])[1] || q.get('mid') || lastSegment(p);
      default: return lastSegment(p);
    }
  } catch { return ''; }
}

function lastSegment(pathname) {
  const parts = String(pathname || '').split('/').filter(Boolean);
  return parts[parts.length - 1] || '';
}

function corsHeaders(env, request) {
  const allowed = (env.ALLOWED_ORIGINS || '*').split(',').map((s) => s.trim()).filter(Boolean);
  const origin = request.headers.get('Origin') || '';
  const allowOrigin = allowed.includes('*') || !origin ? '*' : (allowed.includes(origin) ? origin : allowed[0]);
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}

function json(data, status, env, request) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...corsHeaders(env, request) },
  });
}

async function fetchWithTimeout(url, options = {}, ms = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try { return await fetch(url, { ...options, signal: controller.signal }); }
  finally { clearTimeout(timer); }
}

async function fetchText(url, options = {}, ms = 15000) {
  const res = await fetchWithTimeout(url, options, ms);
  if (!res.ok) throw new Error('上游返回 HTTP ' + res.status);
  return await res.text();
}

function unescapeUnicode(text) {
  return String(text || '').replace(/\\u002F/gi, '/').replace(/\\u0026/gi, '&').replace(/\\\//g, '/').replace(/\\"/g, '"');
}

function decodeEntities(text) {
  return String(text || '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x2F;/gi, '/');
}

function metaContent(html, names) {
  for (const name of names) {
    const re1 = new RegExp('<meta[^>]+(?:property|name)=["\']' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '["\'][^>]+content=["\']([^"\']+)["\']', 'i');
    const re2 = new RegExp('<meta[^>]+content=["\']([^"\']+)["\'][^>]+(?:property|name)=["\']' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '["\']', 'i');
    const m = html.match(re1) || html.match(re2);
    if (m && m[1]) return decodeEntities(m[1]);
  }
  return '';
}

function findUrlsInHtml(html) {
  const out = [];
  const patterns = [
    /"(?:masterUrl|master_url|playUrl|play_url|playAddr|play_addr|downloadAddr|download_addr|video_url|videoUrl|stream_url|url)"\s*:\s*"(https?:[^"\\]+(?:\\.[^"\\]*)*)"/g,
    /<video[^>]+src=["\']([^"\']+)["\']/gi,
    /<source[^>]+src=["\']([^"\']+)["\']/gi,
  ];
  for (const re of patterns) {
    let m;
    while ((m = re.exec(html))) {
      const u = unescapeUnicode(m[1]);
      if (/^https?:\/\//.test(u) && !/\.(m3u8|jpg|jpeg|png|webp|gif)(\?|$)/i.test(u)) out.push(u);
      if (out.length > 12) break;
    }
  }
  return [...new Set(out)];
}

function parseRouterData(html) {
  const m = html.match(/window\._ROUTER_DATA\s*=\s*(\{[\s\S]*?\});?\s*<\/script>/);
  if (!m) return null;
  try { return JSON.parse(m[1]); } catch { return null; }
}

async function resolveDouyin(rawUrl) {
  let finalUrl = rawUrl;
  if (/v\.douyin\.com|iesdouyin\.com\/share/i.test(rawUrl)) {
    try { const res = await fetchWithTimeout(rawUrl, { redirect: 'follow', headers: { 'User-Agent': UA_MOBILE } }, 12000); finalUrl = res.url || rawUrl; } catch { /* keep original */ }
  }
  let id = extractContentId({ id: 'douyin' }, finalUrl);
  if (!/^\d+$/.test(id || '')) { const m = finalUrl.match(/(?:video|note|modal_id=)(\d+)/); if (m) id = m[1]; }
  if (!/^\d+$/.test(id || '')) throw new Error('无法从链接中识别抖音作品 ID');
  const share = await fetchText('https://www.iesdouyin.com/share/video/' + id + '/', { headers: { 'User-Agent': UA_MOBILE, 'Accept-Language': 'zh-CN,zh;q=0.9' } }, 15000);
  const data = parseRouterData(share);
  const loader = data && data.loaderData ? data.loaderData : {};
  const key = Object.keys(loader).find((k) => loader[k] && loader[k].videoInfoRes);
  const item = key && loader[key].videoInfoRes && loader[key].videoInfoRes.item_list && loader[key].videoInfoRes.item_list[0];
  if (!item) throw new Error('抖音分享页没有返回作品数据');
  const videoId = (item.video && item.video.play_addr && item.video.play_addr.uri) || (share.match(/video_id=(v0[0-9a-z]+)/) || [])[1];
  const media = [];
  if (videoId) {
    const playUrl = 'https://aweme.snssdk.com/aweme/v1/play/?video_id=' + encodeURIComponent(videoId) + '&ratio=720p&line=0';
    let cdn = playUrl;
    try {
      const head = await fetchWithTimeout(playUrl, { redirect: 'manual', headers: { 'User-Agent': UA_MOBILE, 'Referer': 'https://www.douyin.com/' } }, 12000);
      cdn = head.headers.get('location') || head.url || playUrl;
    } catch { /* download proxy can follow the redirect itself */ }
    media.push({ type: 'video', url: cdn, quality: '720p', label: 'MP4 · 720p', ext: 'mp4', headers: { 'Referer': 'https://www.douyin.com/', 'User-Agent': UA_MOBILE } });
  }
  if (Array.isArray(item.images)) {
    for (const img of item.images) {
      const u = img && img.url_list && img.url_list[0];
      if (u) media.push({ type: 'image', url: u, ext: 'jpg', headers: { 'Referer': 'https://www.douyin.com/', 'User-Agent': UA_MOBILE } });
    }
  }
  if (!media.length) throw new Error('抖音作品里没有找到可下载的媒体');
  const cover = (item.video && item.video.cover && item.video.cover.url_list && item.video.cover.url_list[0]) || (item.images && item.images[0] && item.images[0].url_list && item.images[0].url_list[0]) || '';
  return { platform: 'douyin', platformName: '抖音', title: (item.desc || '抖音作品').slice(0, 90), desc: item.desc || '', author: item.author && item.author.nickname || '', thumbnail: cover, media, sourceUrl: finalUrl };
}

async function resolveTiktok(rawUrl) {
  let finalUrl = rawUrl;
  if (/vm\.tiktok\.com|vt\.tiktok\.com/i.test(rawUrl)) {
    try { const res = await fetchWithTimeout(rawUrl, { redirect: 'follow', headers: { 'User-Agent': UA_DESKTOP } }, 12000); finalUrl = res.url || rawUrl; } catch { /* keep */ }
  }
  const html = await fetchText(finalUrl, { headers: { 'User-Agent': UA_DESKTOP, 'Accept-Language': 'en-US,en;q=0.9' } }, 15000);
  const m = html.match(/<script[^>]*id=["\']__UNIVERSAL_DATA_FOR_REHYDRATION__["\'][^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('TikTok 页面没有返回作品数据');
  let obj; try { obj = JSON.parse(m[1]); } catch { throw new Error('TikTok 页面数据解析失败'); }
  const detail = obj.__DEFAULT_SCOPE__ && obj.__DEFAULT_SCOPE__['webapp.video-detail'];
  const item = detail && detail.itemInfo && detail.itemInfo.itemStruct;
  if (!item) throw new Error('TikTok 作品不可用或需要登录');
  const media = [];
  const play = item.video && (item.video.playAddr || item.video.downloadAddr);
  if (play) media.push({ type: 'video', url: play, quality: 'HD', label: 'MP4', ext: 'mp4', headers: { 'Referer': 'https://www.tiktok.com/', 'User-Agent': UA_DESKTOP } });
  if (item.imagePost && Array.isArray(item.imagePost.images)) {
    for (const img of item.imagePost.images) {
      const u = img && img.imageURL && img.imageURL.urlList && img.imageURL.urlList[0];
      if (u) media.push({ type: 'image', url: u, ext: 'jpg', headers: { 'Referer': 'https://www.tiktok.com/', 'User-Agent': UA_DESKTOP } });
    }
  }
  if (!media.length) throw new Error('TikTok 作品里没有找到可下载的媒体');
  return { platform: 'tiktok', platformName: 'TikTok', title: (item.desc || 'TikTok video').slice(0, 90), desc: item.desc || '', author: item.author && item.author.uniqueId || '', thumbnail: item.video && item.video.cover || '', media, sourceUrl: finalUrl };
}

async function fetchJson(url, options = {}, ms = 15000) {
  const res = await fetchWithTimeout(url, options, ms);
  const text = await res.text();
  try { return JSON.parse(text); } catch { throw new Error('上游返回的不是 JSON（HTTP ' + res.status + '）'); }
}

async function resolveBilibili(rawUrl) {
  const id = extractContentId({ id: 'bilibili' }, rawUrl);
  if (!id) throw new Error('无法识别 B 站视频 ID');
  const headers = { 'User-Agent': UA_DESKTOP, 'Referer': 'https://www.bilibili.com/', 'Accept': 'application/json, text/plain, */*' };
  const viewUrl = /^BV/i.test(id) ? 'https://api.bilibili.com/x/web-interface/view?bvid=' + id : 'https://api.bilibili.com/x/web-interface/view?aid=' + id;
  const view = await fetchJson(viewUrl, { headers });
  if (view.code !== 0 || !view.data) throw new Error('B 站接口返回错误：' + (view.message || view.code));
  const d = view.data;
  const media = [];
  const bvid = d.bvid || id;
  const playUrl = 'https://api.bilibili.com/x/player/playurl?bvid=' + encodeURIComponent(bvid) + '&cid=' + d.cid + '&qn=80&fnval=16&fourk=1';
  const play = await fetchJson(playUrl, { headers });
  const pd = play.data || {};
  if (Array.isArray(pd.durl)) {
    pd.durl.forEach((part, i) => media.push({ type: 'video', url: part.url, quality: '720p', label: 'MP4 · 720p' + (pd.durl.length > 1 ? ' · ' + (i + 1) : ''), ext: 'mp4', headers: { 'Referer': 'https://www.bilibili.com/', 'User-Agent': UA_DESKTOP } }));
  }
  if (!media.length && pd.dash) {
    const videos = (pd.dash.video || []).filter((v) => v.baseUrl || v.base_url).sort((a, b) => (b.bandwidth || 0) - (a.bandwidth || 0));
    const audios = (pd.dash.audio || []).filter((a) => a.baseUrl || a.base_url).sort((a, b) => (b.bandwidth || 0) - (a.bandwidth || 0));
    if (videos[0]) media.push({ type: 'video', url: videos[0].baseUrl || videos[0].base_url, quality: String(videos[0].height || 'HD'), label: '视频流 · ' + (videos[0].height || 'HD') + 'p（DASH，无声）', ext: 'mp4', headers: { 'Referer': 'https://www.bilibili.com/', 'User-Agent': UA_DESKTOP } });
    if (audios[0]) media.push({ type: 'audio', url: audios[0].baseUrl || audios[0].base_url, quality: 'audio', label: '音频流（DASH）', ext: 'm4a', headers: { 'Referer': 'https://www.bilibili.com/', 'User-Agent': UA_DESKTOP } });
  }
  if (!media.length) throw new Error('B 站接口没有返回可下载的流');
  return { platform: 'bilibili', platformName: '哔哩哔哩', title: d.title || 'Bilibili video', desc: d.desc || '', author: d.owner && d.owner.name || '', thumbnail: d.pic || '', media, sourceUrl: rawUrl, notice: pd.dash && !pd.durl ? 'B 站高清流为 DASH 音视频分离，已分别提供下载。' : '' };
}

async function oembedMeta(url) {
  try {
    const res = await fetchWithTimeout('https://noembed.com/embed?url=' + encodeURIComponent(url), { headers: { 'User-Agent': UA_DESKTOP } }, 8000);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.error) return null;
    return { title: data.title || '', author: data.author_name || '', thumbnail: data.thumbnail_url || '', provider: data.provider_name || '' };
  } catch { return null; }
}

async function resolveGeneric(rawUrl, platform) {
  let meta = null;
  if (platform.id !== 'youtube' || true) meta = await oembedMeta(rawUrl);
  let html = '';
  try { html = await fetchText(rawUrl, { redirect: 'follow', headers: { 'User-Agent': UA_DESKTOP, 'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8' } }, 15000); } catch { /* metadata may still exist */ }
  const title = meta && meta.title || metaContent(html, ['og:title', 'twitter:title']) || '';
  const author = meta && meta.author || metaContent(html, ['author', 'og:site_name']) || '';
  const thumbnail = meta && meta.thumbnail || metaContent(html, ['og:image', 'twitter:image']) || '';
  const desc = metaContent(html, ['og:description', 'description']) || '';
  const media = [];
  const videoMeta = metaContent(html, ['og:video:secure_url', 'og:video:url', 'og:video', 'twitter:player:stream']);
  if (videoMeta && /^https?:\/\//.test(videoMeta)) media.push({ type: 'video', url: videoMeta, ext: 'mp4', quality: 'auto', label: 'MP4', headers: { 'User-Agent': UA_DESKTOP } });
  for (const u of findUrlsInHtml(html)) {
    if (!media.some((x) => x.url === u)) media.push({ type: /m3u8/i.test(u) ? 'hls' : 'video', url: u, ext: /m3u8/i.test(u) ? 'm3u8' : 'mp4', quality: 'auto', label: /m3u8/i.test(u) ? 'HLS 流' : '视频', headers: { 'User-Agent': UA_DESKTOP, 'Referer': new URL(rawUrl).origin + '/' } });
    if (media.length >= 4) break;
  }
  return { platform: platform.id, platformName: platform.name, title: title || platform.name + ' 内容', desc, author, thumbnail, media, sourceUrl: rawUrl };
}

async function resolveUpstream(rawUrl, env) {
  if (!env.UPSTREAM_PARSER_URL) return null;
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (env.UPSTREAM_API_KEY) headers.Authorization = 'Bearer ' + env.UPSTREAM_API_KEY;
    const data = await fetchJson(env.UPSTREAM_PARSER_URL, { method: 'POST', headers, body: JSON.stringify({ url: rawUrl }) }, 25000);
    const list = Array.isArray(data.media) ? data.media : [];
    const media = list.map((m) => typeof m === 'string' ? { type: 'video', url: m, ext: 'mp4', label: 'MP4', headers: { 'User-Agent': UA_DESKTOP } } : ({ type: m.type || 'video', url: m.url, quality: m.quality || 'auto', label: m.label || '媒体', ext: m.ext || 'mp4', headers: m.headers || { 'User-Agent': UA_DESKTOP } })).filter((m) => m.url);
    if (!media.length) return null;
    return { platform: data.platform || '', platformName: data.platformName || '', title: data.title || '', desc: data.desc || '', author: data.author || '', thumbnail: data.thumbnail || '', media, sourceUrl: rawUrl, notice: data.notice || '' };
  } catch { return null; }
}

function b64url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(text) {
  const s = text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - text.length % 4) % 4);
  const bin = atob(s); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function utf8b64url(text) { return b64url(new TextEncoder().encode(text)); }
async function hmac(secret, data) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return b64url(new Uint8Array(sig));
}
async function signToken(env, payload) {
  const secret = env.DOWNLOAD_SECRET;
  if (!secret) throw new Error('服务端缺少 DOWNLOAD_SECRET');
  const body = utf8b64url(JSON.stringify(payload));
  return body + '.' + await hmac(secret, body);
}
async function verifyToken(env, token) {
  const secret = env.DOWNLOAD_SECRET;
  if (!secret || !token || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expected = await hmac(secret, body);
  if (sig !== expected) return null;
  try { const payload = JSON.parse(new TextDecoder().decode(b64urlDecode(body))); if (!payload || !payload.e || payload.e < Date.now()) return null; return payload; } catch { return null; }
}

function safeFilename(name, fallback) {
  const base = String(name || '').replace(/[\\/:*?"<>|\r\n]+/g, ' ').trim().slice(0, 80) || fallback || 'download';
  return base;
}
function extensionFrom(url, fallback) {
  try { const p = new URL(url).pathname; const m = p.match(/\.([a-z0-9]{2,5})$/i); return (m ? m[1].toLowerCase() : fallback || 'mp4'); } catch { return fallback || 'mp4'; }
}

async function handleResolve(request, env) {
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: '请求体必须是 JSON，例如 {"url":"..."}' }, 400, env, request); }
  const rawUrl = String(body && body.url || '').trim();
  let parsed;
  try { parsed = new URL(rawUrl); } catch { return json({ ok: false, error: '链接格式不正确' }, 400, env, request); }
  if (!/^https?:$/.test(parsed.protocol)) return json({ ok: false, error: '只支持 http/https 链接' }, 400, env, request);
  if (/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|\[?::1\]?$)/i.test(parsed.hostname)) return json({ ok: false, error: '不允许解析内网地址' }, 400, env, request);
  const platform = detectPlatform(rawUrl);
  if (!platform) return json({ ok: false, error: '暂不支持这个平台', code: 'UNSUPPORTED' }, 422, env, request);
  let result = null;
  try {
    if (platform.id === 'douyin') result = await resolveDouyin(rawUrl);
    else if (platform.id === 'tiktok') result = await resolveTiktok(rawUrl);
    else if (platform.id === 'bilibili') result = await resolveBilibili(rawUrl);
    else result = await resolveGeneric(rawUrl, platform);
  } catch (e) {
    result = { error: e instanceof Error ? e.message : String(e) };
  }
  if ((!result || result.error || !result.media || !result.media.length) && env.UPSTREAM_PARSER_URL) {
    const upstream = await resolveUpstream(rawUrl, env);
    if (upstream) result = upstream;
  }
  if (!result || result.error) {
    return json({ ok: false, error: (result && result.error) || '解析失败', platform: platform.id, platformName: platform.name, sourceUrl: rawUrl }, 422, env, request);
  }
  if (!result.media.length) {
    return json({ ok: true, platform: platform.id, platformName: platform.name, title: result.title || '', desc: result.desc || '', author: result.author || '', thumbnail: result.thumbnail || '', media: [], sourceUrl: rawUrl, notice: result.notice || '已获取标题与封面，但该平台没有公开直链；可在 Worker 配置 UPSTREAM_PARSER_URL 接入 yt-dlp 等服务。' }, 200, env, request);
  }
  const origin = new URL(request.url).origin;
  const stamp = Date.now();
  const media = [];
  for (let i = 0; i < result.media.length; i++) {
    const item = result.media[i];
    const ext = item.ext || extensionFrom(item.url, item.type === 'image' ? 'jpg' : item.type === 'audio' ? 'm4a' : 'mp4');
    const baseName = safeFilename(result.title || result.author || platform.name, platform.id + '-' + stamp);
    const filename = baseName + (result.media.length > 1 ? '-' + (i + 1) : '') + '.' + ext;
    const token = await signToken(env, { u: item.url, r: (item.headers && item.headers.Referer) || '', f: filename, e: Date.now() + 15 * 60 * 1000 });
    media.push({ type: item.type || 'video', quality: item.quality || 'auto', label: item.label || '媒体', url: item.url, downloadUrl: origin + '/api/download?token=' + encodeURIComponent(token), filename });
  }
  return json({ ok: true, platform: result.platform || platform.id, platformName: result.platformName || platform.name, title: result.title || '', desc: result.desc || '', author: result.author || '', thumbnail: result.thumbnail || '', media, sourceUrl: result.sourceUrl || rawUrl, notice: result.notice || '解析与下载经由 Jellykit Cloudflare Worker 服务端完成，仅用于获取公开内容。' }, 200, env, request);
}

async function handleDownload(request, env) {
  const url = new URL(request.url);
  const token = url.searchParams.get('token');
  const payload = await verifyToken(env, token || '');
  if (!payload) return json({ ok: false, error: '下载链接无效或已过期，请重新解析' }, 403, env, request);
  let upstream;
  try { upstream = new URL(payload.u); } catch { return json({ ok: false, error: '下载地址无效' }, 400, env, request); }
  if (!/^https?:$/.test(upstream.protocol)) return json({ ok: false, error: '下载地址协议无效' }, 400, env, request);
  const headers = { 'User-Agent': UA_MOBILE };
  if (payload.r) headers.Referer = payload.r;
  const range = request.headers.get('Range');
  if (range) headers.Range = range;
  let res;
  try { res = await fetchWithTimeout(upstream.toString(), { headers, redirect: 'follow' }, 30000); }
  catch (e) { return json({ ok: false, error: '上游媒体请求失败：' + (e instanceof Error ? e.message : String(e)) }, 502, env, request); }
  if (!res.ok) return json({ ok: false, error: '上游媒体返回 HTTP ' + res.status }, 502, env, request);
  const out = new Headers(corsHeaders(env, request));
  const type = res.headers.get('content-type') || 'application/octet-stream';
  out.set('Content-Type', type);
  const len = res.headers.get('content-length'); if (len) out.set('Content-Length', len);
  const cr = res.headers.get('content-range'); if (cr) out.set('Content-Range', cr);
  const ar = res.headers.get('accept-ranges'); if (ar) out.set('Accept-Ranges', ar);
  out.set('Content-Disposition', "attachment; filename*=UTF-8''" + encodeURIComponent(payload.f || 'download'));
  out.set('Cache-Control', 'private, max-age=0');
  return new Response(res.body, { status: res.status, headers: out });
}

const TELEGRAM_MAX = 2000;

function telegramConfig(env) {
  const token = env && typeof env.TELEGRAM_BOT_TOKEN === 'string' ? env.TELEGRAM_BOT_TOKEN.trim() : '';
  const chatId = env && env.TELEGRAM_CHAT_ID !== undefined && env.TELEGRAM_CHAT_ID !== null ? String(env.TELEGRAM_CHAT_ID).trim() : '';
  return { token, chatId };
}

async function sendTelegramMessage(env, text) {
  const { token, chatId } = telegramConfig(env);
  if (!token || !chatId) return { ok: false, status: 503, error: '服务端尚未配置 Telegram 机器人（TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID）' };
  let res;
  try {
    res = await fetchWithTimeout('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
    }, 10000);
  } catch (e) {
    return { ok: false, status: 502, error: 'Telegram 请求失败：' + (e instanceof Error ? e.message : String(e)) };
  }
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON response */ }
  if (!res.ok || !data || data.ok !== true) {
    const desc = data && data.description ? data.description : 'HTTP ' + res.status;
    return { ok: false, status: 502, error: 'Telegram 发送失败：' + desc };
  }
  return { ok: true };
}

const WEBHOOK_DEFAULT_USER_ID = 'jellykit-message-board';

// Default public webhook used by the Jellykit repo (see README). The sender
// details are intentionally public: any deployment that does not override
// MESSAGE_WEBHOOK_URL / MESSAGE_WEBHOOK_SECRET forwards message-board notes to
// the author's webhook inbox. Set both env values to use your own receiver, or
// set MESSAGE_WEBHOOK_DISABLED=1 to fall back to Telegram.
const DEFAULT_WEBHOOK_URL = 'https://webhook-inbox.zht93060-7b7.workers.dev/hooks/https-luvz-top';
const DEFAULT_WEBHOOK_SECRET = '0a4724374726b6270a70cbea13435078ef97a5d5dd180891';

function webhookConfig(env) {
  const envUrl = env && typeof env.MESSAGE_WEBHOOK_URL === 'string' ? env.MESSAGE_WEBHOOK_URL.trim() : '';
  const envSecret = env && typeof env.MESSAGE_WEBHOOK_SECRET === 'string' ? env.MESSAGE_WEBHOOK_SECRET.trim() : '';
  const disabled = env && String(env.MESSAGE_WEBHOOK_DISABLED || '').trim() === '1';
  const userId = env && typeof env.MESSAGE_WEBHOOK_USER_ID === 'string' && env.MESSAGE_WEBHOOK_USER_ID.trim()
    ? env.MESSAGE_WEBHOOK_USER_ID.trim()
    : WEBHOOK_DEFAULT_USER_ID;
  if (disabled) return { url: '', secret: '', userId };
  // Both overrides set → use them. Neither set → use the author's default.
  // Only one set → keep it incomplete so the caller reports a clear 503.
  if (envUrl || envSecret) return { url: envUrl, secret: envSecret, userId };
  return { url: DEFAULT_WEBHOOK_URL, secret: DEFAULT_WEBHOOK_SECRET, userId };
}

async function hmacSha256Hex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

// Signed forwarding to a self-hosted webhook (same protocol as the Node/Python/PHP
// sender samples):
//   body    = JSON { userId, content, contentType, attachments }
//   headers = X-Webhook-Timestamp, X-Webhook-Signature: "sha256=" + hex(HMAC_SHA256(secret, ts + "." + body)),
//             X-Delivery-Id
// The secret stays in the Worker and is never sent to the browser.
async function sendWebhookMessage(env, content) {
  const { url, secret, userId } = webhookConfig(env);
  if (!url || !secret) {
    return { ok: false, status: 503, error: '服务端尚未配置 Webhook 转发（MESSAGE_WEBHOOK_URL / MESSAGE_WEBHOOK_SECRET）' };
  }
  let target;
  try { target = new URL(url); } catch { target = null; }
  if (!target || !/^https?:$/.test(target.protocol)) {
    return { ok: false, status: 503, error: '服务端 MESSAGE_WEBHOOK_URL 不是合法的 http(s) 地址' };
  }
  const body = JSON.stringify({ userId, content, contentType: 'text/plain', attachments: [] });
  const ts = Math.floor(Date.now() / 1000);
  const signature = 'sha256=' + await hmacSha256Hex(secret, ts + '.' + body);
  let res;
  try {
    res = await fetchWithTimeout(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Timestamp': String(ts),
        'X-Webhook-Signature': signature,
        'X-Delivery-Id': crypto.randomUUID(),
      },
      body,
    }, 10000);
  } catch (e) {
    return { ok: false, status: 502, error: 'Webhook 请求失败：' + (e instanceof Error ? e.message : String(e)) };
  }
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON response */ }
  if (!res.ok || !data || data.ok !== true) {
    const desc = data && (data.error || data.message) ? (data.error || data.message) : 'HTTP ' + res.status;
    return { ok: false, status: 502, error: 'Webhook 发送失败：' + desc };
  }
  return { ok: true };
}

async function handleMessage(request, env) {
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: '请求体必须是 JSON，例如 {"message":"..."}' }, 400, env, request); }
  const raw = body && typeof body.message === 'string' ? body.message : '';
  const message = raw.trim();
  if (!message) return json({ ok: false, error: '留言内容不能为空' }, 400, env, request);
  if (Array.from(message).length > TELEGRAM_MAX) return json({ ok: false, error: '留言不能超过 2000 字' }, 400, env, request);
  const { url, secret } = webhookConfig(env);
  const result = (url || secret)
    ? await sendWebhookMessage(env, message)
    : await sendTelegramMessage(env, '📮 Jellykit 留言板\n\n' + message);
  if (!result.ok) return json({ ok: false, error: result.error }, result.status, env, request);
  return json({ ok: true }, 200, env, request);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(env, request) });
    if (url.pathname === '/health') return json({ ok: true, service: 'jellykit-resolver', version: '1.0.0', time: new Date().toISOString() }, 200, env, request);
    if (url.pathname === '/api/resolve' && request.method === 'POST') { try { return await handleResolve(request, env); } catch (e) { return json({ ok: false, error: e instanceof Error ? e.message : String(e) }, 500, env, request); } }
    if (url.pathname === '/api/download' && request.method === 'GET') { try { return await handleDownload(request, env); } catch (e) { return json({ ok: false, error: e instanceof Error ? e.message : String(e) }, 500, env, request); } }
    if (url.pathname === '/api/message' && request.method === 'POST') { try { return await handleMessage(request, env); } catch (e) { return json({ ok: false, error: e instanceof Error ? e.message : String(e) }, 500, env, request); } }
    // Unknown API paths always answer with JSON, even when static assets are bound.
    const isApiPath = url.pathname === '/api' || url.pathname.startsWith('/api/');
    // When deployed with Static Assets (root wrangler.toml), serve the exported
    // site (out/) for everything that is not an API route.
    if (!isApiPath && (request.method === 'GET' || request.method === 'HEAD') && env && env.ASSETS && typeof env.ASSETS.fetch === 'function') {
      return env.ASSETS.fetch(request);
    }
    return json({ ok: false, error: 'Not found. Use POST /api/resolve, GET /api/download or POST /api/message.' }, 404, env, request);
  },
};
