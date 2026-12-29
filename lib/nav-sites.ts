import type { Locale } from './i18n';

/** Website categories used for the filter chips on the Navigation tool page. */
export type NavTag = 'resources' | 'security' | 'developer' | 'tools' | 'learning' | 'fun' | 'health';

export interface NavText {
  zh: string;
  en: string;
  ja: string;
  ko: string;
  ru: string;
}

export interface NavSite {
  id: string;
  url: string;
  host: string;
  /** Short glyph shown in the card badge. */
  mark: string;
  /** Per-site accent colour used by the card gradient and badge. */
  accent: string;
  tag: NavTag;
  name: NavText;
  desc: NavText;
}

export const NAV_TAGS: NavTag[] = ['resources', 'security', 'developer', 'tools', 'learning', 'fun', 'health'];

/** Filter value used by the navigation page: every site, or one tag. */
export type NavFilter = 'all' | NavTag;

export interface NavCategory {
  id: NavFilter;
  /** Icon name from components/icons.tsx. */
  icon: string;
  /** Accent colour for the category card. */
  accent: string;
  desc: NavText;
}

/** Category cards shown above the site grid, in display order. */
export const NAV_CATEGORIES: NavCategory[] = [
  {
    id: 'all', icon: 'layers', accent: '#2f5fd0',
    desc: {
      zh: '全部精选网站，可按分类或关键词筛选',
      en: 'All hand-picked sites; filter by category or keyword',
      ja: '厳選サイトをすべて表示。カテゴリやキーワードで絞り込み',
      ko: '모든 엄선 사이트. 카테고리나 키워드로 필터링',
      ru: 'Все отобранные сайты; фильтруйте по категории или слову',
    },
  },
  {
    id: 'resources', icon: 'sparkles', accent: '#e2763f',
    desc: {
      zh: '资源、福利、免费额度与热榜聚合',
      en: 'Perks, freebies, free tiers and trending boards',
      ja: '特典・無料枠・トレンドまとめ',
      ko: '혜택, 무료 리소스, 인기 목록',
      ru: 'Бонусы, бесплатные ресурсы и рейтинги',
    },
  },
  {
    id: 'security', icon: 'shield', accent: '#6d4fe0',
    desc: {
      zh: 'CTF 入门练习与数据处理工具',
      en: 'CTF practice and data-crunching tools',
      ja: 'CTF 練習とデータ処理ツール',
      ko: 'CTF 연습과 데이터 처리 도구',
      ru: 'Практика CTF и инструменты обработки данных',
    },
  },
  {
    id: 'developer', icon: 'code', accent: '#0f66e0',
    desc: {
      zh: '云服务、代码托管、开发工具与图表',
      en: 'Cloud services, code hosting, dev tools and diagrams',
      ja: 'クラウド、コードホスティング、開発ツールと図',
      ko: '클라우드, 코드 호스팅, 개발 도구와 다이어그램',
      ru: 'Облака, хостинг кода, инструменты и диаграммы',
    },
  },
  {
    id: 'tools', icon: 'wrench', accent: '#238f88',
    desc: {
      zh: 'AI 工具、简历、通讯、下载、汇率与测速',
      en: 'AI tools, résumés, messaging, downloads, rates and speed tests',
      ja: 'AI ツール・履歴書・メッセージ・ダウンロード・為替・速度測定',
      ko: 'AI 도구, 이력서, 메신저, 다운로드, 환율, 속도 측정',
      ru: 'AI-инструменты, резюме, мессенджер, загрузки, курсы и тест скорости',
    },
  },
  {
    id: 'learning', icon: 'book', accent: '#18864a',
    desc: {
      zh: '电子书与学术论文检索',
      en: 'Ebooks and academic paper search',
      ja: '電子書籍と学術論文の検索',
      ko: '전자책과 학술 논문 검색',
      ru: 'Электронные книги и научные статьи',
    },
  },
  {
    id: 'fun', icon: 'play', accent: '#d85288',
    desc: {
      zh: '个人站点、动漫与漫画观看',
      en: 'Personal site, anime and comics',
      ja: '個人サイト・アニメ・漫画',
      ko: '개인 사이트, 애니메이션, 만화',
      ru: 'Личный сайт, аниме и комиксы',
    },
  },
  {
    id: 'health', icon: 'heart', accent: '#d9537a',
    desc: {
      zh: '女性健康、男性健康与生殖医学科普',
      en: "Women's health, men's health and reproductive medicine",
      ja: '女性・男性の健康と生殖医療',
      ko: '여성·남성 건강과 생식 의학',
      ru: 'Женское и мужское здоровье, репродуктивная медицина',
    },
  },
];

export const NAV_TAG_LABEL: Record<NavTag, NavText> = {
  resources: { zh: '资源', en: 'Resources', ja: 'リソース', ko: '리소스', ru: 'Ресурсы' },
  security: { zh: '安全 · CTF', en: 'Security · CTF', ja: 'セキュリティ · CTF', ko: '보안 · CTF', ru: 'Безопасность · CTF' },
  developer: { zh: '开发', en: 'Developer', ja: '開発', ko: '개발', ru: 'Разработка' },
  tools: { zh: '工具', en: 'Tools', ja: 'ツール', ko: '도구', ru: 'Инструменты' },
  learning: { zh: '学习', en: 'Learning', ja: '学習', ko: '학습', ru: 'Обучение' },
  fun: { zh: '娱乐', en: 'Fun', ja: 'エンタメ', ko: '엔터테인먼트', ru: 'Развлечения' },
  health: { zh: '健康 · 医学', en: 'Health · Medicine', ja: '健康・医学', ko: '건강 · 의학', ru: 'Здоровье · Медицина' },
};

export function navText(text: NavText, locale: Locale | string): string {
  return (text as unknown as Record<string, string | undefined>)[locale] ?? text.en;
}

export const NAV_SITES: NavSite[] = [
  {
    id: 'resource-radar', url: 'https://radar.zichuanlan.top/?preset=verified', host: 'radar.zichuanlan.top', mark: '雷', accent: '#3f6fe8', tag: 'resources',
    name: { zh: '资源雷达', en: 'Resource Radar', ja: 'リソースレーダー', ko: '리소스 레이더', ru: 'Resource Radar' },
    desc: {
      zh: '聚合社区福利、黑五特价、拼车交易、开源项目与科技资讯的多兴趣资源雷达；带 preset=verified 参数直接看已验证的站点。',
      en: 'A multi-interest resource radar for community perks, Black Friday deals, group buys, open-source projects and tech news; the verified preset shows vetted entries.',
      ja: 'コミュニティ特典、ブラックフライデー、共同購入、OSS、テックニュースをまとめたリソースレーダー。preset=verified で検証済みの項目を表示します。',
      ko: '커뮤니티 혜택, 블랙프라이데이 특가, 공동구매, 오픈소스 프로젝트, 테크 뉴스를 모은 리소스 레이더. preset=verified로 검증된 항목을 바로 볼 수 있습니다.',
      ru: 'Многотематический радар ресурсов: скидки, совместные покупки, open-source проекты и новости технологий; preset=verified показывает проверенные записи.',
    },
  },
  {
    id: 'baipiao', url: 'https://baipiao.org/', host: 'baipiao.org', mark: '白', accent: '#e2763f', tag: 'resources',
    name: { zh: '白嫖聚合页', en: 'Baipiao Hub', ja: 'Baipiao まとめ', ko: 'Baipiao 모음', ru: 'Baipiao Hub' },
    desc: {
      zh: '免费 API、服务器、域名与公益 AI 服务等白嫖资源的聚合站，还能比较订阅价格、在线检测 API 和参与抽奖。',
      en: 'Aggregates free stuff worth grabbing — AI APIs, servers, domains and public-interest AI services — plus subscription price comparisons, API checks and giveaways.',
      ja: '無料の API・サーバー・ドメイン・公益性 AI サービスなどを集めたまとめサイト。サブスク価格の比較や API チェック、抽選も楽しめます。',
      ko: '무료 API, 서버, 도메인, 공익 AI 서비스 등 무료 리소스를 모은 사이트. 구독 가격 비교, API 점검, 경품 추첨도 제공합니다.',
      ru: 'Подборка халявы: бесплатные API, серверы, домены и общедоступные AI-сервисы, а также сравнение цен подписок, проверка API и розыгрыши.',
    },
  },
  {
    id: 'dasctf', url: 'https://ctf2.dasctf.com/', host: 'ctf2.dasctf.com', mark: 'C2', accent: '#6d4fe0', tag: 'security',
    name: { zh: 'DASCTF', en: 'DASCTF', ja: 'DASCTF', ko: 'DASCTF', ru: 'DASCTF' },
    desc: {
      zh: 'DASCTF 的 CTF 入门平台：长期开放的公开题库、每天一题和 DASCTF 赛季，登录后可开靶机、提交 Flag。',
      en: 'DASCTF\'s beginner-friendly CTF platform: a long-running public question bank, daily challenges and DASCTF seasons — log in to start instances and submit flags.',
      ja: 'DASCTF の CTF 入門プラットフォーム。常設の公開問題集、毎日の一問、DASCTF シーズンを提供し、ログインするとインスタンスを開始して Flag を提出できます。',
      ko: 'DASCTF의 CTF 입문 플랫폼. 상시 공개 문제 은행, 매일 한 문제, DASCTF 시즌을 제공하며 로그인 후 인스턴스를 시작하고 Flag를 제출할 수 있습니다.',
      ru: 'Платформа для начинающих в CTF от DASCTF: постоянная открытая база задач, ежедневные задания и сезоны DASCTF; после входа можно поднять стенд и сдать флаг.',
    },
  },
  {
    id: 'iiice', url: 'https://iiice.cn/', host: 'iiice.cn', mark: '下', accent: '#238f88', tag: 'resources',
    name: { zh: '下次一定导航站', en: 'Next Time Navigation', ja: '下次一定ナビ', ko: '다음엔 꼭 내비게이션', ru: 'Навигатор «В следующий раз»' },
    desc: {
      zh: '「下次一定」导航站：综合型网址导航，收录常用站点与工具，一页直达。',
      en: '“Next Time for Sure” navigation hub: a general directory of handy websites and tools, one click away.',
      ja: '「下次一定」ナビゲーションサイト。定番のサイトやツールを 1 ページに集約した総合ディレクトリ。',
      ko: '‘다음엔 꼭’ 내비게이션 사이트. 자주 쓰는 사이트와 도구를 한 페이지에 모은 종합 웹 디렉터리.',
      ru: 'Навигатор «В следующий раз»: общий каталог полезных сайтов и инструментов на одной странице.',
    },
  },
  {
    id: 'qmjianli', url: 'https://www.qmjianli.com/', host: 'qmjianli.com', mark: '简', accent: '#d9537a', tag: 'tools',
    name: { zh: '全民简历网', en: 'Quanmin Resume', ja: '全民履歴書網', ko: '전민 이력서', ru: 'Quanmin Резюме' },
    desc: {
      zh: '全民简历网：在线制作简历，提供各行业精美简历模板与排版，支持 AI 一键生成简历，由设计师和 HR 联合打造。',
      en: 'Online résumé builder with polished templates for many industries, AI-assisted writing and HR-designed layouts.',
      ja: 'オンライン履歴書作成サイト。業種別の美しいテンプレート、レイアウト、AI による履歴書生成に対応しています。',
      ko: '온라인 이력서 제작 사이트. 다양한 업종의 이력서 템플릿과 레이아웃, AI 이력서 생성을 지원합니다.',
      ru: 'Онлайн-конструктор резюме: красивые шаблоны для разных сфер, оформление и генерация резюме с помощью ИИ.',
    },
  },
  {
    id: 'cloudflare', url: 'https://dash.cloudflare.com/', host: 'dash.cloudflare.com', mark: 'CF', accent: '#e06a10', tag: 'developer',
    name: { zh: 'Cloudflare', en: 'Cloudflare', ja: 'Cloudflare', ko: 'Cloudflare', ru: 'Cloudflare' },
    desc: {
      zh: 'Cloudflare 控制台：管理域名与 DNS、Cloudflare Workers / Pages、R2 存储、CDN 与安全设置，本站就部署在这里。',
      en: 'The Cloudflare dashboard: manage domains and DNS, Cloudflare Workers / Pages, R2 storage, CDN and security settings — this site is deployed here.',
      ja: 'Cloudflare ダッシュボード。ドメイン・DNS、Cloudflare Workers / Pages、R2 ストレージ、CDN、セキュリティ設定を管理できます。当サイトもここにデプロイされています。',
      ko: 'Cloudflare 대시보드. 도메인과 DNS, Cloudflare Workers / Pages, R2 스토리지, CDN, 보안 설정을 관리할 수 있으며 이 사이트도 여기에 배포되어 있습니다.',
      ru: 'Панель Cloudflare: управление доменами и DNS, Workers / Pages, R2, CDN и настройками безопасности; сайт Jellykit размещён именно здесь.',
    },
  },
  {
    id: 'github', url: 'https://github.com/', host: 'github.com', mark: 'GH', accent: '#57606a', tag: 'developer',
    name: { zh: 'GitHub', en: 'GitHub', ja: 'GitHub', ko: 'GitHub', ru: 'GitHub' },
    desc: {
      zh: 'GitHub：全球最大的代码托管与开源协作平台，Jellykit 的源码也在这里。',
      en: 'GitHub: the world\'s largest code hosting and open-source collaboration platform — where Jellykit\'s source lives.',
      ja: 'GitHub。世界最大級のコードホスティング・オープンソース協働プラットフォームで、Jellykit のソースもここにあります。',
      ko: 'GitHub. 세계 최대의 코드 호스팅 및 오픈소스 협업 플랫폼이며 Jellykit 소스도 여기에 있습니다.',
      ru: 'GitHub — крупнейшая платформа хостинга кода и открытой разработки, где находится и исходный код Jellykit.',
    },
  },
  {
    id: 'luvz', url: 'https://luvz.top', host: 'luvz.top', mark: 'LZ', accent: '#2f4be0', tag: 'fun',
    name: { zh: '我自己', en: 'My Own Site', ja: '作者のサイト', ko: '제 사이트', ru: 'Мой сайт' },
    desc: {
      zh: '作者自己的站点：luvz.top。',
      en: 'The author\'s own site: luvz.top.',
      ja: '作者本人のサイト：luvz.top。',
      ko: '작성자 본인의 사이트: luvz.top.',
      ru: 'Сайт автора: luvz.top.',
    },
  },
  {
    id: 'telegram-web', url: 'https://web.telegram.org/a/', host: 'web.telegram.org', mark: 'TG', accent: '#1a8cd8', tag: 'tools',
    name: { zh: '高性能 TG', en: 'Fast TG (Telegram Web A)', ja: '高速 TG', ko: '고성능 TG', ru: 'Быстрый TG' },
    desc: {
      zh: 'Telegram Web A：官方高性能网页版 Telegram 客户端，消息同步快速、界面流畅。',
      en: 'Telegram Web A: the official high-performance Telegram web client with fast sync and a smooth interface.',
      ja: 'Telegram Web A。公式の高性能ウェブ版 Telegram クライアントで、高速な同期とスムーズな操作が特徴です。',
      ko: 'Telegram Web A. 공식 고성능 웹 Telegram 클라이언트로 빠른 동기화와 매끄러운 UI를 제공합니다.',
      ru: 'Telegram Web A — официальный быстрый веб-клиент Telegram с мгновенной синхронизацией и отзывчивым интерфейсом.',
    },
  },
  {
    id: 'cyberchef', url: 'https://gchq.github.io/CyberChef/', host: 'gchq.github.io', mark: 'CC', accent: '#cc463c', tag: 'security',
    name: { zh: '赛博厨房', en: 'CyberChef (Cyber Kitchen)', ja: 'サイバーキッチン（CyberChef）', ko: '사이버 키친 (CyberChef)', ru: 'Киберкухня (CyberChef)' },
    desc: {
      zh: 'CyberChef（“赛博厨房”）：GCHQ 开源的网页数据处理工具，把 Base64、加解密、哈希、解析、正则等操作自由组合成“配方”。',
      en: 'CyberChef (“the cyber kitchen”): GCHQ\'s open-source data toolkit that chains Base64, crypto, hashing, parsing, regex and more into recipes.',
      ja: 'CyberChef（「サイバーキッチン」）。GCHQ が公開したオープンソースのデータ処理ツールで、Base64、暗号化、ハッシュ、解析、正規表現などをレシピのように組み合わせられます。',
      ko: 'CyberChef(‘사이버 키친’). GCHQ가 공개한 오픈소스 데이터 처리 도구로 Base64, 암호화, 해시, 파싱, 정규식 등을 레시피처럼 조합할 수 있습니다.',
      ru: 'CyberChef («киберкухня») — открытый инструмент от GCHQ для работы с данными: Base64, шифрование, хеши, разбор, регулярные выражения и многое другое в виде «рецептов».',
    },
  },
  {
    id: 'zlibrary', url: 'https://z-library.sk/', host: 'z-library.sk', mark: 'ZL', accent: '#6a3390', tag: 'learning',
    name: { zh: '全球最大免费书库', en: 'World\'s Largest Free Library', ja: '世界最大の無料書庫', ko: '세계 최대 무료 서재', ru: 'Крупнейшая бесплатная библиотека' },
    desc: {
      zh: 'Z-Library：全球最大的免费电子书与学术文章库之一，可在线阅读或下载电子书。',
      en: 'Z-Library: one of the world\'s largest free ebook and academic article libraries, with online reading and downloads.',
      ja: 'Z-Library。世界最大級の無料電子書籍・学術論文ライブラリのひとつで、オンライン閲覧とダウンロードができます。',
      ko: 'Z-Library. 세계 최대 규모의 무료 전자책 및 학술 자료 라이브러리 중 하나로 온라인 열람과 다운로드를 지원합니다.',
      ru: 'Z-Library — одна из крупнейших бесплатных библиотек электронных книг и научных статей с чтением онлайн и скачиванием.',
    },
  },
  {
    id: 'xunlangbot', url: 'https://xunlangbot.com/download', host: 'xunlangbot.com', mark: 'X', accent: '#1688d6', tag: 'tools',
    name: { zh: 'X/Twitter 视频在线下载', en: 'X/Twitter Video Downloader', ja: 'X/Twitter 動画ダウンロード', ko: 'X/Twitter 동영상 다운로드', ru: 'Скачать видео X/Twitter' },
    desc: {
      zh: '迅浪 Bot 的下载页：在线提取并下载公开的 X/Twitter 视频，支持常见手机与桌面浏览器。',
      en: 'Xunlang Bot\'s download page: extract and download public X/Twitter videos online, in common mobile and desktop browsers.',
      ja: '迅浪 Bot のダウンロードページ。公開された X/Twitter 動画をオンラインで抽出・ダウンロードできます（一般的なモバイル・デスクトップブラウザ対応）。',
      ko: '迅浪 Bot 다운로드 페이지. 공개된 X/Twitter 동영상을 온라인에서 추출·다운로드할 수 있으며 일반 모바일/데스크톱 브라우저를 지원합니다.',
      ru: 'Страница загрузки Xunlang Bot: извлечение и скачивание публичных видео X/Twitter прямо в браузере (мобильном и настольном).',
    },
  },
  {
    id: 'tophub', url: 'https://tophub.today/', host: 'tophub.today', mark: '热', accent: '#d43f2c', tag: 'resources',
    name: { zh: '今日热榜', en: 'TopHub Today', ja: '今日のホットランキング', ko: '오늘의 핫 리스트', ru: 'Горячие рейтинги сегодня' },
    desc: {
      zh: '今日热榜：聚合微信、今日头条、百度、知乎、微博、抖音、GitHub 等各平台热榜，一页追踪全网热点。',
      en: 'TopHub Today: aggregates trending lists from WeChat, Toutiao, Baidu, Zhihu, Weibo, Douyin, GitHub and more in one place.',
      ja: '今日のホットランキング。微信、今日頭条、百度、知乎、微博、抖音、GitHub など各サイトのトレンドを 1 か所で追えます。',
      ko: '오늘의 핫 리스트. 위챗, 진르터우탸오, 바이두, 즈후, 웨이보, 더우인, GitHub 등 각 플랫폼의 인기 목록을 한 페이지에서 볼 수 있습니다.',
      ru: 'Горячие рейтинги сегодня: тренды WeChat, Toutiao, Baidu, Zhihu, Weibo, Douyin, GitHub и других платформ в одном месте.',
    },
  },
  {
    id: 'wanfang', url: 'https://www.wanfangdata.com.cn/', host: 'wanfangdata.com.cn', mark: '万', accent: '#235e99', tag: 'learning',
    name: { zh: '万方数据学术论文平台', en: 'Wanfang Data (Academic Papers)', ja: '万方データ（学術論文）', ko: '완팡 데이터（학술 논문）', ru: 'Wanfang Data (научные статьи)' },
    desc: {
      zh: '万方数据知识服务平台：检索期刊论文、学位论文、会议论文、专利与标准等学术文献。',
      en: 'Wanfang Data: a Chinese academic platform for journal articles, theses, conference papers, patents and standards.',
      ja: '万方データ知識サービスプラットフォーム。学術雑誌論文、学位論文、会議論文、特許、標準などを検索できます。',
      ko: '완팡 데이터 학술 플랫폼. 학술지 논문, 학위 논문, 회의 논문, 특허, 표준 등을 검색할 수 있습니다.',
      ru: 'Wanfang Data — китайская научная платформа для поиска статей в журналах, диссертаций, материалов конференций, патентов и стандартов.',
    },
  },
  {
    id: 'bugku', url: 'https://ctf.bugku.com/', host: 'ctf.bugku.com', mark: 'BK', accent: '#18864a', tag: 'security',
    name: { zh: 'Bugku CTF', en: 'Bugku CTF', ja: 'Bugku CTF', ko: 'Bugku CTF', ru: 'Bugku CTF' },
    desc: {
      zh: 'Bugku CTF：面向初学者的网络安全与 CTF 在线练习平台，包含 Web、逆向、密码学、杂项等题目。',
      en: 'Bugku CTF: a beginner-friendly online security and CTF practice platform with web, reverse engineering, crypto and misc challenges.',
      ja: 'Bugku CTF。Web・リバース・暗号・Misc などの問題を揃えた、初心者向けのセキュリティ / CTF オンライン演習プラットフォームです。',
      ko: 'Bugku CTF. 웹, 리버싱, 암호학, 기타 등 다양한 문제를 갖춘 초보자용 보안·CTF 온라인 연습 플랫폼입니다.',
      ru: 'Bugku CTF — онлайн-площадка для практики в области безопасности и CTF для начинающих: web, реверс-инжиниринг, криптография и не только.',
    },
  },
  {
    id: 'toolhelper', url: 'https://www.toolhelper.cn/', host: 'toolhelper.cn', mark: '锤', accent: '#7a5d2e', tag: 'developer',
    name: { zh: '锤子工具网', en: 'ToolHelper (Hammer Tools)', ja: '锤子工具網（ToolHelper）', ko: '툴헬퍼（망치 도구）', ru: 'ToolHelper (Молоток-инструменты)' },
    desc: {
      zh: '锤子在线工具网（ToolHelper）：面向开发、测试与逆向工程师的常用在线工具集合，如编码转换、格式化、加密、校验等。',
      en: 'ToolHelper (“Hammer Tools”): a collection of handy online tools for developers, testers and reverse engineers — encoding, formatting, crypto, checksums and more.',
      ja: '锤子オンラインツール網（ToolHelper）。開発・テスト・リバースエンジニアリングで使うエンコード変換、整形、暗号化、チェックサムなどのツール集です。',
      ko: '추이쯔 온라인 도구망(ToolHelper). 개발자, 테스터, 리버스 엔지니어를 위한 인코딩 변환, 포맷팅, 암호화, 체크섬 등 유용한 도구 모음입니다.',
      ru: 'ToolHelper («молоток-инструменты») — набор онлайн-утилит для разработчиков, тестировщиков и реверс-инженеров: кодирование, форматирование, шифрование, контрольные суммы и др.',
    },
  },
  {
    id: 'chinaz', url: 'https://tool.chinaz.com/', host: 'tool.chinaz.com', mark: '站', accent: '#0f66e0', tag: 'developer',
    name: { zh: '站长之家', en: 'Chinaz Webmaster Tools', ja: '站長之家（Chinaz）', ko: '잔장즈자（Chinaz）', ru: 'Chinaz (инструменты вебмастера)' },
    desc: {
      zh: '站长之家工具箱（Chinaz）：SEO 查询、域名/IP 查询、WHOIS、代码格式化、网页速度测试等站长常用工具。',
      en: 'Chinaz Webmaster Tools: SEO checks, domain/IP lookups, WHOIS, code formatting, page-speed tests and other everyday webmaster utilities.',
      ja: '站長之家ツールボックス（Chinaz）。SEO 調査、ドメイン・IP 検索、WHOIS、コード整形、ページ速度テストなど、ウェブ運営に便利なツール集です。',
      ko: '잔장즈자(Chinaz) 도구箱. SEO 조회, 도메인/IP 조회, WHOIS, 코드 포맷팅, 페이지 속도 테스트 등 웹마스터용 도구를 제공합니다.',
      ru: 'Chinaz Webmaster Tools: SEO-проверка, поиск по домену/IP, WHOIS, форматирование кода, тест скорости страницы и другие инструменты вебмастера.',
    },
  },
  {
    id: 'drawio', url: 'https://www.drawio.com/', host: 'drawio.com', mark: 'dr', accent: '#d97400', tag: 'developer',
    name: { zh: '在线免费图表', en: 'draw.io (Free Online Diagrams)', ja: 'draw.io（無料オンライン図表）', ko: 'draw.io（무료 온라인 다이어그램）', ru: 'draw.io (бесплатные диаграммы)' },
    desc: {
      zh: 'draw.io：免费在线绘图工具，支持流程图、思维导图、组织架构图、UML 等，数据可保存在本地或你指定的位置。',
      en: 'draw.io: free online diagramming for flowcharts, mind maps, org charts and UML; your data stays wherever you choose to store it.',
      ja: 'draw.io。フローチャート、マインドマップ、組織図、UML などを描ける無料のオンライン作図ツールで、データは好きな場所に保存できます。',
      ko: 'draw.io. 순서도, 마인드맵, 조직도, UML 등을 그릴 수 있는 무료 온라인 다이어그램 도구이며 데이터는 원하는 위치에 저장할 수 있습니다.',
      ru: 'draw.io — бесплатный онлайн-редактор для блок-схем, интеллект-карт, оргструктур и UML; данные хранятся там, где вы выберете.',
    },
  },
  {
    id: 'shishihuilv', url: 'https://www.shishihuilv.com/', host: 'shishihuilv.com', mark: '汇', accent: '#b8860b', tag: 'tools',
    name: { zh: '实时汇率网', en: 'Real-time Exchange Rates', ja: 'リアルタイム為替レート', ko: '실시간 환율', ru: 'Курсы валют онлайн' },
    desc: {
      zh: '实时汇率网：查看各国货币的实时汇率、汇率走势，并进行货币换算。',
      en: 'Real-time exchange rates: live currency rates, rate trends and currency conversion.',
      ja: 'リアルタイム為替レート。各国通貨の最新レートと推移を確認でき、通貨換算もできます。',
      ko: '실시간 환율 사이트. 각국 통화의 실시간 환율과 추이를 확인하고 환전 계산을 할 수 있습니다.',
      ru: 'Онлайн-курсы валют в реальном времени: актуальные котировки, динамика и конвертер валют.',
    },
  },
  {
    id: 'itdog', url: 'https://www.itdog.cn/', host: 'itdog.cn', mark: 'IT', accent: '#2f7a4c', tag: 'tools',
    name: { zh: 'ITDOG', en: 'ITDOG Network Tools', ja: 'ITDOG ネットワークツール', ko: 'ITDOG 네트워크 도구', ru: 'ITDOG — сетевые тесты' },
    desc: {
      zh: 'ITDOG 网络测试工具：网站测速、Ping 检测、DNS 查询、端口检测等，快速判断网站与网络的连通性。',
      en: 'ITDOG network tools: website speed tests, ping, DNS lookups and port checks to diagnose connectivity.',
      ja: 'ITDOG ネットワークツール。サイト速度測定、Ping、DNS 検索、ポートチェックなどで接続状況を素早く確認できます。',
      ko: 'ITDOG 네트워크 도구. 사이트 속도 측정, Ping, DNS 조회, 포트 검사 등으로 사이트와 네트워크 연결 상태를 빠르게 확인합니다.',
      ru: 'Сетевые инструменты ITDOG: тест скорости сайта, ping, DNS-запросы и проверка портов для диагностики доступа.',
    },
  },
  {
    id: 'mxfuns', url: 'https://www.mxfuns.com/', host: 'mxfuns.com', mark: '漫', accent: '#d85288', tag: 'fun',
    name: { zh: 'MXFuns', en: 'MXFuns', ja: 'MXFuns', ko: 'MXFuns', ru: 'MXFuns' },
    desc: {
      zh: 'MXFuns（MX动漫）：提供最新最全的动漫番剧在线观看，涵盖国漫、日漫等，更新及时、播放流畅。',
      en: 'MXFuns (MX Anime): a large collection of anime series to watch online, including Chinese and Japanese animation, updated quickly.',
      ja: 'MXFuns（MX アニメ）。国産アニメ・日本アニメなど、最新のアニメ作品をオンラインで視聴できます。',
      ko: 'MXFuns(MX 애니). 중국 애니메이션과 일본 애니메이션 등 최신 애니메이션을 온라인으로 시청할 수 있습니다.',
      ru: 'MXFuns (MX Аниме): большая подборка аниме-сериалов для онлайн-просмотра, включая китайские и японские.',
    },
  },
  {
    id: 'labia-library', url: 'https://www.labialibrary.org.au/labia_gallery/', host: 'labialibrary.org.au', mark: '女', accent: '#d9537a', tag: 'health',
    name: { zh: 'Labia Library 女性健康图库', en: 'Labia Library', ja: 'Labia Library（女性ヘルス）', ko: 'Labia Library (여성 건강)', ru: 'Labia Library (женское здоровье)' },
    desc: {
      zh: '由澳大利亚 Women’s Health Victoria 制作的女性外阴科普图库：50 多张真实实拍，涵盖不同年龄、肤色、生育经历与激素变化，帮助了解正常形态的多样性（含生殖器图片，请注意场合）。',
      en: 'Women’s Health Victoria’s labia gallery: 50+ real photographs across ages, skin tones, births and hormones, showing how varied normal anatomy is (contains genital images).',
      ja: '豪州 Women’s Health Victoria による女性外陰部の教育ギャラリー。年齢・肌色・出産経験・ホルモン変化の異なる 50 枚以上の実写写真で、正常な形態の多様性を伝えます（性器の画像を含むため閲覧に注意）。',
      ko: '호주 Women’s Health Victoria가 만든 여성 외음부 교육 갤러리. 연령, 피부색, 출산 경험, 호르몬 변화가 다양한 50여 장의 실제 사진으로 정상 해부의 다양성을 보여 줍니다(성기 이미지 포함).',
      ru: 'Образовательная галерея женских половых органов от австралийской Women’s Health Victoria: более 50 реальных фотографий разных возрастов, оттенков кожи, родов и гормональных изменений (содержит изображения гениталий).',
    },
  },
  {
    id: 'thepenis-com', url: 'https://thepenis.com/', host: 'thepenis.com', mark: '男', accent: '#2f7a9c', tag: 'health',
    name: { zh: 'ThePenis.com 男性健康', en: 'ThePenis.com (Men’s Health)', ja: 'ThePenis.com（男性ヘルス）', ko: 'ThePenis.com (남성 건강)', ru: 'ThePenis.com (мужское здоровье)' },
    desc: {
      zh: '男性生殖健康科普网站：介绍阴茎的解剖结构、常见问题与日常健康知识，帮助男性正确认识自己的身体。',
      en: 'Men’s sexual-health reference: penis anatomy, common conditions and everyday health guidance in plain language.',
      ja: '男性の生殖健康サイト。陰茎の解剖、よくある悩み、日常の健康知識をわかりやすく解説します。',
      ko: '남성 생식 건강 정보 사이트. 음경 해부, 흔한 질환, 일상 건강 지식을 알기 쉽게 다룹니다.',
      ru: 'Справочник по мужскому сексуальному здоровью: строение, частые проблемы и повседневные рекомендации.',
    },
  },
  {
    id: 'comfortable-in-my-skin', url: 'https://comfortableinmyskin.com.au/blogs/gallery', host: 'comfortableinmyskin.com.au', mark: '肤', accent: '#b8724a', tag: 'health',
    name: { zh: 'Comfortable in My Skin 身体图库', en: 'Comfortable in My Skin Gallery', ja: 'Comfortable in My Skin ギャラリー', ko: 'Comfortable in My Skin 갤러리', ru: 'Галерея Comfortable in My Skin' },
    desc: {
      zh: '身体多样性与生殖健康图库：通过真实照片展示不同的外阴形态，帮助了解生殖医学与健康知识、减少外貌焦虑（含成人内容）。',
      en: 'Body-diversity and reproductive-health gallery: real photographs of different vulva shapes to support health education and body confidence (adult content).',
      ja: '身体の多様性と生殖健康のギャラリー。さまざまな外陰部の実写写真を通じて生殖医学と健康を伝え、見た目の不安を和らげます（成人向け）。',
      ko: '신체 다양성과 생식 건강 갤러리. 다양한 외음부 형태의 실제 사진으로 생식 의학·건강 지식을 전하고 외모 불안을 줄여 줍니다(성인 콘텐츠).',
      ru: 'Галерея разнообразия тел и репродуктивного здоровья: реальные фотографии разных форм вульвы, образование и снижение тревоги о внешности (контент для взрослых).',
    },
  },
  {
    id: 'muse-ivia', url: 'https://muse.ivia.uk/', host: 'muse.ivia.uk', mark: 'M', accent: '#7a5cf0', tag: 'tools',
    name: { zh: 'Muse 自助注册', en: 'Muse Self-Signup', ja: 'Muse セルフ登録', ko: 'Muse 셀프 가입', ru: 'Muse — самостоятельная регистрация' },
    desc: {
      zh: 'Muse（muse.ai）自助注册通道：粘贴 X 帖子链接并关注指定账号后解锁，用邮箱验证码自动完成建号，之后可在 muse.ai 验证码登录。',
      en: 'Self-service signup channel for Muse (muse.ai): paste an X post link and follow the account to unlock, then verify by email to create the account and sign in to muse.ai with a one-time code.',
      ja: 'Muse（muse.ai）のセルフ登録チャネル。X の投稿リンクを貼り指定アカウントをフォローすると解放され、メール認証コードで自動的にアカウントを作成。その後 muse.ai でワンタイムコードでログインします。',
      ko: 'Muse(muse.ai) 셀프 가입 채널. X 게시물 링크를 붙여 넣고 지정 계정을 팔로우하면 잠금이 해제되며, 이메일 인증 코드로 계정이 자동 생성된다. 이후 muse.ai에서 일회용 코드로 로그인.',
      ru: 'Канал самостоятельной регистрации Muse (muse.ai): вставьте ссылку на пост в X и подпишитесь на аккаунт, затем подтвердите почту кодом — аккаунт создаётся автоматически, а вход в muse.ai выполняется по одноразовому коду.',
    },
  },
  {
    id: 'kwulei-ai', url: 'https://kwulei-ai.deed.page/', host: 'kwulei-ai.deed.page', mark: 'AI', accent: '#d85288', tag: 'tools',
    name: { zh: '无审查 AI 视频工具站', en: 'Uncensored AI Video Tools (KWULEI LAB)', ja: '無審査 AI 動画ツール（KWULEI LAB）', ko: '무검열 AI 영상 도구(KWULEI LAB)', ru: 'Инструменты AI-видео без цензуры (KWULEI LAB)' },
    desc: {
      zh: '夜幕实验室 KWULEI LAB 整理的无审查 AI 图生视频工具站：在线演示、本地模型与 LoRA 下载、ComfyUI 工作流，以及可直接复制的提示词模板（18+）。',
      en: 'KWULEI LAB’s uncensored AI image-to-video hub: online demos, local models and LoRA downloads, ComfyUI workflows and ready-to-copy prompt templates (18+).',
      ja: 'KWULEI LAB がまとめた無審査 AI 画像生成動画ツール。オンラインデモ、ローカルモデルと LoRA のダウンロード、ComfyUI ワークフロー、コピーして使えるプロンプトテンプレート（18+）。',
      ko: 'KWULEI LAB이 정리한 무검열 AI 이미지→영상 도구 사이트. 온라인 데모, 로컬 모델·LoRA 다운로드, ComfyUI 워크플로, 바로 복사할 수 있는 프롬프트 템플릿 제공(18+).',
      ru: 'Подборка KWULEI LAB для AI-видео без цензуры: онлайн-демо, локальные модели и LoRA, рабочие процессы ComfyUI и готовые шаблоны промптов (18+).',
    },
  },
  {
    id: 'exhentai', url: 'https://exhentai.org/', host: 'exhentai.org', mark: 'E', accent: '#a04a8c', tag: 'fun',
    name: { zh: 'ExHentai（无审查漫画）', en: 'ExHentai', ja: 'ExHentai', ko: 'ExHentai', ru: 'ExHentai' },
    desc: {
      zh: '在线浏览无审查的成人漫画、同人志与插画图库（18+，部分内容需要登录）。',
      en: 'Browse uncensored adult manga, doujinshi and illustration galleries online (18+; some content requires a login).',
      ja: '無審査の成人向け漫画・同人誌・イラストギャラリーをオンラインで閲覧（18+、一部はログインが必要）。',
      ko: '무검열 성인 만화, 동인지, 일러스트 갤러리를 온라인으로 열람(18+, 일부 콘텐츠는 로그인 필요).',
      ru: 'Онлайн-просмотр взрослых манги, додзинси и галерей иллюстраций без цензуры (18+, для части материалов нужен вход).',
    },
  },
  {
    id: 'virustotal', url: 'https://www.virustotal.com/', host: 'virustotal.com', mark: 'VT', accent: '#0f66e0', tag: 'security',
    name: { zh: 'VirusTotal 在线病毒检测', en: 'VirusTotal Online Malware Scan', ja: 'VirusTotal オンラインウイルス検査', ko: 'VirusTotal 온라인 바이러스 검사', ru: 'VirusTotal — онлайн-проверка на вирусы' },
    desc: {
      zh: '免费在线病毒检测：上传文件或粘贴网址、域名、IP、哈希，用数十家杀毒引擎与威胁情报同时扫描，并查看社区分析结果。',
      en: 'Free online malware scanning: upload a file or paste a URL, domain, IP or hash to check it with dozens of antivirus engines and threat-intelligence sources.',
      ja: '無料のオンラインウイルス検査。ファイルをアップロードするか URL・ドメイン・IP・ハッシュを貼り付けると、数十のウイルス対策エンジンと脅威情報で一括スキャンします。',
      ko: '무료 온라인 악성코드 검사. 파일을 업로드하거나 URL, 도메인, IP, 해시를 붙여 넣으면 수십 개의 백신 엔진과 위협 인텔리전스로 동시에 검사합니다.',
      ru: 'Бесплатная онлайн-проверка на вирусы: загрузите файл или вставьте URL, домен, IP или хеш — проверка десятками антивирусных движков и источников угроз.',
    },
  },
];
