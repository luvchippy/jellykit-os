'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface WebpPage { name: string; blob: Blob; url: string; page: number; }

async function toWebp(blob: Blob): Promise<Blob> {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext('2d')!.drawImage(img, 0, 0);
    const out = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.9));
    if (!out || out.type !== 'image/webp') throw new Error('WebP encoding is not supported in this browser');
    return out;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** PDF to WebP: the engine renders PNG pages, then each page is re-encoded to WebP in a canvas. */
export default function PdfToWebpPage({ locale }: PageProps) {
  const tool = useTool('pdf-to-webp');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const resultFiles = tool.result?.files;
  const [supported, setSupported] = useState<boolean | null>(null);
  const [pngUrls, setPngUrls] = useState<string[]>([]);
  const [webpPages, setWebpPages] = useState<WebpPage[]>([]);
  const [webpError, setWebpError] = useState('');

  useEffect(() => {
    setSupported(document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp'));
  }, []);

  useEffect(() => {
    if (!resultFiles?.length) { setPngUrls([]); return; }
    const next = resultFiles.map((f) => URL.createObjectURL(f.blob));
    setPngUrls(next);
    return () => next.forEach((u) => URL.revokeObjectURL(u));
  }, [resultFiles]);

  useEffect(() => {
    setWebpError('');
    if (!resultFiles?.length || supported !== true) { setWebpPages([]); return; }
    let alive = true;
    const created: string[] = [];
    (async () => {
      const pages: WebpPage[] = [];
      for (let i = 0; i < resultFiles.length; i++) {
        const f = resultFiles[i];
        const blob = await toWebp(f.blob);
        if (!alive) return;
        const url = URL.createObjectURL(blob);
        created.push(url);
        pages.push({ name: f.name.replace(/\.png$/i, '.webp'), blob, url, page: i + 1 });
      }
      if (alive) setWebpPages(pages);
    })().catch((e) => { if (alive) setWebpError(e instanceof Error ? e.message : String(e)); });
    return () => { alive = false; created.forEach((u) => URL.revokeObjectURL(u)); };
  }, [resultFiles, supported]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-to-webp')!, locale);
  const webpReady = supported === true && webpPages.length > 0;
  const fallback = !webpReady && resultFiles?.length;
  const list = webpReady
    ? webpPages.map((p) => ({ name: p.name, blob: p.blob, url: p.url, size: p.blob.size }))
    : (resultFiles ?? []).map((f, i) => ({ name: f.name, blob: f.blob, url: pngUrls[i], size: f.blob.size }));
  const total = list.reduce((sum, item) => sum + item.size, 0);
  const unsupported = supported === false;
  const convertError = webpError || (supported === true && fallback && !tool.busy ? uiText(locale, '转换失败，已回退为 PNG。', 'Conversion failed, falling back to PNG.') : '');
  const downloadAll = () => {
    if (webpReady) { webpPages.forEach((p) => downloadBlob(p.blob, p.name)); return; }
    tool.downloadResult();
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!list.length} onClick={downloadAll}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error || unsupported ? 'error' : webpReady ? 'ok' : convertError ? 'warn' : undefined}>
        {tool.error ? tool.error : unsupported ? uiText(locale, '此浏览器不支持 WebP 编码，已保留 PNG 结果。', 'This browser cannot encode WebP; PNG pages are kept instead.') : webpReady ? `${webpPages.length} WebP · ${formatBytes(total)}` : convertError ? convertError : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!file ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!file ? 'ws-panel--upload' : ''}
            title={uiText(locale, 'PDF 文件', 'PDF file')}
            meta={file ? formatBytes(file.size) : undefined}
            tools={file ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!file ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'application/pdf'}
                label={uiText(locale, '拖入 PDF 文件，或点击选择', 'Drop PDF files, or click to choose')}
                hint={c.dropHint}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {file && <div className="ws-pdf-preview"><PdfPreview file={file} /></div>}
            </div>
          </WsPanel>
          {file && (
            <WsPanel
              title={title}
              meta={list.length ? `${list.length} ${specText(locale, 'Pages')} · ${webpReady ? 'WebP' : 'PNG'}` : tool.busy ? c.running : undefined}
              tools={list.length ? (
                <button className="ws-icon-btn" type="button" title={c.downloadAll} aria-label={c.downloadAll} onClick={downloadAll}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {list.length ? (
                <div className="ws-result-pad">
                  {(unsupported || convertError) && (
                    <div className="ws-success-card" style={{ marginBottom: 10, borderColor: 'color-mix(in srgb, var(--warning, #d97706) 40%, var(--edge))' }}>
                      <span className="ws-success-icon" style={{ color: 'var(--warning, #d97706)' }}><Icon name="image" size={18} /></span>
                      <div><strong>{uiText(locale, 'PNG 回退', 'PNG fallback')}</strong><p>{unsupported ? uiText(locale, '此浏览器不支持 WebP 编码。', 'This browser cannot encode WebP.') : convertError}</p></div>
                    </div>
                  )}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10 }}>
                    {list.map((item, i) => (
                      <div key={item.name + i} style={{ border: '1px solid var(--edge)', borderRadius: 'var(--r)', overflow: 'hidden', background: 'var(--surface)' }}>
                        {item.url && (
                          <a href={item.url} target="_blank" rel="noreferrer" style={{ display: 'block', background: 'var(--field)' }}>
                            <img src={item.url} alt={item.name} style={{ display: 'block', width: '100%', height: 170, objectFit: 'contain' }} />
                          </a>
                        )}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, padding: '6px 8px', fontSize: 11.5 }}>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</span>
                          <button className="ws-mini-btn" type="button" onClick={() => downloadBlob(item.blob, item.name)}>{c.download}</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <WsEmpty icon="image" title={tool.busy || (supported === true && resultFiles?.length) ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Format')}>
          <div className="ws-fields">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span className="tk-quiet">{specText(locale, 'Format')}</span><strong className="mono">WebP</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span className="tk-quiet">{specText(locale, 'Pages')}</span><strong className="mono">{list.length}</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span className="tk-quiet">{specText(locale, 'Size')}</span><strong className="mono">{formatBytes(total)}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!list.length} onClick={downloadAll}>
            <Icon name="download" size={14} />{c.downloadAll}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '先用内置引擎渲染 PNG，再在浏览器画布中编码为 WebP（质量 0.9）。', 'Pages are rendered to PNG by the engine, then encoded to WebP (quality 0.9) in a browser canvas.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
