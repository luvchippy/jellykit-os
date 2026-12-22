'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection, WsSwitch } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const ID = 'film-grain';
const MAX = 2048;

async function sourceCanvas(file: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return canvas;
}

const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

function applyGrain(source: HTMLCanvasElement, amount: number, size: number, colored: boolean): HTMLCanvasElement {
  const w = source.width;
  const h = source.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(source, 0, 0);
  if (amount <= 0) return canvas;
  const image = ctx.getImageData(0, 0, w, h);
  const d = image.data;
  const strength = amount * 0.95;
  if (size <= 1) {
    for (let i = 0; i < d.length; i += 4) {
      const n = (Math.random() + Math.random() - 1) * strength;
      if (colored) {
        const n2 = (Math.random() + Math.random() - 1) * strength;
        const n3 = (Math.random() + Math.random() - 1) * strength;
        d[i] = clamp(d[i] + n);
        d[i + 1] = clamp(d[i + 1] + n2);
        d[i + 2] = clamp(d[i + 2] + n3);
      } else {
        d[i] = clamp(d[i] + n);
        d[i + 1] = clamp(d[i + 1] + n);
        d[i + 2] = clamp(d[i + 2] + n);
      }
    }
  } else {
    const gw = Math.ceil(w / size);
    const gh = Math.ceil(h / size);
    const len = gw * gh;
    const nr = new Float32Array(len);
    const ng = colored ? new Float32Array(len) : nr;
    const nb = colored ? new Float32Array(len) : nr;
    for (let j = 0; j < len; j++) {
      nr[j] = (Math.random() + Math.random() - 1) * strength;
      if (colored) {
        ng[j] = (Math.random() + Math.random() - 1) * strength;
        nb[j] = (Math.random() + Math.random() - 1) * strength;
      }
    }
    for (let y = 0; y < h; y++) {
      const row = Math.floor(y / size) * gw;
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const cell = row + Math.floor(x / size);
        d[i] = clamp(d[i] + nr[cell]);
        d[i + 1] = clamp(d[i + 1] + ng[cell]);
        d[i + 2] = clamp(d[i + 2] + nb[cell]);
      }
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

async function renderGrain(file: File, amount: number, size: number, colored: boolean): Promise<Blob> {
  const source = await sourceCanvas(file);
  const canvas = applyGrain(source, amount, size, colored);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/png'));
}

/** Film Grain: real per-pixel grain rendered on canvas, with amount, grain size and colour noise. */
export default function FilmGrainPage({ locale }: PageProps) {
  const tool = useTool(ID, { auto: false });
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [amount, setAmount] = useState(38);
  const [size, setSize] = useState(2);
  const [colored, setColored] = useState(false);
  const [out, setOut] = useState<{ name: string; blob: Blob; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const urlsRef = useRef<string[]>([]);
  const file = tool.files[0];

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => () => { urlsRef.current.forEach((u) => URL.revokeObjectURL(u)); }, []);

  useEffect(() => {
    if (!file) {
      setBusy(false);
      setError('');
      setOut((prev) => { if (prev) URL.revokeObjectURL(prev.url); return null; });
      urlsRef.current = [];
      return;
    }
    let alive = true;
    setBusy(true);
    setError('');
    const timer = window.setTimeout(async () => {
      try {
        const blob = await renderGrain(file, amount, size, colored);
        if (!alive) return;
        const url = URL.createObjectURL(blob);
        const next = { name: file.name.replace(/\.[^.]+$/, '') + '-grain.png', blob, url };
        setOut((prev) => { if (prev) URL.revokeObjectURL(prev.url); return next; });
        urlsRef.current = [url];
      } catch (e) {
        if (!alive) return;
        setError(e instanceof Error ? e.message : String(e));
        setOut((prev) => { if (prev) URL.revokeObjectURL(prev.url); return null; });
        urlsRef.current = [];
      } finally {
        if (alive) setBusy(false);
      }
    }, 140);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [file, amount, size, colored]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get(ID)!, locale);
  const hasFile = Boolean(file);
  const customResult = out ? { files: [{ name: out.name, blob: out.blob }] } : null;
  const actionsTool = { ...tool, result: customResult, hasResult: Boolean(out), downloadResult: () => { if (out) downloadBlob(out.blob, out.name); } };

  return (
    <>
      <ToolActions tool={actionsTool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={error ? 'error' : out ? 'ok' : undefined}>
        {error ? error : out ? `${out.name} · ${formatBytes(out.blob.size)} · ${amount}% · ${size}x` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '原图', 'Original')}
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
                label={c.dropLabel}
                hint={c.dropHint}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {srcUrl ? <div className="ws-preview-fill"><img src={srcUrl} alt={file?.name ?? ''} /></div> : null}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel
              title={c.result}
              meta={out ? formatBytes(out.blob.size) : busy ? c.running : undefined}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(out.blob, out.name)}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {out?.url ? (
                <div className="ws-drop-body"><div className="ws-preview-fill"><img src={out.url} alt={out.name} /></div></div>
              ) : (
                <WsEmpty icon="image" title={busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '颗粒设置', 'Grain')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '颗粒强度', 'Amount')}<b>{amount}%</b></span>
              <input className="ws-range" type="range" min={0} max={100} step={1} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
            </label>
            <div>
              <span className="ws-field-label" style={{ marginBottom: 6 }}>{uiText(locale, '颗粒大小', 'Grain size')}</span>
              <div className="ws-seg" role="radiogroup" aria-label={uiText(locale, '颗粒大小', 'Grain size')}>
                {[{ v: 1, zh: '细', en: 'Fine' }, { v: 2, zh: '中', en: 'Medium' }, { v: 3, zh: '粗', en: 'Coarse' }].map((o) => (
                  <button key={o.v} type="button" role="radio" aria-checked={size === o.v} className="ws-seg-btn" data-on={size === o.v} onClick={() => setSize(o.v)}>{uiText(locale, o.zh, o.en)}</button>
                ))}
              </div>
            </div>
            <WsSwitch checked={colored} onChange={setColored} label={uiText(locale, '彩色噪点', 'Coloured noise')} hint={uiText(locale, '关闭时三个通道叠加同一颗粒', 'Off: the same grain is added to R, G and B')} />
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>
            {uiText(locale, '每个像素随机加上三角分布噪点，再用原图混合；图像较长边会限制在 2048px 内以保证实时预览。', 'Each pixel gets triangular-distribution noise blended into the source; the longest side is capped at 2048px for live preview.')}
          </p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!out} onClick={() => { if (out) downloadBlob(out.blob, out.name); }}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
