import type { Locale } from './i18n';

/** Website categories used for the filter chips on the Navigation tool page. */
export type NavTag = 'resources' | 'security' | 'developer' | 'tools' | 'learning' | 'fun';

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

export const NAV_TAGS: NavTag[] = ['resources', 'security', 'developer', 'tools', 'learning', 'fun'];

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
      zh: '简历、通讯、下载、汇率与测速',
      en: 'Résumés, messaging, downloads, rates and speed tests',
      ja: '履歴書・メッセージ・ダウンロード・為替・速度測定',
      ko: '이력서, 메신저, 다운로드, 환율, 속도 측정',
      ru: 'Резюме, мессенджер, загрузки, курсы и тест скорости',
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
      zh: '个人站点与动漫观看',
      en: 'Personal site and anime streaming',
      ja: '個人サイトとアニメ視聴',
      ko: '개인 사이트와 애니메이션 시청',
      ru: 'Личный сайт и просмотр аниме',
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
    name: { zh: 'CTF 入门', en: 'CTF for Beginners', ja: 'CTF 入門', ko: 'CTF 입문', ru: 'CTF для начинающих' },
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
    name: { zh: '互联网大善人', en: 'Internet Philanthropist', ja: 'ネットの大善人', ko: '인터넷 대선인', ru: 'Интернет-филантроп' },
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
    name: { zh: '互联网大善人 x2', en: 'Internet Philanthropist ×2', ja: 'ネットの大善人 ×2', ko: '인터넷 대선인 ×2', ru: 'Интернет-филантроп ×2' },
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
    name: { zh: '也是个 CTF', en: 'Another CTF (Bugku)', ja: 'これも CTF（Bugku）', ko: '이것도 CTF（Bugku）', ru: 'Ещё один CTF (Bugku)' },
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
    name: { zh: '看动漫', en: 'Watch Anime (MXFuns)', ja: 'アニメ視聴（MXFuns）', ko: '애니메이션 보기（MXFuns）', ru: 'Смотреть аниме (MXFuns)' },
    desc: {
      zh: 'MXFuns（MX动漫）：提供最新最全的动漫番剧在线观看，涵盖国漫、日漫等，更新及时、播放流畅。',
      en: 'MXFuns (MX Anime): a large collection of anime series to watch online, including Chinese and Japanese animation, updated quickly.',
      ja: 'MXFuns（MX アニメ）。国産アニメ・日本アニメなど、最新のアニメ作品をオンラインで視聴できます。',
      ko: 'MXFuns(MX 애니). 중국 애니메이션과 일본 애니메이션 등 최신 애니메이션을 온라인으로 시청할 수 있습니다.',
      ru: 'MXFuns (MX Аниме): большая подборка аниме-сериалов для онлайн-просмотра, включая китайские и японские.',
    },
  },
];
