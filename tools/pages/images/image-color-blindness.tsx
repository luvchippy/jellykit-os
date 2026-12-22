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

const ID = 'image-color-blindness';
const MAX = 1600;

const TYPES: { key: string; zh: string; en: string; matrix: number[] }[] = [
  { key: 'protanopia', zh: '红色盲', en: 'Protanopia', matrix: [0.567, 0.433, 0, 0.558, 0.442, 0, 0, 0.242, 0.758] },
  { key: 'deuteranopia', zh: '绿色盲', en: 'Deuteranopia', matrix: [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7] },
  { key: 'tritanopia', zh: '蓝色盲', en: 'Tritanopia', matrix: [0.95, 0.05, 0, 0, 0.433, 0.567, 0, 0.475, 0.525] },
  { key: 'achromatopsia', zh: '全色盲', en: 'Achromatopsia', matrix: [0.299, 0.587, 0.114, 0.299, 0.587, 0.114, 0.299, 0.587, 0.114] },
];

async function sourcePixels(file: File): Promise<{ width: number; height: number; data: Uint8ClampedArray }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return { width, height, data: ctx.getImageData(0, 0, width, height).data };
}

function simulate(source: Uint8ClampedArray, matrix: number[]): Uint8ClampedArray {
  const out = new Uint8ClampedArray(source.length);
  const [a, b, c, d, e, f, g, h, i] = matrix;
  for (let p = 0; p < source.length; p += 4) {
    const r = source[p];
    const gr = source[p + 1];
    const bl = source[p + 2];
    out[p] = a * r + b * gr + c * bl;
    out[p + 1] = d * r + e * gr + f * bl;
    out[p + 2] = g * r + h * gr + i * bl;
    out[p + 3] = source[p + 3];
  }
  return out;
}

async function renderAll(file: File): Promise<{ key: string; zh: string; en: string; blob: Blob; name: string }[]> {
  const { width, height, data } = await sourcePixels(file);
  const base = file.name.replace(/\.[^.]+$/, '');
  const results: { key: string; zh: string; en: string; blob: Blob; name: string }[] = [];
  for (const type of TYPES) {
    const pixels = simulate(data, type.matrix);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    const image = ctx.createImageData(width, height);
    image.data.set(pixels);
    ctx.putImageData(image, 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/png'));
    results.push({ key: type.key, zh: type.zh, en: type.en, blob, name: `${base}-${type.key}.png` });
  }
  return results;
}

/** Color Blindness Check: simulate protanopia, deuteranopia, tritanopia and achromatopsia side by side. */
export default function ImageColorBlindnessPage({ locale }: PageProps) {
  const tool = useTool(ID, { auto: false });
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [items, setItems] = useState<{ key: string; zh: string; en: string; blob: Blob; name: string; url: string }[]>([]);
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
      setItems((prev) => { prev.forEach((it) => URL.revokeObjectURL(it.url)); return []; });
      urlsRef.current = [];
      return;
    }
    let alive = true;
    setBusy(true);
    setError('');
    const timer = window.setTimeout(async () => {
      try {
        const rendered = await renderAll(file);
        if (!alive) return;
        const next = rendered.map((it) => ({ ...it, url: URL.createObjectURL(it.blob) }));
        setItems((prev) => { prev.forEach((it) => URL.revokeObjectURL(it.url)); return next; });
        urlsRef.current = next.map((it) => it.url);
      } catch (e) {
        if (!alive) return;
        setError(e instanceof Error ? e.message : String(e));
        setItems((prev) => { prev.forEach((it) => URL.revokeObjectURL(it.url)); return []; });
        urlsRef.current = [];
      } finally {
        if (alive) setBusy(false);
      }
    }, 150);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [file]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get(ID)!, locale);
  const hasFile = Boolean(file);
  const customResult = items.length ? { files: items.map((it) => ({ name: it.name, blob: it.blob })) } : null;
  const actionsTool = { ...tool, result: customResult, hasResult: items.length > 0, downloadResult: () => items.forEach((it) => downloadBlob(it.blob, it.name)) };

  return (
    <>
      <ToolActions tool={actionsTool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={error ? 'error' : items.length ? 'ok' : undefined}>
        {error ? error : items.length ? `${items.length} ${uiText(locale, '种色觉模拟 · 已生成 PNG', 'vision simulations as PNG')}` : c.dropHint}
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
              title={uiText(locale, '色觉模拟', 'Simulations')}
              meta={items.length ? `${items.length} ${uiText(locale, '种', 'views')}` : busy ? c.running : undefined}
              tools={items.length ? (
                <button className="ws-icon-btn" type="button" title={c.downloadAll} aria-label={c.downloadAll} onClick={() => items.forEach((it) => downloadBlob(it.blob, it.name))}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {items.length ? (
                <div className="ws-drop-body">
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
                    {items.map((it) => (
                      <figure key={it.key} style={{ margin: 0, display: 'flex', flexDirection: 'column', minWidth: 0, border: '1px solid var(--edge)', borderRadius: 12, background: 'var(--surface)', overflow: 'hidden' }}>
                        <div style={{ aspectRatio: '4 / 3', display: 'grid', placeItems: 'center', background: 'var(--field)', overflow: 'hidden', padding: 6 }}>
                          <img src={it.url} alt={uiText(locale, it.zh, it.en)} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: 6 }} />
                        </div>
                        <figcaption style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, padding: '7px 9px', fontSize: 12, fontWeight: 700 }}>
                          <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{uiText(locale, it.zh, it.en)}</span>
                          <button className="ws-mini-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(it.blob, it.name)}>
                            <Icon name="download" size={12} />
                          </button>
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                </div>
              ) : (
                <WsEmpty icon="image" title={busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '模拟类型', 'Simulated vision')}>
          <div style={{ display: 'grid', gap: 8 }}>
            {TYPES.map((t) => (
              <div key={t.key} style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, fontSize: 12.5 }}>
                <strong>{uiText(locale, t.zh, t.en)}</strong>
                <span className="mono" style={{ fontSize: 11, color: 'var(--ink-3)' }}>{t.key}</span>
              </div>
            ))}
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>
            {uiText(locale, '用 3×3 色觉缺陷矩阵把原图转换为四种模拟结果，适合检查图表、地图和界面配色是否可辨识。红色盲与绿色盲最常见，蓝色盲罕见，全色盲只能分辨明暗。', 'A 3×3 colour-vision-deficiency matrix turns the source into four simulations — handy for checking charts, maps and UI palettes. Protanopia and deuteranopia are the most common, tritanopia is rare, and achromatopsia leaves only lightness.')}
          </p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!items.length} onClick={() => items.forEach((it) => downloadBlob(it.blob, it.name))}>
            <Icon name="download" size={14} />{c.downloadAll}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
