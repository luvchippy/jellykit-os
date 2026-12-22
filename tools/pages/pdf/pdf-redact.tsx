'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface Rect { x: number; y: number; w: number; h: number }
interface LocalOut { name: string; blob: Blob }

/** Redact PDF (secure): draw black boxes on rendered pages, then rasterize + flatten so the text underneath is gone. */
export default function PdfRedactPage({ locale }: PageProps) {
  const tool = useTool('pdf-redact', { auto: false });
  const c = wsCopy(locale);
  const file = tool.files[0];
  const [pageNo, setPageNo] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [rects, setRects] = useState<Record<number, Rect[]>>({});
  const [draft, setDraft] = useState<Rect | null>(null);
  const [dims, setDims] = useState({ w: 0, h: 0 });
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [out, setOut] = useState<LocalOut | null>(null);
  const [busy, setBusy] = useState(false);
  const [applyError, setApplyError] = useState('');
  const baseRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const pdfRef = useRef<any>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setRects({}); setDraft(null); setOut(null); setPageNo(1); setNumPages(0); setDims({ w: 0, h: 0 }); setLoadError(''); setApplyError('');
    if (!file) { pdfRef.current = null; setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
        pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs';
        const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
        if (cancelled) return;
        pdfRef.current = doc;
        setNumPages(doc.numPages);
      } catch (e) {
        if (!cancelled) setLoadError(e instanceof Error ? e.message : String(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [file]);

  useEffect(() => {
    if (!file || !pdfRef.current || pageNo < 1) return;
    let cancelled = false;
    (async () => {
      try {
        const page = await pdfRef.current.getPage(pageNo);
        const base = page.getViewport({ scale: 1 });
        const scale = Math.min(1.5, 760 / base.width);
        const viewport = page.getViewport({ scale });
        const canvas = baseRef.current;
        if (!canvas || cancelled) return;
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        const g = canvas.getContext('2d');
        if (!g) return;
        await page.render({ canvas, canvasContext: g, viewport }).promise;
        if (!cancelled) setDims({ w: canvas.width, h: canvas.height });
      } catch (e) {
        if (!cancelled) setLoadError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => { cancelled = true; };
  }, [file, pageNo, numPages]);

  const redrawOverlay = useCallback(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const g = overlay.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, overlay.width, overlay.height);
    const list = [...(rects[pageNo] ?? []), ...(draft ? [draft] : [])];
    for (const r of list) {
      const x = r.x * overlay.width;
      const y = r.y * overlay.height;
      const w = r.w * overlay.width;
      const h = r.h * overlay.height;
      g.fillStyle = 'rgba(0,0,0,0.82)';
      g.fillRect(x, y, w, h);
      g.strokeStyle = '#ef4444';
      g.lineWidth = 2;
      g.strokeRect(x, y, w, h);
    }
  }, [rects, pageNo, draft]);

  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    if (dims.w > 0 && dims.h > 0) {
      if (overlay.width !== dims.w) overlay.width = dims.w;
      if (overlay.height !== dims.h) overlay.height = dims.h;
    }
    redrawOverlay();
  }, [dims, redrawOverlay]);

  const normPoint = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const overlay = overlayRef.current;
    if (!overlay) return { x: 0, y: 0 };
    const box = overlay.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - box.left) / Math.max(1, box.width))),
      y: Math.max(0, Math.min(1, (e.clientY - box.top) / Math.max(1, box.height))),
    };
  };
  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = normPoint(e);
    dragRef.current = p;
    setDraft({ x: p.x, y: p.y, w: 0, h: 0 });
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const start = dragRef.current;
    if (!start) return;
    const p = normPoint(e);
    setDraft({ x: Math.min(start.x, p.x), y: Math.min(start.y, p.y), w: Math.abs(p.x - start.x), h: Math.abs(p.y - start.y) });
  };
  const commitDraft = () => {
    const d = draft;
    dragRef.current = null;
    if (d && d.w > 0.005 && d.h > 0.005) {
      setRects((prev) => ({ ...prev, [pageNo]: [...(prev[pageNo] ?? []), d] }));
    }
    setDraft(null);
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    commitDraft();
  };

  const undoMark = () => {
    setRects((prev) => { const list = prev[pageNo] ?? []; return list.length ? { ...prev, [pageNo]: list.slice(0, -1) } : prev; });
    setOut(null);
  };
  const clearPage = () => { setRects((prev) => ({ ...prev, [pageNo]: [] })); setOut(null); };
  const clearAll = () => { setRects({}); setOut(null); };

  const totalMarks = Object.values(rects).reduce((sum, list) => sum + list.length, 0);
  const apply = async () => {
    if (!file || !pdfRef.current) return;
    setBusy(true);
    setApplyError('');
    try {
      const { PDFDocument } = await import('pdf-lib');
      const source = pdfRef.current;
      const doc = await PDFDocument.create();
      const scale = 2;
      for (let i = 1; i <= source.numPages; i++) {
        const page = await source.getPage(i);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        const g = canvas.getContext('2d');
        if (!g) throw new Error('Canvas 2D unavailable');
        await page.render({ canvas, canvasContext: g, viewport }).promise;
        g.fillStyle = '#000000';
        for (const r of rects[i] ?? []) {
          g.fillRect(r.x * canvas.width, r.y * canvas.height, r.w * canvas.width, r.h * canvas.height);
        }
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.93));
        if (!blob) throw new Error('Canvas export failed');
        const img = await doc.embedJpg(new Uint8Array(await blob.arrayBuffer()));
        const wPt = viewport.width / scale;
        const hPt = viewport.height / scale;
        const sheet = doc.addPage([wPt, hPt]);
        sheet.drawImage(img, { x: 0, y: 0, width: wPt, height: hPt });
      }
      const bytes = await doc.save();
      setOut({ name: file.name.replace(/\.pdf$/i, '') + '-redacted.pdf', blob: new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }) });
    } catch (e) {
      setOut(null);
      setApplyError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const preview = useMemo(() => (out ? new File([out.blob], out.name, { type: 'application/pdf' }) : null), [out]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-redact')!, locale);
  const download = () => { if (out) downloadBlob(out.blob, out.name); };
  const error = loadError || applyError;
  const pageMarks = rects[pageNo]?.length ?? 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!out} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : out ? 'ok' : undefined}>
        {error ? error : busy || loading ? c.running : out ? `${uiText(locale, '已涂黑', 'Redacted')} ${totalMarks} ${uiText(locale, '处 · 已栅格化扁平化', 'marks · rasterized & flattened')} · ${formatBytes(out.blob.size)}` : numPages ? `${numPages} ${uiText(locale, '页', 'pages')} · ${totalMarks} ${uiText(locale, '处涂黑', 'marks')}` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!file ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!file ? 'ws-panel--upload' : ''}
            title={uiText(locale, '手绘涂黑', 'Draw redactions')}
            meta={file ? `${pageNo} / ${numPages || '…'}` : undefined}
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
                hint={uiText(locale, '在页面上拖出矩形即可涂黑，确认后栅格化写入', 'Drag on the page to mark areas; bake removes the text underneath')}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {file && (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <button className="ws-mini-btn" type="button" disabled={pageNo <= 1} onClick={() => { setPageNo((p) => Math.max(1, p - 1)); setDraft(null); }}>←</button>
                    <span className="hint">{pageNo} / {numPages || '…'}</span>
                    <button className="ws-mini-btn" type="button" disabled={pageNo >= numPages} onClick={() => { setPageNo((p) => Math.min(numPages, p + 1)); setDraft(null); }}>→</button>
                    <button className="ws-mini-btn" type="button" disabled={pageMarks === 0} onClick={undoMark}>{uiText(locale, '撤销本页', 'Undo mark')}</button>
                    <button className="ws-mini-btn" type="button" disabled={pageMarks === 0} onClick={clearPage}>{uiText(locale, '清空本页', 'Clear page')}</button>
                    <span className="hint">{uiText(locale, '本页', 'this page')}: {pageMarks}</span>
                  </div>
                  <div style={{ position: 'relative', width: '100%', maxWidth: dims.w || undefined, margin: '0 auto', lineHeight: 0, border: '1px solid var(--edge)', borderRadius: 6, overflow: 'hidden', background: '#fff' }}>
                    <canvas ref={baseRef} style={{ display: 'block', width: '100%', height: 'auto', background: '#fff' }} />
                    <canvas
                      ref={overlayRef}
                      onPointerDown={onPointerDown}
                      onPointerMove={onPointerMove}
                      onPointerUp={onPointerUp}
                      onPointerCancel={() => { dragRef.current = null; setDraft(null); }}
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', cursor: 'crosshair', touchAction: 'none' }}
                    />
                  </div>
                  <p className="ws-aside-hint">{uiText(locale, '在页面上按住拖动即可画出黑色遮盖框，可以画多个；红框仅用于预览。', 'Press and drag on the page to draw black boxes (as many as you like); the red outline is preview only.')}</p>
                </>
              )}
            </div>
          </WsPanel>
          {file && (
            <WsPanel
              title={title}
              meta={out ? formatBytes(out.blob.size) : busy ? c.running : undefined}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={download}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {preview ? (
                <div className="ws-drop-body">
                  <div className="ws-success-card">
                    <span className="ws-success-icon"><Icon name="shield" size={18} /></span>
                    <div><strong>{uiText(locale, '安全涂黑已完成', 'Secure redaction complete')}</strong><p>{uiText(locale, '所有页面已栅格化并扁平化，底层文字已删除', 'All pages rasterized & flattened; underlying text removed')}</p></div>
                  </div>
                  <div className="ws-pdf-preview"><PdfPreview file={preview} /></div>
                  <div style={{ display: 'grid', gap: 4 }}>
                    <ResultRow label={uiText(locale, '涂黑处数', 'Marks')} value={String(totalMarks)} />
                    <ResultRow label={uiText(locale, '页数', 'Pages')} value={String(numPages)} />
                    <ResultRow label={uiText(locale, '输出大小', 'Output size')} value={formatBytes(out?.blob.size ?? 0)} />
                  </div>
                  <button className="btn btn-primary ws-btn-full" type="button" onClick={download}><Icon name="download" size={14} />{c.download}</button>
                </div>
              ) : (
                <WsEmpty icon="shield" title={busy ? c.running : uiText(locale, '等待涂黑', 'Waiting for marks')} body={uiText(locale, '在左侧页面拖出遮盖框，然后点击右侧“生成安全 PDF”。输出会把每一页渲染成图片并烧录黑框，文本不可再被搜索或复制。', 'Draw boxes on the left page, then press Bake redacted PDF. Every page is rasterized with the black boxes burned in, so text can no longer be searched or copied.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '统计', 'Summary')}>
          <ResultRow label={uiText(locale, '总页数', 'Total pages')} value={String(numPages)} />
          <ResultRow label={uiText(locale, '本页涂黑', 'Marks on page')} value={String(pageMarks)} />
          <ResultRow label={uiText(locale, '全部涂黑', 'Total marks')} value={String(totalMarks)} />
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!file || busy || loading || !numPages} onClick={() => void apply()}>
            <Icon name="shield" size={14} />{busy ? c.running : uiText(locale, '生成安全 PDF', 'Bake redacted PDF')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={totalMarks === 0} onClick={undoMark}>
            <Icon name="back" size={14} />{uiText(locale, '撤销本页最后一处', 'Undo last mark')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={totalMarks === 0} onClick={clearAll}>
            <Icon name="trash" size={14} />{uiText(locale, '清空全部涂黑', 'Clear all marks')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!out} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={uiText(locale, '安全说明', 'Security note')}>
          <p className="ws-aside-hint">{uiText(locale, '涂黑是真正删除：输出 PDF 的每一页都会重新栅格化为图片，黑框直接烧录在像素里，原来的可选文本、链接与隐藏内容都不会保留。代价是输出文件不再支持文字选择与搜索。', 'Redaction is permanent: each output page is re-rasterized and the boxes are burned into pixels, so selectable text, links and hidden content are dropped. The trade-off is that the output is no longer searchable or selectable.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}