'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface Sel { x0: number; y0: number; x1: number; y1: number }
const norm = (s: Sel): Sel => ({ x0: Math.min(s.x0, s.x1), y0: Math.min(s.y0, s.y1), x1: Math.max(s.x0, s.x1), y1: Math.max(s.y0, s.y1) });

/** Pixelate: drag a rectangle on the original to pixelate just that area, or leave it empty to pixelate the whole image. */
export default function ImagePixelatePage({ locale }: PageProps) {
  const tool = useTool('image-pixelate');
  const c = wsCopy(locale);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const [sel, setSel] = useState<Sel | null>(null);
  const [regionBlob, setRegionBlob] = useState<Blob | null>(null);
  const [outUrl, setOutUrl] = useState('');
  const file = tool.files[0];
  const engineFile = tool.result?.files?.[0];
  const size = Number(tool.opts.size) || 10;

  useEffect(() => {
    if (!file) { setSel(null); return; }
    const cv = canvasRef.current;
    if (!cv) return;
    let alive = true;
    createImageBitmap(file).then((bmp) => {
      if (!alive) { bmp.close(); return; }
      const scale = Math.min(1, 900 / bmp.width, 560 / bmp.height);
      cv.width = Math.max(1, Math.round(bmp.width * scale));
      cv.height = Math.max(1, Math.round(bmp.height * scale));
      const ctx = cv.getContext('2d');
      if (ctx) { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bmp, 0, 0, cv.width, cv.height); }
      bmp.close();
      setSel(null);
    }).catch(() => {});
    return () => { alive = false; };
  }, [file]);

  useEffect(() => {
    if (!file || !sel) { setRegionBlob(null); return; }
    const r = norm(sel);
    if (r.x1 - r.x0 < 0.005 || r.y1 - r.y0 < 0.005) { setRegionBlob(null); return; }
    let alive = true;
    setRegionBlob(null);
    (async () => {
      const bmp = await createImageBitmap(file);
      const x = Math.round(r.x0 * bmp.width);
      const y = Math.round(r.y0 * bmp.height);
      const w = Math.max(1, Math.round((r.x1 - r.x0) * bmp.width));
      const h = Math.max(1, Math.round((r.y1 - r.y0) * bmp.height));
      const out = document.createElement('canvas');
      out.width = bmp.width; out.height = bmp.height;
      const ctx = out.getContext('2d')!;
      ctx.drawImage(bmp, 0, 0);
      const small = document.createElement('canvas');
      small.width = Math.max(1, Math.round(w / size));
      small.height = Math.max(1, Math.round(h / size));
      small.getContext('2d')!.drawImage(bmp, x, y, w, h, 0, 0, small.width, small.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(small, 0, 0, small.width, small.height, x, y, w, h);
      bmp.close();
      const blob = await new Promise<Blob>((resolve, reject) => out.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/png'));
      if (alive) setRegionBlob(blob);
    })().catch(() => { if (alive) setRegionBlob(null); });
    return () => { alive = false; };
  }, [file, sel, size]);

  const regionActive = Boolean(sel && regionBlob);
  const finalBlob = regionActive ? regionBlob : engineFile?.blob ?? null;
  const finalName = regionActive && file ? file.name.replace(/\.[^.]+$/, '') + '-pixelated.png' : engineFile?.name ?? '';

  useEffect(() => {
    if (!finalBlob) { setOutUrl(''); return; }
    const url = URL.createObjectURL(finalBlob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [finalBlob]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('image-pixelate')!, locale);
  const hasFile = Boolean(file);
  const accept = tool.spec.accept ?? 'image/*';
  const box = sel ? norm(sel) : null;
  const pick = (picked: File[]) => { if (picked[0]) tool.setFiles([picked[0]]); };

  const point = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
    };
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = point(e);
    dragRef.current = p;
    setSel({ x0: p.x, y0: p.y, x1: p.x, y1: p.y });
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const p = point(e);
    setSel({ x0: dragRef.current.x, y0: dragRef.current.y, x1: p.x, y1: p.y });
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const p = point(e);
    const next: Sel = { x0: dragRef.current.x, y0: dragRef.current.y, x1: p.x, y1: p.y };
    dragRef.current = null;
    const r = norm(next);
    setSel(r.x1 - r.x0 < 0.01 || r.y1 - r.y0 < 0.01 ? null : next);
  };
  const download = () => { if (finalBlob) downloadBlob(finalBlob, finalName || 'pixelated.png'); };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!finalBlob} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error ? 'error' : finalBlob ? 'ok' : undefined}>
        {tool.error ? tool.error : tool.busy ? c.running : finalBlob ? `${finalName} · ${formatBytes(finalBlob.size)} · ${regionActive ? uiText(locale, '选区打码', 'selection only') : uiText(locale, '整图打码', 'whole image')}` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '原图（拖动框选区域）', 'Original (drag to select)')}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              {!hasFile && <DropZone accept={accept} label={c.dropLabel} hint={c.dropHint} onFiles={pick} />}
              {hasFile && (
                <>
                  <div style={{ flex: 1, minHeight: 0, overflow: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 8 }}>
                    <div style={{ position: 'relative', display: 'inline-block', lineHeight: 0, maxWidth: '100%' }}>
                      <canvas ref={canvasRef} style={{ display: 'block', maxWidth: '100%', height: 'auto', maxHeight: '56vh', borderRadius: 10, boxShadow: 'var(--sh)' }} />
                      <div
                        style={{ position: 'absolute', inset: 0, cursor: 'crosshair', touchAction: 'none' }}
                        onPointerDown={onDown}
                        onPointerMove={onMove}
                        onPointerUp={onUp}
                        onPointerCancel={onUp}
                      >
                        {box && box.x1 - box.x0 > 0.004 && (
                          <div style={{ position: 'absolute', left: `${box.x0 * 100}%`, top: `${box.y0 * 100}%`, width: `${(box.x1 - box.x0) * 100}%`, height: `${(box.y1 - box.y0) * 100}%`, border: '2px solid var(--accent)', background: 'color-mix(in srgb, var(--accent) 18%, transparent)', pointerEvents: 'none', borderRadius: 2 }} />
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="ws-inline-drop">
                    <DropZone accept={accept} label={uiText(locale, '更换图片', 'Replace image')} hint={c.dropHint} onFiles={pick} />
                  </div>
                </>
              )}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel
              title={title}
              meta={finalBlob ? formatBytes(finalBlob.size) : tool.busy ? c.running : undefined}
              tools={finalBlob ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={download}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outUrl ? (
                <div className="ws-drop-body">
                  <div className="ws-preview-fill"><img src={outUrl} alt={title} /></div>
                </div>
              ) : (
                <WsEmpty icon="image" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Pixel size')}>
          <FieldControl tool={tool} locale={locale} name="size" />
        </WsSection>
        <WsSection title={uiText(locale, '选区', 'Selection')}>
          <p className="ws-aside-hint">{uiText(locale, '在左侧原图上按住拖动即可框选要打码的区域；不框选则整张图片像素化。', 'Drag on the original image to mark the area to pixelate; leave it empty to pixelate the whole picture.')}</p>
          <button className="btn ws-btn-full" type="button" disabled={!sel} onClick={() => setSel(null)}>
            <Icon name="close" size={14} />{uiText(locale, '清除选区', 'Clear selection')}
          </button>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!finalBlob} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
