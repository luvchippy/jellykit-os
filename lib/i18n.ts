export type Locale = string;

export interface LocaleMeta {
  code: string;
  label: string;
  htmlLang: string;
  dir: 'ltr' | 'rtl';
}

/** 23 UI languages. English is served from the site root, the rest from /<code>/. */
export const LOCALES: LocaleMeta[] = [
  { code: 'en', label: 'English', htmlLang: 'en', dir: 'ltr' },
  { code: 'zh', label: '简体中文', htmlLang: 'zh-CN', dir: 'ltr' },
  { code: 'ja', label: '日本語', htmlLang: 'ja', dir: 'ltr' },
  { code: 'ko', label: '한국어', htmlLang: 'ko', dir: 'ltr' },
  { code: 'es', label: 'Español', htmlLang: 'es', dir: 'ltr' },
  { code: 'pt', label: 'Português', htmlLang: 'pt', dir: 'ltr' },
  { code: 'fr', label: 'Français', htmlLang: 'fr', dir: 'ltr' },
  { code: 'de', label: 'Deutsch', htmlLang: 'de', dir: 'ltr' },
  { code: 'ru', label: 'Русский', htmlLang: 'ru', dir: 'ltr' },
  { code: 'ar', label: 'العربية', htmlLang: 'ar', dir: 'rtl' },
  { code: 'hi', label: 'हिन्दी', htmlLang: 'hi', dir: 'ltr' },
  { code: 'bn', label: 'বাংলা', htmlLang: 'bn', dir: 'ltr' },
  { code: 'ur', label: 'اردو', htmlLang: 'ur', dir: 'rtl' },
  { code: 'id', label: 'Bahasa Indonesia', htmlLang: 'id', dir: 'ltr' },
  { code: 'vi', label: 'Tiếng Việt', htmlLang: 'vi', dir: 'ltr' },
  { code: 'th', label: 'ไทย', htmlLang: 'th', dir: 'ltr' },
  { code: 'tr', label: 'Türkçe', htmlLang: 'tr', dir: 'ltr' },
  { code: 'pl', label: 'Polski', htmlLang: 'pl', dir: 'ltr' },
  { code: 'nl', label: 'Nederlands', htmlLang: 'nl', dir: 'ltr' },
  { code: 'it', label: 'Italiano', htmlLang: 'it', dir: 'ltr' },
  { code: 'sv', label: 'Svenska', htmlLang: 'sv', dir: 'ltr' },
  { code: 'uk', label: 'Українська', htmlLang: 'uk', dir: 'ltr' },
  { code: 'fa', label: 'فارسی', htmlLang: 'fa', dir: 'rtl' },
];

export const LOCALE_CODES: string[] = LOCALES.map((l) => l.code);
export const isLocale = (value: string): boolean => LOCALE_CODES.includes(value);
export const localeMeta = (code: string): LocaleMeta => LOCALES.find((l) => l.code === code) ?? LOCALES[0];
export const isRtl = (code: string): boolean => localeMeta(code).dir === 'rtl';
export const asLocale = (value: string): Locale => (isLocale(value) ? value : 'en');

const en = {
  brand: 'Jellykit',
  nav: { home: 'Home', recent: 'Recent', favorites: 'Favorites', tools: 'Tools' },
  search: { placeholder: 'Search all tools…', empty: 'No tools match that query.' },
  localBadge: 'Local',
  localeSwitch: 'English',
  themeToggle: 'Toggle theme',
  hero: {
    eyebrow: 'Jellykit OS · running in your browser',
    title1: 'Everything you need.',
    title2: 'Right in your browser.',
    sub: '548 free tools for images, PDFs, data, code and files. Everything is processed on your device - your files never leave it. No sign-up, no install.',
    support: 'Buy me a coffee',
    contact: 'Contact',
  },
  drop: {
    title: 'Drop any file',
    sub: 'We will recognise what it is.',
    choose: 'Choose files',
    paste: 'Paste',
    hint: 'Files never leave this device',
    chips: ['Image', 'PDF', 'CSV', 'JSON', 'ZIP', 'Text', 'Audio', 'Video', 'SVG', 'Font'],
  },
  home: { categories: 'Categories', popular: 'Popular right now', all: 'All tools', allLink: 'View all' },
  localeMenu: { search: 'Search languages…', empty: 'No language matches.' },
  localPop: {
    title: 'Everything runs in this browser',
    body: 'No upload, no account, no server. Open a tool, use it, close the tab.',
    points: [
      'Files are opened with the browser File API and are never posted anywhere',
      'Images, PDFs and archives are processed locally with Canvas, WebAssembly and Web Workers',
      'Once a page has loaded it keeps working offline',
      'No server keeps a copy - only your own preferences stay on this device',
    ],
    foot: 'Check it yourself: open DevTools → Network, then run any tool.',
  },
  home2: { privacy: 'No upload · no account · works offline' },
  recommended: {
    title: 'Recommended',
    sub: 'A few tools that show what the site can do.',
  },
  sponsor: {
    title: 'Sponsor slot',
    sub: 'Reach developers and designers who work in the browser every day.',
    cta: 'Want this slot? Ping me on X',
  },
  tool: {
    favorite: 'Add to favorites',
    favorited: 'In favorites',
    shortcut: 'Ctrl+Enter runs',
    back: 'Back to home',
    local: 'Runs in this browser - nothing uploaded',
    related: 'Related tools',
    notFound: 'Tool not found',
    stubTitle: 'Not implemented yet',
    stubBody: 'This catalogue entry is real, but this build has no engine behind it yet. Add ',
    stubBodyEnd: '.tsx under tools/ and register it in tools/index.tsx.',
  },
  notFound: { title: '404', body: 'That page does not exist. Try the search box, or head back home.', home: 'Back to home' },
  common: { copy: 'Copy', copied: 'Copied', download: 'Download', clear: 'Clear', working: 'Working…', close: 'Close' },
  footer: { contact: 'Contact', privacy: 'Privacy', settings: 'Settings', support: 'Support' },
};

export type Messages = typeof en;

const zh: Messages = {
  brand: 'Jellykit',
  nav: { home: '首页', recent: '最近', favorites: '收藏', tools: '工具' },
  search: { placeholder: '搜索全部工具…', empty: '没有匹配的工具。' },
  localBadge: '本地',
  localeSwitch: '简体中文',
  themeToggle: '切换主题',
  hero: {
    eyebrow: 'Jellykit OS · 在浏览器中运行',
    title1: '你需要的一切。',
    title2: '就在你的浏览器。',
    sub: '548 个免费工具，覆盖图片、PDF、数据、代码与文件。全部在本地处理，文件永不离开设备。无需注册，无需安装。',
    support: '请我喝杯咖啡',
    contact: '联系',
  },
  drop: {
    title: '拖入任意文件',
    sub: '我们会自动识别它是什么。',
    choose: '选择文件',
    paste: '粘贴',
    hint: '文件不会离开本设备',
    chips: ['图片', 'PDF', 'CSV', 'JSON', 'ZIP', '文本', '音频', '视频', 'SVG', '字体'],
  },
  home: { categories: '工具分类', popular: '热门工具', all: '全部工具', allLink: '查看全部' },
  localeMenu: { search: '搜索语言…', empty: '没有匹配的语言。' },
  localPop: {
    title: '全部处理都在这个浏览器里',
    body: '不上传、不注册、没有服务器。打开工具，用完，关掉页面就行。',
    points: [
      '文件用浏览器 File API 读取，不会被发送到任何地方',
      '图片、PDF、压缩包由 Canvas / WebAssembly / Web Worker 在本地处理',
      '页面加载过一次之后，断网也能接着用',
      '服务器不保存任何东西，只有你自己的偏好留在这台设备上',
    ],
    foot: '可以自己验证：打开开发者工具 → 网络，随便跑一个工具看看。',
  },
  home2: { privacy: '不上传 · 免注册 · 可离线' },
  recommended: {
    title: '推荐工具',
    sub: '挑几个最能体现本站能力的工具，直接试。',
  },
  sponsor: { title: '赞助位', sub: '触达每天都在浏览器里干活的开发者与设计师。', cta: '想要这个位置？在 X 找我' },
  tool: {
    favorite: '收藏工具',
    favorited: '已收藏',
    shortcut: 'Ctrl+Enter 运行',
    back: '返回首页',
    local: '全程在本浏览器运行 - 不上传',
    related: '相关工具',
    notFound: '工具不存在',
    stubTitle: '这个工具还没有接上引擎',
    stubBody: '这条目录是真实的，但这个版本还没有对应实现。在 tools/ 下新增 ',
    stubBodyEnd: '.tsx 并在 tools/index.tsx 注册即可启用。',
  },
  notFound: { title: '404', body: '页面不存在。试试搜索框，或者回首页。', home: '返回首页' },
  common: { copy: '复制', copied: '已复制', download: '下载', clear: '清空', working: '处理中…', close: '关闭' },
  footer: { contact: '联系', privacy: '隐私', settings: '设置', support: '支持' },
};

export const DICT: Record<string, Messages> = {
  en,
  zh,
  ja: en, ko: en, es: en, pt: en, fr: en, de: en, ru: en, ar: en, hi: en,
  bn: en, ur: en, id: en, vi: en, th: en, tr: en, pl: en, nl: en, it: en,
  sv: en, uk: en, fa: en,
};

export const t = (locale: string): Messages => DICT[locale] ?? en;

export const L2 = (locale: string): 'en' | 'zh' => (locale.startsWith('zh') ? 'zh' : 'en');
