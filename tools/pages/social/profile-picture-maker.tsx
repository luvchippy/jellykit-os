'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type Shape = 'square' | 'circle';

/** Profile Picture Maker: 400×400 avatar with a square / transparent-circle export switch (T6). */
export default function ProfilePictureMakerPage({ locale }: PageProps) {
  const tool = useTool('profile-picture-maker');
  const c = wsCopy(locale);
  const [shape, setShape] = useState<Shape>('square');
  const [previewUrl, setPreviewUrl] = useState('');
  const [circleBlob, setCircleBlob] = useState<Blob | null>(null);
  const [circleUrl, setCircleUrl] = useState('');
  const outFile = tool.result?.files?.[0];

  useEffect(() => {
    if (!outFile) { setPreviewUrl(''); return; }
    const url = URL.createObjectURL(outFile.blob);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [outFile]);

  useEffect(() => {
    if (!outFile || shape !== 'circle') { setCircleBlob(null); return; }
    setCircleBlob(null);
    let alive = true;
    const url = URL.createObjectURL(outFile.blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      if (!alive) return;
      const canvas = document.createElement('canvas');
      canvas.width = 400;
      canvas.height = 400;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, 400, 400);
        ctx.beginPath();
        ctx.arc(200, 200, 200, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(img, 0, 0, 400, 400);
      }
      canvas.toBlob((blob) => { if (alive) setCircleBlob(blob); }, 'image/png');
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
    return () => { alive = false; URL.revokeObjectURL(url); };
  }, [outFile, shape]);

  useEffect(() => {
    if (!circleBlob) { setCircleUrl(''); return; }
    const url = URL.createObjectURL(circleBlob);
    setCircleUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [circleBlob]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('profile-picture-maker')!, locale);
  const shapeLabel = shape === 'circle' ? uiText(locale, '圆形', 'Circle') : uiText(locale, '方形', 'Square');
  const canDownload = shape === 'circle' ? Boolean(circleBlob) : Boolean(outFile);
  const currentBlob = shape === 'circle' ? circleBlob : outFile?.blob ?? null;
  const displayedUrl = shape === 'circle' ? (circleUrl || previewUrl) : previewUrl;
  const download = () => {
    if (shape === 'circle' && circleBlob) { downloadBlob(circleBlob, 'profile-circle-400x400.png'); return; }
    tool.downloadResult();
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" onClick={download} disabled={!canDownload}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error ? 'error' : currentBlob ? 'ok' : undefined}>
        {tool.error ? tool.error : currentBlob ? `400 × 400 · ${shapeLabel} · PNG · ${formatBytes(currentBlob.size)}` : tool.busy ? c.running : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="tk-frame-canvas">
          {displayedUrl ? (
            <img
              className="tk-canvas"
              src={displayedUrl}
              alt={title}
              style={{ width: 'auto', height: 'auto', maxWidth: 'min(360px, 100%)', maxHeight: '58vh', background: shape === 'circle' ? 'transparent' : '#fff', borderRadius: shape === 'circle' ? '50%' : undefined }}
            />
          ) : (
            <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultTitle}</div>
          )}
          <span className="ws-aside-hint">400 × 400 · {shapeLabel}</span>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '形状', 'Shape')}>
          <div className="ws-seg" role="radiogroup" aria-label={uiText(locale, '形状', 'Shape')}>
            <button type="button" role="radio" aria-checked={shape === 'square'} className="ws-seg-btn" data-on={shape === 'square'} onClick={() => setShape('square')}>{uiText(locale, '方形', 'Square')}</button>
            <button type="button" role="radio" aria-checked={shape === 'circle'} className="ws-seg-btn" data-on={shape === 'circle'} onClick={() => setShape('circle')}>{uiText(locale, '圆形', 'Circle')}</button>
          </div>
        </WsSection>
        <WsSection title={specText(locale, 'Text')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Title')}</span>
              <textarea className="ws-input ws-input-area" rows={3} value={tool.text} placeholder={c.inputPlaceholder} onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="subtitle" />
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '外观', 'Style')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="background" />
            <FieldControl tool={tool} locale={locale} name="color" />
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!canDownload || tool.busy} onClick={download}>
            <Icon name="download" size={14} />{uiText(locale, '下载 PNG', 'Download PNG')}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '导出 400 × 400 的 PNG；圆形版本带透明背景，适合用作头像。', 'Exports a 400 × 400 PNG; the circular version has a transparent background and works well as an avatar.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}