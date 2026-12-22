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
import { WsAside, WsSection, WsSwitch } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface Preset {
  value: string;
  label: string;
  w: number;
  h: number;
  safe?: { left: number; right: number; top: number; bottom: number };
  safeBox?: { w: number; h: number };
}

const PRESETS: Preset[] = [
  { value: 'og', label: 'Open Graph 1200×630', w: 1200, h: 630, safe: { left: 0.05, right: 0.05, top: 0.05, bottom: 0.05 } },
  { value: 'ig-post', label: 'Instagram 1:1 1080×1080', w: 1080, h: 1080, safe: { left: 0.05, right: 0.05, top: 0.05, bottom: 0.05 } },
  { value: 'ig-story', label: 'Instagram 9:16 1080×1920', w: 1080, h: 1920, safe: { left: 0.06, right: 0.06, top: 0.14, bottom: 0.2 } },
  { value: 'x-post', label: 'X 16:9 1600×900', w: 1600, h: 900, safe: { left: 0.05, right: 0.05, top: 0.05, bottom: 0.05 } },
  { value: 'x-header', label: 'X 3:1 1500×500', w: 1500, h: 500, safe: { left: 0.05, right: 0.05, top: 0.08, bottom: 0.08 } },
  { value: 'li-post', label: 'LinkedIn 1.91:1 1200×627', w: 1200, h: 627, safe: { left: 0.05, right: 0.05, top: 0.05, bottom: 0.05 } },
  { value: 'li-banner', label: 'LinkedIn 4:1 1584×396', w: 1584, h: 396, safe: { left: 0.05, right: 0.05, top: 0.08, bottom: 0.08 } },
  { value: 'yt-thumb', label: 'YouTube 16:9 1280×720', w: 1280, h: 720, safe: { left: 0.05, right: 0.05, top: 0.05, bottom: 0.05 } },
  { value: 'yt-banner', label: 'YouTube 16:9 2560×1440', w: 2560, h: 1440, safeBox: { w: 0.6039, h: 0.2938 } },
];

/** Social Image Resizer: drop a photo and cover-crop it to a platform size on canvas, safe areas overlaid (T6 + file input). */
export default function SocialImageResizerPage({ locale }: PageProps) {
  const tool = useTool('social-image-resizer');
  const c = wsCopy(locale);
  const [photo, setPhoto] = useState<File | null>(null);
  const [presetKey, setPresetKey] = useState('og');
  const [showGuides, setShowGuides] = useState(true);
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [outUrl, setOutUrl] = useState('');
  const [specUrl, setSpecUrl] = useState('');
  const [resizeError, setResizeError] = useState('');
  const preset = PRESETS.find((item) => item.value === presetKey) ?? PRESETS[0];
  const specFile = tool.result?.files?.[0];

  useEffect(() => {
    if (!specFile) { setSpecUrl(''); return; }
    const url = URL.createObjectURL(specFile.blob);
    setSpecUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [specFile]);

  useEffect(() => {
    setResizeError('');
    if (!photo) { setOutBlob(null); return; }
    setOutBlob(null);
    let alive = true;
    void (async () => {
      try {
        const bitmap = await createImageBitmap(photo);
        if (!alive) { bitmap.close(); return; }
        const canvas = document.createElement('canvas');
        canvas.width = preset.w;
        canvas.height = preset.h;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error(uiText(locale, '浏览器不支持 Canvas', 'Canvas is not available in this browser'));
        const scale = Math.max(preset.w / bitmap.width, preset.h / bitmap.height);
        const dw = bitmap.width * scale;
        const dh = bitmap.height * scale;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(bitmap, (preset.w - dw) / 2, (preset.h - dh) / 2, dw, dh);
        bitmap.close();
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (!alive) return;
        if (!blob) throw new Error(uiText(locale, '无法导出这张图片', 'Could not encode this image'));
        setOutBlob(blob);
      } catch (e) {
        if (alive) { setResizeError(e instanceof Error ? e.message : String(e)); setOutBlob(null); }
      }
    })();
    return () => { alive = false; };
  }, [photo, presetKey, preset.w, preset.h, locale]);

  useEffect(() => {
    if (!outBlob) { setOutUrl(''); return; }
    const url = URL.createObjectURL(outBlob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [outBlob]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('social-image-resizer')!, locale);
  const canDownload = photo ? Boolean(outBlob) : Boolean(specFile);
  const download = () => {
    if (photo && outBlob) { downloadBlob(outBlob, `social-${preset.value}-${preset.w}x${preset.h}.png`); return; }
    if (!photo) tool.downloadResult();
  };
  const errorText = resizeError || tool.error;
  const statusTone = errorText ? 'error' : photo ? (outBlob ? 'ok' : undefined) : specFile ? 'ok' : undefined;
  const statusText = errorText ? errorText : photo ? (outBlob ? `${preset.w} × ${preset.h} · PNG · ${formatBytes(outBlob.size)}` : c.running) : specFile ? `${uiText(locale, '背景预览', 'Background preview')} · 1200 × 630` : c.emptyResultTitle;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" onClick={download} disabled={!canDownload}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={statusTone}>{statusText}</ToolStatus>
      <div className="ws-main">
        <div className="tk-frame-canvas">
          {photo ? (
            outUrl ? (
              <div style={{ position: 'relative', display: 'inline-block', maxWidth: '100%', overflow: 'hidden', borderRadius: 12, lineHeight: 'normal' }}>
                <img className="tk-canvas" src={outUrl} alt={preset.label} style={{ width: 'auto', height: 'auto', maxWidth: 'min(560px, 100%)', maxHeight: '62vh', borderRadius: 0 }} />
                {showGuides && (
                  <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
                    {preset.safeBox ? (
                      <div style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', width: `${preset.safeBox.w * 100}%`, height: `${preset.safeBox.h * 100}%`, border: '2px dashed rgba(255,255,255,.95)', boxShadow: '0 0 0 9999px rgba(0,0,0,.4)', borderRadius: 6 }} />
                    ) : (
                      <div style={{ position: 'absolute', left: `${(preset.safe?.left ?? 0.05) * 100}%`, right: `${(preset.safe?.right ?? 0.05) * 100}%`, top: `${(preset.safe?.top ?? 0.05) * 100}%`, bottom: `${(preset.safe?.bottom ?? 0.05) * 100}%`, border: '2px dashed rgba(255,255,255,.95)', borderRadius: 6, boxShadow: '0 0 0 1px rgba(0,0,0,.25)' }} />
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="tk-empty-hint">{resizeError ? resizeError : c.running}</div>
            )
          ) : specUrl ? (
            <img className="tk-canvas" src={specUrl} alt={title} style={{ width: 'auto', height: 'auto', maxWidth: 'min(520px, 100%)', maxHeight: '62vh' }} />
          ) : (
            <div className="tk-empty-hint">{c.emptyResultTitle}</div>
          )}
          <span className="ws-aside-hint">{preset.w} × {preset.h}{photo ? '' : ` · ${uiText(locale, '未选择照片，当前显示背景预览', 'No photo yet — showing the background preview')}`}</span>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '照片', 'Photo')}>
          {photo ? (
            <div className="ws-fields">
              <span className="ws-aside-hint" style={{ wordBreak: 'break-all' }}>{photo.name} · {formatBytes(photo.size)}</span>
              <button className="btn ws-btn-full" type="button" onClick={() => setPhoto(null)}>
                <Icon name="trash" size={14} />{c.remove}
              </button>
            </div>
          ) : null}
          <DropZone accept="image/*" label={uiText(locale, '选择照片', 'Choose a photo')} hint={c.dropHint} onFiles={(picked) => { if (picked[0]) setPhoto(picked[0]); }} />
        </WsSection>
        <WsSection title={uiText(locale, '平台尺寸', 'Platform size')}>
          <label className="ws-field">
            <span className="ws-field-label">{uiText(locale, '尺寸', 'Size')}</span>
            <select className="ws-select" value={presetKey} onChange={(e) => setPresetKey(e.target.value)}>
              {PRESETS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
        </WsSection>
        <WsSection title={uiText(locale, '参考线', 'Guides')}>
          <WsSwitch checked={showGuides} onChange={setShowGuides} label={uiText(locale, '显示安全区域', 'Show safe areas')} hint={uiText(locale, '虚线框内为建议内容区域', 'Dashed box marks the recommended content area')} />
        </WsSection>
        {!photo && (
          <>
            <WsSection title={specText(locale, 'Text')}>
              <div className="ws-fields">
                <label className="ws-field">
                  <span className="ws-field-label">{specText(locale, 'Title')}</span>
                  <textarea className="ws-input ws-input-area" rows={2} value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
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
          </>
        )}
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!canDownload || (Boolean(photo) && !outBlob)} onClick={download}>
            <Icon name="download" size={14} />{uiText(locale, '下载 PNG', 'Download PNG')}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{photo ? uiText(locale, '照片会按比例居中裁切到所选尺寸，不会拉伸变形；导出的 PNG 不含参考线。', 'The photo is centre-cropped to the chosen size without stretching; the exported PNG has no guides.') : uiText(locale, '选择一张照片即可按平台尺寸裁切；未选择时显示的是文字背景预览。', 'Choose a photo to crop it to a platform size; without one you see the text-background preview.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}