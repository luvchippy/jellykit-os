'use client';

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import type { OutFile } from '@/lib/runner/types';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type AnnotType = 'highlight' | 'underline' | 'box' | 'note';
interface Annot { id: string; page: number; type: AnnotType; x: number; y: number; w: number; h: number; text?: string; }
interface Rect { x: number; y: number; w: number; h: number; }

function normRect(x1: number, y1: number, x2: number, y2: number): Rect {
  const x = Math.max(0, Math.min(x1, x2));
  const y = Math.max(0, Math.min(y1, y2));
  const w = Math.min(1 - x, Math.abs(x2 - x1));
  const h = Math.min(1 - y, Math.abs(y2 - y1));
  return { x, y, w, h };
}

export default function PdfAnnotatePage({ locale }: PageProps) {
  const tool = useTool('pdf-annotate', { auto: false });
  const c = wsCopy(locale);
  const file = tool.files[0];
  const docRef = useRef<any>(null);
  const [pageCount, setPageCount] = useState(0);
  const [pageNo, setPageNo] = useState(1);
  const [rendered, setRendered] = useState(0);
  const [docTick, setDocTick] = useState(0);
  const [loadError, setLoadError] = useState('');
  const [mode, setMode] = useState<AnnotType>('highlight');
  const [noteText, setNoteText] = useState('Comment');
  const [annots, setAnnots] = useState<Annot[]>([]);
  const [live, setLive] = useState<(Rect & { type: AnnotType; text?: string }) | null>(null);
  const [outFile, setOutFile] = useState<OutFile | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const baseRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!file) { docRef.current = null; setPageCount(0); setPageNo(1); setAnnots([]); setOutFile(null); setLoadError(''); setRendered(0); return; }
    let alive = true;
    let doc: any = null;
    setLoadError('');
    setOutFile(null);
    setAnnots([]);
    setPageNo(1);
    setRendered(0);
    setPageCount(0);
    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
        pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs';
        doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
        if (!alive) { void doc.destroy(); return; }
        docRef.current = doc;
        setPageCount(doc.numPages);
        setDocTick((v) => v + 1);
      } catch (e) {
        if (alive) setLoadError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => {
      alive = false;
      if (docRef.current === doc) docRef.current = null;
      if (doc) void doc.destroy();
    };
  }, [file]);

  useEffect(() => {
    if (!docRef.current || !pageCount || pageNo < 1) return;
    let alive = true;
    (async () => {
      try {
        const page = await docRef.current.getPage(pageNo);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(1.5, 760 / base.width) });
        const canvas = baseRef.current;
        if (!canvas || !alive) return;
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvas, canvasContext: ctx, viewport }).promise;
        if (alive) setRendered((v) => v + 1);
      } catch (e) {
        if (alive) setLoadError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => { alive = false; };
  }, [pageNo, pageCount, docTick]);

  useEffect(() => {
    const ov = overlayRef.current;
    const base = baseRef.current;
    if (!ov || !base) return;
    if (ov.width !== base.width || ov.height !== base.height) { ov.width = base.width; ov.height = base.height; }
    const ctx = ov.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, ov.width, ov.height);
    const draw = (a: { type: AnnotType; x: number; y: number; w: number; h: number; text?: string }) => {
      const x = a.x * ov.width;
      const y = a.y * ov.height;
      const w = a.w * ov.width;
      const h = a.h * ov.height;
      if (a.type === 'highlight') { ctx.fillStyle = 'rgba(255, 214, 0, 0.42)'; ctx.fillRect(x, y, w, h); }
      else if (a.type === 'underline') { ctx.strokeStyle = '#1e6bff'; ctx.lineWidth = Math.max(2, ov.height * 0.004); ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.stroke(); }
      else if (a.type === 'box') { ctx.strokeStyle = '#e03d3d'; ctx.lineWidth = Math.max(2, ov.height * 0.004); ctx.strokeRect(x, y, w, h); }
      else {
        const bw = Math.max(w, ov.width * 0.2);
        const bh = Math.max(h, ov.height * 0.045);
        ctx.fillStyle = 'rgba(255, 222, 89, 0.95)';
        ctx.fillRect(x, y, bw, bh);
        ctx.fillStyle = '#111';
        ctx.font = Math.max(11, Math.round(ov.height * 0.022)) + 'px sans-serif';
        ctx.fillText(a.text ?? '', x + 5, y + Math.max(15, ov.height * 0.032));
      }
    };
    for (const a of annots) if (a.page === pageNo) draw(a);
    if (live) draw(live);
  }, [annots, live, pageNo, rendered]);

  useEffect(() => { setOutFile(null); }, [annots, pageNo]);

  const outPreview = useMemo(() => (outFile ? new File([outFile.blob], outFile.name, { type: 'application/pdf' }) : null), [outFile]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-annotate')!, locale);
  const current = annots.filter((a) => a.page === pageNo);

  const pointerPos = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = overlayRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / Math.max(1, rect.height))),
    };
  };
  const onDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!pageCount) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = pointerPos(e);
    dragRef.current = p;
    setLive({ type: mode, x: p.x, y: p.y, w: 0, h: 0, text: noteText });
  };
  const onMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current) return;
    const p = pointerPos(e);
    const s = dragRef.current;
    setLive({ type: mode, ...normRect(s.x, s.y, p.x, p.y), text: noteText });
  };
  const onUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const s = dragRef.current;
    if (!s) return;
    dragRef.current = null;
    const p = pointerPos(e);
    const id = 'a-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
    if (mode === 'note') {
      setLive(null);
      if (Math.abs(p.x - s.x) < 0.015 && Math.abs(p.y - s.y) < 0.015) {
        const text = noteText.trim() || 'Comment';
        setAnnots((prev) => [...prev, { id, page: pageNo, type: 'note', x: p.x, y: p.y, w: Math.min(0.3, Math.max(0.16, text.length * 0.012)), h: 0.055, text }]);
      }
      return;
    }
    const r = normRect(s.x, s.y, p.x, p.y);
    setLive(null);
    if (r.w > 0.005 && r.h > 0.005) setAnnots((prev) => [...prev, { id, page: pageNo, type: mode, ...r }]);
  };
  const removeAnnot = (id: string) => setAnnots((prev) => prev.filter((a) => a.id !== id));
  const undoPage = () => {
    const last = [...annots].reverse().find((a) => a.page === pageNo);
    if (last) removeAnnot(last.id);
  };

  const exportPdf = async () => {
    if (!file || !annots.length) return;
    setBusy(true);
    setError('');
    try {
      const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const pages = doc.getPages();
      for (const a of annots) {
        const page = pages[a.page - 1];
        if (!page) continue;
        const { width, height } = page.getSize();
        const x = a.x * width;
        const y = height - (a.y + a.h) * height;
        const w = a.w * width;
        const h = a.h * height;
        if (a.type === 'highlight') page.drawRectangle({ x, y, width: w, height: h, color: rgb(1, 0.84, 0), opacity: 0.38 });
        else if (a.type === 'underline') page.drawLine({ start: { x, y }, end: { x: x + w, y }, thickness: Math.max(1, height * 0.003), color: rgb(0.12, 0.42, 1) });
        else if (a.type === 'box') page.drawRectangle({ x, y, width: w, height: h, borderColor: rgb(0.88, 0.24, 0.24), borderWidth: Math.max(1, height * 0.003) });
        else {
          const tw = Math.max(w, 90);
          const th = Math.max(h, 16);
          page.drawRectangle({ x, y, width: tw, height: th, color: rgb(1, 0.9, 0.45), borderColor: rgb(0.7, 0.55, 0), borderWidth: 1, opacity: 0.95 });
          page.drawText(a.text ?? '', { x: x + 4, y: y + 5, size: 10, font, color: rgb(0.1, 0.1, 0.1) });
        }
      }
      const saved = await doc.save();
      setOutFile({ name: 'annotated.pdf', blob: new Blob([saved as unknown as BlobPart], { type: 'application/pdf' }) });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const modes: { key: AnnotType; zh: string; en: string }[] = [
    { key: 'highlight', zh: '高亮', en: 'Highlight' },
    { key: 'underline', zh: '下划线', en: 'Underline' },
    { key: 'box', zh: '方框', en: 'Box' },
    { key: 'note', zh: '批注', en: 'Note' },
  ];
  const shownError = error || loadError;

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act" type="button" disabled={!file || !annots.length || busy} onClick={() => void exportPdf()}>
          <Icon name="check" size={14} />{busy ? c.running : uiText(locale, '应用批注', 'Apply annotations')}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!outFile} onClick={() => outFile && downloadBlob(outFile.blob, outFile.name)}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={shownError ? 'error' : outFile ? 'ok' : undefined}>
        {shownError ? shownError : busy ? c.running : outFile ? outFile.name + ' · ' + formatBytes(outFile.blob.size) : annots.length ? annots.length + ' ' + uiText(locale, '处批注', 'annotations') : uiText(locale, '拖入 PDF，然后在页面上拖动绘制（批注模式点击放置）', 'Drop a PDF, then drag on the page to draw (click to place a note)')}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={uiText(locale, '页面与批注', 'Page & annotations')}
            meta={file ? pageNo + ' / ' + pageCount : undefined}
            tools={file ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.clear(); setAnnots([]); setOutFile(null); }}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (file ? '' : ' ws-drop-body--hero')}>
              {!file ? (
                <DropZone accept="application/pdf" label={uiText(locale, '拖入 PDF，或点击选择', 'Drop a PDF here, or click to choose')} hint={c.dropHint} onFiles={(picked) => { if (picked[0]) { tool.clear(); tool.setFiles([picked[0]]); } }} />
              ) : (
                <>
                  <div className="tk-toolbar">
                    <button className="ws-mini-btn" type="button" disabled={pageNo <= 1} onClick={() => setPageNo((p) => Math.max(1, p - 1))}>←</button>
                    <span className="hint">{pageNo} / {pageCount}</span>
                    <button className="ws-mini-btn" type="button" disabled={pageNo >= pageCount} onClick={() => setPageNo((p) => Math.min(pageCount, p + 1))}>→</button>
                    <span style={{ marginInlineStart: 'auto' }} />
                    <button className="ws-mini-btn" type="button" disabled={!current.length} onClick={undoPage}>{uiText(locale, '撤销本页', 'Undo on page')}</button>
                  </div>
                  {shownError ? (
                    <WsEmpty icon="file-text" title={c.emptyResultTitle} body={shownError} />
                  ) : (
                    <div style={{ position: 'relative', margin: '0 auto', maxWidth: '100%', width: 'fit-content', lineHeight: 0 }}>
                      <canvas ref={baseRef} style={{ display: 'block', maxWidth: '100%', height: 'auto', background: '#fff', borderRadius: 6, border: '1px solid var(--edge)' }} />
                      <canvas
                        ref={overlayRef}
                        onPointerDown={onDown}
                        onPointerMove={onMove}
                        onPointerUp={onUp}
                        onPointerCancel={() => { dragRef.current = null; setLive(null); }}
                        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', cursor: 'crosshair', touchAction: 'none' }}
                      />
                    </div>
                  )}
                </>
              )}
            </div>
          </WsPanel>
          <WsPanel title={c.result} meta={outFile ? formatBytes(outFile.blob.size) : busy ? c.running : undefined} tools={outFile ? (
            <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(outFile.blob, outFile.name)}>
              <Icon name="download" size={15} />
            </button>
          ) : undefined}>
            {outPreview ? (
              <div className="ws-pdf-preview"><PdfPreview file={outPreview} /></div>
            ) : (
              <WsEmpty
                icon="file-text"
                title={busy ? c.running : c.emptyResultTitle}
                body={file ? uiText(locale, '在页面上画好批注后，点“应用批注”生成带标注的 PDF。', 'Draw your annotations on the page, then click Apply annotations to build the PDF.') : c.emptyResultBody}
              />
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '批注工具', 'Annotation tool')}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {modes.map((m) => (
              <button key={m.key} className={mode === m.key ? 'btn btn-primary ws-btn-full' : 'btn ws-btn-full'} type="button" onClick={() => setMode(m.key)}>
                {uiText(locale, m.zh, m.en)}
              </button>
            ))}
          </div>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '批注文字', 'Note text')}</span>
              <input className="ws-input" type="text" value={noteText} onChange={(e) => setNoteText(e.target.value)} />
            </label>
          </div>
          <p className="ws-aside-hint">
            {mode === 'note'
              ? uiText(locale, '在页面上单击放置文字批注；应用后会用内置字体写出（仅拉丁字符）。', 'Click on the page to place a text note; it is written with the built-in font (Latin characters only).')
              : uiText(locale, '在页面上按住拖动绘制；应用后按页面比例写入 PDF。', 'Press and drag on the page; coordinates are scaled into the PDF when applied.')}
          </p>
        </WsSection>
        <WsSection title={uiText(locale, '本页批注', 'On this page')} extra={current.length ? String(current.length) : undefined}>
          {current.length ? (
            <div className="ws-filelist">
              {current.map((a) => (
                <div className="ws-file-row" key={a.id}>
                  <span className="ws-file-name">
                    <Icon name="sparkles" size={13} />
                    {modes.find((m) => m.key === a.type) ? uiText(locale, modes.find((m) => m.key === a.type)!.zh, modes.find((m) => m.key === a.type)!.en) : a.type}
                    {a.type === 'note' ? ' · ' + (a.text ?? '') : ''}
                  </span>
                  <button className="ws-mini-btn" type="button" onClick={() => removeAnnot(a.id)}>{c.remove}</button>
                </div>
              ))}
            </div>
          ) : (
            <p className="ws-aside-hint">{uiText(locale, '这一页还没有批注。', 'No annotations on this page yet.')}</p>
          )}
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!file || !annots.length || busy} onClick={() => void exportPdf()}>
            <Icon name="check" size={14} />{busy ? c.running : uiText(locale, '应用批注', 'Apply annotations')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!outFile} onClick={() => outFile && downloadBlob(outFile.blob, outFile.name)}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
