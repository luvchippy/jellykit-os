'use client';

import { useEffect, useMemo, useState } from 'react';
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

interface LocalOut { name: string; blob: Blob }

/** Reorder Pages: drag page thumbnails into a new order, then rebuild the PDF with pdf-lib. */
export default function PdfReorderPage({ locale }: PageProps) {
  const tool = useTool('pdf-reorder', { auto: false });
  const c = wsCopy(locale);
  const file = tool.files[0];
  const [order, setOrder] = useState<number[]>([]);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [out, setOut] = useState<LocalOut | null>(null);
  const [busy, setBusy] = useState(false);
  const [applyError, setApplyError] = useState('');
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!file) { setOrder([]); setThumbs([]); setOut(null); setLoading(false); setLoadError(''); setApplyError(''); return; }
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    setOut(null);
    setApplyError('');
    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
        pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs';
        const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
        if (cancelled) return;
        const total = doc.numPages;
        const initial = Array.from({ length: total }, (_, i) => i + 1);
        setOrder(initial);
        const urls: string[] = new Array(total).fill('');
        const limit = Math.min(total, 80);
        for (let i = 1; i <= limit; i++) {
          if (cancelled) return;
          const page = await doc.getPage(i);
          const base = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: 150 / base.width });
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(viewport.width));
          canvas.height = Math.max(1, Math.round(viewport.height));
          const g = canvas.getContext('2d');
          if (g) {
            await page.render({ canvas, canvasContext: g, viewport }).promise;
            urls[i - 1] = canvas.toDataURL('image/jpeg', 0.7);
          }
        }
        if (!cancelled) setThumbs(urls);
      } catch (e) {
        if (!cancelled) setLoadError(e instanceof Error ? e.message : String(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [file]);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length || from === to) return;
    const next = [...order];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setOrder(next);
  };
  const restore = () => { setOrder(Array.from({ length: order.length }, (_, i) => i + 1)); };

  const apply = async () => {
    if (!file || !order.length) return;
    setBusy(true);
    setApplyError('');
    try {
      const { PDFDocument } = await import('pdf-lib');
      const srcDoc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
      const doc = await PDFDocument.create();
      const picked = await doc.copyPages(srcDoc, order.map((n) => n - 1));
      picked.forEach((p) => doc.addPage(p));
      const bytes = await doc.save();
      setOut({ name: file.name.replace(/\.pdf$/i, '') + '-reordered.pdf', blob: new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }) });
    } catch (e) {
      setOut(null);
      setApplyError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const preview = useMemo(() => (out ? new File([out.blob], out.name, { type: 'application/pdf' }) : null), [out]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-reorder')!, locale);
  const download = () => { if (out) downloadBlob(out.blob, out.name); };
  const error = loadError || applyError;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!out} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : out ? 'ok' : undefined}>
        {error ? error : busy || loading ? c.running : out ? `${order.length} ${uiText(locale, '页已重新排序', 'pages reordered')}` : order.length ? `${order.length} ${uiText(locale, '页 · 拖动卡片调整顺序', 'pages · drag cards to reorder')}` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!file ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!file ? 'ws-panel--upload' : ''}
            title={uiText(locale, '拖动页面排序', 'Drag pages to reorder')}
            meta={file ? `${order.length} ${uiText(locale, '页', 'pages')}` : undefined}
            tools={file ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.clear(); setOrder([]); setThumbs([]); setOut(null); }}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!file ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'application/pdf'}
                label={uiText(locale, '拖入 PDF 文件，或点击选择', 'Drop a PDF file, or click to choose')}
                hint={uiText(locale, '拖入后会显示每一页的缩略图', 'Page thumbnails appear after dropping a file')}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {file && order.length > 0 && (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <button className="ws-mini-btn" type="button" onClick={restore}>{uiText(locale, '恢复原始顺序', 'Restore original order')}</button>
                    <span className="hint">{uiText(locale, '拖动卡片，或用 ← → 移动；卡片左上角是新的位置', 'Drag a card or use ← →; the top-left badge is its new position')}</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(132px, 1fr))', gap: 10 }}>
                    {order.map((pageNo, i) => (
                      <div
                        key={`${pageNo}-${i}`}
                        draggable
                        onDragStart={() => setDragIndex(i)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => { if (dragIndex !== null) move(dragIndex, i); setDragIndex(null); }}
                        onDragEnd={() => setDragIndex(null)}
                        style={{ border: dragIndex === i ? '1.5px solid var(--accent)' : '1px solid var(--edge)', borderRadius: 10, overflow: 'hidden', background: 'var(--surface)', display: 'flex', flexDirection: 'column', cursor: 'grab' }}
                      >
                        <div style={{ position: 'relative', background: '#fff', height: 136, display: 'grid', placeItems: 'center' }}>
                          {thumbs[pageNo - 1] ? (
                            <img src={thumbs[pageNo - 1]} alt={`page ${pageNo}`} style={{ maxWidth: '100%', maxHeight: '100%' }} />
                          ) : (
                            <span className="hint">{loading ? '…' : uiText(locale, '无缩略图', 'No preview')}</span>
                          )}
                          <span style={{ position: 'absolute', top: 5, left: 5, fontSize: 10.5, fontWeight: 800, padding: '1px 6px', borderRadius: 999, background: 'var(--accent)', color: '#fff' }}>#{i + 1}</span>
                          <span style={{ position: 'absolute', top: 5, right: 5, fontSize: 10, fontWeight: 800, padding: '1px 6px', borderRadius: 999, background: 'rgba(0,0,0,.72)', color: '#fff' }}>{uiText(locale, '原第', 'p.')}{pageNo}</span>
                        </div>
                        <div style={{ padding: '5px 6px', display: 'flex', gap: 4, justifyContent: 'center' }}>
                          <button className="ws-mini-btn" type="button" title={uiText(locale, '左移', 'Move left')} disabled={i === 0} onClick={() => move(i, i - 1)}>←</button>
                          <button className="ws-mini-btn" type="button" title={uiText(locale, '右移', 'Move right')} disabled={i === order.length - 1} onClick={() => move(i, i + 1)}>→</button>
                        </div>
                      </div>
                    ))}
                  </div>
                  {order.length > 80 && <p className="ws-aside-hint">{uiText(locale, '仅显示前 80 页的缩略图，其余页面仍可参与排序。', 'Thumbnails cover the first 80 pages; the rest still participate in the order.')}</p>}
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
                    <span className="ws-success-icon"><Icon name="check" size={18} /></span>
                    <div><strong>{uiText(locale, '新顺序已生成', 'New order ready')}</strong><p>{order.join(', ')}</p></div>
                  </div>
                  <div className="ws-pdf-preview"><PdfPreview file={preview} /></div>
                  <div style={{ display: 'grid', gap: 4 }}>
                    <ResultRow label={uiText(locale, '新顺序', 'New order')} value={order.join(', ')} />
                    <ResultRow label={uiText(locale, '总页数', 'Total pages')} value={String(order.length)} />
                    <ResultRow label={uiText(locale, '输出大小', 'Output size')} value={formatBytes(out?.blob.size ?? 0)} />
                  </div>
                  <button className="btn btn-primary ws-btn-full" type="button" onClick={download}><Icon name="download" size={14} />{c.download}</button>
                </div>
              ) : (
                <WsEmpty icon="layers" title={busy ? c.running : c.emptyResultTitle} body={uiText(locale, '拖动左侧页面调整顺序，然后点击右侧的“应用新顺序”。', 'Drag the pages on the left, then press Apply new order in the rail.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!file || busy || loading || order.length === 0} onClick={() => void apply()}>
            <Icon name="check" size={14} />{busy ? c.running : uiText(locale, '应用新顺序', 'Apply new order')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={order.length === 0} onClick={restore}>
            <Icon name="back" size={14} />{uiText(locale, '恢复原始顺序', 'Restore original order')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!out} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={uiText(locale, '当前顺序', 'Current order')}>
          <p className="ws-aside-hint mono" style={{ wordBreak: 'break-all' }}>{order.length ? order.join(', ') : '—'}</p>
        </WsSection>
        <WsSection title={uiText(locale, '说明', 'How it works')}>
          <p className="ws-aside-hint">{uiText(locale, '拖动缩略图或使用 ← → 调整页面顺序；点击“应用新顺序”后按新顺序重建 PDF，原文件不会被覆盖。', 'Drag thumbnails or use ← → to change the page order; Apply rebuilds the PDF in the new order without touching the original.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}