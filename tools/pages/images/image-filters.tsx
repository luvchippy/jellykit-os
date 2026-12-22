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

const ID = 'image-filters';
const MAX = 1800;

const PRESETS: { key: string; zh: string; en: string; filter: string; overlay?: string }[] = [
  { key: 'bw', zh: '黑白', en: 'B&W', filter: 'grayscale(1) contrast(1.05)' },
  { key: 'warm', zh: '暖色', en: 'Warm', filter: 'sepia(.35) saturate(1.25) hue-rotate(-10deg) brightness(1.04)' },
  { key: 'matte', zh: '哑光', en: 'Matte', filter: 'contrast(.82) brightness(1.08) saturate(.82)', overlay: 'rgba(245,239,228,.12)' },
  { key: 'vintage', zh: '复古', en: 'Vintage', filter: 'sepia(.6) contrast(.9) brightness(1.05) saturate(.8)' },
  { key: 'film', zh: '胶片', en: 'Film', filter: 'contrast(1.12) saturate(.9) sepia(.15)' },
  { key: 'cool', zh: '冷调', en: 'Cool', filter: 'saturate(.95) hue-rotate(12deg) brightness(1.03)', overlay: 'rgba(80,140,255,.14)' },
  { key: 'fade', zh: '褪色', en: 'Fade', filter: 'contrast(.8) brightness(1.1) saturate(.75)', overlay: 'rgba(255,255,255,.10)' },
  { key: 'noir', zh: '黑白高对比', en: 'Noir', filter: 'grayscale(1) contrast(1.55) brightness(.95)' },
  { key: 'dramatic', zh: '戏剧', en: 'Dramatic', filter: 'contrast(1.32) saturate(1.15) brightness(.94)' },
  { key: 'dream', zh: '梦幻', en: 'Dream', filter: 'brightness(1.1) saturate(1.12)', overlay: 'rgba(255,190,220,.12)' },
  { key: 'golden', zh: '金色', en: 'Golden', filter: 'sepia(.45) saturate(1.4) brightness(1.06) hue-rotate(-8deg)', overlay: 'rgba(255,196,80,.10)' },
  { key: 'ink', zh: '墨色', en: 'Ink', filter: 'grayscale(1) contrast(1.45) brightness(.92) invert(.06)' },
];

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

async function renderFilter(file: File, presetKey: string, strength: number): Promise<Blob> {
  const preset = PRESETS.find((p) => p.key === presetKey) ?? PRESETS[0];
  const source = await sourceCanvas(file);
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  const ctx = canvas.getContext('2d')!;
  ctx.filter = preset.filter;
  ctx.drawImage(source, 0, 0);
  ctx.filter = 'none';
  if (preset.overlay) {
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = preset.overlay;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }
  const s = strength / 100;
  if (s < 0.999) {
    ctx.save();
    ctx.globalAlpha = 1 - s;
    ctx.drawImage(source, 0, 0);
    ctx.restore();
  }
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/png'));
}

/** Image Filters: film-style colour presets built on canvas filters with a strength blend. */
export default function ImageFiltersPage({ locale }: PageProps) {
  const tool = useTool(ID, { auto: false });
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [preset, setPreset] = useState('film');
  const [strength, setStrength] = useState(100);
  const [out, setOut] = useState<{ name: string; blob: Blob; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const urlsRef = useRef<string[]>([]);
  const file = tool.files[0];
  const active = PRESETS.find((p) => p.key === preset) ?? PRESETS[0];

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
        const blob = await renderFilter(file, preset, strength);
        if (!alive) return;
        const url = URL.createObjectURL(blob);
        const next = { name: file.name.replace(/\.[^.]+$/, '') + '-' + preset + '.png', blob, url };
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
  }, [file, preset, strength]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get(ID)!, locale);
  const hasFile = Boolean(file);
  const customResult = out ? { files: [{ name: out.name, blob: out.blob }] } : null;
  const actionsTool = { ...tool, result: customResult, hasResult: Boolean(out), downloadResult: () => { if (out) downloadBlob(out.blob, out.name); } };

  return (
    <>
      <ToolActions tool={actionsTool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={error ? 'error' : out ? 'ok' : undefined}>
        {error ? error : out ? `${uiText(locale, active.zh, active.en)} · ${strength}% · ${formatBytes(out.blob.size)}` : c.dropHint}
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
              meta={out ? uiText(locale, active.zh, active.en) : busy ? c.running : undefined}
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
        <WsSection title={uiText(locale, '胶片风格', 'Film preset')}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, marginBottom: 12 }} role="radiogroup" aria-label={uiText(locale, '滤镜预设', 'Filter preset')}>
            {PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                role="radio"
                aria-checked={preset === p.key}
                aria-label={uiText(locale, p.zh, p.en)}
                className="ws-seg-btn"
                data-on={preset === p.key}
                style={{ padding: '7px 2px', fontSize: 11 }}
                onClick={() => setPreset(p.key)}
              >
                {uiText(locale, p.zh, p.en)}
              </button>
            ))}
          </div>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '滤镜强度', 'Strength')}<b>{strength}%</b></span>
              <input className="ws-range" type="range" min={0} max={100} step={1} value={strength} onChange={(e) => setStrength(Number(e.target.value))} />
            </label>
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>
            {uiText(locale, '预设由 CSS canvas 滤镜（灰度、棕褐、对比度、色相）叠加柔光色调层组成；强度按比例与原图混合。最长边限制在 1800px。', 'Presets combine canvas filters (grayscale, sepia, contrast, hue) with a soft-light tint layer; strength blends the result back with the original. The longest side is capped at 1800px.')}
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
