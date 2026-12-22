'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface Preview { name: string; url: string; blob: Blob; size: number }
const ICO_SIZES = [16, 32, 48, 64, 128, 256];

async function buildIco(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const pngs: { size: number; data: Uint8Array }[] = [];
  for (const size of ICO_SIZES) {
    const cv = document.createElement('canvas');
    cv.width = size; cv.height = size;
    cv.getContext('2d')!.drawImage(bmp, 0, 0, size, size);
    const blob = await new Promise<Blob>((resolve, reject) => cv.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/png'));
    pngs.push({ size, data: new Uint8Array(await blob.arrayBuffer()) });
  }
  bmp.close();
  const headerSize = 6 + 16 * pngs.length;
  const total = headerSize + pngs.reduce((sum, p) => sum + p.data.length, 0);
  const buf = new ArrayBuffer(total);
  const view = new DataView(buf);
  view.setUint16(0, 0, true);
  view.setUint16(2, 1, true);
  view.setUint16(4, pngs.length, true);
  let offset = headerSize;
  pngs.forEach((p, i) => {
    const base = 6 + i * 16;
    view.setUint8(base, p.size === 256 ? 0 : p.size);
    view.setUint8(base + 1, p.size === 256 ? 0 : p.size);
    view.setUint8(base + 2, 0);
    view.setUint8(base + 3, 0);
    view.setUint16(base + 4, 1, true);
    view.setUint16(base + 6, 32, true);
    view.setUint32(base + 8, p.data.length, true);
    view.setUint32(base + 12, offset, true);
    new Uint8Array(buf, offset, p.data.length).set(p.data);
    offset += p.data.length;
  });
  return new Blob([buf], { type: 'image/x-icon' });
}

/** Image to ICO: the engine emits PNG sizes; the page additionally packs a real multi-size .ico container. */
export default function ImageToIcoPage({ locale }: PageProps) {
  const tool = useTool('image-to-ico');
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [previews, setPreviews] = useState<Preview[]>([]);
  const [ico, setIco] = useState<Blob | null>(null);
  const [icoUrl, setIcoUrl] = useState('');
  const file = tool.files[0];
  const engineFiles = tool.result?.files;

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!engineFiles?.length) { setPreviews([]); return; }
    const next = engineFiles.map((f) => {
      const match = /icon-(\d+)\.png/.exec(f.name);
      return { name: f.name, blob: f.blob, url: URL.createObjectURL(f.blob), size: match ? Number(match[1]) : 0 };
    });
    setPreviews(next);
    return () => next.forEach((p) => URL.revokeObjectURL(p.url));
  }, [engineFiles]);

  useEffect(() => {
    if (!file) { setIco(null); return; }
    let alive = true;
    buildIco(file).then((blob) => { if (alive) setIco(blob); }).catch(() => { if (alive) setIco(null); });
    return () => { alive = false; };
  }, [file]);

  useEffect(() => {
    if (!ico) { setIcoUrl(''); return; }
    const url = URL.createObjectURL(ico);
    setIcoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [ico]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('image-to-ico')!, locale);
  const hasFile = Boolean(file);
  const accept = tool.spec.accept ?? 'image/*';
  const pick = (picked: File[]) => { if (picked[0]) tool.setFiles([picked[0]]); };
  const baseName = file ? file.name.replace(/\.[^.]+$/, '') : 'favicon';
  const downloadIco = () => { if (ico) downloadBlob(ico, baseName + '.ico'); };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!ico} onClick={downloadIco}>
          <Icon name="download" size={14} />{uiText(locale, '下载 .ico', 'Download .ico')}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error ? 'error' : ico ? 'ok' : undefined}>
        {tool.error ? tool.error : ico ? `${baseName}.ico · ${ICO_SIZES.length} ${uiText(locale, '种尺寸', 'sizes')} · ${formatBytes(ico.size)}` : c.dropHint}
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
              title={uiText(locale, 'ICO 与各尺寸 PNG', 'ICO & PNG sizes')}
              meta={ico ? formatBytes(ico.size) : tool.busy ? c.running : undefined}
              tools={ico ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={downloadIco}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {previews.length ? (
                <div className="ws-drop-body">
                  <div className="tk-file-card">
                    {icoUrl ? <img src={icoUrl} alt=".ico" style={{ width: 24, height: 24, flex: 'none' }} /> : <Icon name="imageup" size={16} />}
                    <span>{baseName}.ico · {ICO_SIZES.join(' / ')}</span>
                    <button className="btn ws-download-btn" type="button" disabled={!ico} onClick={downloadIco}>{c.download}</button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: 10 }}>
                    {previews.map((p) => (
                      <div className="tk-result-tile" key={p.name}>
                        <div className="tk-checker" style={{ borderRadius: 8, padding: 6, display: 'grid', placeItems: 'center', minHeight: 72 }}>
                          <img src={p.url} alt={p.name} style={{ width: 48, height: 48, display: 'block', imageRendering: 'pixelated' }} />
                        </div>
                        <span style={{ fontSize: 11 }}>{p.size ? `${p.size}×${p.size}` : p.name}</span>
                        <small>{formatBytes(p.blob.size)}</small>
                        <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(p.blob, p.name)}>
                          <Icon name="download" size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <WsEmpty icon="image" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '输出尺寸', 'Sizes')}>
          <div className="ws-seg ws-seg--wrap">
            {ICO_SIZES.map((s) => <span key={s} className="ws-chip">{s}</span>)}
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '引擎原 spec 只输出多张 PNG；这里把 16–256px 的 PNG 打包进真正的 .ico 容器，可直接当站点图标。', 'The engine spec only emitted PNG files; here 16–256px PNGs are packed into a real .ico container ready for favicons.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!ico} onClick={downloadIco}>
            <Icon name="download" size={14} />{uiText(locale, '下载 .ico', 'Download .ico')}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
