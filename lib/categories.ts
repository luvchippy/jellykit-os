import type { CategoryId } from './registry';

export interface CategoryName {
  en: string;
  zh: string;
  ja: string;
  ko: string;
  ru: string;
}

export interface CategoryMeta {
  id: CategoryId;
  name: CategoryName;
  color: string;
  icon: string;
  /** One-line promise shown under the category title. */
  tagline: CategoryName;
  /** Tools that get a large feature card on the category page. */
  featured: string[];
  /** Tools that get the compact but emphasised popular strip. */
  popular: string[];
}

/** Falls back to English for any locale this build does not translate. */
export function categoryName(meta: CategoryMeta, locale: string): string {
  const names = meta.name as unknown as Record<string, string | undefined>;
  return names[locale.slice(0, 2)] ?? names[locale] ?? meta.name.en;
}

export function categoryTagline(meta: CategoryMeta, locale: string): string {
  const names = meta.tagline as unknown as Record<string, string | undefined>;
  return names[locale.slice(0, 2)] ?? names[locale] ?? meta.tagline.en;
}

/** Category order and colour coding mirror the reference site's sidebar. */
export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'images',
    name: { en: 'Images', zh: '图片', ja: '画像', ko: '이미지', ru: 'Изображения' },
    tagline: {
      en: 'Edit, convert, compress and transform photos right in your browser.',
      zh: '在浏览器里直接编辑、转换、压缩和变形照片。',
      ja: '写真をブラウザ上で編集・変換・圧縮・加工。',
      ko: '브라우저에서 바로 사진을 편집·변환·압축·가공하세요.',
      ru: 'Редактируйте, конвертируйте, сжимайте и трансформируйте фото прямо в браузере.',
    },
    color: 'var(--blue)',
    icon: 'image',
    featured: ['photo-editor', 'image-compress', 'image-convert', 'image-resize', 'image-crop'],
    popular: ['image-crop', 'image-rotate', 'image-watermark', 'remove-background', 'image-to-ico', 'batch-compress', 'image-metadata', 'circle-crop'],
  },
  {
    id: 'pdf',
    name: { en: 'PDF', zh: 'PDF', ja: 'PDF', ko: 'PDF', ru: 'PDF' },
    tagline: {
      en: 'Merge, split, compress, sign and convert PDFs without uploading them.',
      zh: '合并、拆分、压缩、签名和转换 PDF，无需上传。',
      ja: 'PDF をアップロードせずに結合・分割・圧縮・署名・変換。',
      ko: '업로드 없이 PDF를 병합·분할·압축·서명·변환하세요.',
      ru: 'Объединяйте, разделяйте, сжимайте, подписывайте и конвертируйте PDF без загрузки.',
    },
    color: 'var(--coral)',
    icon: 'file-text',
    featured: ['pdf-merge', 'pdf-split', 'pdf-compress', 'pdf-editor', 'images-to-pdf'],
    popular: ['pdf-merge', 'pdf-split', 'pdf-compress', 'pdf-editor', 'pdf-to-images', 'images-to-pdf', 'pdf-rotate', 'pdf-protect'],
  },
  {
    id: 'data',
    name: { en: 'Data', zh: '数据', ja: 'データ', ko: '데이터', ru: 'Данные' },
    tagline: {
      en: 'CSV, JSON and spreadsheets turned into something useful, locally.',
      zh: '在本地把 CSV、JSON 和表格变成真正用得上的结果。',
      ja: 'CSV・JSON・表データをローカルで使いやすい形に。',
      ko: 'CSV, JSON, 스프레드시트를 로컬에서 유용하게 바꾸세요.',
      ru: 'CSV, JSON и таблицы — в полезный результат, локально.',
    },
    color: 'var(--acid)',
    icon: 'database',
    featured: ['csv-studio', 'csv-to-json', 'csv-analyzer', 'csv-chart', 'json-formatter'],
    popular: ['csv-cleaner', 'csv-sort-filter', 'json-formatter', 'csv-to-sql', 'csv-duplicates', 'csv-missing'],
  },
  {
    id: 'developer',
    name: { en: 'Developer', zh: '开发', ja: '開発', ko: '개발', ru: 'Код' },
    tagline: {
      en: 'Encoders, formatters, generators and network helpers for engineers.',
      zh: '给工程师的编解码、格式化、生成器和网络小工具。',
      ja: 'エンジニアのためのエンコード・整形・生成・ネットワークツール。',
      ko: '개발자를 위한 인코딩, 포맷, 생성기, 네트워크 도구.',
      ru: 'Кодирование, форматирование, генераторы и сетевые помощники для инженеров.',
    },
    color: 'var(--lavender)',
    icon: 'code',
    featured: ['json-formatter', 'jwt-studio', 'base64', 'hash-generator', 'css-formatter'],
    popular: ['jwt-studio', 'jwt-decoder', 'uuid-generator', 'url-encoder', 'base64', 'json-formatter'],
  },
  {
    id: 'text',
    name: { en: 'Text', zh: '文本', ja: 'テキスト', ko: '텍스트', ru: 'Текст' },
    tagline: {
      en: 'Count, convert, compare and clean text until it is just right.',
      zh: '统计、转换、比较、清理文本，直到恰到好处。',
      ja: 'テキストを数え、変換し、比較し、整える。',
      ko: '텍스트를 세고, 변환하고, 비교하고, 정리하세요.',
      ru: 'Считайте, конвертируйте, сравнивайте и очищайте текст.',
    },
    color: 'var(--yellow)',
    icon: 'type',
    featured: ['word-counter', 'case-converter', 'character-counter', 'markdown-editor', 'text-diff'],
    popular: ['word-counter', 'case-converter', 'character-counter', 'lorem-ipsum', 'sort-lines', 'slug-generator'],
  },
  {
    id: 'design',
    name: { en: 'Design', zh: '设计', ja: 'デザイン', ko: '디자인', ru: 'Дизайн' },
    tagline: {
      en: 'Colour, CSS and layout helpers that export clean code.',
      zh: '配色、CSS 和布局帮手，直接导出干净代码。',
      ja: '色・CSS・レイアウトのツール。きれいなコードを書き出せます。',
      ko: '색상, CSS, 레이아웃 도우미로 깔끔한 코드를 내보내세요.',
      ru: 'Цвет, CSS и раскладка — с чистым экспортом кода.',
    },
    color: 'var(--pink)',
    icon: 'palette',
    featured: ['color-tools', 'background-generator', 'contrast-checker', 'css-shadow', 'gradient-generator'],
    popular: ['color-tools', 'contrast-checker', 'css-shadow', 'border-radius', 'clamp-generator', 'color-extractor'],
  },
  {
    id: 'business',
    name: { en: 'Business', zh: '商务', ja: 'ビジネス', ko: '비즈니스', ru: 'Бизнес' },
    tagline: {
      en: 'Invoices, bills and quick calculators for small teams.',
      zh: '给小团队的发票、账单和快速计算器。',
      ja: '小さなチームのための請求書・計算ツール。',
      ko: '작은 팀을 위한 청구서와 빠른 계산기.',
      ru: 'Счета, квитанции и быстрые калькуляторы для небольших команд.',
    },
    color: 'var(--mint)',
    icon: 'briefcase',
    featured: ['invoice-generator', 'bill-generator', 'profit-margin', 'break-even-calculator', 'vat-calculator'],
    popular: ['invoice-generator', 'break-even-calculator', 'profit-margin', 'vat-calculator', 'commission-calculator', 'cpc-calculator'],
  },
  {
    id: 'social',
    name: { en: 'Social', zh: '社交', ja: 'ソーシャル', ko: '소셜', ru: 'Соцсети' },
    tagline: {
      en: 'Post images and captions sized for every network.',
      zh: '为每个平台准备尺寸刚好的配图和文案。',
      ja: '各 SNS に合わせたサイズの投稿画像とキャプション。',
      ko: '모든 네트워크에 맞는 크기의 게시물 이미지와 캡션.',
      ru: 'Картинки и подписи под размер каждой соцсети.',
    },
    color: 'var(--orange)',
    icon: 'share',
    featured: ['x-post-image', 'instagram-post-image', 'youtube-thumbnail-image', 'caption-formatter', 'x-header-image'],
    popular: ['caption-formatter', 'x-post-image', 'instagram-post-image', 'youtube-thumbnail-image', 'social-image-resizer', 'hashtag-formatter'],
  },
  {
    id: 'security',
    name: { en: 'Security', zh: '安全', ja: 'セキュリティ', ko: '보안', ru: 'Безопасность' },
    tagline: {
      en: 'Hashing, passwords and encoding that never leave the device.',
      zh: '哈希、密码和编码，全部在设备内完成。',
      ja: 'ハッシュ・パスワード・エンコードを端末内で完結。',
      ko: '해시, 비밀번호, 인코딩을 기기 안에서 끝내세요.',
      ru: 'Хеширование, пароли и кодирование, не покидая устройство.',
    },
    color: 'var(--cyan)',
    icon: 'shield',
    featured: ['password-generator', 'hash-generator', 'exif-viewer', 'encrypt-text', 'jwt-inspect'],
    popular: ['password-generator', 'hash-generator', 'exif-viewer', 'encrypt-text', 'jwt-inspect', 'passphrase-generator'],
  },
  {
    id: 'files',
    name: { en: 'Files', zh: '文件', ja: 'ファイル', ko: '파일', ru: 'Файлы' },
    tagline: {
      en: 'ZIP archives and batch file chores, handled in bulk.',
      zh: 'ZIP 压缩包和批量文件操作，一次搞定。',
      ja: 'ZIP アーカイブと一括ファイル処理をまとめて。',
      ko: 'ZIP 아카이브와 일괄 파일 작업을 한 번에.',
      ru: 'ZIP-архивы и массовые операции с файлами.',
    },
    color: 'var(--tan)',
    icon: 'folder',
    featured: ['zip-create', 'zip-tool', 'batch-rename', 'batch-images', 'zip-browser'],
    popular: ['zip-create', 'zip-tool', 'batch-rename', 'zip-browser', 'file-inspector', 'batch-images'],
  },
  {
    id: 'utilities',
    name: { en: 'Utilities', zh: '实用', ja: 'ユーティリティ', ko: '유틸리티', ru: 'Утилиты' },
    tagline: {
      en: 'Dates, units, timers and everyday calculations.',
      zh: '日期、单位、计时和日常计算。',
      ja: '日付・単位・タイマー・毎日の計算。',
      ko: '날짜, 단위, 타이머, 일상 계산.',
      ru: 'Даты, единицы, таймеры и повседневные расчёты.',
    },
    color: 'var(--magenta)',
    icon: 'wrench',
    featured: ['unix-timestamp', 'date-difference', 'unit-converter', 'countdown-timer', 'qr-generator'],
    popular: ['unix-timestamp', 'date-difference', 'bmi-calculator', 'qr-generator', 'world-clock', 'random-number'],
  },
  {
    id: 'media',
    name: { en: 'Media', zh: '媒体', ja: 'メディア', ko: '미디어', ru: 'Медиа' },
    tagline: {
      en: 'Audio and video trims, converts and frame grabs.',
      zh: '音频和视频的裁剪、转换和取帧。',
      ja: '音声・動画のトリム・変換・フレーム取得。',
      ko: '오디오와 비디오의 자르기, 변환, 프레임 추출.',
      ru: 'Обрезка, конвертация и кадры из аудио и видео.',
    },
    color: 'var(--rose)',
    icon: 'play',
    featured: ['hot-platform-parser', 'video-trim', 'audio-trimmer', 'video-to-gif', 'audio-converter'],
    popular: ['hot-platform-parser', 'video-trim', 'video-to-gif', 'audio-trimmer', 'video-frames', 'voice-recorder'],
  },
  {
    id: 'navigation',
    name: { en: 'Navigation', zh: '导航', ja: 'ナビゲーション', ko: '내비게이션', ru: 'Навигация' },
    tagline: {
      en: 'Hand-picked websites worth keeping in your bookmarks — click a card to open it.',
      zh: '精选值得收藏的实用网站，点击卡片即可跳转。',
      ja: 'ブックマークしておきたい厳選サイト。カードをクリックして開けます。',
      ko: '북마크해 둘 만한 엄선된 유용한 사이트. 카드를 클릭하면 바로 열립니다.',
      ru: 'Отобранные полезные сайты, которые стоит добавить в закладки — нажмите на карточку, чтобы открыть.',
    },
    color: 'var(--teal)',
    icon: 'link',
    featured: ['useful-sites'],
    popular: ['useful-sites'],
  },
];

export const CATEGORY_MAP = new Map(CATEGORIES.map((c) => [c.id, c]));

export function categoryOf(id: string) {
  return CATEGORY_MAP.get(id as CategoryId);
}