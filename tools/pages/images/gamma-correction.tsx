'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const ID = 'gamma-correction';
const MAX = 2048;
const PRESETS = [0.5, 1, 1.5, 2.2];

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

async function renderGamma(file: File, gamma: number): Promise<Blob> {
  const canvas = await sourceCanvas(file);
  const ctx = canvas.getContext('2d')!;
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = image.data;
  const lut = new Uint8ClampedArray(256);
  const exponent = 1 / Math.max(0.05, gamma);
  for (let i = 0; i < 256; i++) lut[i] = Math.round(255 * Math.pow(i / 255, exponent));
  for (let i = 0; i < d.length; i += 4) {
    d[i] = lut[d[i]];
    d[i + 1] = lut[d[i + 1]];
    d[i + 2] = lut[d[i + 2]];
  }
  ctx.putImageData(image, 0, 0);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/png'));
}

/** Gamma Correction: a real 256-entry gamma LUT to brighten or darken midtones. */
export default function GammaCorrectionPage({ locale }: PageProps) {
  const tool = useTool(ID, { auto: false });
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [gamma, setGamma] = useState(1.8);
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
        const blob = await renderGamma(file, gamma);
        if (!alive) return;
        const url = URL.createObjectURL(blob);
        const next = { name: file.name.replace(/\.[^.]+$/, '') + '-gamma.png', blob, url };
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
  }, [file, gamma]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get(ID)!, locale);
  const hasFile = Boolean(file);
  const customResult = out ? { files: [{ name: out.name, blob: out.blob }] } : null;
  const actionsTool = { ...tool, result: customResult, hasResult: Boolean(out), downloadResult: () => { if (out) downloadBlob(out.blob, out.name); } };

  return (
    <>
      <ToolActions tool={actionsTool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={error ? 'error' : out ? 'ok' : undefined}>
        {error ? error : out ? `${out.name} · ${formatBytes(out.blob.size)} · γ = ${gamma.toFixed(2)}` : c.dropHint}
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
              meta={out ? `γ ${gamma.toFixed(2)} · ${formatBytes(out.blob.size)}` : busy ? c.running : undefined}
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
        <WsSection title={uiText(locale, '伽马值', 'Gamma')}>
          <label className="ws-field">
            <span className="ws-field-label">{uiText(locale, 'Gamma', 'Gamma')}<b>{gamma.toFixed(2)}</b></span>
            <input className="ws-range" type="range" min={0.2} max={3} step={0.05} value={gamma} onChange={(e) => setGamma(Number(e.target.value))} />
            <small>{uiText(locale, '> 1 提亮中间调，< 1 压暗中间调；0 和 255 始终保持不变。', 'Above 1 brightens midtones, below 1 darkens them; 0 and 255 stay fixed.')}</small>
          </label>
          <div className="ws-seg" style={{ marginTop: 12 }} role="radiogroup" aria-label={uiText(locale, '常用伽马值', 'Common gamma')}>
            {PRESETS.map((g) => (
              <button key={g} type="button" role="radio" aria-checked={Math.abs(gamma - g) < 0.001} className="ws-seg-btn" data-on={Math.abs(gamma - g) < 0.001} onClick={() => setGamma(g)}>{g}</button>
            ))}
          </div>
          <div aria-hidden style={{ marginTop: 12, height: 74, borderRadius: 10, border: '1px solid var(--edge)', background: 'linear-gradient(180deg, #fff 0%, #999 100%)', position: 'relative', overflow: 'hidden' }}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
              <polyline
                fill="none"
                stroke="var(--accent)"
                strokeWidth="3"
                vectorEffect="non-scaling-stroke"
                points={Array.from({ length: 21 }, (_, i) => `${i * 5},${100 - Math.pow(i / 20, 1 / gamma) * 100}`).join(' ')}
              />
            </svg>
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>
            {uiText(locale, '公式：out = 255 × (in / 255)^(1/γ)，用 256 级查找表逐通道校正。', 'Formula: out = 255 × (in / 255)^(1/γ), applied per channel through a 256-entry lookup table.')}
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
