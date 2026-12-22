'use client';

import { useEffect, useRef, useState } from 'react';
import { zipSync } from 'fflate';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection, WsSwitch } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface Item { name: string; blob: Blob; url: string; src: number }
const ROTATIONS = [0, 90, 180, 270];
const RATIOS = ['original', '1:1', '4:3', '16:9', '3:2', '4:5'];

async function transformOne(file: File, rotate: number, flipH: boolean, flipV: boolean, ratio: string, border: number, color: string): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const rad = (rotate * Math.PI) / 180;
  const rw = Math.max(1, Math.round(Math.abs(bmp.width * Math.cos(rad)) + Math.abs(bmp.height * Math.sin(rad))));
  const rh = Math.max(1, Math.round(Math.abs(bmp.width * Math.sin(rad)) + Math.abs(bmp.height * Math.cos(rad))));
  let cv = document.createElement('canvas');
  cv.width = rw; cv.height = rh;
  const ctx = cv.getContext('2d')!;
  ctx.translate(rw / 2, rh / 2);
  ctx.rotate(rad);
  ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
  ctx.drawImage(bmp, -bmp.width / 2, -bmp.height / 2);
  bmp.close();
  if (ratio !== 'original') {
    const parts = ratio.split(':').map(Number);
    const target = parts[0] / parts[1];
    let cw = cv.width;
    let ch = cv.height;
    if (cv.width / cv.height > target) cw = Math.max(1, Math.round(ch * target));
    else ch = Math.max(1, Math.round(cw / target));
    const cx = Math.round((cv.width - cw) / 2);
    const cy = Math.round((cv.height - ch) / 2);
    const next = document.createElement('canvas');
    next.width = cw; next.height = ch;
    next.getContext('2d')!.drawImage(cv, cx, cy, cw, ch, 0, 0, cw, ch);
    cv = next;
  }
  if (border > 0) {
    const next = document.createElement('canvas');
    next.width = cv.width + border * 2; next.height = cv.height + border * 2;
    const nctx = next.getContext('2d')!;
    nctx.fillStyle = color;
    nctx.fillRect(0, 0, next.width, next.height);
    nctx.drawImage(cv, border, border);
    cv = next;
  }
  return new Promise<Blob>((resolve, reject) => cv.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/png'));
}

/** Rotate, Flip & Crop (Batch): one or hundreds of images run through rotation, mirror, centre-crop and framing in canvas. */
export default function ImageTransformPage({ locale }: PageProps) {
  const tool = useTool('image-transform', { auto: false });
  const c = wsCopy(locale);
  const [srcUrls, setSrcUrls] = useState<string[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [rotate, setRotate] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [ratio, setRatio] = useState('original');
  const [border, setBorder] = useState(0);
  const [frameColor, setFrameColor] = useState('#3554f5');
  const urlsRef = useRef<string[]>([]);

  useEffect(() => {
    const urls = tool.files.map((f) => URL.createObjectURL(f));
    setSrcUrls(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [tool.files]);

  useEffect(() => () => { urlsRef.current.forEach((u) => URL.revokeObjectURL(u)); urlsRef.current = []; }, []);

  useEffect(() => {
    if (!tool.files.length) {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      urlsRef.current = [];
      setItems([]); setBusy(false); setError('');
      return;
    }
    let alive = true;
    setBusy(true); setError('');
    const timer = window.setTimeout(async () => {
      try {
        const next: Item[] = [];
        for (const f of tool.files) {
          const blob = await transformOne(f, rotate, flipH, flipV, ratio, Math.max(0, border), frameColor);
          next.push({ name: f.name.replace(/\.[^.]+$/, '') + '-transformed.png', blob, url: URL.createObjectURL(blob), src: f.size });
        }
        if (!alive) { next.forEach((it) => URL.revokeObjectURL(it.url)); return; }
        urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
        urlsRef.current = next.map((it) => it.url);
        setItems(next);
      } catch (e) {
        if (alive) { setError(e instanceof Error ? e.message : String(e)); setItems([]); }
      } finally {
        if (alive) setBusy(false);
      }
    }, 180);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [tool.files, rotate, flipH, flipV, ratio, border, frameColor]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('image-transform')!, locale);
  const hasFiles = tool.files.length > 0;
  const accept = tool.spec.accept ?? 'image/*';
  const totalSrc = items.reduce((sum, it) => sum + it.src, 0);
  const totalOut = items.reduce((sum, it) => sum + it.blob.size, 0);

  const downloadAll = async () => {
    if (!items.length) return;
    const entries: Record<string, Uint8Array> = {};
    for (const it of items) {
      let name = it.name;
      let n = 1;
      while (entries[name]) { n += 1; name = it.name.replace(/(\.[^.]+)$/, `-${n}$1`); }
      entries[name] = new Uint8Array(await it.blob.arrayBuffer());
    }
    const zipped = zipSync(entries);
    const buffer = zipped.buffer.slice(zipped.byteOffset, zipped.byteOffset + zipped.byteLength) as ArrayBuffer;
    downloadBlob(new Blob([buffer], { type: 'application/zip' }), 'transformed-images.zip');
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!items.length} onClick={() => void downloadAll()}>
          <Icon name="download" size={14} />{c.downloadAll}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : items.length ? 'ok' : undefined}>
        {error ? error : busy ? c.running : items.length ? `${items.length} ${uiText(locale, '张图片', 'images')} · ${formatBytes(totalSrc)} → ${formatBytes(totalOut)}` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFiles ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '原图', 'Original')}
            meta={hasFiles ? `${tool.files.length} ${uiText(locale, '张', 'files')}` : undefined}
            tools={hasFiles ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFiles ? ' ws-drop-body--hero' : '')}>
              {!hasFiles && <DropZone accept={accept} multiple label={uiText(locale, '拖入图片，或点击选择', 'Drop images, or click to choose')} hint={uiText(locale, '可多选，按顺序批量处理', 'Multi-select — processed in order')} onFiles={(picked) => tool.addFiles(picked)} />}
              {hasFiles && (
                <>
                  <div className="ws-filelist">
                    {tool.files.map((f, i) => (
                      <div className="ws-file-row" key={f.name + i}>
                        <span className="ws-file-name">
                          {srcUrls[i] ? <img src={srcUrls[i]} alt={f.name} style={{ width: 36, height: 36, objectFit: 'cover', borderRadius: 6, flex: 'none' }} /> : <Icon name="image" size={14} />}
                          {f.name}
                        </span>
                        <span className="hint">{formatBytes(f.size)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="ws-inline-drop">
                    <DropZone accept={accept} multiple label={uiText(locale, '继续添加图片', 'Add more images')} hint={c.dropHint} onFiles={(picked) => tool.addFiles(picked)} />
                  </div>
                </>
              )}
            </div>
          </WsPanel>
          {hasFiles && (
            <WsPanel
              title={uiText(locale, '批量结果', 'Batch result')}
              meta={items.length ? `${items.length} ${uiText(locale, '张', 'files')}` : busy ? c.running : undefined}
              tools={items.length ? (
                <button className="ws-icon-btn" type="button" title={c.downloadAll} aria-label={c.downloadAll} onClick={() => void downloadAll()}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {items.length === 1 ? (
                <div className="ws-drop-body">
                  <div className="ws-preview-fill"><img src={items[0].url} alt={items[0].name} /></div>
                  <span className="hint">{items[0].name} · {formatBytes(items[0].blob.size)}</span>
                </div>
              ) : items.length > 1 ? (
                <div className="ws-drop-body">
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 10 }}>
                    {items.map((it) => (
                      <div className="tk-result-tile" key={it.name}>
                        <div className="tk-checker" style={{ borderRadius: 8, padding: 4, display: 'grid', placeItems: 'center', minHeight: 84 }}>
                          <img src={it.url} alt={it.name} style={{ maxWidth: '100%', maxHeight: 110, display: 'block', borderRadius: 4 }} />
                        </div>
                        <span style={{ fontSize: 11, overflowWrap: 'anywhere' }}>{it.name}</span>
                        <small>{formatBytes(it.src)} → {formatBytes(it.blob.size)}</small>
                        <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(it.blob, it.name)}>
                          <Icon name="download" size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <WsEmpty icon="image" title={busy ? c.running : c.emptyResultTitle} body={uiText(locale, '旋转、翻转、裁剪与加框后的图片会显示在这里。', 'Rotated, flipped, cropped and framed images appear here.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '旋转', 'Rotation')}>
          <div className="ws-seg" role="radiogroup" aria-label={uiText(locale, '旋转', 'Rotation')}>
            {ROTATIONS.map((deg) => (
              <button key={deg} type="button" role="radio" aria-checked={rotate === deg} className="ws-seg-btn" data-on={rotate === deg} onClick={() => setRotate(deg)}>{deg}°</button>
            ))}
          </div>
          <div style={{ marginTop: 10 }}>
            <WsSwitch checked={flipH} onChange={setFlipH} label={uiText(locale, '水平翻转', 'Flip horizontally')} />
            <WsSwitch checked={flipV} onChange={setFlipV} label={uiText(locale, '垂直翻转', 'Flip vertically')} />
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '裁剪与加框', 'Crop & frame')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '裁剪比例', 'Crop ratio')}</span>
              <select className="ws-select" value={ratio} onChange={(e) => setRatio(e.target.value)}>
                {RATIOS.map((r) => <option key={r} value={r}>{r === 'original' ? uiText(locale, '原始比例', 'Original') : r}</option>)}
              </select>
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '边框宽度（px）', 'Frame width (px)')}</span>
              <input className="ws-input" type="number" min={0} max={200} value={border} onChange={(e) => setBorder(Number(e.target.value) || 0)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '边框颜色', 'Frame colour')}</span>
              <input className="ws-input ws-color" type="color" value={frameColor} onChange={(e) => setFrameColor(e.target.value)} />
            </label>
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '引擎原 spec 只做单张无参转换；这里用 Canvas 真正批量旋转、翻转、居中裁剪并加框。', 'The engine spec was a no-op single-file placeholder; real batch rotation, flip, centre-crop and framing run here in canvas.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!items.length} onClick={() => void downloadAll()}>
            <Icon name="download" size={14} />{uiText(locale, '下载全部（ZIP）', 'Download all (ZIP)')}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
