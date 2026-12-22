'use client';

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { PDFDocument } from 'pdf-lib';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type SignPos = 'bottom-right' | 'bottom-center' | 'bottom-left' | 'top-right';
type SignPages = 'last' | 'first' | 'all';

/** Sign PDF: typed diagonal text stamp via the engine plus a real handwritten canvas stamped with pdf-lib. */
export default function PdfSignPage({ locale }: PageProps) {
  const tool = useTool('pdf-sign');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const out = tool.result?.files?.[0];
  const outFile = useMemo(() => (out ? new File([out.blob], out.name, { type: 'application/pdf' }) : null), [out]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [strokes, setStrokes] = useState(0);
  const [pos, setPos] = useState<SignPos>('bottom-right');
  const [which, setWhich] = useState<SignPages>('last');
  const [signBusy, setSignBusy] = useState(false);
  const [signError, setSignError] = useState('');
  const [drawn, setDrawn] = useState<{ file: File; blob: Blob } | null>(null);

  function clearPad() {
    const canvas = canvasRef.current;
    if (canvas) canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height);
    setStrokes(0);
  }

  useEffect(() => {
    setDrawn(null);
    setSignError('');
    const canvas = canvasRef.current;
    if (canvas) canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height);
    setStrokes(0);
  }, [file]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-sign')!, locale);
  const activeFile = drawn?.file ?? outFile;
  const activeBlob = drawn?.blob ?? out?.blob;
  const mark = String(tool.opts.text ?? 'Signed');
  const opacity = String(tool.opts.opacity ?? 70);
  const positions: [SignPos, string][] = [
    ['bottom-right', uiText(locale, '右下', 'Bottom right')],
    ['bottom-center', uiText(locale, '底部居中', 'Bottom centre')],
    ['bottom-left', uiText(locale, '左下', 'Bottom left')],
    ['top-right', uiText(locale, '右上', 'Top right')],
  ];
  const pageChoices: [SignPages, string][] = [
    ['last', uiText(locale, '最后一页', 'Last page')],
    ['first', uiText(locale, '第一页', 'First page')],
    ['all', uiText(locale, '全部页面', 'Every page')],
  ];

  const point = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const rect = canvas.getBoundingClientRect();
    return { x: (e.clientX - rect.left) * (canvas.width / rect.width), y: (e.clientY - rect.top) * (canvas.height / rect.height) };
  };
  const onDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer capture is best effort */ }
    const p = point(e);
    const ctx = canvas.getContext('2d')!;
    ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#111827';
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 0.1, p.y + 0.1); ctx.stroke();
    drawing.current = true;
    last.current = p;
    setStrokes((n) => n + 1);
  };
  const onMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || !last.current) return;
    const canvas = e.currentTarget;
    const p = point(e);
    const ctx = canvas.getContext('2d')!;
    ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#111827';
    ctx.beginPath(); ctx.moveTo(last.current.x, last.current.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    last.current = p;
  };
  const onUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    drawing.current = false;
    last.current = null;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
  };

  const applyDrawn = async () => {
    const canvas = canvasRef.current;
    if (!file || !canvas || strokes === 0) return;
    setSignBusy(true);
    setSignError('');
    try {
      const ctx = canvas.getContext('2d')!;
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let minX = canvas.width;
      let minY = canvas.height;
      let maxX = -1;
      let maxY = -1;
      for (let y = 0; y < canvas.height; y++) {
        for (let x = 0; x < canvas.width; x++) {
          if (data[(y * canvas.width + x) * 4 + 3] > 8) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX < minX || maxY < minY) throw new Error('Signature pad is empty');
      const pad = 10;
      const sx = Math.max(0, minX - pad);
      const sy = Math.max(0, minY - pad);
      const sw = Math.min(canvas.width - sx, maxX - minX + 1 + pad * 2);
      const sh = Math.min(canvas.height - sy, maxY - minY + 1 + pad * 2);
      const cropped = document.createElement('canvas');
      cropped.width = sw;
      cropped.height = sh;
      cropped.getContext('2d')!.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
      const pngBlob = await new Promise<Blob | null>((resolve) => cropped.toBlob(resolve, 'image/png'));
      if (!pngBlob) throw new Error('Could not export the signature');
      const doc = await PDFDocument.load(new Uint8Array(await file.arrayBuffer()), { ignoreEncryption: true });
      const png = await doc.embedPng(new Uint8Array(await pngBlob.arrayBuffer()));
      const pages = doc.getPages();
      const targets = which === 'all' ? pages.map((_, i) => i) : which === 'first' ? [0] : [pages.length - 1];
      const margin = 36;
      for (const index of targets) {
        const page = pages[index];
        if (!page) continue;
        const { width, height } = page.getSize();
        const w = Math.min(width * 0.32, 190);
        const h = w * (png.height / png.width);
        let x = width - margin - w;
        let y = margin;
        if (pos === 'bottom-center') x = (width - w) / 2;
        if (pos === 'bottom-left') x = margin;
        if (pos === 'top-right') y = height - margin - h;
        page.drawImage(png, { x, y, width: w, height: h });
      }
      const bytes = await doc.save();
      const blob = new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
      setDrawn({ file: new File([blob], (file.name || 'document').replace(/\.pdf$/i, '') + '-signed.pdf', { type: 'application/pdf' }), blob });
    } catch (e) {
      setSignError(e instanceof Error ? e.message : String(e));
    } finally {
      setSignBusy(false);
    }
  };

  const tone = tool.error || signError ? 'error' : activeFile ? 'ok' : undefined;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!activeBlob} onClick={() => { if (activeBlob && activeFile) downloadBlob(activeBlob, activeFile.name); }}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={tone}>
        {tool.error ? tool.error : signError ? signError : activeFile ? `${activeFile.name} · ${formatBytes(activeFile.size)} · ${drawn ? positions.find(([k]) => k === pos)?.[1] ?? '' : `${mark} · ${opacity}%`}` : c.dropHint}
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
                label={uiText(locale, '拖入 PDF 文件，或点击选择', 'Drop PDF files, or click to choose')}
                hint={c.dropHint}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {file && <div className="ws-pdf-preview"><PdfPreview file={file} /></div>}
            </div>
          </WsPanel>
          {file && (
            <WsPanel
              title={drawn ? uiText(locale, '手写签名结果', 'Signed with drawing') : title}
              meta={activeFile ? formatBytes(activeFile.size) : tool.busy || signBusy ? c.running : undefined}
              tools={activeBlob && activeFile ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(activeBlob, activeFile.name)}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {activeFile ? (
                <div className="ws-drop-body">
                  <div className="ws-success-card">
                    <span className="ws-success-icon"><Icon name="check" size={18} /></span>
                    <div>
                      <strong>{drawn ? uiText(locale, '手写签名已放置', 'Handwritten signature placed') : uiText(locale, '文字签名已添加', 'Text signature added')}</strong>
                      <p>{drawn ? `${positions.find(([k]) => k === pos)?.[1] ?? ''} · ${pageChoices.find(([k]) => k === which)?.[1] ?? ''}` : `${mark} · ${opacity}%`}</p>
                    </div>
                  </div>
                  <div className="ws-pdf-preview"><PdfPreview file={activeFile} /></div>
                </div>
              ) : (
                <WsEmpty icon="file-text" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '文字签名', 'Text signature')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="text" />
            <FieldControl tool={tool} locale={locale} name="opacity" />
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 8 }}>{uiText(locale, '文字签名会以斜向印章盖在每一页上，改动后自动更新右侧预览。', 'The text signature is stamped diagonally on every page and updates the preview automatically.')}</p>
        </WsSection>
        <WsSection title={uiText(locale, '手写签名', 'Handwritten signature')}>
          <div className="ws-fields">
            <div>
              <canvas
                ref={canvasRef}
                width={560}
                height={180}
                aria-label={uiText(locale, '签名画板', 'Signature pad')}
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: '560 / 180', background: '#fff', border: '1px solid var(--edge-strong)', borderRadius: 'var(--r)', touchAction: 'none', cursor: 'crosshair' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                <span className="hint">{uiText(locale, '在此处手写签名', 'Draw your signature here')}</span>
                <button className="ws-mini-btn" type="button" onClick={clearPad} disabled={strokes === 0}>{uiText(locale, '清除画板', 'Clear pad')}</button>
              </div>
            </div>
            <label className="ws-field"><span className="ws-field-label">{specText(locale, 'Position')}</span><select className="ws-select" value={pos} onChange={(e) => setPos(e.target.value as SignPos)}>{positions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label className="ws-field"><span className="ws-field-label">{specText(locale, 'Pages')}</span><select className="ws-select" value={which} onChange={(e) => setWhich(e.target.value as SignPages)}>{pageChoices.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <button className="btn btn-primary ws-btn-full" type="button" disabled={!file || strokes === 0 || signBusy} onClick={() => void applyDrawn()}>
              <Icon name="check" size={14} />{signBusy ? c.running : uiText(locale, '把手写签名放到 PDF', 'Place handwritten signature')}
            </button>
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 8 }}>{uiText(locale, '手写签名会按透明背景裁切后嵌入 PDF，可放在最后一页、第一页或全部页面。', 'Your drawing is cropped to its ink, embedded as a transparent PNG and placed on the last page, first page or every page.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!activeBlob} onClick={() => { if (activeBlob && activeFile) downloadBlob(activeBlob, activeFile.name); }}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
