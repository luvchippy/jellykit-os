'use client';

import { useEffect, useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** PDF Viewer: engine-rendered pages with zoom, page navigation, thumbnails and text search. */
export default function PdfViewerPage({ locale }: PageProps) {
  const tool = useTool('pdf-viewer');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const resultFiles = tool.result?.files;
  const [urls, setUrls] = useState<string[]>([]);
  const [picked, setPicked] = useState(0);
  const [zoom, setZoom] = useState(100);
  const [query, setQuery] = useState('');
  const [pageTexts, setPageTexts] = useState<string[]>([]);
  const [textLoading, setTextLoading] = useState(false);

  useEffect(() => { setPicked(0); }, [resultFiles]);
  useEffect(() => { setPicked(0); setZoom(100); setQuery(''); }, [file]);
  useEffect(() => {
    if (!resultFiles?.length) { setUrls([]); return; }
    const next = resultFiles.map((f) => URL.createObjectURL(f.blob));
    setUrls(next);
    return () => next.forEach((u) => URL.revokeObjectURL(u));
  }, [resultFiles]);

  useEffect(() => {
    if (!file) { setPageTexts([]); setTextLoading(false); return; }
    let alive = true;
    setTextLoading(true);
    setPageTexts([]);
    (async () => {
      const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
      pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs';
      const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
      const texts: string[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        texts.push(content.items.map((it) => ('str' in it ? it.str : '')).join(' '));
        if (!alive) return;
      }
      if (alive) { setPageTexts(texts); setTextLoading(false); }
    })().catch(() => { if (alive) { setPageTexts([]); setTextLoading(false); } });
    return () => { alive = false; };
  }, [file]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const found: { page: number; count: number }[] = [];
    pageTexts.forEach((text, i) => {
      const haystack = text.toLowerCase();
      let count = 0;
      let from = 0;
      while (true) {
        const at = haystack.indexOf(q, from);
        if (at < 0) break;
        count++;
        from = at + q.length;
      }
      if (count) found.push({ page: i + 1, count });
    });
    return found;
  }, [pageTexts, query]);

  useEffect(() => {
    if (matches.length) setPicked(matches[0].page - 1);
  }, [matches]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-viewer')!, locale);
  const total = resultFiles?.length ?? 0;
  const current = resultFiles?.[picked];
  const hitCount = matches.reduce((sum, m) => sum + m.count, 0);
  const stepZoom = (delta: number) => setZoom((z) => Math.max(25, Math.min(400, z + delta)));
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : total ? 'ok' : undefined}>
        {tool.error ? tool.error : total ? `${picked + 1} / ${total} · ${zoom}%${query.trim() ? ` · ${hitCount || 0} ${uiText(locale, '处匹配', 'matches')}` : ''}` : c.dropHint}
      </ToolStatus>
      {!file ? (
        <div className="ws-main">
          <div className="ws-panes ws-panes--single">
            <WsPanel className="ws-panel--upload" title={uiText(locale, 'PDF 文件', 'PDF file')}>
              <div className="ws-drop-body ws-drop-body--hero">
                <DropZone
                  accept={tool.spec.accept ?? 'application/pdf'}
                  label={uiText(locale, '拖入 PDF 文件，或点击选择', 'Drop PDF files, or click to choose')}
                  hint={c.dropHint}
                  onFiles={(pickedFiles) => { if (pickedFiles[0]) tool.setFiles([pickedFiles[0]]); }}
                />
              </div>
            </WsPanel>
          </div>
        </div>
      ) : (
        <div className="ws-main">
          <div className="ws-panes">
            <WsPanel
              title={title}
              meta={total ? `${picked + 1} / ${total}` : tool.busy ? c.running : undefined}
              tools={file ? (
                <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                  <Icon name="trash" size={15} />
                </button>
              ) : undefined}
            >
              {urls[picked] ? (
                <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
                  <div className="tk-toolbar" style={{ padding: '8px 12px', borderBottom: '1px solid var(--edge)', flex: 'none' }}>
                    <button className="ws-mini-btn" type="button" disabled={picked <= 0} onClick={() => setPicked((p) => Math.max(0, p - 1))} aria-label={uiText(locale, '上一页', 'Previous page')}>←</button>
                    <button className="ws-mini-btn" type="button" disabled={picked >= total - 1} onClick={() => setPicked((p) => Math.min(total - 1, p + 1))} aria-label={uiText(locale, '下一页', 'Next page')}>→</button>
                    <span className="label">{picked + 1} / {total}</span>
                    <span className="hint tk-toolbar-end">{current ? formatBytes(current.blob.size) : ''}</span>
                  </div>
                  <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: 12, background: 'var(--field)' }}>
                    <div style={{ width: `${zoom}%`, margin: '0 auto' }}>
                      <img src={urls[picked]} alt={`${uiText(locale, '第', 'Page')} ${picked + 1}`} style={{ display: 'block', width: '100%', height: 'auto', background: '#fff', boxShadow: 'var(--sh)', borderRadius: 4 }} />
                    </div>
                  </div>
                </div>
              ) : (
                <WsEmpty icon="file-text" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
            <WsPanel
              title={uiText(locale, '搜索与页面', 'Search & pages')}
              meta={query.trim() && !textLoading ? `${hitCount} ${uiText(locale, '处匹配', 'matches')}` : undefined}
            >
              <div className="ws-drop-body">
                <input
                  className="ws-input"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={uiText(locale, '搜索文字层…', 'Search the text layer…')}
                  aria-label={uiText(locale, '搜索文字', 'Search text')}
                />
                {query.trim() ? (
                  textLoading ? (
                    <p className="ws-aside-hint">{c.running}</p>
                  ) : matches.length ? (
                    <div className="ws-filelist">
                      {matches.map((m) => (
                        <div className="ws-file-row" key={m.page} style={picked === m.page - 1 ? { borderColor: 'var(--accent)' } : undefined}>
                          <span className="ws-file-name"><b className="ws-file-index">{m.page}</b>{uiText(locale, '第', 'Page')} {m.page} {specText(locale, 'Pages')}</span>
                          <span className="ws-file-actions">
                            <span className="hint">{m.count} {uiText(locale, '处', 'hits')}</span>
                            <button className="ws-mini-btn" type="button" onClick={() => setPicked(m.page - 1)}>{uiText(locale, '跳转', 'Go')}</button>
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="ws-aside-hint">{uiText(locale, '没有找到匹配的文字。', 'No matching text found.')}</p>
                  )
                ) : (
                  <>
                    <p className="ws-aside-hint">{uiText(locale, '输入关键词搜索文字层；点击结果可跳到对应页面。', 'Type a keyword to search the text layer; click a result to jump to that page.')}</p>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(70px, 1fr))', gap: 8 }}>
                      {urls.map((u, i) => (
                        <button key={u} type="button" onClick={() => setPicked(i)} aria-label={`${uiText(locale, '第', 'Page')} ${i + 1}`} style={{ padding: 2, borderRadius: 6, border: i === picked ? '2px solid var(--accent)' : '1px solid var(--edge)', background: '#fff', cursor: 'pointer' }}>
                          <img src={u} alt="" style={{ display: 'block', width: '100%', aspectRatio: '3 / 4', objectFit: 'contain' }} />
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </WsPanel>
          </div>
        </div>
      )}
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '缩放', 'Zoom')}>
          <div className="ws-fields">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button className="ws-mini-btn" type="button" onClick={() => stepZoom(-25)} aria-label={uiText(locale, '缩小', 'Zoom out')}>−</button>
              <input className="ws-range" type="range" min={25} max={400} step={25} value={zoom} aria-label={uiText(locale, '缩放', 'Zoom')} onChange={(e) => setZoom(Number(e.target.value))} />
              <button className="ws-mini-btn" type="button" onClick={() => stepZoom(25)} aria-label={uiText(locale, '放大', 'Zoom in')}>+</button>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[50, 100, 150, 200].map((value) => (
                <button key={value} type="button" className="ws-mini-btn" style={zoom === value ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : undefined} onClick={() => setZoom(value)}>{value}%</button>
              ))}
            </div>
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!current} onClick={() => { if (current) downloadBlob(current.blob, current.name); }}>
            <Icon name="download" size={14} />{uiText(locale, '下载当前页', 'Download current page')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!total} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.downloadAll}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '页面由内置引擎在本地渲染为图片，搜索则直接读取 PDF 文字层，全部离线完成。', 'Pages are rendered to images by the local engine, while search reads the PDF text layer directly — all offline.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
