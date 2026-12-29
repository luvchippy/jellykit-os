'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Locale } from '@/lib/i18n';
import { CodeEditor } from '@/components/CodeEditor';
import { Icon } from '@/components/icons';
import { WorkspaceActions, WorkspaceStatus, WsPanel } from '@/components/Workspace';
import { copyText, downloadBlob } from '@/lib/format';
import {
  PLANTUML_TEMPLATES,
  decodePlantUml,
  encodePlantUml,
  plantumlTemplateName,
  renderPlantUml,
  svgDimensions,
  svgToPngBlob,
} from '@/lib/plantuml';

type View = 'svg' | 'png';

const COPY = {
  zh: {
    source: 'PlantUML 源码',
    preview: '实时预览',
    lines: '行',
    svg: 'SVG',
    png: 'PNG',
    dark: '深色图表',
    template: '示例模板…',
    importFile: '导入文件',
    share: '分享链接',
    shareCopied: '链接已复制',
    copySvg: '复制 SVG',
    svgCopied: 'SVG 已复制',
    downloadSvg: '下载 SVG',
    downloadPng: '下载 PNG',
    downloadSource: '下载 .puml',
    clear: '清空源码',
    sample: '载入示例',
    loading: '正在加载本地 PlantUML 引擎…',
    rendering: '正在渲染…',
    empty: '在左侧输入 PlantUML 代码，右侧会实时显示图表。',
    errorTitle: '渲染失败',
    ms: 'ms',
    copyFailed: '复制失败',
    importFailed: '导入失败',
    localNote: '由 @plantuml/core 在浏览器本地渲染，不会上传到服务器。',
    editorAria: 'PlantUML 源码编辑器',
    previewAria: 'PlantUML 渲染结果',
    fileLabel: 'PlantUML 文件',
  },
  en: {
    source: 'PlantUML source',
    preview: 'Live preview',
    lines: 'lines',
    svg: 'SVG',
    png: 'PNG',
    dark: 'Dark diagram',
    template: 'Sample template…',
    importFile: 'Import file',
    share: 'Share link',
    shareCopied: 'Link copied',
    copySvg: 'Copy SVG',
    svgCopied: 'SVG copied',
    downloadSvg: 'Download SVG',
    downloadPng: 'Download PNG',
    downloadSource: 'Download .puml',
    clear: 'Clear source',
    sample: 'Load sample',
    loading: 'Loading the local PlantUML engine…',
    rendering: 'Rendering…',
    empty: 'Write PlantUML on the left and the diagram appears here live.',
    errorTitle: 'Rendering failed',
    ms: 'ms',
    copyFailed: 'Copy failed',
    importFailed: 'Import failed',
    localNote: 'Rendered locally by @plantuml/core — nothing is uploaded.',
    editorAria: 'PlantUML source editor',
    previewAria: 'PlantUML rendered diagram',
    fileLabel: 'PlantUML file',
  },
  ja: {
    source: 'PlantUML ソース',
    preview: 'ライブプレビュー',
    lines: '行',
    svg: 'SVG',
    png: 'PNG',
    dark: 'ダーク図',
    template: 'サンプルテンプレート…',
    importFile: 'ファイルを読み込む',
    share: 'リンクを共有',
    shareCopied: 'リンクをコピーしました',
    copySvg: 'SVG をコピー',
    svgCopied: 'SVG をコピーしました',
    downloadSvg: 'SVG をダウンロード',
    downloadPng: 'PNG をダウンロード',
    downloadSource: '.puml をダウンロード',
    clear: 'ソースをクリア',
    sample: 'サンプルを読み込む',
    loading: 'ローカルの PlantUML エンジンを読み込み中…',
    rendering: '描画中…',
    empty: '左に PlantUML コードを入力すると、右に図がリアルタイムで表示されます。',
    errorTitle: '描画に失敗しました',
    ms: 'ms',
    copyFailed: 'コピーできませんでした',
    importFailed: '読み込みに失敗しました',
    localNote: '@plantuml/core によりブラウザ内でローカルに描画されます（アップロードなし）。',
    editorAria: 'PlantUML ソースエディター',
    previewAria: 'PlantUML 描画結果',
    fileLabel: 'PlantUML ファイル',
  },
  ko: {
    source: 'PlantUML 소스',
    preview: '실시간 미리보기',
    lines: '줄',
    svg: 'SVG',
    png: 'PNG',
    dark: '다크 다이어그램',
    template: '예제 템플릿…',
    importFile: '파일 가져오기',
    share: '링크 공유',
    shareCopied: '링크를 복사했습니다',
    copySvg: 'SVG 복사',
    svgCopied: 'SVG를 복사했습니다',
    downloadSvg: 'SVG 다운로드',
    downloadPng: 'PNG 다운로드',
    downloadSource: '.puml 다운로드',
    clear: '소스 지우기',
    sample: '예제 불러오기',
    loading: '로컬 PlantUML 엔진을 불러오는 중…',
    rendering: '렌더링 중…',
    empty: '왼쪽에 PlantUML 코드를 입력하면 오른쪽에 다이어그램이 실시간으로 표시됩니다.',
    errorTitle: '렌더링 실패',
    ms: 'ms',
    copyFailed: '복사 실패',
    importFailed: '가져오기 실패',
    localNote: '@plantuml/core가 브라우저에서 로컬로 렌더링하며 아무것도 업로드하지 않습니다.',
    editorAria: 'PlantUML 소스 편집기',
    previewAria: 'PlantUML 렌더링 결과',
    fileLabel: 'PlantUML 파일',
  },
  ru: {
    source: 'Исходник PlantUML',
    preview: 'Предпросмотр',
    lines: 'строк',
    svg: 'SVG',
    png: 'PNG',
    dark: 'Тёмная схема',
    template: 'Пример шаблона…',
    importFile: 'Импорт файла',
    share: 'Поделиться ссылкой',
    shareCopied: 'Ссылка скопирована',
    copySvg: 'Копировать SVG',
    svgCopied: 'SVG скопирован',
    downloadSvg: 'Скачать SVG',
    downloadPng: 'Скачать PNG',
    downloadSource: 'Скачать .puml',
    clear: 'Очистить исходник',
    sample: 'Загрузить пример',
    loading: 'Загрузка локального движка PlantUML…',
    rendering: 'Отрисовка…',
    empty: 'Введите код PlantUML слева — диаграмма появится справа в реальном времени.',
    errorTitle: 'Ошибка отрисовки',
    ms: 'мс',
    copyFailed: 'Не удалось скопировать',
    importFailed: 'Не удалось импортировать',
    localNote: 'Отрисовка выполняется локально в браузере через @plantuml/core — данные никуда не отправляются.',
    editorAria: 'Редактор исходника PlantUML',
    previewAria: 'Результат PlantUML',
    fileLabel: 'Файл PlantUML',
  },
} as const;

type Copy = (typeof COPY)['zh'];

function copyFor(locale: Locale): Copy {
  return (COPY as unknown as Record<string, Copy>)[locale] ?? COPY.en;
}

const SAMPLE = PLANTUML_TEMPLATES[0].code;

/** PlantUML editor: live local rendering (SVG/PNG), templates, import/export and share links. */
export default function PlantUmlPage({ locale }: { locale: Locale }) {
  const c = useMemo(() => copyFor(locale), [locale]);
  const [source, setSource] = useState(SAMPLE);
  const [dark, setDark] = useState(false);
  const [view, setView] = useState<View>('svg');
  const [svg, setSvg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [dims, setDims] = useState({ width: 0, height: 0 });
  const [pngUrl, setPngUrl] = useState('');
  const [pngBusy, setPngBusy] = useState(false);
  const [pngError, setPngError] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [flash, setFlash] = useState('');
  const [importError, setImportError] = useState('');

  const seqRef = useRef(0);
  const lastKeyRef = useRef('');
  const hashReadyRef = useRef(false);
  const pngUrlRef = useRef('');
  const fileRef = useRef<HTMLInputElement>(null);
  const flashTimerRef = useRef<number | null>(null);

  const showFlash = useCallback((text: string) => {
    setFlash(text);
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setFlash(''), 1600);
  }, []);

  // Follow the site theme once (user can still toggle the diagram theme afterwards).
  useEffect(() => {
    setDark(document.documentElement.dataset.theme === 'dark');
  }, []);

  // Restore a shared diagram from the URL fragment (#<PlantUML encoded source>).
  useEffect(() => {
    const fragment = window.location.hash.slice(1);
    if (fragment) {
      try {
        const decoded = decodePlantUml(fragment);
        if (decoded.trim()) setSource(decoded);
      } catch {
        /* not a PlantUML fragment — ignore */
      }
    }
    hashReadyRef.current = true;
  }, []);

  // Keep the shareable URL fragment in sync with the editor (debounced).
  useEffect(() => {
    if (!hashReadyRef.current) return;
    const timer = window.setTimeout(() => {
      try {
        const encoded = encodePlantUml(source);
        window.history.replaceState(window.history.state, '', '#' + encoded);
      } catch {
        /* ignore */
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [source]);

  // Live render with a short debounce; stale results are dropped by sequence number.
  useEffect(() => {
    const seq = ++seqRef.current;
    const key = (dark ? 'dark' : 'light') + '\n' + source;
    if (key === lastKeyRef.current) return;
    if (!source.trim()) {
      lastKeyRef.current = key;
      setSvg('');
      setError('');
      setBusy(false);
      setDims({ width: 0, height: 0 });
      return;
    }
    setBusy(true);
    const timer = window.setTimeout(async () => {
      const start = performance.now();
      try {
        const next = await renderPlantUml(source, { dark });
        if (seq !== seqRef.current) return;
        lastKeyRef.current = key;
        setSvg(next);
        setError('');
        setDims(svgDimensions(next));
        setElapsed(Math.round(performance.now() - start));
      } catch (e) {
        if (seq !== seqRef.current) return;
        lastKeyRef.current = key;
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (seq === seqRef.current) setBusy(false);
      }
    }, 450);
    return () => window.clearTimeout(timer);
  }, [source, dark]);

  // PNG preview is rasterised from the SVG on demand.
  useEffect(() => {
    if (view !== 'png' || !svg) return;
    let cancelled = false;
    setPngBusy(true);
    setPngError('');
    svgToPngBlob(svg, { dark })
      .then((blob) => {
        if (cancelled) return;
        const url = URL.createObjectURL(blob);
        if (pngUrlRef.current) URL.revokeObjectURL(pngUrlRef.current);
        pngUrlRef.current = url;
        setPngUrl(url);
        setPngBusy(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setPngError(e instanceof Error ? e.message : String(e));
        setPngBusy(false);
      });
    return () => { cancelled = true; };
  }, [view, svg, dark]);

  useEffect(() => () => {
    if (pngUrlRef.current) URL.revokeObjectURL(pngUrlRef.current);
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
  }, []);

  const lineCount = useMemo(() => (source ? source.split(/\r\n|\r|\n/).length : 0), [source]);

  const copySvg = useCallback(async () => {
    if (!svg) return;
    const ok = await copyText(svg);
    showFlash(ok ? c.svgCopied : c.copyFailed);
  }, [svg, c, showFlash]);

  const downloadSvg = useCallback(() => {
    if (!svg) return;
    downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), 'diagram.svg');
  }, [svg]);

  const downloadPng = useCallback(async () => {
    if (!svg) return;
    try {
      const blob = await svgToPngBlob(svg, { dark });
      downloadBlob(blob, 'diagram.png');
    } catch (e) {
      setPngError(e instanceof Error ? e.message : String(e));
      setView('png');
    }
  }, [svg, dark]);

  const downloadSource = useCallback(() => {
    downloadBlob(new Blob([source], { type: 'text/plain;charset=utf-8' }), 'diagram.puml');
  }, [source]);

  const share = useCallback(async () => {
    try {
      const encoded = encodePlantUml(source);
      const url = window.location.origin + window.location.pathname + '#' + encoded;
      window.history.replaceState(window.history.state, '', '#' + encoded);
      const ok = await copyText(url);
      showFlash(ok ? c.shareCopied : c.copyFailed);
    } catch {
      showFlash(c.copyFailed);
    }
  }, [source, c, showFlash]);

  const loadFile = useCallback(async (file: File | undefined) => {
    if (!file) return;
    setImportError('');
    try {
      setSource(await file.text());
    } catch {
      setImportError(c.importFailed);
    }
  }, [c]);

  const loadSample = useCallback(() => { setSource(SAMPLE); setTemplateId(''); setImportError(''); }, []);
  const clearSource = useCallback(() => { setSource(''); setTemplateId(''); setImportError(''); }, []);

  const pickTemplate = useCallback((id: string) => {
    const tpl = PLANTUML_TEMPLATES.find((item) => item.id === id);
    if (!tpl) return;
    setSource(tpl.code);
    setTemplateId('');
    setImportError('');
  }, []);

  const statusText = error
    ? c.errorTitle + ' · ' + error
    : busy
      ? (svg ? c.rendering : c.loading)
      : svg
        ? `${dims.width} × ${dims.height} · ${elapsed} ${c.ms} · ${lineCount} ${c.lines}`
        : c.empty;

  return (
    <>
      <WorkspaceActions>
        <button className="ws-act ws-act-copy" type="button" onClick={() => void copySvg()} disabled={!svg}>
          <Icon name="copy" size={14} />{c.copySvg}
        </button>
        <button className="ws-act ws-act-copy" type="button" onClick={downloadSvg} disabled={!svg}>
          <Icon name="download" size={14} />{c.svg}
        </button>
        <button className="ws-act ws-act-primary" type="button" onClick={() => void downloadPng()} disabled={!svg}>
          <Icon name="download" size={14} />{c.png}
        </button>
      </WorkspaceActions>
      <WorkspaceStatus>
        <i className="ws-status-dot" data-tone={error ? 'error' : svg ? 'ok' : undefined} aria-hidden />
        {statusText}
      </WorkspaceStatus>
      <div className="ws-main puml-workspace">
        <div className="puml-shell">
          <div className="puml-bar">
            <div className="puml-tabs" role="tablist" aria-label={c.preview}>
              {(['svg', 'png'] as View[]).map((key) => (
                <button key={key} type="button" role="tab" aria-selected={view === key} data-on={view === key} className="puml-tab" onClick={() => setView(key)}>
                  {key === 'svg' ? c.svg : c.png}
                </button>
              ))}
            </div>
            <label className="puml-check">
              <input type="checkbox" checked={dark} onChange={(event) => setDark(event.target.checked)} />
              <span>{c.dark}</span>
            </label>
            <select className="ws-select puml-select" value={templateId} aria-label={c.template} onChange={(event) => pickTemplate(event.target.value)}>
              <option value="">{c.template}</option>
              {PLANTUML_TEMPLATES.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>{plantumlTemplateName(tpl, locale)}</option>
              ))}
            </select>
            <div className="puml-bar-actions">
              <input
                ref={fileRef}
                type="file"
                accept=".puml,.plantuml,.iuml,.wsd,.txt,text/plain"
                className="sr-only"
                aria-label={c.fileLabel}
                onChange={(event) => { void loadFile(event.target.files?.[0]); event.target.value = ''; }}
              />
              <button className="puml-btn" type="button" onClick={() => fileRef.current?.click()}>
                <Icon name="folder" size={14} />{c.importFile}
              </button>
              <button className="puml-btn" type="button" onClick={() => void share()}>
                <Icon name="link" size={14} />{c.share}
              </button>
              <button className="puml-btn" type="button" onClick={downloadSvg} disabled={!svg}>
                <Icon name="download" size={14} />{c.svg}
              </button>
              <button className="puml-btn" type="button" onClick={() => void downloadPng()} disabled={!svg}>
                <Icon name="download" size={14} />{c.png}
              </button>
              <button className="puml-btn" type="button" onClick={downloadSource}>
                <Icon name="download" size={14} />.puml
              </button>
            </div>
          </div>

          {(flash || importError) && (
            <div className="puml-flash" role="status">{importError || flash}</div>
          )}

          <div className="puml-grid">
            <WsPanel
              title={c.source}
              meta={`${lineCount} ${c.lines}`}
              className="puml-panel"
              tools={(
                <>
                  <button className="ws-icon-btn" type="button" title={c.sample} aria-label={c.sample} onClick={loadSample}>
                    <Icon name="wand" size={15} />
                  </button>
                  <button className="ws-icon-btn" type="button" title={c.clear} aria-label={c.clear} onClick={clearSource} disabled={!source}>
                    <Icon name="trash" size={15} />
                  </button>
                </>
              )}
            >
              <CodeEditor
                value={source}
                onChange={setSource}
                language="plantuml"
                ariaLabel={c.editorAria}
                className="ws-code-editor puml-editor"
                wrap
              />
            </WsPanel>

            <WsPanel
              title={c.preview}
              meta={view.toUpperCase() + (busy ? ' · ' + c.rendering : '')}
              className="puml-panel"
              tools={(
                <>
                  <button className="ws-icon-btn" type="button" title={c.copySvg} aria-label={c.copySvg} onClick={() => void copySvg()} disabled={!svg}>
                    <Icon name="copy" size={15} />
                  </button>
                  <button className="ws-icon-btn" type="button" title={c.downloadSvg} aria-label={c.downloadSvg} onClick={downloadSvg} disabled={!svg}>
                    <Icon name="download" size={15} />
                  </button>
                </>
              )}
            >
              <div className="puml-preview" data-diagram-theme={dark ? 'dark' : 'light'} data-view={view} aria-label={c.previewAria} aria-busy={busy}>
                {error ? (
                  <div className="puml-error" role="alert">
                    <Icon name="cloudoff" size={20} />
                    <div>
                      <strong>{c.errorTitle}</strong>
                      <p>{error}</p>
                    </div>
                  </div>
                ) : svg ? (
                  view === 'svg' ? (
                    <div className="puml-svg" dangerouslySetInnerHTML={{ __html: svg }} />
                  ) : pngError ? (
                    <div className="puml-error" role="alert"><Icon name="cloudoff" size={20} /><div><strong>{c.errorTitle}</strong><p>{pngError}</p></div></div>
                  ) : pngUrl && !pngBusy ? (
                    <img className="puml-png" src={pngUrl} alt={c.preview} width={dims.width || undefined} height={dims.height || undefined} />
                  ) : (
                    <div className="puml-empty"><span className="ws-spinner" aria-hidden /><p>{c.rendering}</p></div>
                  )
                ) : (
                  <div className="puml-empty"><span className="ws-spinner" aria-hidden /><p>{busy ? c.loading : c.empty}</p></div>
                )}
              </div>
            </WsPanel>
          </div>
          <p className="puml-note">{c.localNote}</p>
        </div>
      </div>
    </>
  );
}
