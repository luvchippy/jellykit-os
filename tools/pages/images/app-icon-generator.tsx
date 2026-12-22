'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { OutFile } from '@/lib/runner/types';
import { downloadBlob, formatBytes } from '@/lib/format';
import { uiText } from '@/lib/custom-i18n';
import { wsCopy } from '@/lib/ws-copy';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool, type ToolEngine } from '@/components/toolkit';

const ICON_SIZES = [20, 29, 40, 48, 58, 60, 72, 76, 80, 87, 96, 120, 144, 152, 167, 180, 192, 512, 1024];

const iconGrid: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(92px, 1fr))', gap: 8 };
const iconCard: CSSProperties = { margin: 0, border: '1px solid var(--edge)', borderRadius: 12, overflow: 'hidden', background: 'var(--surface)' };
const iconWell: CSSProperties = { height: 76, display: 'grid', placeItems: 'center', background: 'repeating-conic-gradient(var(--surface-2) 0% 25%, var(--field) 0% 50%) 50% / 14px 14px' };
const iconCap: CSSProperties = { padding: '5px 6px', fontSize: 10.5, textAlign: 'center', color: 'var(--ink-2)', fontFamily: 'var(--font-mono)' };
const sizeChip: CSSProperties = { padding: '3px 7px', borderRadius: 6, border: '1px solid var(--edge)', background: 'var(--surface-2)', fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--ink-3)' };

function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode this image'))), 'image/png'));
}

/** Centre-crop to a square, then scale to every iOS / Android launcher size. */
async function buildIcons(file: File): Promise<OutFile[]> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - side) / 2;
  const sy = (bitmap.height - side) / 2;
  const out: OutFile[] = [];
  for (const size of ICON_SIZES) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);
    out.push({ name: 'icon-' + size + '.png', blob: await toPng(canvas) });
  }
  bitmap.close();
  return out;
}

/** App Icon Generator: one image becomes the full 19-size icon set, previewed on a checkerboard grid. */
export default function AppIconGeneratorPage({ locale }: PageProps) {
  const tool = useTool('app-icon-generator', { auto: false });
  const c = wsCopy(locale);
  const [outFiles, setOutFiles] = useState<OutFile[]>([]);
  const [outUrls, setOutUrls] = useState<string[]>([]);
  const [computing, setComputing] = useState(false);
  const [err, setErr] = useState('');
  const [srcUrl, setSrcUrl] = useState('');
  const seq = useRef(0);
  const file = tool.files[0];

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    const urls = outFiles.map((f) => URL.createObjectURL(f.blob));
    setOutUrls(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [outFiles]);

  useEffect(() => {
    const mine = ++seq.current;
    if (!tool.spec || !file) { setOutFiles([]); setComputing(false); setErr(''); return; }
    setComputing(true);
    setErr('');
    const timer = window.setTimeout(async () => {
      try {
        const next = await buildIcons(file);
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

  return (
    <>
      <ToolActions tool={view} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={err ? 'error' : outFiles.length ? 'ok' : undefined}>
        {err ? err : outFiles.length ? outFiles.length + ' ' + uiText(locale, '张图标', 'icons') + ' · ' + formatBytes(total) : c.dropHint}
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
                hint={uiText(locale, '正方形图片效果最好，非正方形会居中裁剪', 'A square source works best; other shapes are centre-cropped')}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {srcUrl ? <div className="ws-preview-fill"><img src={srcUrl} alt={file?.name ?? ''} /></div> : null}
            </div>
          </WsPanel>
          {file && (
            <WsPanel
              title={c.result}
              meta={outFiles.length ? outFiles.length + ' PNG' : computing ? c.running : undefined}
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
                    {outFiles.map((f, i) => (
                      <figure key={f.name} style={iconCard}>
                        <div style={iconWell}><img src={outUrls[i]} alt={f.name} style={{ maxWidth: 56, maxHeight: 56, width: 'auto', height: 'auto' }} /></div>
                        <figcaption style={iconCap}>{ICON_SIZES[i]}px</figcaption>
                      </figure>
                    ))}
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
        <WsSection title={uiText(locale, '图标尺寸', 'Icon sizes')}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {ICON_SIZES.map((s) => <span key={s} style={sizeChip}>{s}</span>)}
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '覆盖 iOS 与 Android 常用启动图标尺寸，全部为透明背景 PNG。', 'Covers the common iOS and Android launcher sizes, all transparent-background PNGs.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFiles.length} onClick={view.downloadResult}>
            <Icon name="download" size={14} />{c.downloadAll}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '原图会先居中裁剪为正方形，再缩放到每个尺寸。', 'The source is centre-cropped to a square before being scaled to each size.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
