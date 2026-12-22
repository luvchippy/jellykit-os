'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection, WsSwitch } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface StudioOut { blob: Blob; width: number; height: number; }

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((ch) => ch + ch).join('') : h.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [53, 84, 245];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgba = (c: number[], a = 1) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;
const luma = (c: number[]) => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;

function roundPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

async function renderStudio(file: File, opts: { caption: string; bg: string; padding: number; radius: number; shadow: boolean; gradient: boolean }): Promise<StudioOut> {
  const bmp = await createImageBitmap(file);
  const pad = Math.max(0, Math.min(200, Math.round(opts.padding)));
  const radius = Math.max(0, Math.min(80, Math.round(opts.radius)));
  const caption = opts.caption.trim();
  const fontSize = Math.max(14, Math.round(Math.min(bmp.width, 1600) * 0.032));
  const capH = caption ? Math.round(fontSize * 2.6) : 0;
  const W = bmp.width + pad * 2;
  const H = bmp.height + pad * 2 + capH;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const base = hexToRgb(opts.bg);
  if (opts.gradient) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, rgba(mix(base, [255, 255, 255], 0.55)));
    g.addColorStop(1, rgba(mix(base, [0, 0, 0], 0.15)));
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = rgba(base);
  }
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  if (opts.shadow) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.38)';
    ctx.shadowBlur = Math.max(14, pad * 0.6);
    ctx.shadowOffsetY = Math.max(6, pad * 0.22);
  }
  roundPath(ctx, pad, pad, bmp.width, bmp.height, radius);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundPath(ctx, pad, pad, bmp.width, bmp.height, radius);
  ctx.clip();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, pad, pad);
  ctx.restore();
  bmp.close();
  if (caption) {
    const dark = luma(base) < 0.55;
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.94)' : 'rgba(17,17,17,0.9)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontOf = (size: number) => `600 ${size}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`;
    let fs = fontSize;
    const maxW = W - pad * 2 - 24;
    ctx.font = fontOf(fs);
    while (fs > 10 && ctx.measureText(caption).width > maxW) { fs -= 1; ctx.font = fontOf(fs); }
    ctx.fillText(caption, W / 2, pad + bmp.height + (pad + capH) / 2);
  }
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/png'));
  return { blob, width: W, height: H };
}

/** Screenshot Studio: frame a screenshot with padding, rounded corners, gradient background, shadow and a caption. */
export default function ScreenshotStudioPage({ locale }: PageProps) {
  const tool = useTool('screenshot-studio');
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [out, setOut] = useState<StudioOut | null>(null);
  const [outUrl, setOutUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [padding, setPadding] = useState(64);
  const [radius, setRadius] = useState(16);
  const [shadow, setShadow] = useState(true);
  const [gradient, setGradient] = useState(false);
  const file = tool.files[0];
  const caption = String(tool.opts.content ?? '');
  const bg = String(tool.opts.background ?? '#ffffff');

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!file || !tool.spec) { setOut(null); setBusy(false); setErr(''); return; }
    let alive = true;
    setBusy(true);
    setErr('');
    const timer = window.setTimeout(() => {
      void renderStudio(file, { caption, bg, padding, radius, shadow, gradient })
        .then((next) => { if (alive) setOut(next); })
        .catch((e) => { if (alive) { setOut(null); setErr(e instanceof Error ? e.message : String(e)); } })
        .finally(() => { if (alive) setBusy(false); });
    }, 180);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [file, caption, bg, padding, radius, shadow, gradient, tool.spec]);

  useEffect(() => {
    if (!out) { setOutUrl(''); return; }
    const url = URL.createObjectURL(out.blob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [out]);

  if (!tool.spec) return <ToolLoading />;
  const hasFile = Boolean(file);
  const download = () => { if (out) downloadBlob(out.blob, 'screenshot-studio.png'); };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!out} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={err ? 'error' : out ? 'ok' : undefined}>
        {err ? err : !hasFile ? c.dropHint : busy ? c.running : out ? `screenshot-studio.png · ${out.width}×${out.height} · ${formatBytes(out.blob.size)}` : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '截图原图', 'Screenshot')}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'image/*'}
                label={uiText(locale, '拖入截图，或点击选择', 'Drop a screenshot, or click to choose')}
                hint={c.dropHint}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {srcUrl ? <div className="ws-preview-fill"><img src={srcUrl} alt={file?.name ?? ''} /></div> : null}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel
              title={uiText(locale, '美化结果', 'Framed result')}
              meta={out ? `${out.width}×${out.height}` : busy ? c.running : undefined}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={download}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outUrl ? (
                <div className="ws-drop-body"><div className="ws-preview-fill"><img src={outUrl} alt="screenshot-studio.png" /></div></div>
              ) : (
                <WsEmpty icon="image" title={busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Caption')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="content" />
          </div>
        </WsSection>
        <WsSection title={specText(locale, 'Background')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="background" />
          </div>
          <div style={{ marginTop: 10 }}>
            <WsSwitch checked={gradient} onChange={setGradient} label={uiText(locale, '渐变背景', 'Gradient background')} />
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '留白与圆角', 'Padding & radius')}>
          <label className="ws-field">
            <span className="ws-field-label">{uiText(locale, '留白', 'Padding')}<b>{padding}px</b></span>
            <input className="ws-range" type="range" min={0} max={200} step={4} value={padding} onChange={(e) => setPadding(Number(e.target.value))} />
          </label>
          <label className="ws-field" style={{ marginTop: 12 }}>
            <span className="ws-field-label">{uiText(locale, '圆角', 'Corner radius')}<b>{radius}px</b></span>
            <input className="ws-range" type="range" min={0} max={60} step={1} value={radius} onChange={(e) => setRadius(Number(e.target.value))} />
          </label>
        </WsSection>
        <WsSection title={uiText(locale, '阴影', 'Shadow')}>
          <WsSwitch checked={shadow} onChange={setShadow} label={uiText(locale, '投影', 'Drop shadow')} />
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!out} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!hasFile} onClick={tool.clear}>
            <Icon name="trash" size={14} />{c.reset}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
