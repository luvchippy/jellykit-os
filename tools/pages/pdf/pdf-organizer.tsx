'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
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

interface OrgPage { uid: number; src: number; rot: number; kept: boolean }
interface LocalOut { name: string; blob: Blob }

/** Page Organizer: visual page grid with drag reorder, skip/keep, duplicate and per-page rotation. */
export default function PdfOrganizerPage({ locale }: PageProps) {
  const tool = useTool('pdf-organizer', { auto: false });
  const c = wsCopy(locale);
  const file = tool.files[0];
  const [pages, setPages] = useState<OrgPage[]>([]);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [out, setOut] = useState<LocalOut | null>(null);
  const [busy, setBusy] = useState(false);
  const [applyError, setApplyError] = useState('');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const uidRef = useRef(1);

  useEffect(() => {
    if (!file) { setPages([]); setThumbs([]); setOut(null); setLoading(false); setLoadError(''); setApplyError(''); return; }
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
        uidRef.current = total + 1;
        setPages(Array.from({ length: total }, (_, i) => ({ uid: i + 1, src: i, rot: 0, kept: true })));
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
    if (to < 0 || to >= pages.length || from === to) return;
    setPages((prev) => { const next = [...prev]; const [moved] = next.splice(from, 1); next.splice(to, 0, moved); return next; });
  };
  const patch = (index: number, change: Partial<OrgPage>) => {
    setPages((prev) => prev.map((p, i) => (i === index ? { ...p, ...change } : p)));
  };
  const duplicate = (index: number) => {
    setPages((prev) => {
      const next = [...prev];
      const copy = { ...prev[index], uid: uidRef.current++ };
      next.splice(index + 1, 0, copy);
      return next;
    });
  };
  const rotate = (index: number) => {
    setPages((prev) => prev.map((p, i) => (i === index ? { ...p, rot: (p.rot + 90) % 360 } : p)));
  };

  const apply = async () => {
    if (!file) return;
    const selected = pages.filter((p) => p.kept);
    if (!selected.length) { setApplyError(uiText(locale, '至少保留一页', 'Keep at least one page')); return; }
    setBusy(true);
    setApplyError('');
    try {
      const { PDFDocument, degrees } = await import('pdf-lib');
      const srcDoc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
      const doc = await PDFDocument.create();
      for (const item of selected) {
        const [copied] = await doc.copyPages(srcDoc, [item.src]);
        copied.setRotation(degrees((copied.getRotation().angle + item.rot) % 360));
        doc.addPage(copied);
      }
      const bytes = await doc.save();
      setOut({ name: file.name.replace(/\.pdf$/i, '') + '-organized.pdf', blob: new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }) });
    } catch (e) {
      setOut(null);
      setApplyError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const preview = useMemo(() => (out ? new File([out.blob], out.name, { type: 'application/pdf' }) : null), [out]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-organizer')!, locale);
  const kept = pages.filter((p) => p.kept).length;
  const rotated = pages.filter((p) => p.rot !== 0).length;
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
        {error ? error : busy || loading ? c.running : pages.length ? `${pages.length} ${uiText(locale, '页', 'pages')} · ${kept} ${uiText(locale, '保留', 'kept')} · ${rotated} ${uiText(locale, '旋转', 'rotated')}` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!file ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!file ? 'ws-panel--upload' : ''}
            title={uiText(locale, '页面整理器', 'Page organizer')}
            meta={file ? `${pages.length} ${uiText(locale, '页', 'pages')}` : undefined}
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
                hint={uiText(locale, '任意文档都可以用可视化网格整理', 'Any document becomes a visual page grid')}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {file && pages.length > 0 && (
                <>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                    <button className="ws-mini-btn" type="button" onClick={() => setPages((prev) => prev.map((p) => ({ ...p, kept: true })))}>{uiText(locale, '全部保留', 'Keep all')}</button>
                    <button className="ws-mini-btn" type="button" onClick={() => setPages((prev) => prev.map((p) => ({ ...p, kept: false })))}>{uiText(locale, '全部跳过', 'Skip all')}</button>
                    <span className="hint">{uiText(locale, '拖动卡片调整顺序 · 点击“跳过”移除 · 可旋转或复制', 'Drag cards to reorder · Skip removes · Rotate or duplicate')}</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(138px, 1fr))', gap: 10 }}>
                    {pages.map((p, i) => (
                      <div
                        key={p.uid}
                        draggable
                        onDragStart={() => setDragIndex(i)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => { if (dragIndex !== null) move(dragIndex, i); setDragIndex(null); }}
                        onDragEnd={() => setDragIndex(null)}
                        style={{ border: dragIndex === i ? '1.5px solid var(--accent)' : '1px solid var(--edge)', borderRadius: 10, overflow: 'hidden', background: 'var(--surface)', opacity: p.kept ? 1 : 0.45, display: 'flex', flexDirection: 'column', cursor: 'grab' }}
                      >
                        <div style={{ position: 'relative', background: '#fff', height: 140, display: 'grid', placeItems: 'center' }}>
                          {thumbs[p.src] ? (
                            <img src={thumbs[p.src]} alt={`page ${p.src + 1}`} style={{ maxWidth: '100%', maxHeight: '100%', transform: `rotate(${p.rot}deg)`, transition: 'transform .15s' }} />
                          ) : (
                            <span className="hint">{loading ? '…' : uiText(locale, '无缩略图', 'No preview')}</span>
                          )}
                          <span style={{ position: 'absolute', top: 5, left: 5, fontSize: 10.5, fontWeight: 800, padding: '1px 6px', borderRadius: 999, background: 'rgba(0,0,0,.72)', color: '#fff' }}>
                            {p.src + 1}
                          </span>
                          {!p.kept && <span style={{ position: 'absolute', top: 5, right: 5, fontSize: 10, fontWeight: 800, padding: '1px 6px', borderRadius: 999, background: '#b45309', color: '#fff' }}>{uiText(locale, '跳过', 'Skipped')}</span>}
                          {p.rot !== 0 && <span style={{ position: 'absolute', bottom: 5, right: 5, fontSize: 10, fontWeight: 800, padding: '1px 6px', borderRadius: 999, background: 'rgba(0,0,0,.72)', color: '#fff' }}>{p.rot}°</span>}
                        </div>
                        <div style={{ padding: '5px 6px', display: 'flex', flexWrap: 'wrap', gap: 4, justifyContent: 'center' }}>
                          <button className="ws-mini-btn" type="button" title={uiText(locale, '上移', 'Move up')} disabled={i === 0} onClick={() => move(i, i - 1)}>↑</button>
                          <button className="ws-mini-btn" type="button" title={uiText(locale, '下移', 'Move down')} disabled={i === pages.length - 1} onClick={() => move(i, i + 1)}>↓</button>
                          <button className="ws-mini-btn" type="button" title={uiText(locale, '保留/跳过', 'Keep / skip')} onClick={() => patch(i, { kept: !p.kept })}>{p.kept ? uiText(locale, '跳过', 'Skip') : uiText(locale, '保留', 'Keep')}</button>
                          <button className="ws-mini-btn" type="button" title={uiText(locale, '顺时针旋转 90°', 'Rotate 90°')} onClick={() => rotate(i)}>↻</button>
                          <button className="ws-mini-btn" type="button" title={uiText(locale, '复制此页', 'Duplicate page')} onClick={() => duplicate(i)}>{uiText(locale, '复制', 'Copy')}</button>
                        </div>
                      </div>
                    ))}
                  </div>
                  {pages.length > 80 && <p className="ws-aside-hint">{uiText(locale, '仅显示前 80 页的缩略图，其余页面仍会在结果中保留。', 'Thumbnails are shown for the first 80 pages; the rest are still kept in the result.')}</p>}
                </>
              )}
            </div>
          </WsPanel>
          {file && (
            <WsPanel
              title={uiText(locale, '整理结果', 'Organized result')}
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
                    <div><strong>{uiText(locale, '页面已整理', 'Pages organized')}</strong><p>{kept} {uiText(locale, '页 · 可按下方按钮下载', 'pages · download below')}</p></div>
                  </div>
                  <div className="ws-pdf-preview"><PdfPreview file={preview} /></div>
                  <div style={{ display: 'grid', gap: 4 }}>
                    <ResultRow label={uiText(locale, '保留页数', 'Pages kept')} value={String(kept)} />
                    <ResultRow label={uiText(locale, '旋转页数', 'Rotated pages')} value={String(rotated)} />
                    <ResultRow label={uiText(locale, '输出大小', 'Output size')} value={formatBytes(out?.blob.size ?? 0)} />
                  </div>
                  <button className="btn btn-primary ws-btn-full" type="button" onClick={download}><Icon name="download" size={14} />{c.download}</button>
                </div>
              ) : (
                <WsEmpty icon="layers" title={busy ? c.running : c.emptyResultTitle} body={uiText(locale, '整理好左侧的页面顺序后，点击右侧“生成 PDF”。', 'Arrange the pages on the left, then press Make PDF in the rail.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '统计', 'Summary')}>
          <ResultRow label={uiText(locale, '总页数', 'Total pages')} value={String(pages.length)} />
          <ResultRow label={uiText(locale, '保留', 'Kept')} value={String(kept)} />
          <ResultRow label={uiText(locale, '旋转', 'Rotated')} value={String(rotated)} />
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!file || busy || loading || kept === 0} onClick={() => void apply()}>
            <Icon name="layers" size={14} />{busy ? c.running : uiText(locale, '生成 PDF', 'Make PDF')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!out} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={uiText(locale, '操作提示', 'Tips')}>
          <p className="ws-aside-hint">{uiText(locale, '拖动卡片或使用 ↑ ↓ 调整顺序；“跳过”会丢弃该页，“复制”会紧挨着插入一份副本，↻ 每次顺时针旋转 90°。', 'Drag cards or use ↑ ↓ to reorder; Skip drops the page, Copy inserts a duplicate next to it, and ↻ rotates 90° clockwise each click.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}