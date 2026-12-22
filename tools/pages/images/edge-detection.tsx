'use client';

import { useEffect, useRef, useState } from 'react';
import type { OutFile } from '@/lib/runner/types';
import { downloadBlob, formatBytes } from '@/lib/format';
import { uiText } from '@/lib/custom-i18n';
import { specText } from '@/lib/spec-i18n';
import { wsCopy } from '@/lib/ws-copy';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool, type ToolEngine } from '@/components/toolkit';

function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode this image'))), 'image/png'));
}

/** Sobel gradient magnitude, thresholded to a black-and-white outline map. */
async function sobelEdges(file: File, threshold: number): Promise<OutFile> {
  const bitmap = await createImageBitmap(file);
  const w = bitmap.width;
  const h = bitmap.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) lum[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  const out = ctx.createImageData(w, h);
  const od = out.data;
  const at = (x: number, y: number) => lum[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const gx = -at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1) + at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1);
      const gy = -at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1) + at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1);
      const mag = Math.sqrt(gx * gx + gy * gy);
      const v = mag >= threshold ? Math.min(255, Math.round(mag)) : 0;
      const i = (y * w + x) * 4;
      od[i] = v;
      od[i + 1] = v;
      od[i + 2] = v;
      od[i + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  const blob = await toPng(canvas);
  return { name: file.name.replace(/\.[^.]+$/, '') + '-edges.png', blob };
}

/** Edge Detection: real 3×3 Sobel pass on canvas, with a threshold slider in the rail. */
export default function EdgeDetectionPage({ locale }: PageProps) {
  const tool = useTool('edge-detection', { auto: false });
  const c = wsCopy(locale);
  const [threshold, setThreshold] = useState(60);
  const [outFile, setOutFile] = useState<OutFile | null>(null);
  const [computing, setComputing] = useState(false);
  const [err, setErr] = useState('');
  const [srcUrl, setSrcUrl] = useState('');
  const [outUrl, setOutUrl] = useState('');
  const seq = useRef(0);
  const file = tool.files[0];

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!outFile) { setOutUrl(''); return; }
    const url = URL.createObjectURL(outFile.blob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [outFile]);

  useEffect(() => {
    const mine = ++seq.current;
    if (!tool.spec || !file) { setOutFile(null); setComputing(false); setErr(''); return; }
    setComputing(true);
    setErr('');
    const timer = window.setTimeout(async () => {
      try {
        const next = await sobelEdges(file, threshold);
        if (mine !== seq.current) return;
        setOutFile(next);
      } catch (e) {
        if (mine !== seq.current) return;
        setOutFile(null);
        setErr(e instanceof Error ? e.message : String(e));
      } finally {
        if (mine === seq.current) setComputing(false);
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [tool.spec, file, threshold]);

  const view: ToolEngine = {
    ...tool,
    result: outFile ? { files: [outFile] } : null,
    hasResult: Boolean(outFile),
    busy: computing,
    error: err,
    downloadResult: () => { if (outFile) downloadBlob(outFile.blob, outFile.name); },
  };

  if (!tool.spec) return <ToolLoading />;

  return (
    <>
      <ToolActions tool={view} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={err ? 'error' : outFile ? 'ok' : undefined}>
        {err ? err : outFile ? outFile.name + ' · ' + formatBytes(outFile.blob.size) : c.dropHint}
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
                hint={uiText(locale, '文件不会离开这台设备', 'Files stay on this device')}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {srcUrl ? <div className="ws-preview-fill"><img src={srcUrl} alt={file?.name ?? ''} /></div> : null}
            </div>
          </WsPanel>
          {file && (
            <WsPanel
              title={c.result}
              meta={outFile ? formatBytes(outFile.blob.size) : computing ? c.running : undefined}
              tools={outFile ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={view.downloadResult}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outUrl ? (
                <div className="ws-drop-body"><div className="ws-preview-fill"><img src={outUrl} alt={outFile?.name ?? ''} /></div></div>
              ) : (
                <WsEmpty icon="image" title={computing ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Threshold')}>
          <label className="ws-field">
            <span className="ws-field-label">{specText(locale, 'Threshold')}<b>{threshold}</b></span>
            <input className="ws-range" type="range" min={0} max={255} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} />
            <small>{uiText(locale, '数值越低，保留的边缘越多。', 'Lower values keep more edges.')}</small>
          </label>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile} onClick={view.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '对亮度做 3×3 Sobel 卷积，梯度高于阈值处输出白色轮廓。', 'A 3×3 Sobel pass over luminance; pixels above the threshold become white outlines.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
