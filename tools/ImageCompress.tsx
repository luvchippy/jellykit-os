'use client';

import { useEffect, useRef, useState } from 'react';
import { uiText } from '@/lib/custom-i18n';
import { DropZone } from '@/components/DropZone';
import { downloadBlob, formatBytes } from '@/lib/format';
import type { Locale } from '@/lib/i18n';
import { wsCopy } from '@/lib/ws-copy';
import { Icon } from '@/components/icons';
import { WorkspaceActions, WorkspaceStatus, WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';

type Fmt = 'image/jpeg' | 'image/webp' | 'image/png';
interface Item { id: string; name: string; src: number; out: number; blob: Blob; url: string; w: number; h: number; }

async function compressAll(files: File[], fmt: Fmt, quality: number, maxDim: number): Promise<Item[]> {
  const out: Item[] = [];
  for (const file of files) {
    if (!file.type.startsWith('image/')) continue;
    const bitmap = await createImageBitmap(file);
    let w = bitmap.width;
    let h = bitmap.height;
    if (maxDim > 0 && Math.max(w, h) > maxDim) {
      const scale = maxDim / Math.max(w, h);
      w = Math.round(w * scale);
      h = Math.round(h * scale);
    }
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    if (fmt === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); }
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode this image'))), fmt, fmt === 'image/png' ? undefined : quality / 100));
    const ext = fmt === 'image/png' ? 'png' : fmt === 'image/webp' ? 'webp' : 'jpg';
    out.push({ id: file.name + Math.random(), name: file.name.replace(/\.[^.]+$/, '') + '.' + ext, src: file.size, out: blob.size, blob, url: URL.createObjectURL(blob), w, h });
  }
  return out;
}

export function ImageCompress({ locale }: { locale: Locale }) {
  const c = wsCopy(locale);
  const zh = locale === 'zh';
  const [fmt, setFmt] = useState<Fmt>('image/jpeg');
  const [quality, setQuality] = useState(78);
  const [maxDim, setMaxDim] = useState(0);
  const [sources, setSources] = useState<File[]>([]);
  const [origUrl, setOrigUrl] = useState('');
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const itemsRef = useRef<Item[]>([]);
  itemsRef.current = items;

  useEffect(() => {
    if (!sources[0]) { setOrigUrl(''); return; }
    const url = URL.createObjectURL(sources[0]);
    setOrigUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [sources]);

  useEffect(() => {
    if (!sources.length) { setItems([]); setBusy(false); setError(''); return; }
    let alive = true;
    const timer = window.setTimeout(async () => {
      setBusy(true); setError('');
      try {
        const next = await compressAll(sources, fmt, quality, maxDim);
        if (!alive) { next.forEach((it) => URL.revokeObjectURL(it.url)); return; }
        setItems((prev) => { prev.forEach((it) => URL.revokeObjectURL(it.url)); return next; });
      } catch (e) {
        if (alive) { setError(e instanceof Error ? e.message : String(e)); setItems([]); }
      } finally { if (alive) setBusy(false); }
    }, 180);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [sources, fmt, quality, maxDim, tick]);

  const clear = () => {
    itemsRef.current.forEach((it) => URL.revokeObjectURL(it.url));
    setSources([]); setItems([]); setError('');
  };
  const srcTotal = items.reduce((s, i) => s + i.src, 0);
  const outTotal = items.reduce((s, i) => s + i.out, 0);
  const saved = srcTotal > 0 ? Math.max(0, Math.round((1 - outTotal / srcTotal) * 100)) : 0;
  const downloadAll = () => items.forEach((it) => downloadBlob(it.blob, it.name));

  return (
    <>
      <WorkspaceActions>
        <button className="ws-act" type="button" disabled={!sources.length || busy} onClick={() => setTick((v) => v + 1)}>{busy ? c.running : c.apply}</button>
        <button className="ws-act ws-act-copy" type="button" disabled><Icon name="copy" size={14} />{c.copy}</button>
        <button className="ws-act ws-act-primary" type="button" disabled={!items.length} onClick={downloadAll}><Icon name="download" size={14} />{c.export}</button>
      </WorkspaceActions>
      <WorkspaceStatus><i className="ws-status-dot" data-tone={error ? 'error' : items.length ? 'ok' : undefined} aria-hidden />{error ? error : items.length ? `${items.length} ${uiText(locale, '张图片', 'images')} · ${formatBytes(srcTotal)} → ${formatBytes(outTotal)} · ${saved}% ${uiText(locale, '更小', 'smaller')}` : (uiText(locale, '拖入图片开始压缩', 'Drop images to start'))}</WorkspaceStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (sources.length === 0 ? ' ws-panes--single' : '')}>
          <WsPanel
            className={sources.length === 0 ? 'ws-panel--upload' : ''}
            title={uiText(locale, '原图', 'Original')}
            meta={sources.length ? `${sources.length}` : undefined}
            tools={sources.length ? <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={clear}><Icon name="trash" size={15} /></button> : undefined}
          >
            <div className={'ws-drop-body' + (sources.length === 0 ? ' ws-drop-body--hero' : '')}>
              <DropZone accept="image/*" multiple label={sources.length ? (uiText(locale, '继续添加图片', 'Add more images')) : (uiText(locale, '拖入图片，或点击选择', 'Drop images, or click to choose'))} hint={uiText(locale, 'PNG / JPEG / WebP / AVIF，可多选', 'PNG / JPEG / WebP / AVIF — multi-select')} onFiles={(picked) => setSources((prev) => [...prev, ...picked])} />
              {origUrl ? <div className="ws-preview-fill"><img src={origUrl} alt={sources[0].name} /></div> : null}
            </div>
          </WsPanel>
          {sources.length > 0 && (<WsPanel
            title={uiText(locale, '压缩结果', 'Compressed')}
            meta={items[0] ? `${items[0].w}×${items[0].h}` : undefined}
            tools={items.length ? <button className="ws-icon-btn" type="button" title={uiText(locale, '全部下载', 'Download all')} aria-label={uiText(locale, '全部下载', 'Download all')} onClick={downloadAll}><Icon name="download" size={15} /></button> : undefined}
          >
            {error ? (
              <div className="ws-result-pad"><div className="notice" data-tone="error">{error}</div></div>
            ) : items.length ? (
              <div className="ws-drop-body">
                <div className="ws-preview-fill"><img src={items[0].url} alt={items[0].name} /></div>
                <div className="ws-filelist">
                  {items.map((it) => (
                    <div className="ws-file-row" key={it.id}>
                      <span className="ws-file-name"><Icon name="image" size={14} />{it.name}</span>
                      <span className="hint">{formatBytes(it.src)} → {formatBytes(it.out)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <WsEmpty icon="image" title={busy ? c.running : c.emptyResultTitle} body={uiText(locale, '压缩后的图片和体积对比会显示在这里。', 'The compressed image and size comparison appear here.')} />
            )}
          </WsPanel>)}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '输出格式', 'Format')}>
          <div className="ws-seg" role="radiogroup" aria-label={uiText(locale, '输出格式', 'Format')}>
            {(['image/jpeg', 'image/webp', 'image/png'] as Fmt[]).map((f) => (
              <button key={f} type="button" role="radio" aria-checked={fmt === f} className="ws-seg-btn" data-on={fmt === f} onClick={() => setFmt(f)}>{f === 'image/jpeg' ? 'JPEG' : f === 'image/webp' ? 'WebP' : 'PNG'}</button>
            ))}
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '压缩设置', 'Compression')}>
          <label className="ws-field">
            <span className="ws-field-label">{uiText(locale, '质量', 'Quality')}<b>{quality}%</b></span>
            <input className="ws-range" type="range" min={20} max={100} value={quality} disabled={fmt === 'image/png'} onChange={(e) => setQuality(Number(e.target.value))} />
          </label>
          <label className="ws-field" style={{ marginTop: 12 }}>
            <span className="ws-field-label">{uiText(locale, '最长边（像素）', 'Longest side (px)')}</span>
            <select className="ws-select" value={maxDim} onChange={(e) => setMaxDim(Number(e.target.value))}>
              <option value={0}>{uiText(locale, '原始尺寸', 'Original')}</option>
              {[4096, 2560, 1920, 1280, 800].map((n) => <option key={n} value={n}>{n}px</option>)}
            </select>
          </label>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '压缩后会丢掉照片里的拍摄地点等隐藏信息，等于顺手保护隐私。', 'Compression also drops hidden photo data such as where it was taken — a free privacy win.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!items.length} onClick={downloadAll}><Icon name="download" size={14} />{uiText(locale, '全部下载', 'Download all')}</button>
          {items[0] && <button className="btn ws-btn-full" type="button" onClick={() => downloadBlob(items[0].blob, items[0].name)}>{uiText(locale, '只下载第一张', 'Download first')}</button>}
        </WsSection>
      </WsAside>
    </>
  );
}
