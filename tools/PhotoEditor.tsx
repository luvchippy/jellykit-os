'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { uiText } from '@/lib/custom-i18n';
import { downloadBlob } from '@/lib/format';
import { DICT, type Locale } from '@/lib/i18n';
import { wsCopy } from '@/lib/ws-copy';
import { Icon } from '@/components/icons';
import { WorkspaceActions, WorkspaceStatus, WsAside, WsPanel, WsSection } from '@/components/Workspace';

type ToolKey = 'adjust' | 'filters' | 'draw' | 'crop' | 'transform';

interface Adjust { brightness: number; contrast: number; saturation: number; warmth: number; blur: number; }
interface Filter { name: string; css: string; }
interface Stroke { x0: number; y0: number; x1: number; y1: number; color: string; width: number; }
interface Label { text: string; x: number; y: number; size: number; color: string; }
interface CropRect { x: number; y: number; w: number; h: number; }
interface Snapshot { adjust: Adjust; filter: Filter; rot: number; flipH: boolean; flipV: boolean; strokes: Stroke[]; labels: Label[]; }

const DEFAULT_ADJUST: Adjust = { brightness: 100, contrast: 100, saturation: 100, warmth: 0, blur: 0 };
const MAX_HISTORY = 12;

const FILTERS: Filter[] = [
  { name: 'Original', css: 'none' },
  { name: 'Warm', css: 'sepia(0.28) saturate(1.35) contrast(1.05)' },
  { name: 'Cool', css: 'hue-rotate(12deg) saturate(1.15) brightness(1.02)' },
  { name: 'Mono', css: 'grayscale(1) contrast(1.12)' },
  { name: 'Vivid', css: 'saturate(1.7) contrast(1.15)' },
  { name: 'Fade', css: 'contrast(0.82) brightness(1.08) saturate(0.8)' },
  { name: 'Film', css: 'sepia(0.18) contrast(1.1) saturate(1.1) hue-rotate(-8deg)' },
  { name: 'Noir', css: 'grayscale(1) contrast(1.35) brightness(0.95)' },
  { name: 'Dream', css: 'blur(0.6px) brightness(1.06) saturate(1.2)' },
];

/** A photo <-> canvas editor. Everything runs in the browser: no upload, no server. */
export function PhotoEditor({ locale }: { locale: Locale }) {
  const t = (DICT[locale] ?? DICT.en) as { editor: Record<string, string>; common: Record<string, string> };
  const e = t.editor;
  const c = wsCopy(locale);
  const zh = locale.startsWith('zh');

  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [imgName, setImgName] = useState('photo');
  const [adjust, setAdjust] = useState<Adjust>(DEFAULT_ADJUST);
  const [filter, setFilter] = useState<Filter>(FILTERS[0]);
  const [rot, setRot] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [labels, setLabels] = useState<Label[]>([]);
  const [tool, setTool] = useState<ToolKey>('adjust');
  const [brushColor, setBrushColor] = useState('#ff5a5f');
  const [brushSize, setBrushSize] = useState(12);
  const [labelText, setLabelText] = useState('Jellykit');
  const [labelSize, setLabelSize] = useState(48);
  const [labelColor, setLabelColor] = useState('#ffffff');
  const [crop, setCrop] = useState<CropRect | null>(null);
  const [drag, setDrag] = useState<{ x: number; y: number; undo?: boolean } | null>(null);
  const [hist, setHist] = useState<Snapshot[]>([]);
  const [future, setFuture] = useState<Snapshot[]>([]);
  const [busy, setBusy] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const baseRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const adjustRef = useRef<Adjust>(DEFAULT_ADJUST);
  adjustRef.current = adjust;

  const snapshot = useCallback((): Snapshot => ({ adjust, filter, rot, flipH, flipV, strokes, labels }), [adjust, filter, rot, flipH, flipV, strokes, labels]);
  const pushHistory = useCallback(() => {
    setHist((h) => [...h, snapshot()].slice(-MAX_HISTORY));
    setFuture([]);
  }, [snapshot]);

  const loadFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      setImg(image);
      setImgName(file.name.replace(/\.[^.]+$/, '') || 'photo');
      setAdjust(DEFAULT_ADJUST);
      setFilter(FILTERS[0]);
      setRot(0); setFlipH(false); setFlipV(false);
      setStrokes([]); setLabels([]); setCrop(null);
      setHist([]); setFuture([]);
      setSize({ w: image.naturalWidth, h: image.naturalHeight });
      URL.revokeObjectURL(url);
    };
    image.onerror = () => URL.revokeObjectURL(url);
    image.src = url;
  }, []);

  const render = useCallback(() => {
    const out = canvasRef.current;
    if (!out || !img) return;
    if (!baseRef.current) baseRef.current = document.createElement('canvas');
    const base = baseRef.current;
    let w = img.naturalWidth, h = img.naturalHeight;
    if (rot % 180 !== 0) { const sw = w; w = h; h = sw; }
    base.width = w; base.height = h;
    const bctx = base.getContext('2d')!;
    bctx.clearRect(0, 0, w, h);
    bctx.save();
    bctx.translate(w / 2, h / 2);
    bctx.rotate((rot * Math.PI) / 180);
    bctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    bctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    bctx.restore();

    out.width = w; out.height = h;
    const ctx = out.getContext('2d')!;
    ctx.clearRect(0, 0, w, h);
    const f: string[] = [];
    if (filter.css !== 'none') f.push(filter.css);
    if (adjust.brightness !== 100) f.push('brightness(' + (adjust.brightness / 100).toFixed(3) + ')');
    if (adjust.contrast !== 100) f.push('contrast(' + (adjust.contrast / 100).toFixed(3) + ')');
    if (adjust.saturation !== 100) f.push('saturate(' + (adjust.saturation / 100).toFixed(3) + ')');
    if (adjust.warmth !== 0) f.push('hue-rotate(' + adjust.warmth + 'deg)');
    if (adjust.blur > 0) f.push('blur(' + adjust.blur + 'px)');
    ctx.filter = f.length ? f.join(' ') : 'none';
    ctx.drawImage(base, 0, 0);
    ctx.filter = 'none';

    for (const s of strokes) {
      ctx.strokeStyle = s.color; ctx.lineWidth = s.width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(s.x0, s.y0); ctx.lineTo(s.x1, s.y1); ctx.stroke();
    }
    for (const l of labels) {
      ctx.font = '800 ' + l.size + 'px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillText(l.text, l.x + 3, l.y + 3);
      ctx.fillStyle = l.color; ctx.fillText(l.text, l.x, l.y);
    }
  }, [img, adjust, filter, rot, flipH, flipV, strokes, labels]);

  useEffect(() => {
    const id = requestAnimationFrame(render);
    return () => cancelAnimationFrame(id);
  }, [render]);

  const restore = useCallback((snap: Snapshot) => {
    setAdjust(snap.adjust); setFilter(snap.filter); setRot(snap.rot);
    setFlipH(snap.flipH); setFlipV(snap.flipV); setStrokes(snap.strokes); setLabels(snap.labels);
  }, []);

  const undo = () => {
    if (!hist.length) return;
    const last = hist[hist.length - 1];
    setFuture((fu) => [snapshot(), ...fu].slice(0, MAX_HISTORY));
    setHist(hist.slice(0, -1));
    restore(last);
  };
  const redo = () => {
    if (!future.length) return;
    const next = future[0];
    setHist((h) => [...h, snapshot()].slice(-MAX_HISTORY));
    setFuture(future.slice(1));
    restore(next);
  };

  const resetAll = () => {
    pushHistory();
    setAdjust(DEFAULT_ADJUST); setFilter(FILTERS[0]); setRot(0); setFlipH(false); setFlipV(false);
    setStrokes([]); setLabels([]); setCrop(null);
  };

  const toPoint = (ev: React.PointerEvent) => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return { x: ((ev.clientX - r.left) / r.width) * c.width, y: ((ev.clientY - r.top) / r.height) * c.height };
  };

  const onPointerDown = (ev: React.PointerEvent) => {
    if (!img) return;
    const p = toPoint(ev);
    if (tool === 'draw') {
      (ev.currentTarget as Element).setPointerCapture?.(ev.pointerId);
      pushHistory();
      setDrag(p);
      return;
    }
    if (tool === 'crop') {
      (ev.currentTarget as Element).setPointerCapture?.(ev.pointerId);
      setDrag(p);
      setCrop({ x: p.x, y: p.y, w: 0, h: 0 });
    }
  };

  const onPointerMove = (ev: React.PointerEvent) => {
    if (!img || !drag) return;
    const p = toPoint(ev);
    if (tool === 'draw') {
      setStrokes((s) => [...s, { x0: drag.x, y0: drag.y, x1: p.x, y1: p.y, color: brushColor, width: brushSize }]);
      setDrag(p);
      return;
    }
    if (tool === 'crop' && crop) {
      setCrop({ x: Math.min(drag.x, p.x), y: Math.min(drag.y, p.y), w: Math.abs(p.x - drag.x), h: Math.abs(p.y - drag.y) });
    }
  };

  const onPointerUp = () => setDrag(null);

  const addLabel = () => {
    if (!img || !labelText.trim()) return;
    pushHistory();
    const c = canvasRef.current!;
    setLabels((l) => [...l, { text: labelText.trim(), x: c.width * 0.06, y: c.height * 0.9, size: labelSize, color: labelColor }]);
  };

  const applyCrop = () => {
    if (!crop || !img) return;
    const c = canvasRef.current!;
    const x = Math.max(0, Math.round(crop.x));
    const y = Math.max(0, Math.round(crop.y));
    const w = Math.max(1, Math.round(Math.min(crop.w, c.width - x)));
    const h = Math.max(1, Math.round(Math.min(crop.h, c.height - y)));
    if (w < 4 || h < 4) { setCrop(null); return; }
    pushHistory();
    const cropped = document.createElement('canvas');
    cropped.width = w; cropped.height = h;
    cropped.getContext('2d')!.drawImage(c, x, y, w, h, 0, 0, w, h);
    const url = cropped.toDataURL('image/png');
    const image = new Image();
    image.onload = () => {
      setImg(image); setAdjust(DEFAULT_ADJUST); setFilter(FILTERS[0]);
      setRot(0); setFlipH(false); setFlipV(false); setStrokes([]); setLabels([]); setCrop(null);
      setSize({ w, h });
    };
    image.src = url;
  };

  const rotate = (dir: 1 | -1) => { pushHistory(); setRot((r) => (r + dir * 90 + 360) % 360); };
  const flip = (axis: 'h' | 'v') => { pushHistory(); if (axis === 'h') setFlipH((v) => !v); else setFlipV((v) => !v); };

  const download = async (type: 'png' | 'jpg') => {
    const c = canvasRef.current;
    if (!c || !img) return;
    setBusy(true);
    try {
      const mime = type === 'jpg' ? 'image/jpeg' : 'image/png';
      const blob = await new Promise<Blob>((resolve) => {
        if (mime === 'image/png') { c.toBlob((b) => resolve(b!), mime); return; }
        const flat = document.createElement('canvas');
        flat.width = c.width; flat.height = c.height;
        const cx = flat.getContext('2d')!;
        cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, flat.width, flat.height); cx.drawImage(c, 0, 0);
        flat.toBlob((b) => resolve(b!), mime, 0.92);
      });
      downloadBlob(blob, imgName + '-edited.' + type);
    } finally { setBusy(false); }
  };

  const tabs: { key: ToolKey; label: string }[] = [
    { key: 'adjust', label: e.adjust },
    { key: 'filters', label: e.filters },
    { key: 'draw', label: e.draw },
    { key: 'crop', label: e.crop },
    { key: 'transform', label: e.transform },
  ];

  const stageCursor = !img ? 'default' : tool === 'draw' || tool === 'crop' ? 'crosshair' : 'default';

  return (
    <>
      <WorkspaceActions>
        {!img ? (
          <button className="ws-act ws-act-primary" type="button" onClick={() => fileRef.current?.click()}><Icon name="image" size={14} />{uiText(locale, '选择照片', 'Choose a photo')}</button>
        ) : (
          <>
            <button className="ws-act" type="button" onClick={() => fileRef.current?.click()}><Icon name="image" size={14} />{e.replace}</button>
            <button className="ws-act" type="button" onClick={undo} disabled={!hist.length}>{e.undo}</button>
            <button className="ws-act" type="button" onClick={redo} disabled={!future.length}>{e.redo}</button>
            <button className="ws-act ws-act-copy" type="button" onClick={() => download('jpg')} disabled={busy}>JPG</button>
            <button className="ws-act ws-act-primary" type="button" onClick={() => download('png')} disabled={busy}><Icon name="download" size={14} />{busy ? c.running : c.export}</button>
          </>
        )}
      </WorkspaceActions>
      <WorkspaceStatus>
        <i className="ws-status-dot" data-tone={img ? 'ok' : undefined} aria-hidden />
        {img ? `${imgName} · ${size.w}×${size.h}` : (uiText(locale, '选择一张图片开始编辑', 'Choose a photo to edit'))}
      </WorkspaceStatus>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(ev) => { const f = ev.target.files?.[0]; if (f) loadFile(f); ev.currentTarget.value = ''; }}
      />

      <div className="ws-main">
        {!img ? (
          <div className="ws-panes ws-panes--single">
            <WsPanel className="ws-panel--upload" title={uiText(locale, '选择图片', 'Choose a photo')}>
              <div className="ws-drop-body ws-drop-body--hero">
                <div
                  className="pe-empty ws-photo-empty"
                  role="button"
                  tabIndex={0}
                  onClick={() => fileRef.current?.click()}
                  onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); fileRef.current?.click(); } }}
                  onDragOver={(ev) => { ev.preventDefault(); ev.currentTarget.dataset.dragging = 'true'; }}
                  onDragLeave={(ev) => { ev.currentTarget.dataset.dragging = 'false'; }}
                  onDrop={(ev) => { ev.preventDefault(); ev.currentTarget.dataset.dragging = 'false'; const f = ev.dataTransfer.files?.[0]; if (f) loadFile(f); }}
                >
                  <span className="pe-empty-icon"><Icon name="image" size={26} /></span>
                  <strong>{e.drop}</strong>
                  <span>{e.none}</span>
                </div>
              </div>
            </WsPanel>
          </div>
        ) : (
          <div className="ws-panes ws-panes--single">
            <WsPanel title={uiText(locale, '画布', 'Canvas')} meta={`${size.w}×${size.h}`}>
              <div className="pe-stage ws-photo-stage">
                <canvas
                  ref={canvasRef}
                  className="pe-canvas"
                  style={{ cursor: stageCursor }}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerCancel={onPointerUp}
                />
                {tool === 'crop' && crop && canvasRef.current && (
                  <div className="pe-crop-box"
                    style={{
                      left: (crop.x / canvasRef.current.width) * 100 + '%',
                      top: (crop.y / canvasRef.current.height) * 100 + '%',
                      width: (crop.w / canvasRef.current.width) * 100 + '%',
                      height: (crop.h / canvasRef.current.height) * 100 + '%',
                    }}
                  />
                )}
              </div>
            </WsPanel>
          </div>
        )}
      </div>

      <WsAside label={uiText(locale, '编辑工具', 'Editing tools')}>
        {!img ? (
          <>
            <WsSection title={uiText(locale, '开始编辑', 'Get started')}>
              <p className="ws-aside-hint">{uiText(locale, '选择一张照片后，这里会出现调整、滤镜、涂鸦、裁剪和变换工具。所有处理都在本地完成。', 'Choose a photo and the adjust, filter, draw, crop and transform tools appear here. Everything is processed locally.')}</p>
              <button className="btn btn-primary ws-btn-full" type="button" onClick={() => fileRef.current?.click()}><Icon name="image" size={14} />{uiText(locale, '选择照片', 'Choose a photo')}</button>
            </WsSection>
            <WsSection title={uiText(locale, '支持格式', 'Formats')}>
              <p className="ws-aside-hint">JPEG · PNG · WebP · AVIF · GIF</p>
            </WsSection>
            <WsSection title={c.about}>
              <dl className="ws-about"><div><dt>ID</dt><dd className="mono">photo-editor</dd></div><div><dt>{c.outputType}</dt><dd>PNG · JPG</dd></div></dl>
            </WsSection>
          </>
        ) : (
          <>
          <WsSection title={uiText(locale, '工具', 'Tools')}>
            <div className="pe-tabs" role="tablist">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={tool === tab.key}
                  className="pe-tab"
                  data-active={tool === tab.key}
                  onClick={() => setTool(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </WsSection>

          <WsSection title={tabs.find((tab) => tab.key === tool)?.label ?? (uiText(locale, '设置', 'Settings'))}>
            {tool === 'adjust' && (
              <div className="pe-controls">
                <Range label={e.brightness} value={adjust.brightness} min={0} max={200} onChange={(v) => setAdjust({ ...adjust, brightness: v })} onCommit={pushHistory} />
                <Range label={e.contrast} value={adjust.contrast} min={0} max={200} onChange={(v) => setAdjust({ ...adjust, contrast: v })} onCommit={pushHistory} />
                <Range label={e.saturation} value={adjust.saturation} min={0} max={200} onChange={(v) => setAdjust({ ...adjust, saturation: v })} onCommit={pushHistory} />
                <Range label={e.exposure} value={adjust.warmth} min={-60} max={60} onChange={(v) => setAdjust({ ...adjust, warmth: v })} onCommit={pushHistory} />
                <Range label={e.blur} value={adjust.blur} min={0} max={20} onChange={(v) => setAdjust({ ...adjust, blur: v })} onCommit={pushHistory} />
              </div>
            )}

            {tool === 'filters' && (
              <div className="pe-filter-grid">
                {FILTERS.map((f) => (
                  <button
                    key={f.name}
                    type="button"
                    className="pe-filter"
                    data-active={filter.name === f.name}
                    onClick={() => { pushHistory(); setFilter(f); }}
                  >
                    <span className="pe-filter-swatch" style={{ background: 'linear-gradient(135deg, #f7c59f, #6c9bd2 55%, #2e2e3a)' }} />
                    <span>{f.name}</span>
                  </button>
                ))}
              </div>
            )}

            {tool === 'draw' && (
              <div className="pe-controls">
                <div className="pe-row">
                  <label className="pe-color"><span>{e.color}</span><input type="color" value={brushColor} onChange={(ev) => setBrushColor(ev.target.value)} /></label>
                  <Range label={e.brushSize} value={brushSize} min={2} max={64} onChange={setBrushSize} />
                </div>
                <div className="pe-row">
                  <div className="field" style={{ flex: 1, minWidth: 160 }}>
                    <span>{e.text}</span>
                    <input className="input" value={labelText} onChange={(ev) => setLabelText(ev.target.value)} placeholder={e.text} />
                  </div>
                  <Range label={e.size} value={labelSize} min={16} max={160} onChange={setLabelSize} />
                </div>
                <div className="pe-row">
                  <label className="pe-color"><span>{e.color}</span><input type="color" value={labelColor} onChange={(ev) => setLabelColor(ev.target.value)} /></label>
                  <button className="btn btn-primary" type="button" onClick={addLabel}>{e.addText}</button>
                </div>
              </div>
            )}

            {tool === 'crop' && (
              <div className="pe-controls">
                <p className="hint">{e.cropHint}</p>
                <div className="pe-row">
                  <button className="btn btn-primary" type="button" onClick={applyCrop} disabled={!crop || crop.w < 4}>{e.cropApply}</button>
                  <button className="btn" type="button" onClick={() => setCrop(null)}>{e.cropCancel}</button>
                </div>
              </div>
            )}

            {tool === 'transform' && (
              <div className="pe-controls">
                <div className="pe-row">
                  <button className="btn" type="button" onClick={() => rotate(-1)}>{e.rotateL}</button>
                  <button className="btn" type="button" onClick={() => rotate(1)}>{e.rotateR}</button>
                  <button className="btn" type="button" onClick={() => flip('h')}>{e.flipH}</button>
                  <button className="btn" type="button" onClick={() => flip('v')}>{e.flipV}</button>
                </div>
                <div className="pe-row">
                  <button className="btn" type="button" onClick={() => { pushHistory(); setFilter(FILTERS[3]); }}>{e.grayscale}</button>
                  <button className="btn" type="button" onClick={() => { pushHistory(); setFilter(FILTERS[1]); }}>{e.sepia}</button>
                  <button className="btn" type="button" onClick={() => { pushHistory(); setAdjust({ ...adjust, brightness: 200 - adjust.brightness }); }}>{e.invert}</button>
                </div>
              </div>
            )}
          </WsSection>

          <WsSection title={c.actions}>
            <button className="btn btn-primary ws-btn-full" type="button" onClick={() => download('png')} disabled={busy}>
              <Icon name="download" size={15} />{busy ? t.common.working : e.download}
            </button>
            <button className="btn ws-btn-full" type="button" onClick={() => download('jpg')} disabled={busy}>
              <Icon name="download" size={15} />{e.downloadJpg}
            </button>
            <button className="btn ws-btn-full" type="button" onClick={resetAll}>{e.reset}</button>
          </WsSection>
          </>
        )}
        </WsAside>
    </>
  );
}

function Range({
  label, value, min, max, onChange, onCommit,
}: { label: string; value: number; min: number; max: number; onChange: (v: number) => void; onCommit?: () => void }) {
  return (
    <label className="field pe-range">
      <span>{label} <b>{Math.round(value)}</b></span>
      <input type="range" min={min} max={max} value={value} onPointerDown={() => onCommit?.()} onChange={(ev) => onChange(Number(ev.target.value))} />
    </label>
  );
}