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
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface Tile { name: string; blob: Blob; url: string; w: number; h: number }
const MAX_TILES = 400;

/** Image Splitter: cut the picture into a real grid of tiles using the tile width/height fields. */
export default function ImageSplitPage({ locale }: PageProps) {
  const tool = useTool('image-split', { auto: false });
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [grid, setGrid] = useState({ cols: 0, rows: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const urlsRef = useRef<string[]>([]);
  const file = tool.files[0];
  const tileW = Math.max(8, Number(tool.opts.width) || 512);
  const tileH = Math.max(8, Number(tool.opts.height) || 512);

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => () => { urlsRef.current.forEach((u) => URL.revokeObjectURL(u)); urlsRef.current = []; }, []);

  useEffect(() => {
    if (!file) {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      urlsRef.current = [];
      setTiles([]); setGrid({ cols: 0, rows: 0 }); setBusy(false); setError('');
      return;
    }
    let alive = true;
    setBusy(true); setError('');
    const timer = window.setTimeout(async () => {
      try {
        const bmp = await createImageBitmap(file);
        const cols = Math.ceil(bmp.width / tileW);
        const rows = Math.ceil(bmp.height / tileH);
        if (cols * rows > MAX_TILES) {
          if (alive) { setError(uiText(locale, '网格过大，请增大单块尺寸', 'Grid too large; increase the tile size') + ` (${cols}×${rows})`); setTiles([]); setGrid({ cols, rows }); setBusy(false); }
          bmp.close();
          return;
        }
        const base = file.name.replace(/\.[^.]+$/, '');
        const next: Tile[] = [];
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            const x = col * tileW;
            const y = row * tileH;
            const w = Math.min(tileW, bmp.width - x);
            const h = Math.min(tileH, bmp.height - y);
            const cv = document.createElement('canvas');
            cv.width = w; cv.height = h;
            cv.getContext('2d')!.drawImage(bmp, x, y, w, h, 0, 0, w, h);
            const blob = await new Promise<Blob>((resolve, reject) => cv.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/png'));
            next.push({ name: `${base}-r${row + 1}-c${col + 1}.png`, blob, url: URL.createObjectURL(blob), w, h });
          }
        }
        bmp.close();
        if (!alive) { next.forEach((t) => URL.revokeObjectURL(t.url)); return; }
        urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
        urlsRef.current = next.map((t) => t.url);
        setTiles(next); setGrid({ cols, rows });
      } catch (e) {
        if (alive) { setError(e instanceof Error ? e.message : String(e)); setTiles([]); setGrid({ cols: 0, rows: 0 }); }
      } finally {
        if (alive) setBusy(false);
      }
    }, 180);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [file, tileW, tileH, locale]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('image-split')!, locale);
  const hasFile = Boolean(file);
  const accept = tool.spec.accept ?? 'image/*';
  const pick = (picked: File[]) => { if (picked[0]) tool.setFiles([picked[0]]); };
  const total = tiles.reduce((sum, t) => sum + t.blob.size, 0);

  const downloadAll = async () => {
    if (!tiles.length) return;
    const entries: Record<string, Uint8Array> = {};
    for (const t of tiles) {
      let name = t.name;
      let n = 1;
      while (entries[name]) { n += 1; name = t.name.replace(/(\.[^.]+)$/, `-${n}$1`); }
      entries[name] = new Uint8Array(await t.blob.arrayBuffer());
    }
    const zipped = zipSync(entries);
    const buffer = zipped.buffer.slice(zipped.byteOffset, zipped.byteOffset + zipped.byteLength) as ArrayBuffer;
    downloadBlob(new Blob([buffer], { type: 'application/zip' }), (file ? file.name.replace(/\.[^.]+$/, '') : 'image') + '-tiles.zip');
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!tiles.length} onClick={() => void downloadAll()}>
          <Icon name="download" size={14} />{c.downloadAll}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : tiles.length ? 'ok' : undefined}>
        {error ? error : busy ? c.running : tiles.length ? `${tiles.length} ${uiText(locale, '块', 'tiles')} · ${grid.cols}×${grid.rows} · ${formatBytes(total)}` : c.dropHint}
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
              {!hasFile && <DropZone accept={accept} label={c.dropLabel} hint={c.dropHint} onFiles={pick} />}
              {hasFile && srcUrl && (
                <>
                  <div className="ws-preview-fill"><img src={srcUrl} alt={file!.name} /></div>
                  <div className="ws-inline-drop">
                    <DropZone accept={accept} label={uiText(locale, '更换图片', 'Replace image')} hint={c.dropHint} onFiles={pick} />
                  </div>
                </>
              )}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel
              title={uiText(locale, '切割结果', 'Tiles')}
              meta={tiles.length ? `${grid.cols} × ${grid.rows}` : busy ? c.running : undefined}
              tools={tiles.length ? (
                <button className="ws-icon-btn" type="button" title={c.downloadAll} aria-label={c.downloadAll} onClick={() => void downloadAll()}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {tiles.length ? (
                <div className="ws-drop-body">
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 10 }}>
                    {tiles.map((t) => (
                      <div className="tk-result-tile" key={t.name}>
                        <div className="tk-checker" style={{ borderRadius: 8, padding: 4, display: 'grid', placeItems: 'center', minHeight: 84 }}>
                          <img src={t.url} alt={t.name} style={{ maxWidth: '100%', maxHeight: 110, display: 'block', borderRadius: 4 }} />
                        </div>
                        <span style={{ fontSize: 11, overflowWrap: 'anywhere' }}>{t.name}</span>
                        <small>{t.w}×{t.h} · {formatBytes(t.blob.size)}</small>
                        <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(t.blob, t.name)}>
                          <Icon name="download" size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <WsEmpty icon="image" title={busy ? c.running : c.emptyResultTitle} body={uiText(locale, '按单块尺寸把图片切成网格小块，结果会出现在这里。', 'The picture is cut into a grid of tiles at the chosen tile size.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '单块尺寸', 'Tile size')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="width" />
            <FieldControl tool={tool} locale={locale} name="height" />
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '引擎原 spec 只裁出中心一块；这里在浏览器里真正切成全部网格小块。', 'The engine spec only cropped one centre tile; here the whole grid is split in the browser.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!tiles.length} onClick={() => void downloadAll()}>
            <Icon name="download" size={14} />{uiText(locale, '下载全部（ZIP）', 'Download all (ZIP)')}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
