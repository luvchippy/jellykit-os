'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** PDF Presentation Mode: full-viewport slide overlay rendered with pdf.js, keyboard + fullscreen controls. */
export default function PdfPresentationPage({ locale }: PageProps) {
  const tool = useTool('pdf-presentation');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const outFile = tool.result?.files?.[0];
  const outPreview = useMemo(() => (outFile ? new File([outFile.blob], outFile.name, { type: 'application/pdf' }) : null), [outFile]);
  const [presenting, setPresenting] = useState(false);
  const [pageNo, setPageNo] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [presError, setPresError] = useState('');
  const [fullscreen, setFullscreen] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pdfRef = useRef<{ getPage: (n: number) => Promise<{ getViewport: (o: { scale: number }) => { width: number; height: number }; render: (o: { canvas: HTMLCanvasElement; canvasContext: CanvasRenderingContext2D; viewport: unknown }) => { promise: Promise<void> } }>; numPages: number } | null>(null);

  useEffect(() => { setPresenting(false); pdfRef.current = null; setNumPages(0); setPageNo(1); setPresError(''); }, [file]);
  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  useEffect(() => {
    if (!presenting) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ' || e.key === 'PageDown' || e.key === 'Enter') {
        e.preventDefault();
        setPageNo((p) => Math.min(Math.max(1, numPages), p + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'Backspace') {
        e.preventDefault();
        setPageNo((p) => Math.max(1, p - 1));
      } else if (e.key === 'Home') {
        e.preventDefault(); setPageNo(1);
      } else if (e.key === 'End') {
        e.preventDefault(); setPageNo(Math.max(1, numPages));
      } else if (e.key === 'Escape') {
        setPresenting(false);
      } else if (e.key === 'f' || e.key === 'F') {
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
        else void overlayRef.current?.requestFullscreen?.().catch(() => {});
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [presenting, numPages]);

  useEffect(() => {
    if (!presenting) return;
    let cancelled = false;
    (async () => {
      const doc = pdfRef.current;
      if (!doc) return;
      try {
        const page = await doc.getPage(pageNo);
        const base = page.getViewport({ scale: 1 });
        const scale = Math.min((window.innerWidth * 0.94) / base.width, ((window.innerHeight - 110) * 0.94) / base.height);
        const viewport = page.getViewport({ scale: Math.max(0.1, scale) });
        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        const g = canvas.getContext('2d');
        if (!g) return;
        await page.render({ canvas, canvasContext: g, viewport }).promise;
      } catch (e) {
        if (!cancelled) setPresError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => { cancelled = true; };
  }, [presenting, pageNo]);

  const start = async () => {
    if (!file) return;
    setLoading(true);
    setPresError('');
    try {
      const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
      pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs';
      const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
      pdfRef.current = doc as unknown as typeof pdfRef.current;
      setNumPages(doc.numPages);
      setPageNo(1);
      setPresenting(true);
    } catch (e) {
      setPresError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };
  const stop = () => {
    setPresenting(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  };

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-presentation')!, locale);
  const error = tool.error || presError;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={error ? 'error' : presenting ? 'ok' : outFile ? 'ok' : undefined}>
        {error ? error : presenting ? `${uiText(locale, '演示中', 'Presenting')} · ${pageNo} / ${numPages}` : loading ? c.running : outFile ? `${outFile.name} · ${formatBytes(outFile.blob.size)}` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!file ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!file ? 'ws-panel--upload' : ''}
            title={uiText(locale, 'PDF 文件', 'PDF file')}
            meta={file ? formatBytes(file.size) : undefined}
            tools={file ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!file ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'application/pdf'}
                label={uiText(locale, '拖入 PDF 文件，或点击选择', 'Drop a PDF file, or click to choose')}
                hint={uiText(locale, '全屏幻灯片演示，支持键盘翻页', 'Full-screen slides with keyboard navigation')}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {file && (
                <>
                  <div className="ws-pdf-preview"><PdfPreview file={file} /></div>
                  <button className="btn btn-primary ws-btn-full" type="button" disabled={loading} onClick={() => void start()}>
                    <Icon name="play" size={14} />{loading ? c.running : uiText(locale, '开始演示', 'Start presentation')}
                  </button>
                </>
              )}
            </div>
          </WsPanel>
          {file && (
            <WsPanel
              title={title}
              meta={outFile ? formatBytes(outFile.blob.size) : tool.busy ? c.running : undefined}
              tools={outFile ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={tool.downloadResult}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outPreview ? (
                <div className="ws-drop-body">
                  <p className="ws-aside-hint">{uiText(locale, '16:9 适配版 PDF（960×540 pt），与演示模式一起导出。', '16:9 adapted PDF (960×540 pt), exported alongside presentation mode.')}</p>
                  <div className="ws-pdf-preview"><PdfPreview file={outPreview} /></div>
                  <button className="btn btn-primary ws-btn-full" type="button" onClick={tool.downloadResult}><Icon name="download" size={14} />{c.download}</button>
                </div>
              ) : (
                <WsEmpty icon="play" title={tool.busy ? c.running : uiText(locale, '准备演示', 'Ready to present')} body={uiText(locale, '点击左侧“开始演示”进入全屏幻灯片；← → / 空格翻页，F 切换全屏，Esc 退出。', 'Press Start presentation on the left for slides; ← → / Space to flip, F for fullscreen, Esc to exit.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!file || loading} onClick={() => void start()}>
            <Icon name="play" size={14} />{loading ? c.running : uiText(locale, '开始演示', 'Start presentation')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!presenting} onClick={stop}>
            <Icon name="close" size={14} />{uiText(locale, '结束演示', 'Exit presentation')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={uiText(locale, '键盘操作', 'Keyboard')}>
          <p className="ws-aside-hint">{uiText(locale, '→ / ↓ / 空格 / PageDown：下一页；← / ↑ / PageUp：上一页；Home / End：首尾页；F：切换全屏；Esc：退出演示。', '→ / ↓ / Space / PageDown: next; ← / ↑ / PageUp: previous; Home / End: first / last; F: fullscreen; Esc: exit.')}</p>
        </WsSection>
      </WsAside>
      <div
        ref={overlayRef}
        style={{ position: 'fixed', inset: 0, zIndex: 9999, background: '#0b0d12', display: presenting ? 'flex' : 'none', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}
      >
        <div style={{ position: 'absolute', top: 14, left: 18, right: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#e5e7eb', fontSize: 13 }}>
          <span>{pageNo} / {numPages}</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid rgba(255,255,255,.25)', background: 'rgba(255,255,255,.08)', color: '#fff', cursor: 'pointer' }}
              onClick={() => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); else void overlayRef.current?.requestFullscreen?.().catch(() => {}); }}
            >
              {fullscreen ? uiText(locale, '退出全屏', 'Exit fullscreen') : uiText(locale, '全屏', 'Fullscreen')}
            </button>
            <button
              type="button"
              style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid rgba(255,255,255,.25)', background: 'rgba(255,255,255,.08)', color: '#fff', cursor: 'pointer' }}
              onClick={stop}
            >
              {uiText(locale, '关闭', 'Close')}
            </button>
          </div>
        </div>
        <canvas ref={canvasRef} style={{ maxWidth: '94vw', maxHeight: 'calc(100vh - 110px)', background: '#fff', boxShadow: '0 18px 60px rgba(0,0,0,.55)', borderRadius: 4 }} />
        <div style={{ position: 'absolute', bottom: 16, display: 'flex', gap: 10 }}>
          <button type="button" disabled={pageNo <= 1} onClick={() => setPageNo((p) => Math.max(1, p - 1))} style={{ padding: '8px 18px', borderRadius: 999, border: '1px solid rgba(255,255,255,.25)', background: 'rgba(255,255,255,.08)', color: '#fff', opacity: pageNo <= 1 ? 0.35 : 1, cursor: 'pointer' }}>{uiText(locale, '上一页', 'Previous')}</button>
          <button type="button" disabled={pageNo >= numPages} onClick={() => setPageNo((p) => Math.min(numPages, p + 1))} style={{ padding: '8px 18px', borderRadius: 999, border: '1px solid rgba(255,255,255,.25)', background: 'rgba(255,255,255,.08)', color: '#fff', opacity: pageNo >= numPages ? 0.35 : 1, cursor: 'pointer' }}>{uiText(locale, '下一页', 'Next')}</button>
        </div>
      </div>
    </>
  );
}