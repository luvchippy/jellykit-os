'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection, WsSwitch } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const SIZES = [16, 32, 48, 64, 180, 192, 512];
const PRESETS = ['A', 'JK', '★', '🚀', '❤️'];
type Shape = 'square' | 'rounded' | 'circle';
interface IconOut { size: number; blob: Blob; }

function roundedPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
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

function renderIcon(size: number, text: string, bg: string, fg: string, shape: Shape, transparent: boolean): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  if (!transparent) {
    ctx.fillStyle = bg;
    if (shape === 'circle') { ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2); ctx.fill(); }
    else if (shape === 'rounded') { roundedPath(ctx, 0, 0, size, size, size * 0.22); ctx.fill(); }
    else ctx.fillRect(0, 0, size, size);
  }
  const chars = [...text].length;
  const emoji = /\p{Extended_Pictographic}/u.test(text);
  const px = Math.round(size * (emoji ? 0.62 : chars > 2 ? 0.34 : chars === 2 ? 0.46 : 0.6));
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${px}px ui-sans-serif, system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
  ctx.fillText(text, size / 2, size * 0.54);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/png'));
}

/** Letter / Emoji Favicon: draw a letter, initials or emoji into every favicon size, plus a real favicon.ico. */
export default function TextFaviconPage({ locale }: PageProps) {
  const tool = useTool('text-favicon');
  const c = wsCopy(locale);
  const [bg, setBg] = useState('#3554f5');
  const [fg, setFg] = useState('#ffffff');
  const [shape, setShape] = useState<Shape>('rounded');
  const [transparent, setTransparent] = useState(false);
  const [icons, setIcons] = useState<IconOut[]>([]);
  const [urls, setUrls] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const letter = (tool.text || 'A').trim() || 'A';

  useEffect(() => {
    if (!tool.spec) return;
    let alive = true;
    setBusy(true);
    setErr('');
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const list: IconOut[] = [];
          for (const size of SIZES) list.push({ size, blob: await renderIcon(size, letter, bg, fg, shape, transparent) });
          if (alive) setIcons(list);
        } catch (e) {
          if (alive) { setIcons([]); setErr(e instanceof Error ? e.message : String(e)); }
        } finally {
          if (alive) setBusy(false);
        }
      })();
    }, 120);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [tool.spec, letter, bg, fg, shape, transparent]);

  useEffect(() => {
    if (!icons.length) { setUrls({}); return; }
    const map: Record<number, string> = {};
    icons.forEach((ic) => { map[ic.size] = URL.createObjectURL(ic.blob); });
    setUrls(map);
    return () => { Object.values(map).forEach((u) => URL.revokeObjectURL(u)); };
  }, [icons]);

  if (!tool.spec) return <ToolLoading />;

  const downloadAll = () => { icons.forEach((ic) => downloadBlob(ic.blob, `icon-${ic.size}.png`)); };
  const downloadIco = async () => {
    const picks = icons.filter((ic) => ic.size === 16 || ic.size === 32 || ic.size === 48);
    if (!picks.length) return;
    const parts = await Promise.all(picks.map(async (ic) => ({ size: ic.size, data: await ic.blob.arrayBuffer() })));
    const header = new ArrayBuffer(6);
    const hv = new DataView(header);
    hv.setUint16(0, 0, true);
    hv.setUint16(2, 1, true);
    hv.setUint16(4, parts.length, true);
    let offset = 6 + 16 * parts.length;
    const entries: Uint8Array<ArrayBuffer>[] = [];
    for (const p of parts) {
      const entry = new Uint8Array(16);
      const dv = new DataView(entry.buffer);
      entry[0] = p.size >= 256 ? 0 : p.size;
      entry[1] = p.size >= 256 ? 0 : p.size;
      dv.setUint16(4, 1, true);
      dv.setUint16(6, 32, true);
      dv.setUint32(8, p.data.byteLength, true);
      dv.setUint32(12, offset, true);
      entries.push(entry);
      offset += p.data.byteLength;
    }
    downloadBlob(new Blob([header, ...entries, ...parts.map((p) => p.data)], { type: 'image/x-icon' }), 'favicon.ico');
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!icons.length} onClick={() => void downloadIco()}>
          <Icon name="download" size={14} />favicon.ico
        </button>
      </ToolActions>
      <ToolStatus tone={err ? 'error' : icons.length ? 'ok' : undefined}>
        {err ? err : busy ? c.running : icons.length ? `${icons.length} PNG + favicon.ico · ${letter}` : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={uiText(locale, '字母 / 表情', 'Letter / Emoji')}
            meta={`${[...letter].length}`}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => tool.setText('')}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <div className="ws-drop-body">
              <label className="ws-field">
                <span className="ws-field-label">{uiText(locale, '输入字母、缩写或表情', 'Type a letter, initials or emoji')}</span>
                <input className="ws-input" value={tool.text} maxLength={8} placeholder="A / JK / 😀" onChange={(e) => tool.setText(e.target.value)} />
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {PRESETS.map((p) => (
                  <button key={p} className="ws-mini-btn" type="button" onClick={() => tool.setText(p)}>{p}</button>
                ))}
              </div>
              <div className="ws-preview-fill" style={{ minHeight: 240 }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
                  {urls[512] ? <img src={urls[512]} alt="icon-512" style={{ width: 168, height: 168, borderRadius: 30, boxShadow: 'var(--sh)' }} /> : <span className="ws-spinner" aria-hidden />}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 14px', borderRadius: 10, background: 'var(--surface)', border: '1px solid var(--edge)', boxShadow: 'var(--sh-sm)' }}>
                    {urls[16] ? <img src={urls[16]} alt="icon-16" width={16} height={16} /> : null}
                    <span style={{ fontSize: 12.5, fontWeight: 600 }}>example.com</span>
                  </div>
                </div>
              </div>
            </div>
          </WsPanel>
          <WsPanel
            title={uiText(locale, '图标尺寸', 'Icon sizes')}
            meta={`${icons.length}`}
            tools={icons.length ? (
              <button className="ws-icon-btn" type="button" title={c.downloadAll} aria-label={c.downloadAll} onClick={downloadAll}>
                <Icon name="download" size={15} />
              </button>
            ) : undefined}
          >
            <div className="ws-drop-body">
              {icons.length ? (
                <div className="ws-filelist">
                  {icons.map((ic) => (
                    <div className="ws-file-row" key={ic.size}>
                      <span className="ws-file-name">
                        {urls[ic.size] ? <img src={urls[ic.size]} alt="" width={Math.min(ic.size, 28)} height={Math.min(ic.size, 28)} style={{ borderRadius: 6, flex: 'none' }} /> : null}
                        icon-{ic.size}.png
                      </span>
                      <span className="ws-file-actions">
                        <span className="hint">{ic.size}×{ic.size} · {formatBytes(ic.blob.size)}</span>
                        <button className="ws-mini-btn" type="button" aria-label={c.download} title={c.download} onClick={() => downloadBlob(ic.blob, `icon-${ic.size}.png`)}><Icon name="download" size={12} /></button>
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="tk-empty-hint">{busy ? c.running : c.emptyResultTitle}</div>
              )}
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '颜色', 'Colours')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Background')}</span>
              <input className="ws-input ws-color" type="color" value={bg} onChange={(e) => setBg(e.target.value)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Text colour')}</span>
              <input className="ws-input ws-color" type="color" value={fg} onChange={(e) => setFg(e.target.value)} />
            </label>
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '形状', 'Shape')}>
          <div className="ws-seg" role="radiogroup" aria-label={uiText(locale, '形状', 'Shape')}>
            {(['square', 'rounded', 'circle'] as Shape[]).map((s) => (
              <button key={s} type="button" role="radio" aria-checked={shape === s} className="ws-seg-btn" data-on={shape === s} onClick={() => setShape(s)}>
                {s === 'square' ? uiText(locale, '方形', 'Square') : s === 'rounded' ? uiText(locale, '圆角', 'Rounded') : uiText(locale, '圆形', 'Circle')}
              </button>
            ))}
          </div>
          <div style={{ marginTop: 12 }}>
            <WsSwitch checked={transparent} onChange={setTransparent} label={uiText(locale, '透明背景', 'Transparent background')} />
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '生成 16–512px 的 PNG 和包含 16/32/48px 的 favicon.ico。', 'Generates 16–512px PNGs and a favicon.ico with 16/32/48px images.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!icons.length} onClick={() => void downloadIco()}>
            <Icon name="download" size={14} />favicon.ico
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!icons.length} onClick={downloadAll}>
            <Icon name="download" size={14} />{c.downloadAll}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
