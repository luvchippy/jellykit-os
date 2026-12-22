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

async function renderLaptop(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const W = 1600;
  const H = 1120;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d')!;
  ctx.save();
  ctx.filter = 'blur(24px)';
  ctx.fillStyle = 'rgba(15,23,42,.28)';
  ctx.beginPath();
  ctx.ellipse(W / 2, 1030, 640, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const baseGrad = ctx.createLinearGradient(0, 880, 0, 1002);
  baseGrad.addColorStop(0, '#e9ecf2');
  baseGrad.addColorStop(0.55, '#c4c9d4');
  baseGrad.addColorStop(1, '#8f95a3');
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.roundRect(70, 878, W - 140, 124, [10, 10, 70, 70]);
  ctx.fill();
  ctx.fillStyle = 'rgba(30,36,50,.16)';
  ctx.beginPath();
  ctx.roundRect(250, 892, W - 500, 58, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath();
  ctx.roundRect(W / 2 - 130, 962, 260, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#15171d';
  ctx.beginPath();
  ctx.roundRect(130, 60, 1340, 840, 30);
  ctx.fill();
  ctx.strokeStyle = '#2c3040';
  ctx.lineWidth = 3;
  ctx.stroke();
  const sx = 158;
  const sy = 88;
  const sw = 1284;
  const sh = 784;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(sx, sy, sw, sh, 10);
  ctx.clip();
  ctx.fillStyle = '#0c0d12';
  ctx.fillRect(sx, sy, sw, sh);
  const scale = Math.max(sw / bmp.width, sh / bmp.height);
  const dw = bmp.width * scale;
  const dh = bmp.height * scale;
  ctx.drawImage(bmp, sx + (sw - dw) / 2, sy + (sh - dh) / 2, dw, dh);
  ctx.restore();
  ctx.fillStyle = '#0a0b0f';
  ctx.beginPath();
  ctx.arc(W / 2, 73, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a3f4d';
  ctx.fillRect(190, 878, 1220, 12);
  bmp.close();
  return new Promise<Blob>((resolve, reject) => cv.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/png'));
}

/** Laptop Mockup: draws the screenshot cover-fitted into a canvas-rendered laptop screen and chassis. */
export default function LaptopMockupPage({ locale }: PageProps) {
  const tool = useTool('laptop-mockup', { auto: false });
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [outUrl, setOutUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const file = tool.files[0];

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!file) { setOutBlob(null); setBusy(false); setError(''); return; }
    let alive = true;
    setBusy(true); setError('');
    renderLaptop(file)
      .then((blob) => { if (alive) setOutBlob(blob); })
      .catch((e) => { if (alive) { setOutBlob(null); setError(e instanceof Error ? e.message : String(e)); } })
      .finally(() => { if (alive) setBusy(false); });
    return () => { alive = false; };
  }, [file]);

  useEffect(() => {
    if (!outBlob) { setOutUrl(''); return; }
    const url = URL.createObjectURL(outBlob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [outBlob]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('laptop-mockup')!, locale);
  const hasFile = Boolean(file);
  const accept = tool.spec.accept ?? 'image/*';
  const pick = (picked: File[]) => { if (picked[0]) tool.setFiles([picked[0]]); };
  const baseName = file ? file.name.replace(/\.[^.]+$/, '') : 'screenshot';
  const download = () => { if (outBlob) downloadBlob(outBlob, `${baseName}-laptop.png`); };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!outBlob} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : outBlob ? 'ok' : undefined}>
        {error ? error : busy ? c.running : outBlob ? `${baseName}-laptop.png · 1600 × 1120 · ${formatBytes(outBlob.size)}` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '截图', 'Screenshot')}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              {!hasFile && <DropZone accept={accept} label={uiText(locale, '拖入截图，或点击选择', 'Drop a screenshot, or click to choose')} hint={c.dropHint} onFiles={pick} />}
              {hasFile && srcUrl && (
                <>
                  <div className="ws-preview-fill"><img src={srcUrl} alt={file!.name} /></div>
                  <div className="ws-inline-drop">
                    <DropZone accept={accept} label={uiText(locale, '更换截图', 'Replace screenshot')} hint={c.dropHint} onFiles={pick} />
                  </div>
                </>
              )}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel
              title={title}
              meta={outBlob ? formatBytes(outBlob.size) : busy ? c.running : undefined}
              tools={outBlob ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={download}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outUrl ? (
                <div className="ws-drop-body">
                  <div className="tk-checker" style={{ flex: 1, minHeight: 200, display: 'grid', placeItems: 'center', padding: 12, borderRadius: 10 }}>
                    <img src={outUrl} alt={title} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: 8, boxShadow: 'var(--sh)' }} />
                  </div>
                </div>
              ) : (
                <WsEmpty icon="imageup" title={busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '样机说明', 'Mockup details')}>
          <p className="ws-aside-hint">{uiText(locale, '截图会等比铺满笔记本屏幕并居中裁切，输出 1600×1120 透明背景 PNG。', 'The screenshot is cover-fitted and centred on the laptop screen; output is a 1600×1120 transparent PNG.')}</p>
          <p className="ws-aside-hint" style={{ marginTop: 8 }}>{uiText(locale, '引擎原 spec 只生成带文字的占位图，这里改为真实笔记本样机渲染。', 'The engine spec only drew a text placeholder; this page renders a real laptop mockup in canvas.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outBlob} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
