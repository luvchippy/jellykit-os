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

interface Region { x: number; y: number; w: number; h: number; }
interface Cropped { url: string; blob: Blob; w: number; h: number; }

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image decode failed'));
    img.src = src;
  });
}

/** PDF Screenshot: pick a page, set a percentage region, crop the rendered page to PNG. */
export default function PdfScreenshotPage({ locale }: PageProps) {
  const tool = useTool('pdf-screenshot');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const resultFiles = tool.result?.files;
  const [urls, setUrls] = useState<string[]>([]);
  const [picked, setPicked] = useState(0);
  const [region, setRegion] = useState<Region>({ x: 0, y: 0, w: 100, h: 100 });
  const [cropped, setCropped] = useState<Cropped | null>(null);
  const [cropError, setCropError] = useState('');

  useEffect(() => { setPicked(0); }, [resultFiles]);
  useEffect(() => {
    if (!resultFiles?.length) { setUrls([]); return; }
    const next = resultFiles.map((f) => URL.createObjectURL(f.blob));
    setUrls(next);
    return () => next.forEach((u) => URL.revokeObjectURL(u));
  }, [resultFiles]);
  useEffect(() => () => { if (cropped) URL.revokeObjectURL(cropped.url); }, [cropped]);

  useEffect(() => {
    setCropError('');
    if (!urls[picked] || !resultFiles?.[picked]) { setCropped(null); return; }
    let alive = true;
    (async () => {
      const img = await loadImage(urls[picked]);
      const W = img.naturalWidth;
      const H = img.naturalHeight;
      const x = Math.max(0, Math.min(99, region.x));
      const y = Math.max(0, Math.min(99, region.y));
      const w = Math.max(1, Math.min(100 - x, region.w));
      const h = Math.max(1, Math.min(100 - y, region.h));
      const sx = Math.round((x / 100) * W);
      const sy = Math.round((y / 100) * H);
      const sw = Math.max(1, Math.min(W - sx, Math.round((w / 100) * W)));
      const sh = Math.max(1, Math.min(H - sy, Math.round((h / 100) * H)));
      const canvas = document.createElement('canvas');
      canvas.width = sw;
      canvas.height = sh;
      canvas.getContext('2d')!.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!alive || !blob) return;
      setCropped({ url: URL.createObjectURL(blob), blob, w: sw, h: sh });
    })().catch((e) => { if (alive) setCropError(e instanceof Error ? e.message : String(e)); });
    return () => { alive = false; };
  }, [urls, picked, region, resultFiles]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-screenshot')!, locale);
  const setField = (key: keyof Region, raw: number) => {
    const value = Number.isFinite(raw) ? Math.max(0, Math.min(100, raw)) : 0;
    setRegion((prev) => ({ ...prev, [key]: value }));
  };
  const presets: [string, string, Region][] = [
    [uiText(locale, '整页', 'Full page'), 'full', { x: 0, y: 0, w: 100, h: 100 }],
    [uiText(locale, '上半页', 'Top half'), 'top', { x: 0, y: 0, w: 100, h: 50 }],
    [uiText(locale, '下半页', 'Bottom half'), 'bottom', { x: 0, y: 50, w: 100, h: 50 }],
    [uiText(locale, '中心方形', 'Centre square'), 'center', { x: 25, y: 25, w: 50, h: 50 }],
  ];
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!cropped} onClick={() => { if (cropped) downloadBlob(cropped.blob, `page-${picked + 1}-screenshot.png`); }}>
          <Icon name="download" size={14} />{uiText(locale, '下载 PNG', 'Download PNG')}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error || cropError ? 'error' : cropped ? 'ok' : undefined}>
        {tool.error ? tool.error : cropError ? cropError : cropped ? `${picked + 1} / ${resultFiles?.length ?? 0} · ${cropped.w} × ${cropped.h} px · ${formatBytes(cropped.blob.size)}` : c.dropHint}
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
                onFiles={(pickedFiles) => { if (pickedFiles[0]) tool.setFiles([pickedFiles[0]]); }}
              />
              {file && <div className="ws-pdf-preview"><PdfPreview file={file} /></div>}
            </div>
          </WsPanel>
          {file && (
            <WsPanel
              title={title}
              meta={cropped ? `${cropped.w} × ${cropped.h}` : tool.busy ? c.running : undefined}
              tools={cropped ? (
                <button className="ws-icon-btn" type="button" title={uiText(locale, '下载 PNG', 'Download PNG')} aria-label={uiText(locale, '下载 PNG', 'Download PNG')} onClick={() => downloadBlob(cropped.blob, `page-${picked + 1}-screenshot.png`)}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {cropped ? (
                <div className="ws-drop-body">
                  <div style={{ flex: 1, minHeight: 200, display: 'grid', placeItems: 'center', overflow: 'auto', padding: 10, borderRadius: 'var(--r)', border: '1px solid var(--edge)', background: 'var(--field)' }}>
                    <img src={cropped.url} alt={uiText(locale, '截图预览', 'Screenshot preview')} style={{ maxWidth: '100%', maxHeight: 360, objectFit: 'contain', background: '#fff', boxShadow: 'var(--sh)', borderRadius: 4 }} />
                  </div>
                  {urls.length > 1 && (
                    <div style={{ display: 'flex', gap: 8, overflowX: 'auto', flex: 'none' }}>
                      {resultFiles!.map((f, i) => (
                        <button key={f.name + i} type="button" onClick={() => setPicked(i)} aria-label={f.name} title={f.name} style={{ flex: 'none', padding: 2, borderRadius: 6, border: i === picked ? '2px solid var(--accent)' : '1px solid var(--edge)', background: '#fff', cursor: 'pointer' }}>
                          {urls[i] && <img src={urls[i]} alt="" style={{ display: 'block', width: 44, height: 58, objectFit: 'contain' }} />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <WsEmpty icon="image" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '截图区域（%）', 'Capture region (%)')}>
          <div className="ws-fields">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {([['x', 'X'], ['y', 'Y'], ['w', specText(locale, 'Width')], ['h', specText(locale, 'Height')]] as [keyof Region, string][]).map(([key, label]) => (
                <label className="ws-field" key={key}>
                  <span className="ws-field-label">{label}</span>
                  <input className="ws-input" type="number" min={0} max={100} step={1} value={region[key]} onChange={(e) => setField(key, Number(e.target.value))} />
                </label>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              {presets.map(([label, key, value]) => (
                <button key={key} type="button" className="ws-mini-btn" onClick={() => setRegion(value)}>{label}</button>
              ))}
            </div>
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '区域按页面宽高的百分比计算，裁剪结果使用原始渲染分辨率，因此文字保持清晰。', 'The region is a percentage of page width and height; the crop keeps the full render resolution so text stays crisp.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
