'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface Sel { x0: number; y0: number; x1: number; y1: number }
type Mode = 'blur' | 'pixelate' | 'solid';
const norm = (s: Sel): Sel => ({ x0: Math.min(s.x0, s.x1), y0: Math.min(s.y0, s.y1), x1: Math.max(s.x0, s.x1), y1: Math.max(s.y0, s.y1) });

/** Blur & Redact: draw boxes over faces, names or numbers and apply real blur, pixelation or solid fills with canvas. */
export default function ImageRedactPage({ locale }: PageProps) {
  const tool = useTool('image-redact', { auto: false });
  const c = wsCopy(locale);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const [regions, setRegions] = useState<Sel[]>([]);
  const [draft, setDraft] = useState<Sel | null>(null);
  const [mode, setMode] = useState<Mode>('blur');
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [outUrl, setOutUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const file = tool.files[0];
  const thickness = Number(tool.opts.width) || 40;
  const color = typeof tool.opts.color === 'string' ? tool.opts.color : '#111111';

  useEffect(() => {
    if (!file) { setRegions([]); setDraft(null); return; }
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
      setRegions([]);
    }).catch(() => {});
    return () => { alive = false; };
  }, [file]);

  useEffect(() => {
    if (!file || regions.length === 0) { setOutBlob(null); setBusy(false); return; }
    let alive = true;
    setBusy(true);
    const timer = window.setTimeout(async () => {
      try {
        const bmp = await createImageBitmap(file);
        const out = document.createElement('canvas');
        out.width = bmp.width; out.height = bmp.height;
        const ctx = out.getContext('2d')!;
        ctx.drawImage(bmp, 0, 0);
        for (const raw of regions) {
          const r = norm(raw);
          const x = Math.round(r.x0 * bmp.width);
          const y = Math.round(r.y0 * bmp.height);
          const w = Math.max(1, Math.round((r.x1 - r.x0) * bmp.width));
          const h = Math.max(1, Math.round((r.y1 - r.y0) * bmp.height));
          if (mode === 'solid') {
            ctx.fillStyle = color;
            ctx.fillRect(x, y, w, h);
          } else if (mode === 'pixelate') {
            const block = Math.max(2, Math.round(thickness / 4));
            const small = document.createElement('canvas');
            small.width = Math.max(1, Math.round(w / block));
            small.height = Math.max(1, Math.round(h / block));
            small.getContext('2d')!.drawImage(bmp, x, y, w, h, 0, 0, small.width, small.height);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(small, 0, 0, small.width, small.height, x, y, w, h);
            ctx.imageSmoothingEnabled = true;
          } else {
            const radius = Math.max(1, Math.round(thickness / 2));
            const pad = Math.ceil(radius);
            const sx = Math.max(0, x - pad);
            const sy = Math.max(0, y - pad);
            const sw = Math.min(bmp.width, x + w + pad) - sx;
            const sh = Math.min(bmp.height, y + h + pad) - sy;
            const tmp = document.createElement('canvas');
            tmp.width = sw; tmp.height = sh;
            const tctx = tmp.getContext('2d')!;
            tctx.filter = `blur(${radius}px)`;
            tctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, sw, sh);
            ctx.drawImage(tmp, sx, sy, sw, sh, sx, sy, sw, sh);
          }
        }
        bmp.close();
        const blob = await new Promise<Blob>((resolve, reject) => out.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/png'));
        if (alive) setOutBlob(blob);
      } catch {
        if (alive) setOutBlob(null);
      } finally {
        if (alive) setBusy(false);
      }
    }, 140);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [file, regions, mode, thickness, color]);

  useEffect(() => {
    if (!outBlob) { setOutUrl(''); return; }
    const url = URL.createObjectURL(outBlob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [outBlob]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('image-redact')!, locale);
  const hasFile = Boolean(file);
  const accept = tool.spec.accept ?? 'image/*';
  const pick = (picked: File[]) => { if (picked[0]) tool.setFiles([picked[0]]); };
  const modeLabel = mode === 'blur' ? uiText(locale, '模糊', 'Blur') : mode === 'pixelate' ? uiText(locale, '像素化', 'Pixelate') : uiText(locale, '纯色', 'Solid');
  const finalName = file ? file.name.replace(/\.[^.]+$/, '') + '-redacted.png' : 'redacted.png';
  const download = () => { if (outBlob) downloadBlob(outBlob, finalName); };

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
    setDraft({ x0: p.x, y0: p.y, x1: p.x, y1: p.y });
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const p = point(e);
    setDraft({ x0: dragRef.current.x, y0: dragRef.current.y, x1: p.x, y1: p.y });
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const p = point(e);
    const next: Sel = { x0: dragRef.current.x, y0: dragRef.current.y, x1: p.x, y1: p.y };
    dragRef.current = null;
    setDraft(null);
    const r = norm(next);
    if (r.x1 - r.x0 >= 0.01 && r.y1 - r.y0 >= 0.01) setRegions((prev) => [...prev, r]);
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!outBlob} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error ? 'error' : outBlob ? 'ok' : undefined}>
        {tool.error ? tool.error : busy ? c.running : outBlob ? `${regions.length} ${uiText(locale, '个遮挡区域', 'area(s) redacted')} · ${modeLabel} · ${formatBytes(outBlob.size)}` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '原图（拖动框选要遮挡的区域）', 'Original (drag to mark areas)')}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.clear(); setRegions([]); setDraft(null); }}>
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
                        {regions.map((raw, i) => {
                          const r = norm(raw);
                          return <div key={i} style={{ position: 'absolute', left: `${r.x0 * 100}%`, top: `${r.y0 * 100}%`, width: `${(r.x1 - r.x0) * 100}%`, height: `${(r.y1 - r.y0) * 100}%`, border: '2px solid #ef4444', background: 'rgba(239,68,68,.22)', pointerEvents: 'none', borderRadius: 2 }} />;
                        })}
                        {draft && (() => {
                          const r = norm(draft);
                          return <div style={{ position: 'absolute', left: `${r.x0 * 100}%`, top: `${r.y0 * 100}%`, width: `${(r.x1 - r.x0) * 100}%`, height: `${(r.y1 - r.y0) * 100}%`, border: '2px dashed #ef4444', background: 'rgba(239,68,68,.12)', pointerEvents: 'none', borderRadius: 2 }} />;
                        })()}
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
              title={uiText(locale, '打码结果', 'Redacted result')}
              meta={outBlob ? formatBytes(outBlob.size) : busy ? c.running : undefined}
              tools={outBlob ? (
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
                <WsEmpty icon="shield" title={busy ? c.running : uiText(locale, '还没有遮挡区域', 'No redacted areas yet')} body={uiText(locale, '在原图上拖动框选要模糊、像素化或涂黑的区域。', 'Drag boxes on the original to blur, pixelate or black out anything you want to hide.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '打码方式', 'Redaction style')}>
          <div className="ws-seg" role="radiogroup" aria-label={uiText(locale, '打码方式', 'Redaction style')}>
            {(['blur', 'pixelate', 'solid'] as Mode[]).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} className="ws-seg-btn" data-on={mode === m} onClick={() => setMode(m)}>
                {m === 'blur' ? uiText(locale, '模糊', 'Blur') : m === 'pixelate' ? uiText(locale, '像素化', 'Pixelate') : uiText(locale, '纯色', 'Solid')}
              </button>
            ))}
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '强度与颜色', 'Strength & colour')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="width" />
            <FieldControl tool={tool} locale={locale} name="color" />
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '选区', 'Areas')}>
          <button className="btn ws-btn-full" type="button" disabled={!regions.length} onClick={() => setRegions((prev) => prev.slice(0, -1))}>
            <Icon name="back" size={14} />{uiText(locale, '撤销上一个', 'Undo last')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!regions.length} onClick={() => setRegions([])}>
            <Icon name="close" size={14} />{uiText(locale, '清除全部', 'Clear all')}
          </button>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '引擎原 spec 只做了边框占位；这里用 Canvas 真正执行模糊、像素化或纯色遮挡，文件不会上传。', 'The engine spec only drew a border placeholder; real blur, pixelation and solid fills run here in canvas, locally.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outBlob} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
