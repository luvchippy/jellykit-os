export type Locale = string;

export interface LocaleMeta {
  code: string;
  label: string;
  htmlLang: string;
  dir: 'ltr' | 'rtl';
}

/** Five maintained UI languages. English is served from the root, the rest from /<code>/. */
export const LOCALES: LocaleMeta[] = [
  { code: 'en', label: 'English', htmlLang: 'en', dir: 'ltr' },
  { code: 'zh', label: '简体中文', htmlLang: 'zh-CN', dir: 'ltr' },
  { code: 'ja', label: '日本語', htmlLang: 'ja', dir: 'ltr' },
  { code: 'ko', label: '한국어', htmlLang: 'ko', dir: 'ltr' },
  { code: 'ru', label: 'Русский', htmlLang: 'ru', dir: 'ltr' },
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


const ja: Messages = {
  brand: 'Jellykit',
  nav: { home: 'ホーム', recent: '最近', favorites: 'お気に入り', tools: 'ツール' },
  search: { placeholder: 'すべてのツールを検索…', empty: '一致するツールがありません。' },
  localBadge: 'ローカル',
  localeSwitch: '日本語',
  themeToggle: 'テーマを切り替え',
  hero: {
    eyebrow: 'Jellykit OS · ブラウザで動作',
    title1: '必要なものは、すべて。',
    title2: 'ブラウザの中で。',
    sub: '画像・PDF・データ・コード・ファイルのための無料ツール 548 個。処理はすべて端末上で行われ、ファイルは外部に出ません。登録もインストールも不要です。',
    support: 'コーヒーをおごる',
    contact: '連絡する',
  },
  drop: {
    title: 'ファイルをドロップ',
    sub: '種類は自動で判別します。',
    choose: 'ファイルを選択',
    paste: '貼り付け',
    hint: 'ファイルは端末から出ません',
    chips: ['画像', 'PDF', 'CSV', 'JSON', 'ZIP', 'テキスト', '音声', '動画', 'SVG', 'フォント'],
  },
  home: { categories: 'カテゴリ', popular: '人気のツール', all: 'すべてのツール', allLink: 'すべて見る' },
  localeMenu: { search: '言語を検索…', empty: '一致する言語がありません。' },
  localPop: {
    title: 'すべてこのブラウザ内で処理します',
    body: 'アップロードなし、アカウントなし、サーバーなし。ツールを開いて使ったら、タブを閉じるだけです。',
    points: [
      'ファイルはブラウザの File API で読み込まれ、どこにも送信されません',
      '画像・PDF・アーカイブは Canvas / WebAssembly / Web Worker で端末内処理します',
      '一度読み込めば、オフラインでも動きます',
      'サーバーには何も残らず、設定だけがこの端末に保存されます',
    ],
    foot: '確認方法：開発者ツール → ネットワークを開いて、ツールを実行してみてください。',
  },
  home2: { privacy: 'アップロードなし · 登録不要 · オフライン対応' },
  recommended: { title: 'おすすめ', sub: 'このサイトの実力がわかるツールをいくつか。' },
  sponsor: {
    title: 'スポンサー枠',
    sub: '毎日ブラウザで作業する開発者・デザイナーに届きます。',
    cta: 'この枠を希望しますか？X で連絡してください',
  },
  tool: {
    favorite: 'お気に入りに追加',
    favorited: 'お気に入り済み',
    shortcut: 'Ctrl+Enter で実行',
    back: 'ホームに戻る',
    local: 'このブラウザ内で動作 - アップロードなし',
    related: '関連ツール',
    notFound: 'ツールが見つかりません',
    stubTitle: 'まだ実装されていません',
    stubBody: 'このカタログ項目は実在しますが、このビルドにはエンジンがありません。tools/ に ',
    stubBodyEnd: '.tsx を追加し、tools/index.tsx に登録してください。',
  },
  notFound: { title: '404', body: 'そのページは存在しません。検索ボックスを使うか、ホームに戻ってください。', home: 'ホームに戻る' },
  common: { copy: 'コピー', copied: 'コピーしました', download: 'ダウンロード', clear: 'クリア', working: '処理中…', close: '閉じる' },
  footer: { contact: '連絡', privacy: 'プライバシー', settings: '設定', support: 'サポート' },
};

const ko: Messages = {
  brand: 'Jellykit',
  nav: { home: '홈', recent: '최근', favorites: '즐겨찾기', tools: '도구' },
  search: { placeholder: '모든 도구 검색…', empty: '일치하는 도구가 없습니다.' },
  localBadge: '로컬',
  localeSwitch: '한국어',
  themeToggle: '테마 전환',
  hero: {
    eyebrow: 'Jellykit OS · 브라우저에서 실행',
    title1: '필요한 모든 것.',
    title2: '브라우저 안에서.',
    sub: '이미지, PDF, 데이터, 코드, 파일을 위한 무료 도구 548개. 모든 처리는 기기에서 이루어지고 파일은 외부로 나가지 않습니다. 가입도 설치도 필요 없습니다.',
    support: '커피 한 잔 사주기',
    contact: '문의하기',
  },
  drop: {
    title: '파일을 끌어다 놓으세요',
    sub: '무엇인지 자동으로 인식합니다.',
    choose: '파일 선택',
    paste: '붙여넣기',
    hint: '파일은 기기를 떠나지 않습니다',
    chips: ['이미지', 'PDF', 'CSV', 'JSON', 'ZIP', '텍스트', '오디오', '비디오', 'SVG', '폰트'],
  },
  home: { categories: '카테고리', popular: '인기 도구', all: '모든 도구', allLink: '전체 보기' },
  localeMenu: { search: '언어 검색…', empty: '일치하는 언어가 없습니다.' },
  localPop: {
    title: '모든 처리는 이 브라우저에서',
    body: '업로드 없음, 계정 없음, 서버 없음. 도구를 열어 쓰고 탭을 닫으면 끝입니다.',
    points: [
      '파일은 브라우저 File API 로 읽으며 어디에도 전송되지 않습니다',
      '이미지, PDF, 압축 파일은 Canvas / WebAssembly / Web Worker 로 기기에서 처리합니다',
      '한 번 로드된 페이지는 오프라인에서도 동작합니다',
      '서버에는 아무것도 저장되지 않고, 설정만 이 기기에 남습니다',
    ],
    foot: '직접 확인해 보세요: 개발자 도구 → 네트워크를 열고 아무 도구나 실행하세요.',
  },
  home2: { privacy: '업로드 없음 · 가입 없음 · 오프라인 지원' },
  recommended: { title: '추천 도구', sub: '이 사이트의 실력을 보여주는 도구 몇 가지.' },
  sponsor: {
    title: '스폰서 자리',
    sub: '매일 브라우저에서 작업하는 개발자와 디자이너에게 닿습니다.',
    cta: '이 자리를 원하시나요? X 로 연락하세요',
  },
  tool: {
    favorite: '즐겨찾기 추가',
    favorited: '즐겨찾기됨',
    shortcut: 'Ctrl+Enter 로 실행',
    back: '홈으로',
    local: '이 브라우저에서 실행 - 업로드 없음',
    related: '관련 도구',
    notFound: '도구를 찾을 수 없습니다',
    stubTitle: '아직 구현되지 않음',
    stubBody: '카탈로그 항목은 실제이지만 이 빌드에는 엔진이 없습니다. tools/ 아래에 ',
    stubBodyEnd: '.tsx 를 추가하고 tools/index.tsx 에 등록하세요.',
  },
  notFound: { title: '404', body: '해당 페이지가 없습니다. 검색하거나 홈으로 돌아가세요.', home: '홈으로' },
  common: { copy: '복사', copied: '복사됨', download: '다운로드', clear: '지우기', working: '처리 중…', close: '닫기' },
  footer: { contact: '문의', privacy: '개인정보', settings: '설정', support: '지원' },
};

const ru: Messages = {
  brand: 'Jellykit',
  nav: { home: 'Главная', recent: 'Недавние', favorites: 'Избранное', tools: 'Инструменты' },
  search: { placeholder: 'Поиск по всем инструментам…', empty: 'Ничего не найдено.' },
  localBadge: 'Локально',
  localeSwitch: 'Русский',
  themeToggle: 'Сменить тему',
  hero: {
    eyebrow: 'Jellykit OS · работает в браузере',
    title1: 'Всё, что нужно.',
    title2: 'Прямо в браузере.',
    sub: '548 бесплатных инструментов для изображений, PDF, данных, кода и файлов. Всё обрабатывается на вашем устройстве, файлы никуда не отправляются. Без регистрации и установки.',
    support: 'Угостить кофе',
    contact: 'Связаться',
  },
  drop: {
    title: 'Перетащите любой файл',
    sub: 'Мы сами определим, что это.',
    choose: 'Выбрать файлы',
    paste: 'Вставить',
    hint: 'Файлы не покидают устройство',
    chips: ['Изображение', 'PDF', 'CSV', 'JSON', 'ZIP', 'Текст', 'Аудио', 'Видео', 'SVG', 'Шрифт'],
  },
  home: { categories: 'Категории', popular: 'Популярное', all: 'Все инструменты', allLink: 'Смотреть все' },
  localeMenu: { search: 'Поиск языка…', empty: 'Язык не найден.' },
  localPop: {
    title: 'Всё выполняется в этом браузере',
    body: 'Без загрузки, без аккаунта, без сервера. Откройте инструмент, воспользуйтесь им и закройте вкладку.',
    points: [
      'Файлы читаются через File API браузера и никуда не отправляются',
      'Изображения, PDF и архивы обрабатываются локально: Canvas, WebAssembly, Web Workers',
      'После загрузки страница работает и без сети',
      'На сервере ничего не сохраняется — только ваши настройки на этом устройстве',
    ],
    foot: 'Проверьте сами: откройте DevTools → Network и запустите любой инструмент.',
  },
  home2: { privacy: 'Без загрузки · без аккаунта · работает офлайн' },
  recommended: { title: 'Рекомендуем', sub: 'Несколько инструментов, показывающих возможности сайта.' },
  sponsor: {
    title: 'Место для спонсора',
    sub: 'Охват разработчиков и дизайнеров, которые работают в браузере каждый день.',
    cta: 'Хотите это место? Напишите мне в X',
  },
  tool: {
    favorite: 'В избранное',
    favorited: 'В избранном',
    shortcut: 'Ctrl+Enter — запуск',
    back: 'На главную',
    local: 'Работает в этом браузере — без загрузки',
    related: 'Похожие инструменты',
    notFound: 'Инструмент не найден',
    stubTitle: 'Пока не реализовано',
    stubBody: 'Запись в каталоге настоящая, но в этой сборке нет движка. Добавьте ',
    stubBodyEnd: '.tsx в tools/ и зарегистрируйте в tools/index.tsx.',
  },
  notFound: { title: '404', body: 'Такой страницы нет. Попробуйте поиск или вернитесь на главную.', home: 'На главную' },
  common: { copy: 'Копировать', copied: 'Скопировано', download: 'Скачать', clear: 'Очистить', working: 'Обработка…', close: 'Закрыть' },
  footer: { contact: 'Связаться', privacy: 'Приватность', settings: 'Настройки', support: 'Поддержка' },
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
  ja,
  ko,
  ru,
};

export const t = (locale: string): Messages => DICT[locale] ?? en;

export const L2 = (locale: string): 'en' | 'zh' => (locale.startsWith('zh') ? 'zh' : 'en');
