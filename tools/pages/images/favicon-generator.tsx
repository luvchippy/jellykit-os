'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { OutFile } from '@/lib/runner/types';
import { copyText, downloadBlob, formatBytes } from '@/lib/format';
import { uiText } from '@/lib/custom-i18n';
import { wsCopy } from '@/lib/ws-copy';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool, type ToolEngine } from '@/components/toolkit';

const iconGrid: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(92px, 1fr))', gap: 8 };
const iconCard: CSSProperties = { margin: 0, border: '1px solid var(--edge)', borderRadius: 12, overflow: 'hidden', background: 'var(--surface)' };
const iconWell: CSSProperties = { height: 76, display: 'grid', placeItems: 'center', background: 'repeating-conic-gradient(var(--surface-2) 0% 25%, var(--field) 0% 50%) 50% / 14px 14px' };
const iconCap: CSSProperties = { padding: '5px 6px', fontSize: 10, textAlign: 'center', color: 'var(--ink-2)', fontFamily: 'var(--font-mono)' };

const SNIPPET = [
  '<link rel="icon" href="/favicon.ico" sizes="any">',
  '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">',
  '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">',
  '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">',
  '<link rel="manifest" href="/site.webmanifest">',
].join('\n');

function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode this image'))), 'image/png'));
}

/** Pack PNG entries into an ICO container (PNG-compressed icons are supported by every modern browser). */
async function buildIco(entries: { size: number; blob: Blob }[]): Promise<Blob> {
  const buffers = await Promise.all(entries.map((e) => e.blob.arrayBuffer()));
  const header = new ArrayBuffer(6 + 16 * entries.length);
  const dv = new DataView(header);
  dv.setUint16(0, 0, true);
  dv.setUint16(2, 1, true);
  dv.setUint16(4, entries.length, true);
  let offset = 6 + 16 * entries.length;
  entries.forEach((entry, i) => {
    const base = 6 + i * 16;
    dv.setUint8(base, entry.size >= 256 ? 0 : entry.size);
    dv.setUint8(base + 1, entry.size >= 256 ? 0 : entry.size);
    dv.setUint8(base + 2, 0);
    dv.setUint8(base + 3, 0);
    dv.setUint16(base + 4, 1, true);
    dv.setUint16(base + 6, 32, true);
    dv.setUint32(base + 8, buffers[i].byteLength, true);
    dv.setUint32(base + 12, offset, true);
    offset += buffers[i].byteLength;
  });
  return new Blob([header, ...buffers], { type: 'image/x-icon' });
}

/** Build the favicon PNGs, an ICO with 16/32/48 entries and a web manifest. */
async function buildFaviconKit(file: File): Promise<OutFile[]> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - side) / 2;
  const sy = (bitmap.height - side) / 2;
  const draw = async (size: number, name: string): Promise<OutFile> => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);
    return { name, blob: await toPng(canvas) };
  };
  const pngs: OutFile[] = [];
  pngs.push(await draw(16, 'favicon-16x16.png'));
  pngs.push(await draw(32, 'favicon-32x32.png'));
  pngs.push(await draw(48, 'favicon-48x48.png'));
  pngs.push(await draw(180, 'apple-touch-icon.png'));
  pngs.push(await draw(192, 'android-chrome-192x192.png'));
  pngs.push(await draw(512, 'android-chrome-512x512.png'));
  bitmap.close();
  const ico: OutFile = { name: 'favicon.ico', blob: await buildIco([
    { size: 16, blob: pngs[0].blob },
    { size: 32, blob: pngs[1].blob },
    { size: 48, blob: pngs[2].blob },
  ]) };
  const base = file.name.replace(/\.[^.]+$/, '');
  const manifest = {
    name: base,
    short_name: base.slice(0, 12),
    icons: [
      { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
      { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    theme_color: '#ffffff',
    background_color: '#ffffff',
    display: 'standalone',
  };
  const manifestFile: OutFile = { name: 'site.webmanifest', blob: new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/manifest+json' }) };
  return [ico, ...pngs, manifestFile];
}

/** Favicon Generator: PNG favicons, Apple touch icon, PWA icons, a packed favicon.ico and a manifest — plus the HTML snippet. */
export default function FaviconGeneratorPage({ locale }: PageProps) {
  const tool = useTool('favicon-generator', { auto: false });
  const c = wsCopy(locale);
  const [outFiles, setOutFiles] = useState<OutFile[]>([]);
  const [previews, setPreviews] = useState<{ name: string; url: string }[]>([]);
  const [computing, setComputing] = useState(false);
  const [err, setErr] = useState('');
  const [srcUrl, setSrcUrl] = useState('');
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const seq = useRef(0);
  const file = tool.files[0];

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    const list = outFiles.filter((f) => f.name.endsWith('.png')).map((f) => ({ name: f.name, url: URL.createObjectURL(f.blob) }));
    setPreviews(list);
    return () => list.forEach((p) => URL.revokeObjectURL(p.url));
  }, [outFiles]);

  useEffect(() => {
    const mine = ++seq.current;
    if (!tool.spec || !file) { setOutFiles([]); setComputing(false); setErr(''); return; }
    setComputing(true);
    setErr('');
    const timer = window.setTimeout(async () => {
      try {
        const next = await buildFaviconKit(file);
        if (mine !== seq.current) return;
        setOutFiles(next);
      } catch (e) {
        if (mine !== seq.current) return;
        setOutFiles([]);
        setErr(e instanceof Error ? e.message : String(e));
      } finally {
        if (mine === seq.current) setComputing(false);
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [tool.spec, file]);

  const view: ToolEngine = {
    ...tool,
    result: outFiles.length ? { files: outFiles } : null,
    hasResult: outFiles.length > 0,
    busy: computing,
    error: err,
    downloadResult: () => outFiles.forEach((f) => downloadBlob(f.blob, f.name)),
  };

  if (!tool.spec) return <ToolLoading />;

  const total = outFiles.reduce((s, f) => s + f.blob.size, 0);
  const ico = outFiles.find((f) => f.name === 'favicon.ico');

  const copySnippet = async () => {
    const ok = await copyText(SNIPPET);
    if (!ok) return;
    setCopiedSnippet(true);
    window.setTimeout(() => setCopiedSnippet(false), 1400);
  };

  return (
    <>
      <ToolActions tool={view} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={err ? 'error' : outFiles.length ? 'ok' : undefined}>
        {err ? err : outFiles.length ? outFiles.length + ' ' + uiText(locale, '个文件', 'files') + ' · ' + formatBytes(total) : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (file ? '' : ' ws-panes--single')}>
          <WsPanel
            title={uiText(locale, '原图', 'Original')}
            meta={file ? formatBytes(file.size) : undefined}
            tools={file ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (file ? '' : ' ws-drop-body--hero')}>
              <DropZone
                accept={tool.spec.accept ?? 'image/*'}
                label={file ? uiText(locale, '更换图片', 'Replace image') : uiText(locale, '拖入图片，或点击选择', 'Drop images, or click to choose')}
                hint={uiText(locale, '标志或字母图标均可，正方形效果最好', 'A logo or letter mark works; a square source is best')}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {srcUrl ? <div className="ws-preview-fill"><img src={srcUrl} alt={file?.name ?? ''} /></div> : null}
            </div>
          </WsPanel>
          {file && (
            <WsPanel
              title={c.result}
              meta={outFiles.length ? outFiles.length + ' ' + uiText(locale, '个文件', 'files') : computing ? c.running : undefined}
              tools={outFiles.length ? (
                <button className="ws-icon-btn" type="button" title={c.downloadAll} aria-label={c.downloadAll} onClick={view.downloadResult}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {err ? (
                <div className="ws-result-pad"><div className="notice" data-tone="error">{err}</div></div>
              ) : outFiles.length ? (
                <div className="ws-drop-body">
                  <div style={iconGrid}>
                    {previews.map((p) => (
                      <figure key={p.name} style={iconCard}>
                        <div style={iconWell}><img src={p.url} alt={p.name} style={{ maxWidth: 52, maxHeight: 52, width: 'auto', height: 'auto' }} /></div>
                        <figcaption style={iconCap}>{p.name}</figcaption>
                      </figure>
                    ))}
                  </div>
                  <div className="ws-filelist">
                    {outFiles.map((f) => (
                      <div className="ws-file-row" key={f.name}>
                        <span className="ws-file-name"><Icon name="file-text" size={14} />{f.name}</span>
                        <span className="ws-file-actions">
                          <span className="hint">{formatBytes(f.blob.size)}</span>
                          <button className="ws-mini-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(f.blob, f.name)}>
                            <Icon name="download" size={12} />
                          </button>
                        </span>
                      </div>
                    ))}
                  </div>
                  <div style={{ border: '1px solid var(--edge)', borderRadius: 12, overflow: 'hidden', background: 'var(--surface)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', borderBottom: '1px solid var(--edge)', fontSize: 11.5, fontWeight: 700, color: 'var(--ink-2)' }}>
                      {uiText(locale, 'HTML 代码', 'HTML snippet')}
                      <button className="ws-mini-btn" type="button" onClick={() => void copySnippet()}>
                        <Icon name={copiedSnippet ? 'check' : 'copy'} size={12} />{copiedSnippet ? c.copied : c.copy}
                      </button>
                    </div>
                    <pre className="tk-pre" style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{SNIPPET}</pre>
                  </div>
                </div>
              ) : (
                <WsEmpty icon="image" title={computing ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '包含文件', 'Included files')}>
          <div className="ws-filelist">
            {['favicon.ico', 'favicon-16x16.png', 'favicon-32x32.png', 'favicon-48x48.png', 'apple-touch-icon.png', 'android-chrome-192x192.png', 'android-chrome-512x512.png', 'site.webmanifest'].map((name) => (
              <div className="ws-file-row" key={name}>
                <span className="ws-file-name"><Icon name="file-text" size={13} />{name}</span>
              </div>
            ))}
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFiles.length} onClick={view.downloadResult}>
            <Icon name="download" size={14} />{c.downloadAll}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!ico} onClick={() => { if (ico) downloadBlob(ico.blob, ico.name); }}>
            <Icon name="download" size={14} />{uiText(locale, '下载 favicon.ico', 'Download favicon.ico')}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '图标由原图中心正方形缩放而来；favicon.ico 内嵌 16/32/48 三种尺寸。', 'Icons are scaled from the centre square of the source; favicon.ico embeds 16/32/48.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
