'use client';

import { useEffect, useRef, useState } from 'react';
import { uiText } from '@/lib/custom-i18n';
import { DropZone } from '@/components/DropZone';
import { downloadBlob, formatBytes } from '@/lib/format';
import type { Locale } from '@/lib/i18n';
import { wsCopy } from '@/lib/ws-copy';
import { Icon } from '@/components/icons';
import { WorkspaceActions, WorkspaceStatus, WsAside, WsEmpty, WsPanel, WsSection, WsSwitch } from '@/components/Workspace';

type Anchor = 'tl' | 'tc' | 'tr' | 'ml' | 'mc' | 'mr' | 'bl' | 'bc' | 'br';
const ANCHORS: Anchor[] = ['tl', 'tc', 'tr', 'ml', 'mc', 'mr', 'bl', 'bc', 'br'];

async function render(file: File, opts: { text: string; anchor: Anchor; sizePct: number; opacity: number; color: string; angle: number; tile: boolean }) {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const base = Math.min(canvas.width, canvas.height);
  const fontSize = Math.max(10, Math.round((base * opts.sizePct) / 100));
  const pad = Math.round(base * 0.04);
  ctx.globalAlpha = Math.max(0.05, Math.min(1, opts.opacity / 100));
  ctx.fillStyle = opts.color;
  ctx.strokeStyle = 'rgba(0,0,0,.28)';
  ctx.lineWidth = Math.max(1, fontSize / 22);
  ctx.font = '700 ' + fontSize + 'px ui-sans-serif, system-ui, sans-serif';
  ctx.textBaseline = 'alphabetic';
  if (opts.tile) {
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((opts.angle * Math.PI) / 180);
    const stepX = ctx.measureText(opts.text).width + fontSize * 2;
    const stepY = fontSize * 3.4;
    for (let y = -canvas.height; y <= canvas.height; y += stepY)
      for (let x = -canvas.width; x <= canvas.width; x += stepX) {
        ctx.fillText(opts.text, x, y);
        ctx.strokeText(opts.text, x, y);
      }
    ctx.restore();
  } else {
    const spots: Record<Anchor, { x: number; y: number; align: CanvasTextAlign }> = {
      tl: { x: pad, y: pad + fontSize, align: 'left' },
      tc: { x: canvas.width / 2, y: pad + fontSize, align: 'center' },
      tr: { x: canvas.width - pad, y: pad + fontSize, align: 'right' },
      ml: { x: pad, y: canvas.height / 2, align: 'left' },
      mc: { x: canvas.width / 2, y: canvas.height / 2, align: 'center' },
      mr: { x: canvas.width - pad, y: canvas.height / 2, align: 'right' },
      bl: { x: pad, y: canvas.height - pad, align: 'left' },
      bc: { x: canvas.width / 2, y: canvas.height - pad, align: 'center' },
      br: { x: canvas.width - pad, y: canvas.height - pad, align: 'right' },
    };
    const spot = spots[opts.anchor];
    ctx.textAlign = spot.align;
    ctx.save();
    ctx.translate(spot.x, spot.y);
    ctx.rotate((opts.angle * Math.PI) / 180);
    ctx.fillText(opts.text, 0, 0);
    ctx.strokeText(opts.text, 0, 0);
    ctx.restore();
  }
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode this image'))), 'image/png'));
}

export function ImageWatermark({ locale }: { locale: Locale }) {
  const c = wsCopy(locale);
  const zh = locale === 'zh';
  const [file, setFile] = useState<File | null>(null);
  const [origUrl, setOrigUrl] = useState('');
  const [text, setText] = useState('jellykit');
  const [anchor, setAnchor] = useState<Anchor>('br');
  const [sizePct, setSizePct] = useState(6);
  const [opacity, setOpacity] = useState(60);
  const [color, setColor] = useState('#ffffff');
  const [angle, setAngle] = useState(0);
  const [tile, setTile] = useState(false);
  const [preview, setPreview] = useState('');
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  const urlRef = useRef('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!file) { setOrigUrl(''); return; }
    const url = URL.createObjectURL(file);
    setOrigUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!file) { setPreview(''); setOutBlob(null); return; }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setBusy(true); setError('');
      try {
        const blob = await render(file, { text, anchor, sizePct, opacity, color, angle, tile });
        if (cancelled) return;
        const url = URL.createObjectURL(blob);
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        urlRef.current = url;
        setOutBlob(blob);
        setPreview(url);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      } finally { if (!cancelled) setBusy(false); }
    }, 160);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [file, text, anchor, sizePct, opacity, color, angle, tile, tick]);

  const download = () => {
    if (!file || !outBlob) return;
    downloadBlob(outBlob, file.name.replace(/\.[^.]+$/, '') + '-watermark.png');
  };

  return (
    <>
      <WorkspaceActions>
        <button className="ws-act" type="button" disabled={!file || busy} onClick={() => setTick((v) => v + 1)}>{busy ? c.running : c.apply}</button>
        <button className="ws-act ws-act-copy" type="button" disabled><Icon name="copy" size={14} />{c.copy}</button>
        <button className="ws-act ws-act-primary" type="button" disabled={!outBlob} onClick={download}><Icon name="download" size={14} />{c.export}</button>
      </WorkspaceActions>
      <WorkspaceStatus><i className="ws-status-dot" data-tone={error ? 'error' : outBlob ? 'ok' : undefined} aria-hidden />{error ? error : file ? `${file.name} · ${formatBytes(file.size)}${outBlob ? ` → ${formatBytes(outBlob.size)}` : ''}` : (uiText(locale, '拖入图片添加水印', 'Drop an image to watermark'))}</WorkspaceStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!file ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!file ? 'ws-panel--upload' : ''}
            title={uiText(locale, '原图', 'Original')}
            meta={file ? formatBytes(file.size) : undefined}
            tools={file ? <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => setFile(null)}><Icon name="trash" size={15} /></button> : undefined}
          >
            <div className={'ws-drop-body' + (!file ? ' ws-drop-body--hero' : '')}>
              {!file ? (
                <DropZone accept="image/*" label={uiText(locale, '拖入图片加文字水印', 'Drop an image to watermark')} hint={uiText(locale, 'PNG / JPEG / WebP', 'PNG / JPEG / WebP')} onFiles={(files) => setFile(files[0] ?? null)} />
              ) : (
                <div className="ws-preview-fill"><img src={origUrl} alt={file.name} /></div>
              )}
            </div>
          </WsPanel>
          {file && (<WsPanel title={uiText(locale, '水印预览', 'Watermarked')} meta={outBlob ? formatBytes(outBlob.size) : undefined}>
            {preview ? (
              <div className="ws-drop-body">
                <div className="ws-preview-fill"><img src={preview} alt="preview" /></div>
              </div>
            ) : (
              <WsEmpty icon="wand" title={busy ? c.running : c.emptyResultTitle} body={uiText(locale, '选择图片并设置水印后，这里会实时显示效果。', 'Choose an image and set the watermark to see the live preview.')} />
            )}
          </WsPanel>)}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '水印', 'Watermark')}>
          <label className="ws-field">
            <span className="ws-field-label">{uiText(locale, '水印文字', 'Watermark text')}</span>
            <input className="ws-input" value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <div className="ws-field" style={{ marginTop: 12 }}>
            <span className="ws-field-label">{uiText(locale, '位置', 'Position')}</span>
            <div className="ws-anchor-grid">
              {ANCHORS.map((a) => (
                <button key={a} type="button" className="ws-anchor" data-on={anchor === a} onClick={() => setAnchor(a)}>{a.toUpperCase()}</button>
              ))}
            </div>
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '样式', 'Style')}>
          <label className="ws-field">
            <span className="ws-field-label">{uiText(locale, '字号', 'Size')}<b>{sizePct}%</b></span>
            <input className="ws-range" type="range" min={2} max={20} value={sizePct} onChange={(e) => setSizePct(Number(e.target.value))} />
          </label>
          <label className="ws-field" style={{ marginTop: 10 }}>
            <span className="ws-field-label">{uiText(locale, '不透明度', 'Opacity')}<b>{opacity}%</b></span>
            <input className="ws-range" type="range" min={5} max={100} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} />
          </label>
          <label className="ws-field" style={{ marginTop: 10 }}>
            <span className="ws-field-label">{uiText(locale, '旋转', 'Rotation')}<b>{angle}°</b></span>
            <input className="ws-range" type="range" min={-90} max={90} value={angle} onChange={(e) => setAngle(Number(e.target.value))} />
          </label>
          <div style={{ marginTop: 12 }}>
            <WsSwitch checked={tile} onChange={setTile} label={uiText(locale, '平铺水印', 'Tile the watermark')} />
          </div>
          <label className="ws-field" style={{ marginTop: 12 }}>
            <span className="ws-field-label">{uiText(locale, '颜色', 'Colour')}</span>
            <input className="ws-input ws-color" type="color" value={color} onChange={(e) => setColor(e.target.value)} />
          </label>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outBlob} onClick={download}><Icon name="download" size={14} />{uiText(locale, '下载 PNG', 'Download PNG')}</button>
        </WsSection>
      </WsAside>
    </>
  );
}
