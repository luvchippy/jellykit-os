export interface PlatformDef {
  id: string;
  name: string;
  zh: string;
  color: string;
  domains: string[];
  example: string;
}

export interface ParsedLink {
  raw: string;
  url: string;
  cleanUrl: string;
  platform: PlatformDef;
  contentId: string;
}

export const PLATFORMS: PlatformDef[] = [
  { id: 'douyin', name: 'Douyin', zh: '抖音', color: '#16161a', domains: ['douyin.com', 'v.douyin.com', 'iesdouyin.com', 'douyinvod.com'], example: 'https://v.douyin.com/iRNBho6/' },
  { id: 'xiaohongshu', name: 'Xiaohongshu', zh: '小红书', color: '#ff2442', domains: ['xiaohongshu.com', 'xhslink.com'], example: 'https://www.xiaohongshu.com/explore/65f0a1b2c3d4e5f6a7b8c9d0' },
  { id: 'bilibili', name: 'Bilibili', zh: '哔哩哔哩', color: '#fb7299', domains: ['bilibili.com', 'b23.tv', 'm.bilibili.com'], example: 'https://www.bilibili.com/video/BV1xx411c7mD' },
  { id: 'kuaishou', name: 'Kuaishou', zh: '快手', color: '#ff6a00', domains: ['kuaishou.com', 'v.kuaishou.com', 'gifshow.com'], example: 'https://v.kuaishou.com/example' },
  { id: 'weibo', name: 'Weibo', zh: '微博', color: '#e6162d', domains: ['weibo.com', 'weibo.cn', 'm.weibo.cn'], example: 'https://weibo.com/1234567890/ABC123xyz' },
  { id: 'wechat-channels', name: 'WeChat Channels', zh: '微信视频号', color: '#07c160', domains: ['channels.weixin.qq.com', 'weixin.qq.com'], example: 'https://channels.weixin.qq.com/web/pages/feed' },
  { id: 'wechat-article', name: 'WeChat Article', zh: '微信公众号', color: '#07c160', domains: ['mp.weixin.qq.com'], example: 'https://mp.weixin.qq.com/s/example' },
  { id: 'tiktok', name: 'TikTok', zh: 'TikTok', color: '#111111', domains: ['tiktok.com', 'vm.tiktok.com', 'vt.tiktok.com'], example: 'https://www.tiktok.com/@user/video/7234567890123456789' },
  { id: 'youtube', name: 'YouTube', zh: 'YouTube', color: '#ff0033', domains: ['youtube.com', 'youtu.be', 'm.youtube.com'], example: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
  { id: 'instagram', name: 'Instagram', zh: 'Instagram', color: '#e1306c', domains: ['instagram.com', 'instagr.am'], example: 'https://www.instagram.com/p/CxYzAbCdEfG/' },
  { id: 'x', name: 'X / Twitter', zh: 'X（推特）', color: '#111111', domains: ['x.com', 'twitter.com', 't.co'], example: 'https://x.com/user/status/1234567890123456789' },
  { id: 'xigua', name: 'Xigua Video', zh: '西瓜视频', color: '#ff5a00', domains: ['ixigua.com', 'xigua.com'], example: 'https://www.ixigua.com/7234567890123456789' },
  { id: 'toutiao', name: 'Toutiao', zh: '今日头条', color: '#f04142', domains: ['toutiao.com', 'm.toutiao.com'], example: 'https://www.toutiao.com/article/7234567890123456789/' },
  { id: 'haokan', name: 'Haokan', zh: '好看视频', color: '#2932e1', domains: ['haokan.baidu.com', 'haokan.com'], example: 'https://haokan.baidu.com/v?vid=1234567890' },
  { id: 'pipixia', name: 'Pipixia', zh: '皮皮虾', color: '#ff4d4d', domains: ['pipixia.com', 'h5.pipixia.com'], example: 'https://h5.pipixia.com/detail/123456/' },
  { id: 'zhihu', name: 'Zhihu', zh: '知乎', color: '#0066ff', domains: ['zhihu.com', 'zhuanlan.zhihu.com'], example: 'https://www.zhihu.com/question/123456789/answer/987654321' },
  { id: 'douban', name: 'Douban', zh: '豆瓣', color: '#2e963d', domains: ['douban.com', 'm.douban.com'], example: 'https://www.douban.com/note/123456789/' },
  { id: 'reddit', name: 'Reddit', zh: 'Reddit', color: '#ff4500', domains: ['reddit.com', 'redd.it'], example: 'https://www.reddit.com/r/webdev/comments/abc123/example/' },
  { id: 'facebook', name: 'Facebook', zh: 'Facebook', color: '#1877f2', domains: ['facebook.com', 'fb.watch'], example: 'https://www.facebook.com/watch/?v=1234567890' },
  { id: 'threads', name: 'Threads', zh: 'Threads', color: '#111111', domains: ['threads.net', 'threads.com'], example: 'https://www.threads.net/@user/post/ABC123' },
  { id: 'vimeo', name: 'Vimeo', zh: 'Vimeo', color: '#1ab7ea', domains: ['vimeo.com'], example: 'https://vimeo.com/123456789' },
  { id: 'dailymotion', name: 'Dailymotion', zh: 'Dailymotion', color: '#0066dc', domains: ['dailymotion.com', 'dai.ly'], example: 'https://www.dailymotion.com/video/x8abcdef' },
  { id: 'soundcloud', name: 'SoundCloud', zh: 'SoundCloud', color: '#ff5500', domains: ['soundcloud.com'], example: 'https://soundcloud.com/artist/track' },
  { id: 'spotify', name: 'Spotify', zh: 'Spotify', color: '#1db954', domains: ['open.spotify.com', 'spotify.com'], example: 'https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT' },
  { id: 'netease-music', name: 'NetEase Cloud Music', zh: '网易云音乐', color: '#c20c0c', domains: ['music.163.com'], example: 'https://music.163.com/song?id=123456' },
  { id: 'qq-music', name: 'QQ Music', zh: 'QQ 音乐', color: '#31c27c', domains: ['y.qq.com'], example: 'https://y.qq.com/n/ryqq/songDetail/0039MnYb0qxYhV' },
  { id: 'acfun', name: 'AcFun', zh: 'AcFun', color: '#fd4c5d', domains: ['acfun.cn', 'm.acfun.cn'], example: 'https://www.acfun.cn/v/ac12345678' },
  { id: 'huya', name: 'Huya', zh: '虎牙直播', color: '#ffa200', domains: ['huya.com', 'm.huya.com'], example: 'https://www.huya.com/123456' },
  { id: 'douyu', name: 'Douyu', zh: '斗鱼直播', color: '#ff5d23', domains: ['douyu.com', 'm.douyu.com'], example: 'https://www.douyu.com/123456' },
  { id: 'twitch', name: 'Twitch', zh: 'Twitch', color: '#9146ff', domains: ['twitch.tv'], example: 'https://www.twitch.tv/videos/123456789' },
  { id: 'pinterest', name: 'Pinterest', zh: 'Pinterest', color: '#e60023', domains: ['pinterest.com', 'pin.it'], example: 'https://www.pinterest.com/pin/123456789/' },
];

const TRACKING_KEYS = new Set([
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id',
  'spm', 'from', 'share_token', 'share_source', 'share_medium', 'share_plat', 'share_session_id', 'share_id',
  'tt_from', 'is_copy_url', 'is_from_webapp', 'vd_source', 'fbclid', 'gclid', 'igshid', 'si', 'feature',
  'yclid', 'mc_cid', 'mc_eid', 'share_from', 'app_platform', 'app_version', 'author_share', 'dt_dapp',
]);

function bareHost(url: string): string {
  try { return new URL(url).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; }
}

export function detectPlatform(url: string): PlatformDef | null {
  const host = bareHost(url);
  if (!host) return null;
  let best: PlatformDef | null = null;
  let bestLen = 0;
  for (const platform of PLATFORMS) {
    for (const domain of platform.domains) {
      if ((host === domain || host.endsWith('.' + domain)) && domain.length > bestLen) {
        best = platform;
        bestLen = domain.length;
      }
    }
  }
  return best;
}

export function cleanTrackingUrl(raw: string): string {
  try {
    const u = new URL(raw);
    const keep: [string, string][] = [];
    u.searchParams.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (!TRACKING_KEYS.has(lower) && !lower.startsWith('utm_')) keep.push([key, value]);
    });
    u.search = '';
    for (const [key, value] of keep) u.searchParams.append(key, value);
    return u.toString();
  } catch { return raw; }
}

function firstMatch(value: string, re: RegExp): string {
  const m = value.match(re);
  return m?.[1] ?? m?.[0] ?? '';
}

function lastSegment(pathname: string): string {
  const parts = pathname.split('/').filter(Boolean);
  return parts[parts.length - 1] ?? '';
}

export function extractContentId(platform: PlatformDef, raw: string): string {
  try {
    const u = new URL(raw);
    const p = u.pathname;
    const q = u.searchParams;
    switch (platform.id) {
      case 'douyin': return firstMatch(p, /\/(?:video|note)\/(\d+)/) || q.get('modal_id') || lastSegment(p);
      case 'xiaohongshu': return firstMatch(p, /\/(?:explore|discovery\/item|item)\/([a-zA-Z0-9]+)/) || q.get('noteId') || lastSegment(p);
      case 'bilibili': return firstMatch(p + u.search, /BV[0-9A-Za-z]{10}/) || firstMatch(p, /\/av(\d+)/i) || lastSegment(p);
      case 'kuaishou': return firstMatch(p, /\/(?:short-video|photo|fw\/photo)\/([^/?#]+)/) || lastSegment(p);
      case 'weibo': return firstMatch(p, /\/status\/([A-Za-z0-9]+)/) || q.get('mid') || lastSegment(p);
      case 'wechat-channels': return q.get('feedId') || q.get('exportkey') || lastSegment(p);
      case 'wechat-article': return q.get('sn') || firstMatch(p, /\/s\/([^/?#]+)/) || q.get('mid') || lastSegment(p);
      case 'tiktok': return firstMatch(p, /\/(?:video|photo)\/(\d+)/) || q.get('item_id') || lastSegment(p);
      case 'youtube': return q.get('v') || firstMatch(p, /\/(?:shorts|embed|live|v)\/([\w-]{11})/) || firstMatch(u.hostname + p, /youtu\.be\/([\w-]{11})/) || lastSegment(p);
      case 'instagram': return firstMatch(p, /\/(?:p|reel|tv|share)\/([\w-]+)/) || lastSegment(p);
      case 'x': return firstMatch(p, /\/status\/(\d+)/) || lastSegment(p);
      case 'xigua': return firstMatch(p, /\/(?:video|i)\/(\d+)/) || q.get('video_id') || lastSegment(p);
      case 'toutiao': return firstMatch(p, /\/(?:article|video|w|i)\/(\d+)/) || q.get('group_id') || lastSegment(p);
      case 'haokan': return q.get('vid') || firstMatch(p, /\/(?:video|v)\/(\d+)/) || lastSegment(p);
      case 'pipixia': return firstMatch(p, /\/detail\/([^/?#]+)/) || lastSegment(p);
      case 'zhihu': return firstMatch(p, /\/(?:question|answer|p)\/(\d+)/) || lastSegment(p);
      case 'douban': return firstMatch(p, /\/(?:subject|note|status)\/(\d+)/) || lastSegment(p);
      case 'reddit': return firstMatch(p, /\/comments\/([a-z0-9]+)/i) || lastSegment(p);
      case 'facebook': return q.get('v') || q.get('story_fbid') || firstMatch(p, /\/videos\/(\d+)/) || lastSegment(p);
      case 'threads': return firstMatch(p, /\/post\/([\w-]+)/) || lastSegment(p);
      case 'vimeo': return firstMatch(p, /\/(\d+)/) || lastSegment(p);
      case 'dailymotion': return firstMatch(p, /\/video\/([a-z0-9]+)/i) || lastSegment(p);
      case 'soundcloud': return lastSegment(p);
      case 'spotify': return firstMatch(p, /\/(?:track|album|playlist|episode|show)\/([A-Za-z0-9]+)/) || lastSegment(p);
      case 'netease-music': return q.get('id') || firstMatch(p, /\/(?:song|playlist|album)\/(\d+)/) || lastSegment(p);
      case 'qq-music': return firstMatch(p, /songDetail\/([A-Za-z0-9]+)/) || q.get('songmid') || q.get('vid') || lastSegment(p);
      case 'acfun': return firstMatch(p, /ac(\d+)/i) || lastSegment(p);
      case 'huya': return lastSegment(p);
      case 'douyu': return lastSegment(p);
      case 'twitch': return firstMatch(p, /\/videos\/(\d+)/) || lastSegment(p);
      case 'pinterest': return firstMatch(p, /\/pin\/(\d+)/) || lastSegment(p);
      default: return lastSegment(p);
    }
  } catch { return ''; }
}

const URL_RE = /(?:https?:\/\/[^\s<>"']+|(?:[a-z0-9-]+\.)+(?:com|cn|net|org|tv|cc|be|me|io|app|link|co)(?:\/[^\s<>"']*)?)/gi;
const TRIM_TAIL = /[.,;:!?)\]}>，。；：！？）】》」』"']+$/;

export function extractUrls(text: string): string[] {
  const found: string[] = [];
  const matches = text.match(URL_RE) ?? [];
  for (let token of matches) {
    token = token.replace(TRIM_TAIL, '').replace(/^[(\[{<'"]+/, '');
    if (!token) continue;
    let url = token;
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
    try {
      const u = new URL(url);
      if (!u.hostname.includes('.')) continue;
      if (detectPlatform(u.toString())) found.push(u.toString());
    } catch { /* ignore malformed tokens */ }
  }
  return [...new Set(found)];
}

export function parsePlatformLinks(text: string): ParsedLink[] {
  const urls = extractUrls(text);
  const out: ParsedLink[] = [];
  for (const url of urls) {
    const platform = detectPlatform(url);
    if (!platform) continue;
    const cleanUrl = cleanTrackingUrl(url);
    out.push({ raw: url, url, cleanUrl, platform, contentId: extractContentId(platform, cleanUrl) || extractContentId(platform, url) });
  }
  return out;
}

export function platformDisplay(platform: PlatformDef, locale: string): string {
  return locale.startsWith('zh') ? platform.zh : platform.name;
}
