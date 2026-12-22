'use client';

import { useEffect, useRef, useState } from 'react';
import type { OutFile } from '@/lib/runner/types';
import { downloadBlob, formatBytes } from '@/lib/format';
import { uiText } from '@/lib/custom-i18n';
import { wsCopy } from '@/lib/ws-copy';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool, type ToolEngine } from '@/components/toolkit';

function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode this image'))), 'image/png'));
}

/** Emboss: directional 3×3 kernel with a neutral 128 offset per channel. */
async function embossImage(file: File): Promise<OutFile> {
  const bitmap = await createImageBitmap(file);
  const w = bitmap.width;
  const h = bitmap.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const src = ctx.getImageData(0, 0, w, h);
  const out = ctx.createImageData(w, h);
  const kernel = [-2, -1, 0, -1, 1, 1, 0, 1, 2];
  const at = (x: number, y: number, ch: number) => src.data[(Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4 + ch];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      for (let ch = 0; ch < 3; ch++) {
        let sum = 0;
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) sum += at(x + kx, y + ky, ch) * kernel[(ky + 1) * 3 + (kx + 1)];
        }
        out.data[(y * w + x) * 4 + ch] = Math.min(255, Math.max(0, Math.round(sum + 128)));
      }
      out.data[(y * w + x) * 4 + 3] = src.data[(y * w + x) * 4 + 3];
    }
  }
  ctx.putImageData(out, 0, 0);
  const blob = await toPng(canvas);
  return { name: file.name.replace(/\.[^.]+$/, '') + '-emboss.png', blob };
}

/** Emboss Effect: canvas kernel relief with the result shown next to the source photo. */
export default function EmbossImagePage({ locale }: PageProps) {
  const tool = useTool('emboss-image', { auto: false });
  const c = wsCopy(locale);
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
        const next = await embossImage(file);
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
  }, [tool.spec, file]);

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
        <WsSection title={uiText(locale, '效果', 'Effect')}>
          <p className="ws-aside-hint">{uiText(locale, '把亮度变化转换成受光的凸起边缘，输出为 PNG。', 'Turns brightness changes into raised, lit edges and saves a PNG.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile} onClick={view.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
