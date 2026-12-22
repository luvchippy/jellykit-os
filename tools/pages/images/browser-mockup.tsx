'use client';

import { useEffect, useRef, useState } from 'react';
import type { OutFile } from '@/lib/runner/types';
import { downloadBlob, formatBytes } from '@/lib/format';
import { uiText } from '@/lib/custom-i18n';
import { wsCopy } from '@/lib/ws-copy';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool, type ToolEngine } from '@/components/toolkit';

function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode this image'))), 'image/png'));
}

/** Draw the screenshot inside a rounded browser window with traffic lights and an address bar. */
async function renderBrowserMockup(file: File, url: string): Promise<OutFile> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / bitmap.width);
  const imgW = Math.max(320, Math.round(bitmap.width * scale));
  const imgH = Math.max(120, Math.round(bitmap.height * scale));
  const margin = 40;
  const barH = 52;
  const radius = 16;
  const W = imgW + margin * 2;
  const H = imgH + barH + margin * 2;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f1f4fb';
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.shadowColor = 'rgba(15, 25, 60, 0.28)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  ctx.beginPath();
  ctx.roundRect(margin, margin, imgW, barH + imgH, radius);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(margin, margin, imgW, barH + imgH, radius);
  ctx.clip();
  ctx.fillStyle = '#e9edf7';
  ctx.fillRect(margin, margin, imgW, barH);
  ctx.fillStyle = '#dbe2f1';
  ctx.fillRect(margin, margin + barH - 1, imgW, 1);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, margin, margin + barH, imgW, imgH);
  ctx.restore();
  bitmap.close();

  const lights = ['#ff5f57', '#febc2e', '#28c840'];
  lights.forEach((color, i) => {
    ctx.beginPath();
    ctx.arc(margin + 22 + i * 18, margin + barH / 2, 6, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  });

  const pillX = margin + 86;
  const pillW = Math.max(80, imgW - 86 - 18);
  const pillH = 30;
  const pillY = margin + (barH - pillH) / 2;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 9);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#d5dbea';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#3a4664';
  ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const label = url.trim() || 'example.com';
  ctx.fillText(label.length > 60 ? label.slice(0, 57) + '…' : label, pillX + 12, margin + barH / 2 + 0.5, pillW - 24);

  ctx.beginPath();
  ctx.roundRect(margin + 0.5, margin + 0.5, imgW - 1, barH + imgH - 1, radius);
  ctx.strokeStyle = 'rgba(15, 25, 60, 0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();

  const blob = await toPng(canvas);
  return { name: file.name.replace(/\.[^.]+$/, '') + '-mockup.png', blob };
}

/** Browser Mockup: put a screenshot into a drawn browser window; the URL field drives the address bar. */
export default function BrowserMockupPage({ locale }: PageProps) {
  const tool = useTool('browser-mockup', { auto: false });
  const c = wsCopy(locale);
  const [outFile, setOutFile] = useState<OutFile | null>(null);
  const [computing, setComputing] = useState(false);
  const [err, setErr] = useState('');
  const [srcUrl, setSrcUrl] = useState('');
  const [outUrl, setOutUrl] = useState('');
  const seq = useRef(0);
  const file = tool.files[0];
  const url = String(tool.opts.content ?? '');

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const src = URL.createObjectURL(file);
    setSrcUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);

  useEffect(() => {
    if (!outFile) { setOutUrl(''); return; }
    const out = URL.createObjectURL(outFile.blob);
    setOutUrl(out);
    return () => URL.revokeObjectURL(out);
  }, [outFile]);

  useEffect(() => {
    const mine = ++seq.current;
    if (!tool.spec || !file) { setOutFile(null); setComputing(false); setErr(''); return; }
    setComputing(true);
    setErr('');
    const timer = window.setTimeout(async () => {
      try {
        const next = await renderBrowserMockup(file, url);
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
  }, [tool.spec, file, url]);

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
            title={uiText(locale, '截图', 'Screenshot')}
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
        <WsSection title={uiText(locale, '浏览器窗口', 'Browser window')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="content" />
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '地址栏里显示的网址，留空则使用 example.com。', 'The address shown in the bar; leave empty to use example.com.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile} onClick={view.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '给截图套上圆角窗口、红黄绿按钮和地址栏；宽图会缩到 1400px 以内。', 'Wraps the screenshot in a rounded window with traffic lights and an address bar; wide shots scale to 1400px.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
