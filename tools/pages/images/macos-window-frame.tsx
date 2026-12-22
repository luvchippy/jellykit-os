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
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

async function renderWindow(file: File, frame: number, color: string, title: string): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const pad = Math.max(4, Math.round(frame));
  const titleH = Math.max(30, Math.min(64, Math.round(bmp.width * 0.045)));
  const W = bmp.width + pad * 2;
  const H = bmp.height + titleH + pad;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d')!;
  const radius = 16;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, radius);
  ctx.clip();
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(pad, titleH, bmp.width, bmp.height);
  ctx.drawImage(bmp, pad, titleH, bmp.width, bmp.height);
  ctx.fillStyle = 'rgba(0,0,0,.08)';
  ctx.fillRect(0, titleH - 1, W, 1);
  ctx.restore();
  const r = Math.max(5, Math.round(titleH * 0.13));
  const lights = ['#ff5f57', '#febc2e', '#28c840'];
  lights.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(pad + r + i * r * 3, titleH / 2, r, 0, Math.PI * 2);
    ctx.fill();
  });
  if (title) {
    ctx.fillStyle = 'rgba(20,20,24,.78)';
    ctx.font = `600 ${Math.round(titleH * 0.38)}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let text = title;
    const maxW = Math.max(60, W - 2 * (pad + r * 8 + 16));
    while (text.length > 1 && ctx.measureText(text).width > maxW) text = text.slice(0, -2) + '…';
    ctx.fillText(text, W / 2, titleH / 2);
  }
  ctx.strokeStyle = 'rgba(0,0,0,.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(1, 1, W - 2, H - 2, radius);
  ctx.stroke();
  bmp.close();
  return new Promise<Blob>((resolve, reject) => cv.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/png'));
}

/** macOS Window Frame: wraps a screenshot in a rounded window with traffic lights and an editable title. */
export default function MacosWindowFramePage({ locale }: PageProps) {
  const tool = useTool('macos-window-frame', { auto: false });
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [outUrl, setOutUrl] = useState('');
  const [titleText, setTitleText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const file = tool.files[0];
  const frame = Number(tool.opts.width) || 12;
  const color = typeof tool.opts.color === 'string' ? tool.opts.color : '#e9edff';
  const baseName = file ? file.name.replace(/\.[^.]+$/, '') : 'window';
  const windowTitle = titleText.trim() || baseName;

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
    const timer = window.setTimeout(() => {
      renderWindow(file, frame, color, windowTitle)
        .then((blob) => { if (alive) setOutBlob(blob); })
        .catch((e) => { if (alive) { setOutBlob(null); setError(e instanceof Error ? e.message : String(e)); } })
        .finally(() => { if (alive) setBusy(false); });
    }, 140);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [file, frame, color, windowTitle]);

  useEffect(() => {
    if (!outBlob) { setOutUrl(''); return; }
    const url = URL.createObjectURL(outBlob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [outBlob]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('macos-window-frame')!, locale);
  const hasFile = Boolean(file);
  const accept = tool.spec.accept ?? 'image/*';
  const pick = (picked: File[]) => { if (picked[0]) tool.setFiles([picked[0]]); };
  const download = () => { if (outBlob) downloadBlob(outBlob, `${baseName}-macos-window.png`); };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!outBlob} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : outBlob ? 'ok' : undefined}>
        {error ? error : busy ? c.running : outBlob ? `${baseName}-macos-window.png · ${formatBytes(outBlob.size)}` : c.dropHint}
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
                    <img src={outUrl} alt={title} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: 12, boxShadow: 'var(--sh)' }} />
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
        <WsSection title={uiText(locale, '窗口外观', 'Window look')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="width" />
            <FieldControl tool={tool} locale={locale} name="color" />
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '窗口标题', 'Window title')}</span>
              <input className="ws-input" type="text" value={titleText} placeholder={baseName} onChange={(e) => setTitleText(e.target.value)} />
            </label>
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '包含圆角窗口、红黄绿交通灯按钮与标题栏。引擎原 spec 只加边框，这里用 Canvas 绘制完整 macOS 窗口。', 'Rounded window with red/yellow/green traffic lights and a title bar. The engine spec only added a border; the full macOS frame is drawn here in canvas.')}</p>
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
