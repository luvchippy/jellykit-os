import type { Metadata, Viewport } from 'next';
import './globals.css';
import './workspace.css';
import './code.css';
import './search.css';
import './theme-v05.css';
import './toolbox-tailwind.css';
import './toolbox.css';
import './markdown-editor.css';
import './navigation.css';
import './plantuml.css';

export const metadata: Metadata = {
  title: 'Luv\'s Hub — 552 个浏览器工具，全部在本地运行',
  description:
    'Luv\'s Hub 是一个开源浏览器工具箱：552 个图片、PDF、数据、代码、文本与文件工具，绝大多数在浏览器本地运行。',
  applicationName: 'jellykit-os',
  manifest: '/manifest.webmanifest',
  icons: [{ url: '/icon.svg', type: 'image/svg+xml' }],
};

export const viewport: Viewport = { themeColor: '#f3f0eb' };

/** Applies the persisted theme before first paint. */
const themeScript = `(function(){try{var t=localStorage.getItem('jk-theme');if(!t){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.dataset.theme=t;var s=localStorage.getItem('jk-skin');document.documentElement.dataset.skin=(s==='glass'?'glass':'default');}catch(e){}})();`;

/**
 * Chinese is the default at the root. English / Japanese / Korean / Russian
 * live under /en, /ja, /ko, /ru. On a first visit without a saved choice we
 * follow the browser language for non-Chinese visitors; Chinese browsers (and
 * unknown languages) stay on the Chinese root. The document language is set
 * before paint so the initial HTML always carries the right lang attribute.
 */
const localeScript = `(function(){try{var S=['en','ja','ko','ru'];var K='jk-locale';var saved=null;try{saved=localStorage.getItem(K);}catch(e){}if(!saved){var m=document.cookie.match(/(?:^|;\\s*)jk-locale=([a-z]+)/);if(m)saved=m[1];}var target='zh';if(saved){target=saved==='zh'?'zh':(S.indexOf(saved)>=0?saved:'zh');}else{var langs=(navigator.languages&&navigator.languages.length)?navigator.languages:[navigator.language||'zh'];for(var i=0;i<langs.length;i++){var b=String(langs[i]||'').toLowerCase().split('-')[0];if(b==='zh'){target='zh';break;}if(S.indexOf(b)>=0){target=b;break;}}}var p=location.pathname;var pref='zh';for(var j=0;j<S.length;j++){if(p==='/'+S[j]||p.indexOf('/'+S[j]+'/')===0){pref=S[j];break;}}var lang={zh:'zh-CN',en:'en',ja:'ja',ko:'ko',ru:'ru'};document.documentElement.lang=lang[pref]||'zh-CN';if(pref==='zh'&&target!=='zh'){location.replace('/'+target+(p==='/'?'/':p));}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" data-theme="light" suppressHydrationWarning>
      <head>
        <link rel="stylesheet" href="/fonts/smiley/package/font.css" />
        <link rel="preload" href="/fonts/lxgw/LXGWNeoXiHei.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <script src="/resolver-config.js" />
        <script src="/feedback-config.js" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: localeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
