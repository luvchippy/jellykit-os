import type { Locale } from './i18n';

/** Website categories used for the filter chips on the Navigation tool page. */
export type NavTag = 'resources' | 'security' | 'developer' | 'tools' | 'learning' | 'fun' | 'health' | 'ai';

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

export const NAV_TAGS: NavTag[] = ['resources', 'ai', 'security', 'developer', 'tools', 'learning', 'fun', 'health'];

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
      zh: '信息收集、漏洞提交、练习靶场、CTF 与网安资源',
      en: 'OSINT, vulnerability reporting, labs, CTF and security resources',
      ja: '情報収集・脆弱性報告・練習環境・CTF・セキュリティ資料',
      ko: '정보 수집, 취약점 제보, 연습 랩, CTF, 보안 자료',
      ru: 'Сбор информации, баг-баунти, лаборатории, CTF и ресурсы по безопасности',
    },
  },
  {
    id: 'developer', icon: 'code', accent: '#0f66e0',
    desc: {
      zh: '云服务、域名主机、开发社区与工具',
      en: 'Cloud services, domains and hosting, dev communities and tools',
      ja: 'クラウド、ドメイン・ホスティング、開発コミュニティとツール',
      ko: '클라우드, 도메인·호스팅, 개발 커뮤니티와 도구',
      ru: 'Облака, домены и хостинг, сообщества и инструменты разработчиков',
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
  {
    id: 'ai', icon: 'sparkles', accent: '#6d4fe0',
    desc: {
      zh: 'AI 模型 API、中转站与公益额度',
      en: 'AI model APIs, relay gateways and free credits',
      ja: 'AI モデル API・中継サービス・無料枠',
      ko: 'AI 모델 API, 중계 서비스, 무료 크레딧',
      ru: 'API моделей ИИ, шлюзы-посредники и бесплатные кредиты',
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
  ai: { zh: 'AI · 模型接口', en: 'AI · Model APIs', ja: 'AI · モデル API', ko: 'AI · 모델 API', ru: 'ИИ · API моделей' },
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
  {
    id: 'tempmail-id-vn', url: 'https://tempmail.id.vn/', host: 'tempmail.id.vn', mark: '邮', accent: '#e2763f', tag: 'resources',
    name: { zh: 'TempMail 教育邮箱接码', en: 'TempMail Edu (TempMail.id.vn)', ja: 'TempMail Edu（教育メール）', ko: 'TempMail Edu(교육용 이메일)', ru: 'TempMail Edu (учебная почта)' },
    desc: {
      zh: '免费临时邮箱与 @edu 教育邮箱接码服务，用于接收注册验证码和一次性邮件，无需信用卡。',
      en: 'Free temporary email and @edu education-address inbox for receiving verification codes and one-off mail, no credit card required.',
      ja: '無料の一時メールと @edu 教育用メールアドレスの受信用サービス。登録認証コードや一時的なメールの受信に使えます（クレジットカード不要）。',
      ko: '무료 임시 이메일 및 @edu 교육용 이메일 주소 수신 서비스. 가입 인증 코드나 일회용 메일을 받을 수 있으며 신용카드가 필요 없습니다.',
      ru: 'Бесплатная служба временной почты и адресов @edu для приёма кодов подтверждения и разовых писем — без банковской карты.',
    },
  },
  {
    id: 'vgms-fanyu', url: 'https://vgms.fanyu.com/', host: 'vgms.fanyu.com', mark: '毕', accent: '#18864a', tag: 'learning',
    name: { zh: '维普毕业论文（设计）管理系统', en: 'VIP Thesis Management System (Fanyu)', ja: '維普 卒業論文管理システム', ko: '웨이푸 졸업 논문 관리 시스템', ru: 'Система управления дипломными работами VIP' },
    desc: {
      zh: '维普旗下的毕业论文（设计）管理系统，用于毕业论文的选题、开题、写作、查重与答辩等流程管理。',
      en: 'A thesis and graduation-project management system for topic selection, proposals, drafting, plagiarism checks and defence workflows.',
      ja: '卒業論文・卒業設計の管理システム。テーマ選択、開題報告、執筆、剽窃チェック、答弁などの流れを管理します。',
      ko: '졸업 논문(설계) 관리 시스템. 주제 선택, 개제 보고, 작성, 표절 검사, 방어 등 전 과정을 관리합니다.',
      ru: 'Система управления выпускными работами: выбор темы, обоснование, написание, проверка на заимствования и защита.',
    },
  },
  {
    id: 'ncbi', url: 'https://www.ncbi.nlm.nih.gov/', host: 'ncbi.nlm.nih.gov', mark: 'NB', accent: '#235e99', tag: 'learning',
    name: { zh: 'NCBI 生物医学数据库', en: 'NCBI (Biomedical Databases)', ja: 'NCBI 生物医学データベース', ko: 'NCBI 생의학 데이터베이스', ru: 'NCBI (биомедицинские базы)' },
    desc: {
      zh: '美国国家生物技术信息中心（NCBI）：PubMed 文献检索、GenBank 基因序列、蛋白结构、BLAST 比对等生物医学数据库服务。',
      en: 'The US National Center for Biotechnology Information: PubMed literature search, GenBank sequences, protein structures, BLAST alignments and other biomedical databases.',
      ja: '米国国立生物工学情報センター（NCBI）。PubMed 文献検索、GenBank 遺伝子配列、タンパク質構造、BLAST 比較などの生物医学データベースを提供します。',
      ko: '미국 국립생물공학정보센터(NCBI). PubMed 문헌 검색, GenBank 유전자 서열, 단백질 구조, BLAST 정렬 등 생의학 데이터베이스를 제공합니다.',
      ru: 'Национальный центр биотехнологической информации США: поиск по PubMed, последовательности GenBank, структуры белков, выравнивание BLAST и другие биомедицинские базы.',
    },
  },
  {
    id: 'porkbun', url: 'https://porkbun.com/', host: 'porkbun.com', mark: 'PB', accent: '#e2763f', tag: 'developer',
    name: { zh: 'Porkbun 域名注册', en: 'Porkbun Domain Registrar', ja: 'Porkbun ドメイン登録', ko: 'Porkbun 도메인 등록', ru: 'Porkbun — регистратор доменов' },
    desc: {
      zh: 'ICANN 认证的域名注册商：注册、转移域名，提供 DNS 解析、WHOIS 隐私保护与 SSL 证书等服务，价格友好。',
      en: 'ICANN-accredited domain registrar offering registration and transfers, DNS, WHOIS privacy and SSL certificates at friendly prices.',
      ja: 'ICANN 認定のドメインレジストラ。ドメイン登録・移管、DNS、WHOIS プライバシー、SSL 証明書などを手頃な価格で提供します。',
      ko: 'ICANN 인증 도메인 등록기관. 도메인 등록·이전, DNS, WHOIS 개인정보 보호, SSL 인증서 등을 합리적인 가격으로 제공합니다.',
      ru: 'Аккредитованный ICANN регистратор доменов: регистрация и перенос, DNS, приватность WHOIS и SSL-сертификаты по доступным ценам.',
    },
  },
  {
    id: 'anyns', url: 'https://n.ht/', host: 'n.ht', mark: 'NS', accent: '#2f7a9c', tag: 'developer',
    name: { zh: 'AnyNS 免费权威 DNS', en: 'AnyNS Free Authoritative DNS', ja: 'AnyNS 無料権威 DNS', ko: 'AnyNS 무료 권위 DNS', ru: 'AnyNS — бесплатный авторитативный DNS' },
    desc: {
      zh: 'AnyNS 免费权威 DNS 托管与支持社区（n.ht 跳转至 community.anyns.io）：支持 Geo 解析、自定义线路、自定义品牌 NS 等，面向个人与团队免费提供解析服务。',
      en: 'AnyNS free authoritative DNS hosting and support community (n.ht redirects to community.anyns.io): geo-aware resolution, custom lines, branded nameservers and more, free for personal and team use.',
      ja: 'AnyNS 無料権威 DNS ホスティングとサポートコミュニティ（n.ht は community.anyns.io に転送）。Geo 解決、カスタムライン、独自ブランド NS に対応し、個人・チーム向けに無料で提供します。',
      ko: 'AnyNS 무료 권위 DNS 호스팅 및 지원 커뮤니티(n.ht는 community.anyns.io로 이동). Geo 해석, 사용자 지정 회선, 자체 브랜드 NS 등을 개인과 팀에 무료로 제공합니다.',
      ru: 'Бесплатный авторитативный DNS-хостинг AnyNS и сообщество поддержки (n.ht перенаправляет на community.anyns.io): гео-разрешение, собственные линии, брендированные NS и другое — бесплатно для частных лиц и команд.',
    },
  },
  {
    id: 'ilatency', url: 'https://ilatency.com/', host: 'ilatency.com', mark: 'iL', accent: '#0f66e0', tag: 'tools',
    name: { zh: 'iLatency 在线 Ping 测试', en: 'iLatency Online Ping Test', ja: 'iLatency オンライン Ping テスト', ko: 'iLatency 온라인 Ping 테스트', ru: 'iLatency — онлайн Ping-тест' },
    desc: {
      zh: '分布式在线 Ping 与全球网络拨测：支持 Ping、HTTP、TCP、UDP、DNS、路由追踪、TLS 和 HTTP/3 检测，从真实节点查看延迟、丢包与线路质量。',
      en: 'Distributed online ping and global network probing: Ping, HTTP, TCP, UDP, DNS, traceroute, TLS and HTTP/3 checks with latency, packet loss and route quality from real nodes.',
      ja: '分散型オンライン Ping とグローバルネットワーク測定。Ping、HTTP、TCP、UDP、DNS、ルート追跡、TLS、HTTP/3 に対応し、実際のノードから遅延・ロス・回線品質を確認できます。',
      ko: '분산형 온라인 Ping 및 글로벌 네트워크 측정. Ping, HTTP, TCP, UDP, DNS, 라우트 추적, TLS, HTTP/3 검사를 지원하며 실제 노드에서 지연, 패킷 손실, 회선 품질을 확인합니다.',
      ru: 'Распределённый онлайн ping и глобальная проверка сети: Ping, HTTP, TCP, UDP, DNS, трассировка, TLS и HTTP/3 с измерением задержки, потерь и качества маршрута с реальных узлов.',
    },
  },
  {
    id: 'isp-qzz', url: 'https://isp.qzz.io/', host: 'isp.qzz.io', mark: 'CF', accent: '#e06a10', tag: 'developer',
    name: { zh: 'Cloudflare 优选 IP 服务', en: 'Cloudflare Preferred IP Service', ja: 'Cloudflare 最適 IP サービス', ko: 'Cloudflare 최적 IP 서비스', ru: 'Сервис оптимальных IP Cloudflare' },
    desc: {
      zh: '免费 Cloudflare 优选 IP 服务：提供延迟更低的 Cloudflare 节点 IP 列表与测速，帮助加速访问使用 Cloudflare 的网站。',
      en: 'Free Cloudflare preferred-IP service: low-latency Cloudflare edge IP lists and speed checks to speed up sites behind Cloudflare.',
      ja: '無料の Cloudflare 最適 IP サービス。低遅延な Cloudflare エッジ IP の一覧と速度測定で、Cloudflare を使うサイトへの接続を高速化します。',
      ko: '무료 Cloudflare 최적 IP 서비스. 저지연 Cloudflare 엣지 IP 목록과 속도 측정으로 Cloudflare 기반 사이트 접속을 빠르게 합니다.',
      ru: 'Бесплатный сервис оптимальных IP Cloudflare: списки низколатентных edge-адресов и проверка скорости для ускорения сайтов за Cloudflare.',
    },
  },
  {
    id: '1a2x', url: 'https://1a2x.com/', host: '1a2x.com', mark: '1A', accent: '#5a86e8', tag: 'developer',
    name: { zh: '1A2X 社区', en: '1A2X Community', ja: '1A2X コミュニティ', ko: '1A2X 커뮤니티', ru: 'Сообщество 1A2X' },
    desc: {
      zh: '面向开发者与技术爱好者的开放社区，聚焦人工智能、网络基础设施、云服务器与域名技术交流。',
      en: 'An open community for developers and tech enthusiasts discussing AI, network infrastructure, cloud servers and domains.',
      ja: '開発者と技術ファンのためのオープンコミュニティ。AI、ネットワークインフラ、クラウドサーバー、ドメイン技術を中心に交流します。',
      ko: '개발자와 기술 애호가를 위한 개방형 커뮤니티. 인공지능, 네트워크 인프라, 클라우드 서버, 도메인 기술을 논의합니다.',
      ru: 'Открытое сообщество разработчиков и энтузиастов: ИИ, сетевая инфраструктура, облачные серверы и домены.',
    },
  },
  {
    id: 'cron-job-org', url: 'https://cron-job.org/', host: 'cron-job.org', mark: 'CJ', accent: '#238f88', tag: 'developer',
    name: { zh: 'cron-job.org 免费定时任务', en: 'cron-job.org Free Cron Jobs', ja: 'cron-job.org 無料クーロンジョブ', ko: 'cron-job.org 무료 크론 작업', ru: 'cron-job.org — бесплатные cron-задачи' },
    desc: {
      zh: '免费的在线 cron 定时任务服务：按分钟到按年执行 HTTP 请求，支持 Webhook、定时抓取与状态通知。',
      en: 'Free online cron scheduling: run HTTP requests from every minute to once a year, with webhooks, scheduled fetches and status notifications.',
      ja: '無料のオンライン cron サービス。1 分ごとから年 1 回まで HTTP リクエストを定期実行でき、Webhook や定期取得、状態通知に対応します。',
      ko: '무료 온라인 cron 작업 서비스. 1분 단위부터 연 1회까지 HTTP 요청을 예약 실행하며 Webhook, 정기 수집, 상태 알림을 지원합니다.',
      ru: 'Бесплатный онлайн-планировщик cron: запуск HTTP-запросов от раза в минуту до раза в год с вебхуками, регулярной загрузкой и уведомлениями о статусе.',
    },
  },
  {
    id: 'v2ex', url: 'https://www.v2ex.com/', host: 'v2ex.com', mark: 'V2', accent: '#57606a', tag: 'developer',
    name: { zh: 'V2EX', en: 'V2EX', ja: 'V2EX', ko: 'V2EX', ru: 'V2EX' },
    desc: {
      zh: 'V2EX：创意工作者社区，讨论编程、硬件、云计算、域名、生活方式等话题的技术论坛。',
      en: 'V2EX: a community for creative workers discussing programming, hardware, cloud, domains and everyday life.',
      ja: 'V2EX。クリエイター向けコミュニティで、プログラミング、ハードウェア、クラウド、ドメイン、ライフスタイルなどを語り合います。',
      ko: 'V2EX. 창작자 커뮤니티로 프로그래밍, 하드웨어, 클라우드, 도메인, 라이프스타일 등을 논의합니다.',
      ru: 'V2EX — сообщество людей творческих профессий: программирование, железо, облака, домены и повседневная жизнь.',
    },
  },
  {
    id: 'nodeloc', url: 'https://www.nodeloc.com/', host: 'nodeloc.com', mark: 'NL', accent: '#7a5d2e', tag: 'developer',
    name: { zh: 'NodeLoc 社区', en: 'NodeLoc Community', ja: 'NodeLoc コミュニティ', ko: 'NodeLoc 커뮤니티', ru: 'Сообщество NodeLoc' },
    desc: {
      zh: 'NodeLoc：自由、平等、友好、开放、有趣的互联网技术交流社区，涵盖 VPS、云主机、网络与开发话题。',
      en: 'NodeLoc: a free, equal, friendly and open tech community covering VPS, cloud hosts, networking and development.',
      ja: 'NodeLoc。自由・平等・友好・開放・面白さを掲げるインターネット技術コミュニティで、VPS、クラウドサーバー、ネットワーク、開発などを扱います。',
      ko: 'NodeLoc. 자유, 평등, 우호, 개방, 재미를 표방하는 인터넷 기술 커뮤니티로 VPS, 클라우드 호스트, 네트워크, 개발을 다룹니다.',
      ru: 'NodeLoc — свободное, равное, дружелюбное и открытое интернет-сообщество: VPS, облачные серверы, сети и разработка.',
    },
  },
  {
    id: 'osirisai', url: 'https://osirisai.live/', host: 'osirisai.live', mark: 'OS', accent: '#6d4fe0', tag: 'security',
    name: { zh: 'OSIRIS 开源情报平台', en: 'OSIRIS OSINT Platform', ja: 'OSIRIS オープンソース情報プラットフォーム', ko: 'OSIRIS 오픈소스 정보 플랫폼', ru: 'OSIRIS — платформа OSINT' },
    desc: {
      zh: '开源的 OSINT 情报平台：3D 地球实时追踪飞机、卫星与全球摄像头，并支持 Nmap 扫描、DNS/WHOIS、SSL 证书分析和威胁情报等浏览器端工具。',
      en: 'An open-source OSINT platform: track aircraft, satellites and worldwide CCTV on a 3D globe, with browser-side Nmap scans, DNS/WHOIS, SSL certificate analysis and threat intel.',
      ja: 'オープンソースの OSINT プラットフォーム。3D 地球で航空機・人工衛星・世界中のカメラを追跡し、ブラウザ内で Nmap スキャン、DNS/WHOIS、SSL 証明書分析、脅威情報などを実行できます。',
      ko: '오픈소스 OSINT 플랫폼. 3D 지구에서 항공기, 위성, 전 세계 CCTV를 추적하고 브라우저에서 Nmap 스캔, DNS/WHOIS, SSL 인증서 분석, 위협 정보 등을 제공합니다.',
      ru: 'Открытая OSINT-платформа: отслеживание самолётов, спутников и мировых камер на 3D-глобусе, а также сканирование Nmap, DNS/WHOIS, анализ SSL-сертификатов и разведданные об угрозах прямо в браузере.',
    },
  },
  {
    id: 'xiaohu-ai', url: 'https://xiaohu.ai/', host: 'xiaohu.ai', mark: '虎', accent: '#d85288', tag: 'learning',
    name: { zh: 'XiaoHu.AI 小互 AI 解读站', en: 'XiaoHu.AI (AI Explainer)', ja: 'XiaoHu.AI（AI 解説サイト）', ko: 'XiaoHu.AI (AI 해설 사이트)', ru: 'XiaoHu.AI — разборы ИИ' },
    desc: {
      zh: '小互的 AI 解读站：每日 AI 解读、日报精选与中文播客，持续跟进大模型与人工智能行业动态。',
      en: 'XiaoHu.AI: daily AI explainers, curated AI news digests and a Chinese-language podcast covering large models and the AI industry.',
      ja: 'XiaoHu.AI は AI 解説サイト。毎日の AI 解説、ダイジェスト、中国語ポッドキャストで大規模モデルや AI 業界の動向を追います。',
      ko: 'XiaoHu.AI AI 해설 사이트. 매일의 AI 해설, 뉴스 다이제스트, 중국어 팟캐스트로 대형 모델과 AI 업계 동향을 전합니다.',
      ru: 'XiaoHu.AI — ежедневные разборы новостей ИИ, дайджесты и подкаст на китайском о больших моделях и индустрии искусственного интеллекта.',
    },
  },
  {
    id: 'proton', url: 'https://proton.me/', host: 'proton.me', mark: 'P', accent: '#6d4fe0', tag: 'tools',
    name: { zh: 'Proton 隐私邮箱与工具', en: 'Proton Mail & Privacy Tools', ja: 'Proton プライバシーメールとツール', ko: 'Proton 개인정보 보호 메일·도구', ru: 'Proton — почта и инструменты приватности' },
    desc: {
      zh: 'Proton：端到端加密的邮箱、VPN、云盘、日历与密码管理器，注重隐私保护的瑞士服务。',
      en: 'Proton: end-to-end encrypted mail, VPN, cloud drive, calendar and password manager from Switzerland, built around privacy.',
      ja: 'Proton。エンドツーエンド暗号化のメール、VPN、クラウドストレージ、カレンダー、パスワードマネージャーを提供するスイスのプライバシー重視サービスです。',
      ko: 'Proton. 종단간 암호화 메일, VPN, 클라우드 저장소, 캘린더, 비밀번호 관리자를 제공하는 스위스 개인정보 보호 서비스입니다.',
      ru: 'Proton: почта со сквозным шифрованием, VPN, облачный диск, календарь и менеджер паролей от швейцарского сервиса, ориентированного на приватность.',
    },
  },
  {
    id: 'infinityfree', url: 'https://infinityfree.com/', host: 'infinityfree.com', mark: '∞', accent: '#18864a', tag: 'developer',
    name: { zh: 'InfinityFree 免费虚拟主机', en: 'InfinityFree Free Web Hosting', ja: 'InfinityFree 無料ウェブホスティング', ko: 'InfinityFree 무료 웹 호스팅', ru: 'InfinityFree — бесплатный веб-хостинг' },
    desc: {
      zh: '完全免费的网站托管：支持 PHP 与 MySQL 数据库，不强制在你的网站插入广告，适合练习与个人小站。',
      en: 'Completely free website hosting with PHP and MySQL and no ads forced onto your site — good for practice and personal projects.',
      ja: '完全無料のウェブホスティング。PHP と MySQL に対応し、サイトに広告を強制表示しないため、学習や個人サイトに最適です。',
      ko: '완전 무료 웹 호스팅. PHP와 MySQL을 지원하고 사이트에 광고를 강제로 넣지 않아 연습과 개인 프로젝트에 적합합니다.',
      ru: 'Полностью бесплатный хостинг сайтов с PHP и MySQL и без навязывания рекламы на вашем сайте — подходит для обучения и личных проектов.',
    },
  },
  {
    id: 'xmit', url: 'https://xmit.co/', host: 'xmit.co', mark: 'XM', accent: '#2f7a9c', tag: 'developer',
    name: { zh: 'xmit 静态网站托管', en: 'xmit Static Site Hosting', ja: 'xmit 静的サイトホスティング', ko: 'xmit 정적 사이트 호스팅', ru: 'xmit — хостинг статических сайтов' },
    desc: {
      zh: '免费简洁的静态网站托管：在浏览器、桌面应用或终端里发布，可使用免费域名或自带域名，服务器位于欧盟并使用可再生能源。',
      en: 'Free, simple static site hosting: publish from the browser, a desktop app or the terminal, use a free subdomain or bring your own domain, hosted in the EU on renewable energy.',
      ja: '無料でシンプルな静的サイトホスティング。ブラウザ、デスクトップアプリ、ターミナルから公開でき、無料サブドメインか独自ドメインを選べます（EU・再生可能エネルギー）。',
      ko: '무료이고 간단한 정적 사이트 호스팅. 브라우저, 데스크톱 앱, 터미널에서 배포하며 무료 서브도메인 또는 사용자 도메인을 사용할 수 있고 EU 재생에너지로 운영됩니다.',
      ru: 'Бесплатный и простой хостинг статических сайтов: публикация из браузера, десктопного приложения или терминала, бесплатный поддомен или свой домен, серверы в ЕС на возобновляемой энергии.',
    },
  },
  {
    id: 'somd5', url: 'https://somd5.com/', host: 'somd5.com', mark: 'MD', accent: '#b3251b', tag: 'tools',
    name: { zh: 'SOMD5 在线哈希破解', en: 'SOMD5 Online Hash Lookup', ja: 'SOMD5 オンラインハッシュ解析', ko: 'SOMD5 온라인 해시 조회', ru: 'SOMD5 — онлайн-расшифровка хешей' },
    desc: {
      zh: 'MD5 等常见哈希的在线加密与查询：支持 MD5、SHA-1、SHA-256、SHA-512、NTLM、MySQL、Discuz 等数十种算法。',
      en: 'Online MD5 and hash encryption/lookup supporting MD5, SHA-1, SHA-256, SHA-512, NTLM, MySQL, Discuz and dozens of other schemes.',
      ja: 'MD5 などのハッシュをオンラインで暗号化・検索。MD5、SHA-1、SHA-256、SHA-512、NTLM、MySQL、Discuz など数十種の方式に対応します。',
      ko: 'MD5 등 해시의 온라인 암호화·조회. MD5, SHA-1, SHA-256, SHA-512, NTLM, MySQL, Discuz 등 수십 가지 방식을 지원합니다.',
      ru: 'Онлайн-шифрование и поиск хешей MD5, SHA-1, SHA-256, SHA-512, NTLM, MySQL, Discuz и десятков других схем.',
    },
  },
  {
    id: 'jwt-io', url: 'https://jwt.io/', host: 'jwt.io', mark: 'JWT', accent: '#0f66e0', tag: 'developer',
    name: { zh: 'jwt.io JWT 调试器', en: 'jwt.io JWT Debugger', ja: 'jwt.io JWT デバッガー', ko: 'jwt.io JWT 디버거', ru: 'jwt.io — отладчик JWT' },
    desc: {
      zh: 'JSON Web Token 在线调试器：解码、查看 Header / Payload / Signature，并支持多种算法签名与验证。',
      en: 'Online JSON Web Token debugger: decode and inspect the header, payload and signature, with signing and verification for many algorithms.',
      ja: 'JSON Web Token のオンラインデバッガー。ヘッダー・ペイロード・署名をデコードして確認でき、多くのアルゴリズムでの署名と検証に対応します。',
      ko: 'JSON Web Token 온라인 디버거. 헤더, 페이로드, 서명을 디코딩해 확인하고 다양한 알고리즘으로 서명·검증할 수 있습니다.',
      ru: 'Онлайн-отладчик JSON Web Token: декодирование и просмотр заголовка, полезной нагрузки и подписи, подпись и проверка для многих алгоритмов.',
    },
  },
  {
    id: 'priceai', url: 'https://priceai.cc/', host: 'priceai.cc', mark: '价', accent: '#e2763f', tag: 'resources',
    name: { zh: 'PriceAI AI 订阅比价', en: 'PriceAI — AI Subscription Price Radar', ja: 'PriceAI AI サブスク価格比較', ko: 'PriceAI AI 구독 가격 비교', ru: 'PriceAI — сравнение цен на ИИ-подписки' },
    desc: {
      zh: 'AI 订阅与 API 比价雷达：把官方订阅地区价、卡网订阅、官方 API 与中转 API 放在同一入口，比较有货最低价、来源、库存与更新时间；平台本身不卖货、不收款。',
      en: 'An AI subscription and API price radar: official regional prices, card-shop subscriptions, official APIs and relay APIs in one place, comparing the lowest in-stock price, source, stock and last update. PriceAI itself does not sell or collect payment.',
      ja: 'AI サブスクと API の価格比較レーダー。公式の地域価格、カードサイトのサブスク、公式 API、中継 API を 1 か所にまとめ、在庫ありの最安値・出所・在庫・更新日時を比較できます（当サイトは販売も決済もしません）。',
      ko: 'AI 구독 및 API 가격 비교 레이더. 공식 지역 가격, 카드샵 구독, 공식 API, 중계 API를 한곳에 모아 재고 있는 최저가와 출처, 재고, 갱신 시각을 비교합니다(사이트는 판매·결제를 하지 않습니다).',
      ru: 'Радар цен на подписки и API ИИ: официальные региональные цены, подписки в сторонних магазинах, официальные API и шлюзы-посредники в одном месте — сравнение минимальной цены в наличии, источника, наличия и даты обновления. Сам PriceAI ничего не продаёт и не принимает платежи.',
    },
  },
  {
    id: 'gifnom', url: 'https://gifnom.com/', host: 'gifnom.com', mark: 'GF', accent: '#d85288', tag: 'tools',
    name: { zh: 'GifNom X 视频转 GIF', en: 'GifNom — Save GIFs from X', ja: 'GifNom — X 動画を GIF 保存', ko: 'GifNom — X 영상 GIF 저장', ru: 'GifNom — сохранение GIF из X' },
    desc: {
      zh: '把公开的 X（Twitter）帖子视频保存为动图 GIF 或 MP4，可在浏览器里裁剪片段、拼接多个镜头，无需注册。',
      en: 'Save videos from public X (Twitter) posts as animated GIFs or MP4, trim clips and join several scenes in the browser — no sign-up required.',
      ja: '公開された X（Twitter）投稿の動画をアニメーション GIF や MP4 として保存し、ブラウザ内で切り出しやシーン結合ができます（登録不要）。',
      ko: '공개된 X(Twitter) 게시물 영상을 애니메이션 GIF 또는 MP4로 저장하고 브라우저에서 구간 자르기와 장면 이어붙이기를 할 수 있습니다(가입 불필요).',
      ru: 'Сохранение видео из публичных постов X (Twitter) в анимированный GIF или MP4, обрезка фрагментов и склейка сцен в браузере — без регистрации.',
    },
  },
  {
    id: 'salgr-router', url: 'https://api.ai.salgr.top/', host: 'api.ai.salgr.top', mark: 'AI', accent: '#6d4fe0', tag: 'ai',
    name: { zh: 'Salgrouter 中转站', en: 'Salgrouter AI Gateway', ja: 'Salgrouter AI ゲートウェイ', ko: 'Salgrouter AI 게이트웨이', ru: 'Salgrouter — AI-шлюз' },
    desc: {
      zh: 'OpenAI 兼容的多模型中转站：一个 API Key 调用不同厂商的模型，按 Token 从余额扣费，注册后赠送 $1 额度；需先关注其 Telegram 频道验证。',
      en: 'OpenAI-compatible multi-model relay: one API key for models from several providers, token-based billing from your balance and a $1 sign-up credit; subscribing to their Telegram channel is required first.',
      ja: 'OpenAI 互換のマルチモデル中継サービス。1 つの API キーで複数プロバイダーのモデルを呼び出せ、トークン単位で残高から課金され、登録時に $1 のクレジットが付きます（先に Telegram チャンネルの購読が必要）。',
      ko: 'OpenAI 호환 멀티 모델 중계 서비스. 하나의 API 키로 여러 공급자 모델을 호출하고 토큰 단위로 잔액에서 차감되며 가입 시 $1 크레딧을 제공합니다(먼저 텔레그램 채널 구독 필요).',
      ru: 'Мультимодельный шлюз, совместимый с OpenAI: один API-ключ для моделей разных провайдеров, списание по токенам с баланса и $1 кредита при регистрации; сначала нужно подписаться на их канал в Telegram.',
    },
  },
  {
    id: 'linkai-cdn01', url: 'https://token.cdn01.us/', host: 'token.cdn01.us', mark: 'LK', accent: '#0f66e0', tag: 'ai',
    name: { zh: 'LinkAI 中转站', en: 'LinkAI API Gateway', ja: 'LinkAI API ゲートウェイ', ko: 'LinkAI API 게이트웨이', ru: 'LinkAI — API-шлюз' },
    desc: {
      zh: 'LinkAI 的 AI API 网关：OpenAI 兼容接口，一个 Key 调用多种主流模型，支持注册、兑换码与额度计费。',
      en: 'LinkAI’s AI API gateway: an OpenAI-compatible endpoint where one key reaches many mainstream models, with registration, redemption codes and credit-based billing.',
      ja: 'LinkAI の AI API ゲートウェイ。OpenAI 互換エンドポイントで 1 つのキーから主要モデルを呼び出せ、登録・引換コード・クレジット課金に対応します。',
      ko: 'LinkAI AI API 게이트웨이. OpenAI 호환 엔드포인트로 하나의 키에서 주요 모델을 호출하며 가입, 교환 코드, 크레딧 과금을 지원합니다.',
      ru: 'API-шлюз LinkAI: совместимая с OpenAI точка входа, где один ключ открывает доступ ко многим популярным моделям; есть регистрация, коды активации и оплата кредитами.',
    },
  },
  {
    id: 'mingzhu-ai', url: 'https://mz.rqez.cn/', host: 'mz.rqez.cn', mark: '明', accent: '#238f88', tag: 'ai',
    name: { zh: '明珠 Ai 中转站', en: 'Mingzhu AI Gateway', ja: '明珠 AI ゲートウェイ', ko: '밍주 AI 게이트웨이', ru: 'Mingzhu AI — шлюз' },
    desc: {
      zh: '明珠 Ai 的 AI API 网关：OpenAI 兼容的中转接口，注册后创建 Key 即可调用站内模型，按额度计费。',
      en: 'Mingzhu AI’s AI API gateway: an OpenAI-compatible relay where you register, create a key and call the hosted models with credit-based billing.',
      ja: '明珠 Ai の AI API ゲートウェイ。OpenAI 互換の中継で、登録してキーを作成すれば站内のモデルをクレジット課金で利用できます。',
      ko: '밍주 AI의 AI API 게이트웨이. OpenAI 호환 중계로 가입 후 키를 만들면 사이트 내 모델을 크레딧 과금으로 사용할 수 있습니다.',
      ru: 'API-шлюз Mingzhu AI: совместимый с OpenAI посредник — регистрация, создание ключа и работа с размещёнными моделями по кредитам.',
    },
  },
  {
    id: 'maids-ink', url: 'https://maids.ink/', host: 'maids.ink', mark: '茉', accent: '#d9537a', tag: 'ai',
    name: { zh: '茉莉 AI 中转站', en: 'Maids (茉莉) AI Gateway', ja: '茉莉 AI ゲートウェイ', ko: '모리(茉莉) AI 게이트웨이', ru: 'Maids (茉莉) — AI-шлюз' },
    desc: {
      zh: '茉莉的 AI API 网关：OpenAI 兼容中转，注册后创建 Key 使用，支持签到与兑换码领取额度。',
      en: 'Maids’ AI API gateway: an OpenAI-compatible relay with registration, API keys and credit via check-ins and redemption codes.',
      ja: '茉莉の AI API ゲートウェイ。OpenAI 互換の中継で、登録後にキーを作成して利用し、チェックインや引換コードでクレジットを受け取れます。',
      ko: '茉莉의 AI API 게이트웨이. OpenAI 호환 중계로 가입 후 키를 만들어 사용하고 체크인과 교환 코드로 크레딧을 받을 수 있습니다.',
      ru: 'AI-шлюз Maids (茉莉): совместимый с OpenAI посредник; после регистрации создаётся ключ, кредиты начисляются за ежедневные отметки и коды активации.',
    },
  },
  {
    id: 'jarvisai', url: 'https://jarvisai.to/', host: 'jarvisai.to', mark: '贾', accent: '#5a86e8', tag: 'ai',
    name: { zh: '贾维斯公益站', en: 'Jarvis AI (Public Welfare Relay)', ja: '贾维斯 公益リレー', ko: '자비스 공익 중계', ru: 'Jarvis AI — общественный шлюз' },
    desc: {
      zh: '主打 Codex 编程的公益 AI 中转站：OpenAI 兼容（Responses 接口、需流式），每天签到可领约 $300 额度，支持 GPT-6 系列模型。',
      en: 'A community AI relay focused on Codex: OpenAI-compatible (Responses endpoint, streaming required), around $300 of daily check-in credit and GPT-6 series models.',
      ja: 'Codex プログラミング向けの公益 AI 中継。OpenAI 互換（Responses エンドポイント、ストリーミング必須）で、毎日のチェックインで約 $300 分のクレジットが得られ、GPT-6 系モデルに対応します。',
      ko: 'Codex 프로그래밍 중심의 공익 AI 중계. OpenAI 호환(Responses 엔드포인트, 스트리밍 필수)이며 매일 체크인으로 약 $300 크레딧을 받고 GPT-6 계열 모델을 사용할 수 있습니다.',
      ru: 'Общественный AI-шлюз для работы с Codex: совместим с OpenAI (endpoint Responses, обязателен стриминг), ежедневная отметка даёт около $300 кредита, доступны модели серии GPT-6.',
    },
  },
  {
    id: 'keyruo', url: 'https://keyruo.com/', host: 'keyruo.com', mark: 'KR', accent: '#18864a', tag: 'ai',
    name: { zh: 'KEY RUO 公益站', en: 'KEY RUO Community Relay', ja: 'KEY RUO 公益リレー', ko: 'KEY RUO 공익 중계', ru: 'KEY RUO — общественный шлюз' },
    desc: {
      zh: 'KEY RUO 公益 AI 中转站：OpenAI 与 Anthropic 双协议兼容，支持 Linux.do 账号登录，注册送额度、每日签到，并提供 GPT 与 Claude 系列模型。',
      en: 'KEY RUO’s community AI relay: compatible with both OpenAI and Anthropic protocols, Linux.do login, sign-up credit and daily check-ins, serving GPT and Claude series models.',
      ja: 'KEY RUO の公益 AI 中継サービス。OpenAI と Anthropic の両プロトコルに対応し、Linux.do アカウントでログイン、登録クレジットと毎日のチェックインがあり、GPT と Claude 系モデルを提供します。',
      ko: 'KEY RUO 공익 AI 중계. OpenAI와 Anthropic 프로토콜을 모두 지원하고 Linux.do 계정 로그인, 가입 크레딧과 매일 체크인을 제공하며 GPT와 Claude 계열 모델을 서비스합니다.',
      ru: 'Общественный AI-шлюз KEY RUO: поддерживает протоколы OpenAI и Anthropic, вход через Linux.do, кредиты за регистрацию и ежедневные отметки, модели серий GPT и Claude.',
    },
  },
  {
    id: 'openminds', url: 'https://openminds.one/', host: 'openminds.one', mark: 'OM', accent: '#6d4fe0', tag: 'ai',
    name: { zh: 'OpenMinds 公益站', en: 'OpenMinds Community Relay', ja: 'OpenMinds 公益リレー', ko: 'OpenMinds 공익 중계', ru: 'OpenMinds — общественный шлюз' },
    desc: {
      zh: 'OpenMinds 公益 AI 中转站：一个 Key 调用多个已接入的 AI 模型，OpenAI 兼容，适合 Codex CLI / Claude Code 等编程客户端，每天可领免费额度。',
      en: 'OpenMinds’ community AI relay: one API key for all connected AI models, OpenAI-compatible, aimed at coding clients such as Codex CLI and Claude Code, with free credit to claim every day.',
      ja: 'OpenMinds の公益 AI 中継サービス。1 つのキーで接続済みの AI モデルをまとめて利用でき、OpenAI 互換で Codex CLI や Claude Code などのコーディング向けクライアントに適しています。毎日無料クレジットを受け取れます。',
      ko: 'OpenMinds 공익 AI 중계. 하나의 키로 연결된 여러 AI 모델을 사용하는 OpenAI 호환 서비스로 Codex CLI, Claude Code 같은 코딩 클라이언트에 적합하며 매일 무료 크레딧을 받을 수 있습니다.',
      ru: 'Общественный AI-шлюз OpenMinds: один ключ для всех подключённых моделей, совместим с OpenAI, рассчитан на клиенты разработчика вроде Codex CLI и Claude Code; бесплатные кредиты можно получать ежедневно.',
    },
  },
  {
    id: 'groq', url: 'https://groq.com/', host: 'groq.com', mark: 'GQ', accent: '#d43f2c', tag: 'ai',
    name: { zh: 'Groq 官方推理云', en: 'Groq Official Inference Cloud', ja: 'Groq 公式推論クラウド', ko: 'Groq 공식 추론 클라우드', ru: 'Groq — официальное облако инференса' },
    desc: {
      zh: '官方 AI 推理云：自研 LPU 提供极低延迟的大模型推理，OpenAI 兼容 API，适合实时对话、语音与 Agent 应用。',
      en: 'The official AI inference cloud: the LPU architecture delivers very low-latency LLM inference through an OpenAI-compatible API, suited to real-time chat, voice and agent apps.',
      ja: '公式の AI 推論クラウド。独自の LPU により超低遅延な LLM 推論を提供し、OpenAI 互換 API でリアルタイム対話・音声・エージェントに適しています。',
      ko: '공식 AI 추론 클라우드. 자체 LPU로 초저지연 LLM 추론을 제공하며 OpenAI 호환 API로 실시간 대화, 음성, 에이전트에 적합합니다.',
      ru: 'Официальное облако инференса: архитектура LPU обеспечивает очень низкую задержку вывода LLM через API, совместимый с OpenAI; подходит для чатов реального времени, голоса и агентов.',
    },
  },
  {
    id: 'sanyue-imghub', url: 'https://img.luvz.top/', host: 'img.luvz.top', mark: '图', accent: '#2f5fd0', tag: 'tools',
    name: { zh: 'Sanyue ImgHub 图床', en: 'Sanyue ImgHub', ja: 'Sanyue ImgHub 画像ホスト', ko: 'Sanyue ImgHub 이미지 호스팅', ru: 'Sanyue ImgHub — хостинг картинок' },
    desc: {
      zh: '本站首页「图床」按钮指向的图床服务：上传图片或文件后获得直链，用于博客、文档和站内配图。',
      en: 'The image host behind the homepage “image host” button: upload pictures or files to get direct links for blogs, docs and tool pages.',
      ja: 'トップページの「画像ホスト」ボタンの遷移先となる画像ホスティング。画像やファイルをアップロードして、ブログ・ドキュメント・当サイトの画像に使える直リンクを取得できます。',
      ko: '홈페이지의 “이미지 호스팅” 버튼이 가리키는 이미지 호스트. 이미지나 파일을 업로드해 블로그, 문서, 사이트 이미지에 쓸 직접 링크를 얻습니다.',
      ru: 'Хостинг изображений, на который ведёт кнопка «图床» на главной: загрузите картинку или файл и получите прямую ссылку для блога, документации и картинок на сайте.',
    },
  },
  {
    id: 'efur-openlist', url: 'https://res.efur.top/', host: 'res.efur.top', mark: '仓', accent: '#7a5d2e', tag: 'resources',
    name: { zh: '未来的小小仓库', en: 'Future Little Repository', ja: '未来の小さな倉庫', ko: '미래의 작은 창고', ru: 'Маленький склад будущего' },
    desc: {
      zh: '基于 OpenList 搭建的个人资源索引站（「未来的小小仓库」）：在线浏览网盘与挂载目录里的文件并直接下载，带建站时长统计与深浅色主题。',
      en: 'A personal file index built on OpenList (“Future Little Repository”): browse and download files from mounted storage online, with an uptime counter and light/dark themes.',
      ja: 'OpenList で構築された個人用ファイルインデックス（「未来の小さな倉庫」）。マウントしたストレージ内のファイルをオンラインで閲覧・ダウンロードでき、稼働時間の表示とライト/ダークテーマを備えます。',
      ko: 'OpenList로 만든 개인 파일 인덱스(‘미래의 작은 창고’). 마운트한 저장소의 파일을 온라인에서 둘러보고 내려받을 수 있으며 개설 경과 시간과 라이트/다크 테마를 제공합니다.',
      ru: 'Личный файловый индекс на базе OpenList («Маленький склад будущего»): просмотр и скачивание файлов из подключённых хранилищ онлайн, со счётчиком времени работы и светлой/тёмной темой.',
    },
  },
  {
    id: 'itch-io', url: 'https://itch.io/', host: 'itch.io', mark: 'itch', accent: '#fa5c5c', tag: 'fun',
    name: { zh: 'itch.io 独立游戏平台', en: 'itch.io Indie Game Store', ja: 'itch.io インディーゲーム', ko: 'itch.io 인디 게임', ru: 'itch.io — инди-игры' },
    desc: {
      zh: '独立游戏与游戏开发者的天堂：海量免费、付费和开源的独立游戏、Game Jam 作品、原声带与素材包，支持按标签筛选和浏览器内直接试玩。',
      en: 'A huge indie game marketplace and community: free, paid and open-source indie games, Game Jam entries, soundtracks and asset packs, with tag filters and in-browser play.',
      ja: 'インディーゲームと開発者のマーケットプレイス。無料・有料・オープンソースのゲーム、Game Jam 作品、サウンドトラック、素材集をタグで探し、ブラウザでも遊べます。',
      ko: '인디 게임과 개발자를 위한 마켓플레이스. 무료·유료·오픈소스 게임, Game Jam 작품, 사운드트랙, 에셋 팩을 태그로 찾고 브라우저에서 바로 플레이할 수 있습니다.',
      ru: 'Маркетплейс и сообщество инди-игр: бесплатные, платные и открытые игры, работы Game Jam, саундтреки и наборы ассетов; есть фильтры по тегам и запуск в браузере.',
    },
  },
  {
    id: 'beian-miit', url: 'https://beian.miit.gov.cn/#/Integrated/recordQuery', host: 'beian.miit.gov.cn', mark: 'ICP', accent: '#235e99', tag: 'security',
    name: { zh: '工信部 ICP 备案查询', en: 'MIIT ICP Filing Lookup', ja: '工信部 ICP 備案照会', ko: '공업정보화부 ICP 등록 조회', ru: 'Проверка ICP-регистрации MIIT' },
    desc: {
      zh: '工业和信息化部官方 ICP/IP 地址/域名信息备案管理系统：按域名、单位名称或备案号查询网站备案主体与备案信息。',
      en: 'The official MIIT ICP/IP address/domain filing system: look up a website filing entity and record by domain, organisation name or filing number.',
      ja: '工信部公式の ICP/IP アドレス・ドメイン情報備案管理システム。ドメインや組織名、備案番号からサイトの登録主体と登録情報を照会できます。',
      ko: '공업정보화부 공식 ICP/IP 주소·도메인 정보 등록 관리 시스템. 도메인, 단체명, 등록 번호로 사이트 등록 주체와 정보를 조회합니다.',
      ru: 'Официальная система учёта ICP/IP-адресов и доменов MIIT: поиск владельца и регистрационных данных сайта по домену, названию организации или номеру.',
    },
  },
  {
    id: 'qcc', url: 'https://www.qcc.com/', host: 'qcc.com', mark: '企', accent: '#235e99', tag: 'security',
    name: { zh: '企查查企业信用查询', en: 'Qichacha Business Lookup', ja: '企查查 企業信用照会', ko: '치차차 기업 신용 조회', ru: 'Qichacha — проверка компаний' },
    desc: {
      zh: '企业信息查询平台：查询公司工商注册、股东、法人、风险、司法诉讼、知识产权和经营状况，适合背景调查与尽职调查。',
      en: 'Business information lookup: company registration, shareholders, legal representatives, risk records, litigation, IP and operating status for due diligence.',
      ja: '企業情報検索サービス。会社の工商登記、株主、法定代表人、リスク、訴訟、知的財産、経営状況を調べられ、与信調査やデューデリジェンスに使えます。',
      ko: '기업 정보 조회 서비스. 회사 등기, 주주, 법정 대표, 위험 기록, 소송, 지식재산권, 경영 현황을 확인해 실사에 활용할 수 있습니다.',
      ru: 'Поиск информации о компаниях: регистрация, акционеры, директора, риски, суды, интеллектуальная собственность и финансовое состояние для проверки контрагентов.',
    },
  },
  {
    id: 'riskbird', url: 'https://www.riskbird.com/', host: 'riskbird.com', mark: '鸟', accent: '#2f7a9c', tag: 'security',
    name: { zh: '风鸟企业查询平台', en: 'RiskBird Business Lookup', ja: 'RiskBird 企業情報照会', ko: 'RiskBird 기업 정보 조회', ru: 'RiskBird — проверка организаций' },
    desc: {
      zh: '风鸟企业查询平台：查公司、查老板、查法人，查看工商信息、股权关系、风险信息与关联企业图谱。',
      en: 'RiskBird business lookup: search companies, owners and legal representatives, and inspect registration data, equity relations, risk records and related-company graphs.',
      ja: 'RiskBird 企業検索。会社・オーナー・法定代表人を調べ、工商情報、株式関係、リスク情報、関連企業グラフを閲覧できます。',
      ko: 'RiskBird 기업 조회. 회사, 오너, 법정 대표를 검색하고 등기 정보, 지분 관계, 위험 정보, 관련 기업 그래프를 확인합니다.',
      ru: 'Платформа RiskBird: поиск компаний, владельцев и директоров, регистрационные данные, структура собственности, риски и граф связанных компаний.',
    },
  },
  {
    id: 'aizhan', url: 'https://www.aizhan.com/cha/', host: 'aizhan.com', mark: '站', accent: '#18864a', tag: 'security',
    name: { zh: '爱站网 SEO 综合查询', en: 'Aizhan SEO & Domain Lookup', ja: '愛站網 SEO 総合照会', ko: '아이잔 왕 SEO 종합 조회', ru: 'Aizhan — SEO и домены' },
    desc: {
      zh: '站长 SEO 综合查询工具：查询网站权重、关键词排名、流量估算、反链、域名信息与建站历史。',
      en: 'SEO and domain lookup for webmasters: website authority, keyword rankings, traffic estimates, backlinks, domain data and site history.',
      ja: 'ウェブマスター向け SEO 総合ツール。サイトの権威値、キーワード順位、推定トラフィック、被リンク、ドメイン情報、開設履歴を調べられます。',
      ko: '웹마스터용 SEO 종합 조회. 사이트 권위, 키워드 순위, 트래픽 추정, 백링크, 도메인 정보, 개설 이력을 확인합니다.',
      ru: 'SEO-инструмент для вебмастеров: авторитет сайта, позиции по ключевым словам, оценка трафика, обратные ссылки, данные домена и история сайта.',
    },
  },
  {
    id: 'fofa', url: 'https://fofa.info/', host: 'fofa.info', mark: 'FO', accent: '#d43f2c', tag: 'security',
    name: { zh: 'FOFA 网络空间测绘', en: 'FOFA Cyberspace Search Engine', ja: 'FOFA サイバー空間サーチ', ko: 'FOFA 사이버 공간 검색', ru: 'FOFA — поиск по киберпространству' },
    desc: {
      zh: '网络空间测绘与安全搜索引擎：用语法搜索全球联网资产、指纹、端口与服务，常用于资产梳理、攻击面管理与安全研究。',
      en: 'Cyberspace search engine: query internet-facing assets, fingerprints, ports and services worldwide with a search syntax, for asset inventory, attack-surface management and security research.',
      ja: 'サイバー空間サーチエンジン。世界中のネット接続資産、フィンガープリント、ポート、サービスを専用構文で検索でき、資産整理や攻撃面管理、セキュリティ研究に使えます。',
      ko: '사이버 공간 검색 엔진. 전 세계 인터넷 자산, 지문, 포트, 서비스를 검색 문법으로 조회해 자산 정리, 공격 표면 관리, 보안 연구에 활용합니다.',
      ru: 'Поисковик по киберпространству: поиск интернет-активов, отпечатков, портов и сервисов по всему миру с помощью языка запросов для инвентаризации и исследований безопасности.',
    },
  },
  {
    id: 'hunter', url: 'https://hunter.qianxin.com/', host: 'hunter.qianxin.com', mark: '鹰', accent: '#0f66e0', tag: 'security',
    name: { zh: '鹰图 Hunter 网络空间测绘', en: 'Hunter (QiAnXin) Cyberspace Map', ja: '鷹図 Hunter サイバー空間マップ', ko: 'Hunter(치안신) 사이버 공간 지도', ru: 'Hunter (QiAnXin) — карта киберпространства' },
    desc: {
      zh: '奇安信鹰图平台：面向网络安全的空间测绘系统，可检索全球网络资产、应用指纹、证书与漏洞影响面。',
      en: 'QiAnXin Hunter: a cyberspace mapping platform for searching global internet assets, application fingerprints, certificates and vulnerability exposure.',
      ja: '奇安信の鷹図プラットフォーム。世界のネットワーク資産、アプリ指紋、証明書、脆弱性の影響範囲を検索できるサイバー空間マッピングです。',
      ko: '치안신 Hunter 플랫폼. 전 세계 네트워크 자산, 애플리케이션 지문, 인증서, 취약점 영향 범위를 조회하는 사이버 공간 매핑 서비스입니다.',
      ru: 'Платформа Hunter от QiAnXin: карта киберпространства для поиска интернет-активов, отпечатков приложений, сертификатов и масштаба уязвимостей.',
    },
  },
  {
    id: 'quake360', url: 'https://quake.360.net/quake/#/index', host: 'quake.360.net', mark: '360', accent: '#2f7a4c', tag: 'security',
    name: { zh: '360 网络空间测绘 Quake', en: '360 Quake Cyberspace Mapping', ja: '360 Quake サイバー空間マッピング', ko: '360 Quake 사이버 공간 매핑', ru: '360 Quake — карта киберпространства' },
    desc: {
      zh: '360 网络空间测绘系统 Quake：检索全球联网设备、开放服务与协议指纹，查看资产分布与暴露面。',
      en: '360 Quake cyberspace mapping: search internet-connected devices, exposed services and protocol fingerprints, and explore asset distribution and exposure.',
      ja: '360 のサイバー空間マッピング Quake。世界のネット接続機器、公開サービス、プロトコル指紋を検索し、資産分布と露出面を確認できます。',
      ko: '360 사이버 공간 매핑 Quake. 전 세계 인터넷 연결 기기, 공개 서비스, 프로토콜 지문을 검색하고 자산 분포와 노출면을 확인합니다.',
      ru: 'Система картирования киберпространства 360 Quake: поиск подключённых устройств, открытых сервисов и отпечатков протоколов, анализ распределения активов.',
    },
  },
  {
    id: 'threatbook', url: 'https://x.threatbook.com/', host: 'x.threatbook.com', mark: '微', accent: '#6d4fe0', tag: 'security',
    name: { zh: '微步在线情报中心', en: 'ThreatBook Threat Intelligence', ja: 'ThreatBook 脅威インテリジェンス', ko: 'ThreatBook 위협 인텔리전스', ru: 'ThreatBook — разведка угроз' },
    desc: {
      zh: '微步在线威胁情报中心：查询 IP、域名、URL、文件哈希与样本，查看威胁情报、失陷指标与攻击团伙分析。',
      en: 'ThreatBook threat intelligence: look up IPs, domains, URLs, file hashes and samples to see threat data, indicators of compromise and threat-actor analysis.',
      ja: 'ThreatBook 脅威インテリジェンス。IP、ドメイン、URL、ファイルハッシュ、サンプルを照会し、脅威情報、侵害指標、攻撃グループの分析を確認できます。',
      ko: 'ThreatBook 위협 인텔리전스. IP, 도메인, URL, 파일 해시, 샘플을 조회해 위협 정보, 침해 지표, 공격 그룹 분석을 확인합니다.',
      ru: 'Разведка угроз ThreatBook: проверка IP, доменов, URL, хешей файлов и образцов, индикаторы компрометации и анализ группировок.',
    },
  },
  {
    id: 'cnvd', url: 'https://www.cnvd.org.cn/', host: 'cnvd.org.cn', mark: 'CN', accent: '#b3251b', tag: 'security',
    name: { zh: 'CNVD 国家信息安全漏洞共享平台', en: 'CNVD National Vulnerability Database', ja: 'CNVD 国家脆弱性共有プラットフォーム', ko: 'CNVD 국가 정보보안 취약점 공유 플랫폼', ru: 'CNVD — национальная база уязвимостей' },
    desc: {
      zh: '国家信息安全漏洞共享平台：收集、发布和通报国内外网络安全漏洞与补丁信息，可检索漏洞编号、厂商与影响产品。',
      en: 'China National Vulnerability Database: collects and publishes security vulnerabilities and patches, searchable by CVE/CNVD ID, vendor and affected product.',
      ja: '中国の国家情報セキュリティ脆弱性共有プラットフォーム。国内外の脆弱性と修正情報を収集・公開し、脆弱性番号やベンダー、影響製品から検索できます。',
      ko: '중국 국가 정보보안 취약점 공유 플랫폼. 국내외 취약점과 패치 정보를 수집·공개하며 취약점 번호, 벤더, 영향 제품으로 검색할 수 있습니다.',
      ru: 'Китайская национальная база уязвимостей: собирает и публикует сведения об уязвимостях и патчах с поиском по номеру, производителю и продукту.',
    },
  },
  {
    id: 'cnnvd', url: 'https://www.cnnvd.org.cn/', host: 'cnnvd.org.cn', mark: 'NN', accent: '#235e99', tag: 'security',
    name: { zh: 'CNNVD 国家信息安全漏洞库', en: 'CNNVD National Vulnerability Database', ja: 'CNNVD 国家情報セキュリティ脆弱性データベース', ko: 'CNNVD 국가 정보보안 취약점 데이터베이스', ru: 'CNNVD — национальная база уязвимостей' },
    desc: {
      zh: '国家信息安全漏洞库：提供漏洞收录、分级、修复建议与安全公告，面向安全从业者与厂商共享漏洞信息。',
      en: 'China National Vulnerability Database: vulnerability records, severity ratings, remediation advice and advisories shared with security professionals and vendors.',
      ja: '国家情報セキュリティ脆弱性データベース。脆弱性の登録、深刻度評価、修復提案、セキュリティ公告を提供し、専門家やベンダーと情報共有します。',
      ko: '국가 정보보안 취약점 데이터베이스. 취약점 등록, 등급 평가, 수정 권고, 보안 공지를 제공하며 전문가와 벤더에 정보를 공유합니다.',
      ru: 'Национальная база уязвимостей: реестр уязвимостей, оценки критичности, рекомендации по устранению и бюллетени для специалистов и производителей.',
    },
  },
  {
    id: 'ncc', url: 'https://nccsec.cn/', host: 'nccsec.cn', mark: 'NCC', accent: '#6d4fe0', tag: 'security',
    name: { zh: 'NCC 国家网络空间安全云社区', en: 'NCC National Cyberspace Security Cloud', ja: 'NCC 国家サイバー空間セキュリティクラウド', ko: 'NCC 국가 사이버 공간 보안 클라우드', ru: 'NCC — облако кибербезопасности' },
    desc: {
      zh: '国家网络空间安全云社区（NCC）：面向网络安全学习者的在线实验、靶场练习、竞赛与安全知识社区。',
      en: 'NCC cyberspace security cloud community: online labs, practice ranges, competitions and security knowledge for learners.',
      ja: 'NCC サイバー空間セキュリティクラウドコミュニティ。学習者向けのオンライン実験、演習環境、コンテスト、セキュリティ知識を提供します。',
      ko: 'NCC 사이버 공간 보안 클라우드 커뮤니티. 학습자를 위한 온라인 실습, 연습 랩, 대회, 보안 지식을 제공합니다.',
      ru: 'Облачное сообщество NCC по кибербезопасности: онлайн-лаборатории, полигоны, соревнования и материалы для изучающих безопасность.',
    },
  },
  {
    id: 'edusrc', url: 'https://src.sjtu.edu.cn/', host: 'src.sjtu.edu.cn', mark: 'EDU', accent: '#18864a', tag: 'security',
    name: { zh: 'EDUSRC 教育漏洞报告平台', en: 'EDUSRC Education Vulnerability Platform', ja: 'EDUSRC 教育系脆弱性報告プラットフォーム', ko: 'EDUSRC 교육 취약점 제보 플랫폼', ru: 'EDUSRC — платформа уязвимостей в образовании' },
    desc: {
      zh: '教育行业漏洞报告平台（EDUSRC）：由高校与教育机构共建，安全研究人员可提交教育系统漏洞并跟踪处理进度。',
      en: 'Education-sector vulnerability reporting platform: built with universities and education institutions, where researchers submit vulnerabilities in education systems and track fixes.',
      ja: '教育分野の脆弱性報告プラットフォーム。大学・教育機関と共同運営され、研究者が教育システムの脆弱性を報告し修正状況を追跡できます。',
      ko: '교육 분야 취약점 제보 플랫폼. 대학·교육 기관과 함께 운영되며 연구자가 교육 시스템 취약점을 제보하고 처리 상황을 추적할 수 있습니다.',
      ru: 'Платформа для сообщений об уязвимостях в образовании: создана с вузами и учебными учреждениями, исследователи сообщают о проблемах и следят за исправлениями.',
    },
  },
  {
    id: 'butian', url: 'https://www.butian.net/', host: 'butian.net', mark: '补', accent: '#d43f2c', tag: 'security',
    name: { zh: '补天漏洞响应平台', en: 'Butian Vulnerability Platform', ja: '補天 脆弱性レスポンスプラットフォーム', ko: '부톈 취약점 대응 플랫폼', ru: 'Butian — платформа баг-баунти' },
    desc: {
      zh: '补天：企业和白帽子共赢的漏洞响应平台，提供 SRC 建设、漏洞提交、审核与奖励等安全服务。',
      en: 'Butian: a vulnerability response platform where companies and white hats collaborate through SRC programs, submissions, review and rewards.',
      ja: '補天。企業とホワイトハッカーが協力する脆弱性対応プラットフォームで、SRC 構築、脆弱性報告、審査、報奨などを提供します。',
      ko: '부톈. 기업과 화이트 해커가 협력하는 취약점 대응 플랫폼으로 SRC 구축, 취약점 제보, 심사, 포상을 제공합니다.',
      ru: 'Butian — платформа реагирования на уязвимости: программы SRC, приём сообщений, проверка и вознаграждение исследователей.',
    },
  },
  {
    id: 'vulbox', url: 'https://www.vulbox.com/', host: 'vulbox.com', mark: '盒', accent: '#e2763f', tag: 'security',
    name: { zh: '漏洞盒子', en: 'Vulbox Vulnerability Platform', ja: 'Vulbox 脆弱性プラットフォーム', ko: 'Vulbox 취약점 플랫폼', ru: 'Vulbox — платформа уязвимостей' },
    desc: {
      zh: '漏洞盒子：国内领先的漏洞平台与白帽社区，提供安全众测、漏洞收集与安全运营服务。',
      en: 'Vulbox: a Chinese vulnerability platform and white-hat community offering crowdsourced security testing, vulnerability intake and security operations.',
      ja: 'Vulbox。中国の脆弱性プラットフォームとホワイトハッカーコミュニティで、クラウドソース型セキュリティテスト、脆弱性受付、セキュリティ運用を提供します。',
      ko: 'Vulbox. 중국의 취약점 플랫폼이자 화이트 해커 커뮤니티로, 크라우드소싱 보안 테스트, 취약점 접수, 보안 운영 서비스를 제공합니다.',
      ru: 'Vulbox — платформа уязвимостей и сообщество этичных хакеров: краудсорсинг-тестирование, приём уязвимостей и услуги безопасности.',
    },
  },
  {
    id: 'haobachang', url: 'http://hbc.haobachang.com/', host: 'hbc.haobachang.com', mark: '靶', accent: '#2f7a4c', tag: 'security',
    name: { zh: '好靶场', en: 'Haobachang Security Lab', ja: '好靶場 セキュリティ演習', ko: '하오바창 보안 랩', ru: 'Хао Ба Чан — полигон' },
    desc: {
      zh: '在线网络安全靶场：提供 Web 安全、渗透测试等方向的实战练习环境，在受控环境中提升攻防技能。',
      en: 'An online cybersecurity range with hands-on Web security and penetration-testing exercises in a controlled environment.',
      ja: 'オンラインのサイバーセキュリティ演習場。Web セキュリティやペネトレーションテストを、管理された環境で実践的に学べます。',
      ko: '온라인 사이버 보안 연습장. 통제된 환경에서 웹 보안, 침투 테스트 등의 실습을 통해 공격·방어 역량을 높입니다.',
      ru: 'Онлайн-полигон по кибербезопасности: практические задания по веб-безопасности и пентесту в контролируемой среде.',
    },
  },
  {
    id: 'qsnctf', url: 'https://www.qsnctf.com/', host: 'qsnctf.com', mark: '青', accent: '#18864a', tag: 'security',
    name: { zh: 'QSNCTF 青少年 CTF', en: 'QSNCTF (Youth CTF)', ja: 'QSNCTF 青少年 CTF', ko: 'QSNCTF 청소년 CTF', ru: 'QSNCTF — CTF для юных' },
    desc: {
      zh: '面向青少年与 CTF 初学者的在线练习平台，提供 Web、密码学、逆向、杂项等赛题和比赛。',
      en: 'An online CTF practice platform for young learners and beginners, with Web, crypto, reverse engineering and misc challenges plus contests.',
      ja: '青少年および CTF 初心者向けのオンライン練習プラットフォーム。Web、暗号、リバース、Misc などの問題と大会を提供します。',
      ko: '청소년과 CTF 초보자를 위한 온라인 연습 플랫폼. 웹, 암호학, 리버싱, Misc 등 문제와 대회를 제공합니다.',
      ru: 'Онлайн-платформа для юных участников и новичков в CTF: задания по веб-безопасности, криптографии, реверсу и misc, а также соревнования.',
    },
  },
  {
    id: 'nssctf', url: 'https://www.nssctf.cn/', host: 'nssctf.cn', mark: 'NSS', accent: '#6d4fe0', tag: 'security',
    name: { zh: 'NSSCTF 在线 CTF 训练平台', en: 'NSSCTF Online Training Platform', ja: 'NSSCTF オンライン CTF 訓練', ko: 'NSSCTF 온라인 CTF 훈련', ru: 'NSSCTF — онлайн-тренировки CTF' },
    desc: {
      zh: 'NSSCTF 在线 CTF 训练平台与竞赛社区：海量题库、分类练习、团队赛与个人赛，适合系统化练习 CTF。',
      en: 'NSSCTF online training platform and contest community: a large challenge bank, category practice, team and individual contests for systematic CTF training.',
      ja: 'NSSCTF オンライン CTF 訓練プラットフォームと競技コミュニティ。豊富な問題集、分野別練習、チーム戦・個人戦で体系的に学べます。',
      ko: 'NSSCTF 온라인 CTF 훈련 플랫폼과 대회 커뮤니티. 방대한 문제 은행, 분야별 연습, 팀·개인전으로 체계적으로 CTF를 학습할 수 있습니다.',
      ru: 'Онлайн-платформа тренировок и соревнований NSSCTF: большая база заданий, практика по категориям, командные и личные турниры.',
    },
  },
  {
    id: 'xidian-ctf', url: 'https://ctf.xidian.edu.cn/training', host: 'ctf.xidian.edu.cn', mark: '西', accent: '#2f7a9c', tag: 'security',
    name: { zh: '西电 CTF 训练平台', en: 'Xidian CTF Training Platform', ja: '西電 CTF 訓練プラットフォーム', ko: '시뎬 CTF 훈련 플랫폼', ru: 'Xidian CTF — тренировочная платформа' },
    desc: {
      zh: '西安电子科技大学 CTF 训练平台：提供在线靶题、专项训练与竞赛练习，适合高校学生和 CTF 爱好者。',
      en: 'Xidian University CTF training platform: online challenges, topic drills and contest practice for students and CTF enthusiasts.',
      ja: '西安電子科技大学の CTF 訓練プラットフォーム。オンライン問題、分野別練習、大会対策を提供し、学生や CTF 愛好者に適しています。',
      ko: '시안전자과학기술대학 CTF 훈련 플랫폼. 온라인 문제, 분야별 연습, 대회 대비를 제공해 학생과 CTF 애호가에게 적합합니다.',
      ru: 'Тренировочная платформа CTF Сианьского университета: онлайн-задания, тематические тренировки и подготовка к соревнованиям.',
    },
  },
  {
    id: 'ctf-calendar', url: 'https://docs.qq.com/sheet/DTkZjQldnTkp2WUNi?tab=BB08J2', host: 'docs.qq.com', mark: '赛', accent: '#e2763f', tag: 'security',
    name: { zh: 'CTF 比赛收集表', en: 'CTF Contest Calendar Sheet', ja: 'CTF 大会情報まとめシート', ko: 'CTF 대회 모음 시트', ru: 'Календарь CTF-соревнований' },
    desc: {
      zh: '腾讯文档在线表格「国内线上 CTF 比赛时间及部分题目资源」，汇总近期 CTF 赛事时间、平台与部分题目资源。',
      en: 'A Tencent Docs spreadsheet listing upcoming Chinese online CTF contests, dates, platforms and some challenge resources.',
      ja: 'Tencent Docs のオンライン表「国内オンライン CTF 大会日程と一部問題リソース」。直近の CTF 大会の日程、プラットフォーム、問題資料をまとめています。',
      ko: '텐센트 문서 온라인 시트. 국내 온라인 CTF 대회 일정과 일부 문제 자료를 정리한 표로, 최근 대회 일정과 플랫폼을 확인할 수 있습니다.',
      ru: 'Онлайн-таблица Tencent Docs с расписанием китайских онлайн-CTF, датами, платформами и частью материалов к заданиям.',
    },
  },
  {
    id: 'get-shell', url: 'https://get-shell.com/', host: 'get-shell.com', mark: 'GS', accent: '#57606a', tag: 'security',
    name: { zh: '极核 GetShell 安全资源站', en: 'GetShell Security Resources', ja: '極核 GetShell セキュリティ資料', ko: 'GetShell 보안 자료', ru: 'GetShell — ресурсы по безопасности' },
    desc: {
      zh: '极核 GetShell：打破网络安全资源分享边界的网安资源网站，整理安全工具、学习资料与技术文章。',
      en: 'GetShell: a security resource hub collecting tools, study materials and technical articles on network security.',
      ja: 'GetShell。ネットワークセキュリティ分野のツール、学習資料、技術記事をまとめたセキュリティリソースサイトです。',
      ko: 'GetShell. 네트워크 보안 도구, 학습 자료, 기술 문서를 정리한 보안 리소스 사이트입니다.',
      ru: 'GetShell — сайт с подборкой инструментов, учебных материалов и технических статей по информационной безопасности.',
    },
  },
  {
    id: '52pojie', url: 'https://www.52pojie.cn/', host: '52pojie.cn', mark: '52', accent: '#57606a', tag: 'security',
    name: { zh: '吾爱破解论坛', en: '52pojie Reverse Engineering Forum', ja: '52pojie リバースエンジニアリングフォーラム', ko: '52pojie 리버싱 포럼', ru: '52pojie — форум реверс-инжиниринга' },
    desc: {
      zh: '吾爱破解：国内知名的软件安全、逆向工程、脱壳、安卓与 Web 安全技术交流论坛，含教程、工具与原创分析文章。',
      en: '52pojie: a well-known Chinese forum for software security, reverse engineering, unpacking, Android and Web security, with tutorials, tools and original write-ups.',
      ja: '52pojie。ソフトウェアセキュリティ、リバースエンジニアリング、アンパック、Android、Web セキュリティの中国で有名な技術フォーラムで、チュートリアルやツール、解析記事を掲載しています。',
      ko: '52pojie. 소프트웨어 보안, 리버싱, 언패킹, 안드로이드, 웹 보안을 다루는 중국의 유명 기술 포럼으로 튜토리얼, 도구, 분석 글을 제공합니다.',
      ru: '52pojie — известный китайский форум по безопасности ПО, реверс-инжинирингу, распаковке, Android и веб-безопасности: руководства, инструменты и разборы.',
    },
  },
  {
    id: 'cmd5', url: 'https://www.cmd5.com/', host: 'cmd5.com', mark: 'C5', accent: '#b3251b', tag: 'tools',
    name: { zh: 'CMD5 在线哈希查询', en: 'CMD5 Online Hash Lookup', ja: 'CMD5 オンラインハッシュ照会', ko: 'CMD5 온라인 해시 조회', ru: 'CMD5 — онлайн-поиск хешей' },
    desc: {
      zh: '在线 MD5 查询与加密：支持 MD5、SHA-1、SHA-256、SHA-512、NTLM 等多种哈希算法的加密与反查。',
      en: 'Online MD5 lookup and encryption supporting MD5, SHA-1, SHA-256, SHA-512, NTLM and other hash algorithms.',
      ja: 'オンラインの MD5 照会・暗号化。MD5、SHA-1、SHA-256、SHA-512、NTLM など複数のハッシュ方式に対応します。',
      ko: '온라인 MD5 조회 및 암호화. MD5, SHA-1, SHA-256, SHA-512, NTLM 등 여러 해시 알고리즘을 지원합니다.',
      ru: 'Онлайн-поиск и вычисление MD5: поддержка MD5, SHA-1, SHA-256, SHA-512, NTLM и других хеш-алгоритмов.',
    },
  },
  {
    id: 'cocalc-sagemath', url: 'https://cocalc.ai/projects/', host: 'cocalc.ai', mark: 'Sage', accent: '#2f7a9c', tag: 'tools',
    name: { zh: 'CoCalc SageMath 在线环境', en: 'CoCalc SageMath Online', ja: 'CoCalc SageMath オンライン環境', ko: 'CoCalc SageMath 온라인 환경', ru: 'CoCalc SageMath — онлайн-среда' },
    desc: {
      zh: 'CoCalc 在线计算平台：浏览器里直接运行 SageMath、Python、Jupyter 等数学与科学计算环境，常用于 CTF 密码学与数学题。',
      en: 'CoCalc online computing environment: run SageMath, Python and Jupyter in the browser, commonly used for CTF crypto and math challenges.',
      ja: 'CoCalc のオンライン計算環境。ブラウザで SageMath、Python、Jupyter を実行でき、CTF の暗号・数学問題によく使われます。',
      ko: 'CoCalc 온라인 연산 환경. 브라우저에서 SageMath, Python, Jupyter를 실행할 수 있어 CTF 암호·수학 문제에 자주 쓰입니다.',
      ru: 'Онлайн-среда CoCalc: SageMath, Python и Jupyter прямо в браузере, часто используется для криптографических и математических задач CTF.',
    },
  },
  {
    id: 'factordb', url: 'https://factordb.com/', host: 'factordb.com', mark: '质', accent: '#18864a', tag: 'tools',
    name: { zh: 'FactorDB 质因数分解', en: 'FactorDB Integer Factorisation', ja: 'FactorDB 素因数分解', ko: 'FactorDB 소인수분해', ru: 'FactorDB — разложение на множители' },
    desc: {
      zh: '在线整数质因数分解数据库：输入大整数自动分解或查询已知因子，是 CTF 密码学 RSA 题目的常用工具。',
      en: 'Online integer factorisation database: enter a large number to factor it or query known factors — a staple tool for RSA challenges in CTF crypto.',
      ja: 'オンライン整数素因数分解データベース。大きな整数を入力すると分解または既知の因数を照会でき、CTF 暗号の RSA 問題で定番のツールです。',
      ko: '온라인 정수 소인수분해 데이터베이스. 큰 정수를 입력하면 인수분해하거나 알려진 인수를 조회할 수 있어 CTF 암호 RSA 문제에 자주 쓰입니다.',
      ru: 'Онлайн-база факторизации целых чисел: разложение больших чисел и поиск известных множителей — стандартный инструмент для RSA-задач в CTF.',
    },
  },
  {
    id: 'vocalremover', url: 'https://vocalremover.org/zh/', host: 'vocalremover.org', mark: 'VR', accent: '#d85288', tag: 'tools',
    name: { zh: 'Vocal Remover 人声分离', en: 'Vocal Remover (Vocal Isolation)', ja: 'Vocal Remover ボーカル分離', ko: 'Vocal Remover 보컬 분리', ru: 'Vocal Remover — отделение вокала' },
    desc: {
      zh: '免费在线音频处理工具：用 AI 分离人声与伴奏、去除人声、改变音调与速度、裁剪音频等，全部在浏览器完成。',
      en: 'Free online audio tools: AI vocal/instrumental separation, vocal removal, pitch and speed adjustment, trimming and more, all in the browser.',
      ja: '無料のオンライン音声ツール。AI によるボーカルと伴奏の分離、ボーカル除去、ピッチ・速度変更、トリミングなどをブラウザで行えます。',
      ko: '무료 온라인 오디오 도구. AI로 보컬과 반주 분리, 보컬 제거, 피치·속도 조절, 자르기 등을 브라우저에서 처리합니다.',
      ru: 'Бесплатные онлайн-инструменты для аудио: разделение вокала и инструментала с помощью ИИ, удаление вокала, изменение тона и скорости, обрезка прямо в браузере.',
    },
  },
  {
    id: 'hifast', url: 'https://www.hifast.cn/', host: 'hifast.cn', mark: '快', accent: '#e2763f', tag: 'resources',
    name: { zh: '快导航网', en: 'HiFast Directory', ja: '快導航 ディレクトリ', ko: '콰이 내비게이션', ru: 'HiFast — каталог сайтов' },
    desc: {
      zh: '快导航网：站在前方为你导航，聚合常用网站、开发者资源与效率工具的一站式网址导航。',
      en: 'HiFast directory: a one-stop web directory of useful websites, developer resources and productivity tools.',
      ja: '快導航網。よく使うサイト、開発者向けリソース、効率化ツールを 1 ページに集めたウェブディレクトリです。',
      ko: '콰이 내비게이션. 자주 쓰는 사이트, 개발자 자료, 생산성 도구를 한 페이지에 모은 웹 디렉터리입니다.',
      ru: 'Каталог HiFast: подборка полезных сайтов, ресурсов для разработчиков и инструментов продуктивности на одной странице.',
    },
  },
  {
    id: 'speedtest-net', url: 'https://www.speedtest.net/', host: 'speedtest.net', mark: 'ST', accent: '#0f66e0', tag: 'tools',
    name: { zh: 'Speedtest by Ookla', en: 'Speedtest by Ookla', ja: 'Speedtest by Ookla', ko: 'Speedtest by Ookla', ru: 'Speedtest by Ookla' },
    desc: {
      zh: '全球广泛使用的网络测速工具：一键测试下载速率、上传速率、延迟与抖动，并可选择附近或指定测速节点。',
      en: 'The widely used broadband speed test: measure download, upload, latency and jitter against nearby or chosen servers.',
      ja: '世界中で使われている回線速度測定ツール。ダウンロード・アップロード速度、遅延、ジッターを近隣または指定サーバーで測定できます。',
      ko: '전 세계에서 널리 쓰는 인터넷 속도 측정 도구. 다운로드·업로드 속도, 지연, 지터를 가까운 또는 지정 서버로 측정합니다.',
      ru: 'Популярный тест скорости интернета: измерение загрузки, отдачи, задержки и джиттера с ближайшим или выбранным сервером.',
    },
  },
  {
    id: 'speedtest-cn', url: 'https://www.speedtest.cn/', host: 'speedtest.cn', mark: '测', accent: '#18864a', tag: 'tools',
    name: { zh: '测速网 SpeedTest.cn', en: 'SpeedTest.cn Broadband Test', ja: '測速網 SpeedTest.cn', ko: '측속망 SpeedTest.cn', ru: 'SpeedTest.cn — тест скорости' },
    desc: {
      zh: '测速网：专业测网速、宽带提速、游戏测速、直播测速与 5G/Wi-Fi 7 测速，提供国内多节点的网络质量测试。',
      en: 'China-focused speed testing for broadband, gaming, live streaming, 5G and Wi-Fi 7, with many domestic test nodes and network-quality reports.',
      ja: '中国向けの回線速度テスト。ブロードバンド、ゲーム、ライブ配信、5G、Wi-Fi 7 に対応し、国内の多くのノードでネットワーク品質を測定します。',
      ko: '중국 중심 인터넷 속도 측정. 광대역, 게임, 라이브 방송, 5G, Wi-Fi 7을 지원하며 국내 여러 노드에서 네트워크 품질을 측정합니다.',
      ru: 'Сервис тестирования скорости для Китая: широкополосный доступ, игры, стриминг, 5G и Wi-Fi 7, множество локальных узлов и отчёты о качестве сети.',
    },
  },
  {
    id: 'ip-sb', url: 'https://ip.sb/', host: 'ip.sb', mark: 'IP', accent: '#2f5fd0', tag: 'tools',
    name: { zh: 'IP.SB 地址查询', en: 'IP.SB Address Lookup', ja: 'IP.SB アドレス照会', ko: 'IP.SB 주소 조회', ru: 'IP.SB — определение IP-адреса' },
    desc: {
      zh: '简洁的 IP 地址查询工具：查看当前公网 IPv4 / IPv6 地址、归属地与运营商，并测试代理出口与网络环境。',
      en: 'A clean IP lookup tool: check your public IPv4/IPv6 address, geolocation and ISP, and verify proxy exits and network environment.',
      ja: 'シンプルな IP アドレス照会ツール。現在の公開 IPv4 / IPv6 アドレス、所在地、プロバイダーを確認し、プロキシの出口やネットワーク環境を調べられます。',
      ko: '간단한 IP 주소 조회 도구. 현재 공인 IPv4 / IPv6 주소, 위치, ISP를 확인하고 프록시 출구와 네트워크 환경을 점검합니다.',
      ru: 'Простой сервис проверки IP: текущий публичный IPv4/IPv6, геолокация и провайдер, проверка выхода прокси и сетевой среды.',
    },
  },
];
