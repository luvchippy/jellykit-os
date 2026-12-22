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

async function renderPhone(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const W = 900;
  const H = 1840;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d')!;
  ctx.save();
  ctx.filter = 'blur(28px)';
  ctx.fillStyle = 'rgba(15,23,42,.30)';
  ctx.beginPath();
  ctx.roundRect(120, 110, 680, 1660, 120);
  ctx.fill();
  ctx.restore();
  const grad = ctx.createLinearGradient(60, 0, W - 60, H);
  grad.addColorStop(0, '#2a2d36');
  grad.addColorStop(0.5, '#15171d');
  grad.addColorStop(1, '#23262f');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(60, 40, W - 120, H - 80, 110);
  ctx.fill();
  ctx.strokeStyle = '#4a4f5e';
  ctx.lineWidth = 4;
  ctx.stroke();
  const sx = 92;
  const sy = 72;
  const sw = W - 184;
  const sh = H - 144;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(sx, sy, sw, sh, 82);
  ctx.clip();
  ctx.fillStyle = '#0b0c10';
  ctx.fillRect(sx, sy, sw, sh);
  const scale = Math.max(sw / bmp.width, sh / bmp.height);
  const dw = bmp.width * scale;
  const dh = bmp.height * scale;
  ctx.drawImage(bmp, sx + (sw - dw) / 2, sy + (sh - dh) / 2, dw, dh);
  ctx.restore();
  ctx.fillStyle = '#05060a';
  ctx.beginPath();
  ctx.roundRect(W / 2 - 105, 108, 210, 44, 22);
  ctx.fill();
  ctx.fillStyle = '#1a1d26';
  ctx.beginPath();
  ctx.arc(W / 2 + 70, 130, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a2d36';
  ctx.beginPath(); ctx.roundRect(46, 380, 16, 90, 8); ctx.fill();
  ctx.beginPath(); ctx.roundRect(46, 500, 16, 140, 8); ctx.fill();
  ctx.beginPath(); ctx.roundRect(W - 62, 470, 16, 170, 8); ctx.fill();
  bmp.close();
  return new Promise<Blob>((resolve, reject) => cv.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/png'));
}

/** Phone Mockup: fits the screenshot into a canvas-drawn modern phone with rounded screen and dynamic island. */
export default function PhoneMockupPage({ locale }: PageProps) {
  const tool = useTool('phone-mockup', { auto: false });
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
    renderPhone(file)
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
  const title = toolTitle(TOOL_MAP.get('phone-mockup')!, locale);
  const hasFile = Boolean(file);
  const accept = tool.spec.accept ?? 'image/*';
  const pick = (picked: File[]) => { if (picked[0]) tool.setFiles([picked[0]]); };
  const baseName = file ? file.name.replace(/\.[^.]+$/, '') : 'screenshot';
  const download = () => { if (outBlob) downloadBlob(outBlob, `${baseName}-phone.png`); };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!outBlob} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : outBlob ? 'ok' : undefined}>
        {error ? error : busy ? c.running : outBlob ? `${baseName}-phone.png · 900 × 1840 · ${formatBytes(outBlob.size)}` : c.dropHint}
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
          <p className="ws-aside-hint">{uiText(locale, '截图会等比铺满手机屏幕并居中裁切，输出 900×1840 透明背景 PNG。', 'The screenshot is cover-fitted and centred on the phone screen; output is a 900×1840 transparent PNG.')}</p>
          <p className="ws-aside-hint" style={{ marginTop: 8 }}>{uiText(locale, '引擎原 spec 只生成带文字的占位图，这里改为真实手机外框渲染。', 'The engine spec only drew a text placeholder; this page renders a real phone frame in canvas.')}</p>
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
