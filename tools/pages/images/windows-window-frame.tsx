'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface WinOut { blob: Blob; width: number; height: number; }

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((ch) => ch + ch).join('') : h.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [11, 31, 102];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const rgb = (c: number[]) => `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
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

async function renderWindow(file: File, opts: { frame: number; color: string; title: string }): Promise<WinOut> {
  const bmp = await createImageBitmap(file);
  const frame = Math.max(1, Math.min(60, Math.round(opts.frame)));
  const bar = Math.max(30, Math.round(frame * 2.4));
  const W = bmp.width + frame * 2;
  const H = bmp.height + bar + frame * 2;
  const radius = Math.max(8, Math.min(16, Math.round(frame * 0.9)));
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const base = hexToRgb(opts.color);
  const dark = luma(base) < 0.55;
  const fg = dark ? '#ffffff' : '#111111';
  ctx.save();
  roundPath(ctx, 0, 0, W, H, radius);
  ctx.clip();
  ctx.fillStyle = rgb(base);
  ctx.fillRect(0, 0, W, H);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, frame, bar + frame);
  bmp.close();
  ctx.fillStyle = rgb(base);
  ctx.fillRect(0, 0, W, bar);
  ctx.fillStyle = dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)';
  ctx.fillRect(0, bar - 1, W, 1);
  const iconSize = Math.max(10, Math.round(bar * 0.42));
  const iconX = Math.max(10, Math.round(frame * 0.8)) + 4;
  const iconY = Math.round((bar - iconSize) / 2);
  ctx.fillStyle = fg;
  roundPath(ctx, iconX, iconY, iconSize, iconSize, Math.round(iconSize * 0.22));
  ctx.fill();
  ctx.fillStyle = rgb(base);
  ctx.fillRect(iconX + iconSize * 0.24, iconY + iconSize * 0.24, iconSize * 0.52, iconSize * 0.16);
  ctx.fillRect(iconX + iconSize * 0.24, iconY + iconSize * 0.46, iconSize * 0.52, iconSize * 0.16);
  const controlsW = Math.round(bar * 2.9);
  const textX = iconX + iconSize + 10;
  const maxTextW = W - textX - controlsW - 12;
  const title = opts.title.trim() || 'Untitled';
  const fontOf = (size: number) => `600 ${size}px "Segoe UI", ui-sans-serif, system-ui, sans-serif`;
  let fs = Math.max(12, Math.round(bar * 0.42));
  ctx.fillStyle = fg;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = fontOf(fs);
  while (fs > 9 && ctx.measureText(title).width > maxTextW) { fs -= 1; ctx.font = fontOf(fs); }
  if (maxTextW > 20) ctx.fillText(title, textX, bar / 2 + 0.5);
  const cw = Math.round(bar * 0.95);
  const cx = W - controlsW;
  const glyph = Math.max(4, Math.round(bar * 0.18));
  ctx.strokeStyle = fg;
  ctx.lineWidth = Math.max(1.2, bar * 0.045);
  ctx.lineCap = 'round';
  let gx = cx + cw * 0.5;
  const gy = bar / 2;
  ctx.beginPath();
  ctx.moveTo(gx - glyph / 2, gy + glyph / 4);
  ctx.lineTo(gx + glyph / 2, gy + glyph / 4);
  ctx.stroke();
  gx = cx + cw * 1.5;
  ctx.strokeRect(gx - glyph / 2, gy - glyph / 2, glyph, glyph);
  gx = cx + cw * 2.5;
  ctx.beginPath();
  ctx.moveTo(gx - glyph / 2, gy - glyph / 2);
  ctx.lineTo(gx + glyph / 2, gy + glyph / 2);
  ctx.moveTo(gx + glyph / 2, gy - glyph / 2);
  ctx.lineTo(gx - glyph / 2, gy + glyph / 2);
  ctx.stroke();
  ctx.restore();
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/png'));
  return { blob, width: W, height: H };
}

/** Windows Window Frame: wrap a screenshot in a Windows-style title bar with minimise / maximise / close buttons. */
export default function WindowsWindowFramePage({ locale }: PageProps) {
  const tool = useTool('windows-window-frame');
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [out, setOut] = useState<WinOut | null>(null);
  const [outUrl, setOutUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [titleText, setTitleText] = useState('Untitled - Notepad');
  const file = tool.files[0];
  const frame = Number(tool.opts.width ?? 12);
  const color = String(tool.opts.color ?? '#0b1f66');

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
      void renderWindow(file, { frame, color, title: titleText })
        .then((next) => { if (alive) setOut(next); })
        .catch((e) => { if (alive) { setOut(null); setErr(e instanceof Error ? e.message : String(e)); } })
        .finally(() => { if (alive) setBusy(false); });
    }, 180);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [file, frame, color, titleText, tool.spec]);

  useEffect(() => {
    if (!out) { setOutUrl(''); return; }
    const url = URL.createObjectURL(out.blob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [out]);

  if (!tool.spec) return <ToolLoading />;
  const hasFile = Boolean(file);
  const download = () => { if (out) downloadBlob(out.blob, 'windows-window-frame.png'); };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!out} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={err ? 'error' : out ? 'ok' : undefined}>
        {err ? err : !hasFile ? c.dropHint : busy ? c.running : out ? `windows-window-frame.png · ${out.width}×${out.height} · ${formatBytes(out.blob.size)}` : c.emptyResultTitle}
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
              title={uiText(locale, '窗口效果', 'Window frame')}
              meta={out ? `${out.width}×${out.height}` : busy ? c.running : undefined}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={download}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outUrl ? (
                <div className="ws-drop-body"><div className="ws-preview-fill"><img src={outUrl} alt="windows-window-frame.png" /></div></div>
              ) : (
                <WsEmpty icon="image" title={busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '窗口外观', 'Window look')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="width" />
            <FieldControl tool={tool} locale={locale} name="color" />
          </div>
          <label className="ws-field" style={{ marginTop: 12 }}>
            <span className="ws-field-label">{uiText(locale, '标题栏文字', 'Title bar text')}</span>
            <input className="ws-input" type="text" value={titleText} placeholder="Untitled" onChange={(e) => setTitleText(e.target.value)} />
          </label>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '自动绘制最小化、最大化和关闭按钮，圆角外为透明。', 'Minimise, maximise and close glyphs are drawn automatically; corners outside the radius stay transparent.')}</p>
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
