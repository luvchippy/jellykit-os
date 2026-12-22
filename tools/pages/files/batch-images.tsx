'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { formatBytes, downloadBlob } from '@/lib/format';
import { zipFiles } from '@/lib/ops/archive';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type OutFmt = 'image/jpeg' | 'image/webp' | 'image/png';

interface BatchItem {
  id: string;
  srcName: string;
  name: string;
  src: number;
  out: number;
  blob: Blob;
  url: string;
  w: number;
  h: number;
}

async function processAll(files: File[], fmt: OutFmt, quality: number, maxWidth: number): Promise<BatchItem[]> {
  const items: BatchItem[] = [];
  for (const file of files) {
    if (!file.type.startsWith('image/')) continue;
    const bitmap = await createImageBitmap(file);
    let w = bitmap.width;
    let h = bitmap.height;
    if (maxWidth > 0 && w > maxWidth) {
      const scale = maxWidth / w;
      w = Math.max(1, Math.round(w * scale));
      h = Math.max(1, Math.round(h * scale));
    }
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) { bitmap.close(); throw new Error('Canvas is not available'); }
    if (fmt === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h); }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode this image'))), fmt, fmt === 'image/png' ? undefined : quality / 100);
    });
    const ext = fmt === 'image/png' ? 'png' : fmt === 'image/webp' ? 'webp' : 'jpg';
    items.push({
      id: file.name + ':' + file.size + ':' + items.length,
      srcName: file.name,
      name: file.name.replace(/\.[^.]+$/, '') + '.' + ext,
      src: file.size,
      out: blob.size,
      blob,
      url: URL.createObjectURL(blob),
      w,
      h,
    });
  }
  return items;
}

/** Batch Image Processor: resize, convert and compress many images, preview results and pack them into a ZIP. */
export default function BatchImagesPage({ locale }: PageProps) {
  const tool = useTool('batch-images', { auto: false });
  const c = wsCopy(locale);
  const t = (zh: string, en: string) => uiText(locale, zh, en);
  const [fmt, setFmt] = useState<OutFmt>('image/jpeg');
  const [quality, setQuality] = useState(78);
  const [maxWidth, setMaxWidth] = useState(0);
  const [items, setItems] = useState<BatchItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [packing, setPacking] = useState(false);
  const itemsRef = useRef<BatchItem[]>([]);
  itemsRef.current = items;
  const first = tool.files[0];
  const [srcUrl, setSrcUrl] = useState('');

  useEffect(() => {
    if (!first) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(first);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [first]);

  useEffect(() => () => { itemsRef.current.forEach((it) => URL.revokeObjectURL(it.url)); }, []);

  useEffect(() => {
    if (!tool.files.length) {
      itemsRef.current.forEach((it) => URL.revokeObjectURL(it.url));
      setItems([]);
      setBusy(false);
      setError('');
      return;
    }
    let alive = true;
    const timer = window.setTimeout(async () => {
      setBusy(true);
      setError('');
      try {
        const next = await processAll(tool.files, fmt, quality, maxWidth);
        if (!alive) { next.forEach((it) => URL.revokeObjectURL(it.url)); return; }
        itemsRef.current.forEach((it) => URL.revokeObjectURL(it.url));
        setItems(next);
      } catch (e) {
        if (alive) {
          itemsRef.current.forEach((it) => URL.revokeObjectURL(it.url));
          setItems([]);
          setError(e instanceof Error ? e.message : String(e));
        }
      } finally {
        if (alive) setBusy(false);
      }
    }, 160);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [tool.files, fmt, quality, maxWidth]);

  if (!tool.spec) return <ToolLoading />;
  const hasFiles = tool.files.length > 0;
  const srcTotal = items.reduce((sum, it) => sum + it.src, 0);
  const outTotal = items.reduce((sum, it) => sum + it.out, 0);
  const saved = srcTotal > 0 ? Math.max(0, Math.round((1 - outTotal / srcTotal) * 100)) : 0;
  const firstOut = items[0];
  const zipLabel = t('下载 ZIP', 'Download ZIP');

  const downloadZip = async () => {
    if (!items.length || packing) return;
    setPacking(true);
    setError('');
    try {
      const out = await zipFiles(items.map((it) => new File([it.blob], it.name, { type: it.blob.type || 'image/png' })), 'batch-images.zip');
      if (out[0]) downloadBlob(out[0].blob, out[0].name);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setPacking(false);
    }
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!items.length || packing || busy} onClick={() => void downloadZip()}>
          <Icon name="download" size={14} />{packing ? c.running : zipLabel}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : items.length ? 'ok' : undefined}>
        {error ? error : busy ? c.running : items.length
          ? items.length + ' ' + t('张图片', 'images') + ' · ' + formatBytes(srcTotal) + ' → ' + formatBytes(outTotal) + ' · ' + saved + '% ' + t('更小', 'smaller')
          : t('拖入图片开始', 'Drop images to start')}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFiles ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!hasFiles ? 'ws-panel--upload' : ''}
            title={t('原图', 'Original')}
            meta={hasFiles ? tool.files.length + ' ' + t('张', 'files') : undefined}
            tools={hasFiles ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFiles ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept="image/*"
                multiple
                label={hasFiles ? t('继续添加图片', 'Add more images') : t('拖入图片，或点击选择', 'Drop images, or click to choose')}
                hint={t('PNG / JPEG / WebP，可多选', 'PNG / JPEG / WebP — multi-select')}
                onFiles={(picked) => tool.addFiles(picked)}
              />
              {srcUrl ? <div className="ws-preview-fill"><img src={srcUrl} alt={first?.name ?? ''} /></div> : null}
            </div>
          </WsPanel>
          {hasFiles && (
            <WsPanel
              title={t('压缩结果', 'Compressed')}
              meta={firstOut ? firstOut.w + '×' + firstOut.h : busy ? c.running : undefined}
              tools={items.length ? (
                <button className="ws-icon-btn" type="button" title={zipLabel} aria-label={zipLabel} onClick={() => void downloadZip()}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {error ? (
                <div className="ws-result-pad"><div className="notice" data-tone="error">{error}</div></div>
              ) : items.length ? (
                <div className="ws-drop-body">
                  {firstOut && <div className="ws-preview-fill"><img src={firstOut.url} alt={firstOut.name} /></div>}
                  <div className="ws-filelist">
                    {items.map((it) => (
                      <div className="ws-file-row" key={it.id}>
                        <span className="ws-file-name"><Icon name="image" size={14} />{it.name}</span>
                        <span className="hint">{formatBytes(it.src)} → {formatBytes(it.out)} · {it.w}×{it.h}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <WsEmpty icon="image" title={busy ? c.running : c.emptyResultTitle} body={t('压缩后的图片和体积对比会显示在这里。', 'The compressed image and size comparison appear here.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Format')}>
          <div className="ws-seg" role="radiogroup" aria-label={specText(locale, 'Format')}>
            {(['image/jpeg', 'image/webp', 'image/png'] as OutFmt[]).map((value) => (
              <button key={value} type="button" role="radio" aria-checked={fmt === value} className="ws-seg-btn" data-on={fmt === value} onClick={() => setFmt(value)}>
                {value === 'image/jpeg' ? 'JPEG' : value === 'image/webp' ? 'WebP' : 'PNG'}
              </button>
            ))}
          </div>
        </WsSection>
        <WsSection title={t('压缩设置', 'Compression')}>
          <label className="ws-field">
            <span className="ws-field-label">{specText(locale, 'Quality')}<b>{quality}%</b></span>
            <input className="ws-range" type="range" min={20} max={100} value={quality} disabled={fmt === 'image/png'} onChange={(e) => setQuality(Number(e.target.value))} />
          </label>
          <label className="ws-field" style={{ marginTop: 12 }}>
            <span className="ws-field-label">{specText(locale, 'Max width (px)')}</span>
            <select className="ws-select" value={maxWidth} onChange={(e) => setMaxWidth(Number(e.target.value))}>
              <option value={0}>{t('原始尺寸', 'Original')}</option>
              {[4096, 2560, 1920, 1280, 800].map((n) => <option key={n} value={n}>{n}px</option>)}
            </select>
          </label>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{t('所有处理都在浏览器里完成，图片不会上传。', 'Everything runs in your browser; images are never uploaded.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!items.length || packing || busy} onClick={() => void downloadZip()}>
            <Icon name="download" size={14} />{packing ? c.running : zipLabel}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}