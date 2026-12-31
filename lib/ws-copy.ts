import type { Locale } from './i18n';

export interface WsCopy {
  input: string;
  result: string;
  options: string;
  actions: string;
  apply: string;
  run: string;
  running: string;
  copy: string;
  copied: string;
  export: string;
  clearResult: string;
  reset: string;
  ctrlEnter: string;
  lines: string;
  chars: string;
  words: string;
  emptyResultTitle: string;
  emptyResultBody: string;
  inputPlaceholder: string;
  noInputTitle: string;
  noInputBody: string;
  dropLabel: string;
  dropHint: string;
  remove: string;
  download: string;
  downloadAll: string;
  localStatus: string;
  about: string;
  inputType: string;
  outputType: string;
  sample: string;
  related: string;
  allCategory: string;
  relatedTools: string;
  popularTools: string;
  eyebrow: string;
  howTitle: string;
  howLead: string;
  steps: [string, string, string];
  alsoUseful: string;
  benefits: [string, string, string];
  whyTitle: string;
  whyPoints: [string, string, string, string];
  faqTitle: string;
  faq: [string, string][];
  feedback: string;
  feedbackLink: string;
  local: string;
  noUpload: string;
  free: string;
  noSignup: string;
}

const EN: WsCopy = {
  input: 'Input', result: 'Result', options: 'Options', actions: 'Actions', apply: 'Apply', run: 'Run', running: 'Working…',
  copy: 'Copy', copied: 'Copied', export: 'Export', clearResult: 'Clear result', reset: 'Reset', ctrlEnter: 'Ctrl+Enter runs',
  lines: 'lines', chars: 'chars', words: 'words', emptyResultTitle: 'Nothing to show yet', emptyResultBody: 'Type, paste or drop your input, then the result appears here.',
  inputPlaceholder: 'Paste text, a list, or a log file', noInputTitle: 'No input needed', noInputBody: 'Press Apply to run this tool.',
  dropLabel: 'Drop files here, or click to choose', dropHint: 'Files stay on this device', remove: 'Remove', download: 'Download', downloadAll: 'Download all',
  localStatus: 'Runs in this browser · nothing uploaded', about: 'About this tool', inputType: 'Input', outputType: 'Output', sample: 'Load sample',
  related: 'Related', allCategory: 'All {cat} tools', relatedTools: 'Related tools', popularTools: 'Popular tools',
  eyebrow: '{cat} tools',
  howTitle: 'How to use {title}',
  howLead: '{desc}',
  steps: ['Open {title} and paste or type your input.', 'Choose the options you need.', 'Copy the result or download it as a file.'],
  alsoUseful: 'Also useful for',
  benefits: ['Free, with no sign-up or watermark', 'Files never leave your device', 'Works in any modern browser'],
  whyTitle: 'Why use {title} on Luv\'s Hub',
  whyPoints: ['Nothing you type or open is sent to a server', 'No account, no daily limit and no watermark', 'Opens instantly in any modern browser, with nothing to install', 'Free, with no paid plan'],
  faqTitle: 'Frequently asked questions',
  faq: [
    ['How do I use {title} for free?', 'Open {title} on Luv\'s Hub. Paste or type your input, adjust the options, then copy or export the result. It is completely free, with no sign-up, no watermark and no upload.'],
    ['Is my data sent to a server?', 'No. {title} runs entirely in your browser on your own device, so your text and files are never uploaded.'],
    ['Is it really free? Are there limits?', 'Yes, it is free, with no account and no daily limits. The only limit is your device’s memory for very large inputs.'],
    ['Does it work on iPhone, Android, Mac and Windows?', 'Yes. It works in any modern browser — Chrome, Safari, Edge or Firefox — with nothing to install.'],
    ['Is my text stored anywhere?', 'No. Your text stays in this browser tab and is never sent to a server.'],
  ],
  feedback: 'Missing a feature or found a bug in {title}? Tell us on', feedbackLink: 'GitHub Issues',
  local: 'Local', noUpload: 'No upload', free: 'Free', noSignup: 'No sign-up',
};

const ZH: WsCopy = {
  input: '输入', result: '结果', options: '选项', actions: '操作', apply: '应用', run: '运行', running: '处理中…',
  copy: '复制', copied: '已复制', export: '导出', clearResult: '清空结果', reset: '重置', ctrlEnter: 'Ctrl+Enter 运行',
  lines: '行', chars: '字符', words: '词', emptyResultTitle: '还没有结果', emptyResultBody: '输入、粘贴或拖入内容，结果会显示在这里。',
  inputPlaceholder: '粘贴文本、列表或日志文件', noInputTitle: '无需输入', noInputBody: '点击“应用”运行这个工具。',
  dropLabel: '把文件拖到这里，或点击选择', dropHint: '文件不会离开这台设备', remove: '移除', download: '下载', downloadAll: '全部下载',
  localStatus: '在浏览器中运行 · 不会上传', about: '关于这个工具', inputType: '输入', outputType: '输出', sample: '载入示例',
  related: '相关', allCategory: '全部{cat}工具', relatedTools: '相关工具', popularTools: '热门工具',
  eyebrow: '{cat}工具',
  howTitle: '如何使用{title}',
  howLead: '{desc}',
  steps: ['打开{title}，粘贴或输入内容。', '按需要调整选项。', '复制结果，或把它导出为文件。'],
  alsoUseful: '也适合',
  benefits: ['免费，无需注册，没有水印', '文件不会离开你的设备', '所有现代浏览器都能用'],
  whyTitle: '为什么在 Luv\'s Hub 使用{title}',
  whyPoints: ['输入或打开的内容都不会发送到服务器', '无需账号，没有每日次数限制，也没有水印', '打开即用，无需安装任何软件', '完全免费，没有付费套餐'],
  faqTitle: '常见问题',
  faq: [
    ['如何免费使用{title}？', '打开 Luv\'s Hub 的{title}，粘贴或输入内容并调整选项，然后复制或导出结果。完全免费，无需注册、无水印、不上传。'],
    ['我的数据会发送到服务器吗？', '不会。{title}完全在你的浏览器里运行，文本和文件都不会上传。'],
    ['真的免费吗？有限制吗？', '是的，免费且没有账号和每日次数限制；唯一的限制是设备内存能处理多大的输入。'],
    ['iPhone、Android、Mac 和 Windows 都能用吗？', '可以。Chrome、Safari、Edge、Firefox 等现代浏览器都能直接用，无需安装。'],
    ['我的文本会被保存吗？', '不会。文本只留在当前浏览器标签页里，不会发送到服务器。'],
  ],
  feedback: '发现{title}缺少功能或有 bug？欢迎到', feedbackLink: 'GitHub Issues 反馈',
  local: '本地', noUpload: '不上传', free: '免费', noSignup: '无需注册',
};

const JA: WsCopy = {
  input: '入力', result: '結果', options: 'オプション', actions: '操作', apply: '適用', run: '実行', running: '処理中…',
  copy: 'コピー', copied: 'コピーしました', export: 'エクスポート', clearResult: '結果をクリア', reset: 'リセット', ctrlEnter: 'Ctrl+Enter で実行',
  lines: '行', chars: '文字', words: '単語', emptyResultTitle: '結果はまだありません', emptyResultBody: '入力またはファイルを追加すると、ここに結果が表示されます。',
  inputPlaceholder: 'テキスト、リスト、ログを貼り付け', noInputTitle: '入力は不要です', noInputBody: '「適用」を押して実行してください。',
  dropLabel: 'ファイルをドロップ、またはクリックして選択', dropHint: 'ファイルはこの端末から出ません', remove: '削除', download: 'ダウンロード', downloadAll: 'すべてダウンロード',
  localStatus: 'このブラウザ内で実行 · アップロードなし', about: 'このツールについて', inputType: '入力', outputType: '出力', sample: 'サンプルを読み込む',
  related: '関連', allCategory: '{cat}ツールをすべて見る', relatedTools: '関連ツール', popularTools: '人気ツール',
  eyebrow: '{cat}ツール',
  howTitle: '{title}の使い方',
  howLead: '{desc}',
  steps: ['{title}を開き、入力内容を貼り付けるか入力します。', '必要なオプションを選びます。', '結果をコピーするか、ファイルとしてダウンロードします。'],
  alsoUseful: 'こんな用途にも',
  benefits: ['無料・登録不要・透かしなし', 'ファイルは端末から出ません', '最新のブラウザですぐ使えます'],
  whyTitle: 'Luv\'s Hub で{title}を使う理由',
  whyPoints: ['入力した内容や開いたファイルはサーバーに送信されません', 'アカウント不要、回数制限なし、透かしなし', 'インストール不要で、すぐに開けます', '完全無料、有料プランなし'],
  faqTitle: 'よくある質問',
  faq: [
    ['{title}を無料で使うには？', 'Luv\'s Hub の{title}を開き、入力してオプションを調整し、結果をコピーまたはエクスポートします。登録・透かし・アップロードは不要です。'],
    ['データはサーバーに送られますか？', 'いいえ。{title}はブラウザ内で完結し、テキストもファイルもアップロードされません。'],
    ['本当に無料ですか？制限はありますか？', 'はい。アカウントも1日の回数制限もありません。端末のメモリが扱える入力サイズだけが上限です。'],
    ['iPhone、Android、Mac、Windows で使えますか？', 'はい。Chrome、Safari、Edge、Firefox などの最新ブラウザでインストール不要で使えます。'],
    ['入力したテキストは保存されますか？', 'いいえ。テキストはこのタブ内だけに留まり、サーバーには送られません。'],
  ],
  feedback: '{title}の機能不足やバグを見つけましたか？', feedbackLink: 'GitHub Issues で報告',
  local: 'ローカル', noUpload: 'アップロードなし', free: '無料', noSignup: '登録不要',
};

const KO: WsCopy = {
  input: '입력', result: '결과', options: '옵션', actions: '작업', apply: '적용', run: '실행', running: '처리 중…',
  copy: '복사', copied: '복사됨', export: '내보내기', clearResult: '결과 지우기', reset: '초기화', ctrlEnter: 'Ctrl+Enter로 실행',
  lines: '줄', chars: '글자', words: '단어', emptyResultTitle: '아직 결과가 없습니다', emptyResultBody: '내용을 입력하거나 파일을 추가하면 결과가 여기에 표시됩니다.',
  inputPlaceholder: '텍스트, 목록 또는 로그를 붙여넣으세요', noInputTitle: '입력이 필요 없습니다', noInputBody: '적용을 눌러 도구를 실행하세요.',
  dropLabel: '파일을 끌어다 놓거나 클릭해 선택하세요', dropHint: '파일은 이 기기를 떠나지 않습니다', remove: '제거', download: '다운로드', downloadAll: '모두 다운로드',
  localStatus: '이 브라우저에서 실행 · 업로드 없음', about: '이 도구 정보', inputType: '입력', outputType: '출력', sample: '예시 불러오기',
  related: '관련', allCategory: '모든 {cat} 도구', relatedTools: '관련 도구', popularTools: '인기 도구',
  eyebrow: '{cat} 도구',
  howTitle: '{title} 사용 방법',
  howLead: '{desc}',
  steps: ['{title}을(를) 열고 내용을 붙여넣거나 입력하세요.', '필요한 옵션을 선택하세요.', '결과를 복사하거나 파일로 내보내세요.'],
  alsoUseful: '이런 용도에도 좋아요',
  benefits: ['무료, 가입 불필요, 워터마크 없음', '파일이 기기를 떠나지 않습니다', '모든 최신 브라우저에서 작동'],
  whyTitle: 'Luv\'s Hub에서 {title}을(를) 사용하는 이유',
  whyPoints: ['입력하거나 연 내용은 서버로 전송되지 않습니다', '계정도, 일일 제한도, 워터마크도 없습니다', '설치 없이 최신 브라우저에서 바로 열립니다', '완전 무료이며 유료 요금제가 없습니다'],
  faqTitle: '자주 묻는 질문',
  faq: [
    ['{title}을(를) 무료로 사용하려면?', 'Luv\'s Hub의 {title}을(를) 열어 입력하고 옵션을 조정한 뒤 결과를 복사하거나 내보내세요. 가입, 워터마크, 업로드가 모두 필요 없습니다.'],
    ['데이터가 서버로 전송되나요?', '아니요. {title}은(는) 브라우저에서 전부 실행되며 텍스트와 파일이 업로드되지 않습니다.'],
    ['정말 무료인가요? 제한이 있나요?', '네. 계정과 일일 횟수 제한이 없습니다. 기기 메모리가 처리할 수 있는 입력 크기만 한계입니다.'],
    ['iPhone, Android, Mac, Windows에서 쓸 수 있나요?', '네. Chrome, Safari, Edge, Firefox 등 최신 브라우저에서 설치 없이 사용할 수 있습니다.'],
    ['입력한 텍스트가 저장되나요?', '아니요. 텍스트는 현재 탭에만 남고 서버로 전송되지 않습니다.'],
  ],
  feedback: '{title}의 기능 요청이나 버그를 발견했나요?', feedbackLink: 'GitHub Issues에 알려주세요',
  local: '로컬', noUpload: '업로드 없음', free: '무료', noSignup: '가입 불필요',
};

const RU: WsCopy = {
  input: 'Ввод', result: 'Результат', options: 'Параметры', actions: 'Действия', apply: 'Применить', run: 'Запустить', running: 'Обработка…',
  copy: 'Копировать', copied: 'Скопировано', export: 'Экспорт', clearResult: 'Очистить результат', reset: 'Сбросить', ctrlEnter: 'Ctrl+Enter — запуск',
  lines: 'строк', chars: 'символов', words: 'слов', emptyResultTitle: 'Пока ничего нет', emptyResultBody: 'Введите, вставьте или перетащите данные — результат появится здесь.',
  inputPlaceholder: 'Вставьте текст, список или лог', noInputTitle: 'Ввод не требуется', noInputBody: 'Нажмите «Применить», чтобы запустить инструмент.',
  dropLabel: 'Перетащите файлы сюда или нажмите для выбора', dropHint: 'Файлы остаются на этом устройстве', remove: 'Удалить', download: 'Скачать', downloadAll: 'Скачать все',
  localStatus: 'Работает в браузере · без загрузки', about: 'Об инструменте', inputType: 'Ввод', outputType: 'Вывод', sample: 'Загрузить пример',
  related: 'Связанные', allCategory: 'Все инструменты {cat}', relatedTools: 'Связанные инструменты', popularTools: 'Популярные инструменты',
  eyebrow: 'Инструменты {cat}',
  howTitle: 'Как использовать {title}',
  howLead: '{desc}',
  steps: ['Откройте {title} и вставьте или введите данные.', 'Выберите нужные параметры.', 'Скопируйте результат или экспортируйте его в файл.'],
  alsoUseful: 'Также пригодится для',
  benefits: ['Бесплатно, без регистрации и водяных знаков', 'Файлы не покидают ваше устройство', 'Работает в любом современном браузере'],
  whyTitle: 'Зачем использовать {title} в Luv\'s Hub',
  whyPoints: ['Всё, что вы вводите или открываете, не отправляется на сервер', 'Без аккаунта, дневных лимитов и водяных знаков', 'Открывается мгновенно, ничего не нужно устанавливать', 'Полностью бесплатно, без платных тарифов'],
  faqTitle: 'Частые вопросы',
  faq: [
    ['Как пользоваться {title} бесплатно?', 'Откройте {title} в Luv\'s Hub, вставьте или введите данные, настройте параметры, затем скопируйте или экспортируйте результат. Это бесплатно, без регистрации, водяных знаков и загрузки.'],
    ['Мои данные отправляются на сервер?', 'Нет. {title} полностью работает в вашем браузере, текст и файлы никуда не загружаются.'],
    ['Это действительно бесплатно? Есть ли лимиты?', 'Да, аккаунт и дневные лимиты не нужны. Единственное ограничение — память устройства для очень больших данных.'],
    ['Работает ли на iPhone, Android, Mac и Windows?', 'Да. Открывается в любом современном браузере — Chrome, Safari, Edge или Firefox — без установки.'],
    ['Сохраняется ли мой текст?', 'Нет. Текст остаётся только в этой вкладке и не отправляется на сервер.'],
  ],
  feedback: 'Не хватает функции или нашли ошибку в {title}? Напишите на', feedbackLink: 'GitHub Issues',
  local: 'Локально', noUpload: 'Без загрузки', free: 'Бесплатно', noSignup: 'Без регистрации',
};

const MAP: Record<string, WsCopy> = { en: EN, zh: ZH, ja: JA, ko: KO, ru: RU };

export function wsCopy(locale: Locale): WsCopy {
  return MAP[locale] ?? EN;
}

export function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => vars[key] ?? '');
}
