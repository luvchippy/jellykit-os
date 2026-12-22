'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsSection, WsSwitch } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const WIDTH = 1500;
const HEIGHT = 500;

/** X / Twitter Header: wide canvas with a dashed avatar-overlap reference circle (T6). */
export default function XHeaderImagePage({ locale }: PageProps) {
  const tool = useTool('x-header-image');
  const c = wsCopy(locale);
  const [previewUrl, setPreviewUrl] = useState('');
  const [showGuide, setShowGuide] = useState(true);
  const outFile = tool.result?.files?.[0];

  useEffect(() => {
    if (!outFile) { setPreviewUrl(''); return; }
    const url = URL.createObjectURL(outFile.blob);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [outFile]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('x-header-image')!, locale);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : outFile ? 'ok' : undefined}>
        {tool.error ? tool.error : outFile ? `${WIDTH} × ${HEIGHT} · PNG · ${formatBytes(outFile.blob.size)}` : tool.busy ? c.running : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="tk-frame-canvas">
          {previewUrl ? (
            <div style={{ position: 'relative', display: 'inline-block', maxWidth: '100%', lineHeight: 'normal' }}>
              <img className="tk-canvas" src={previewUrl} alt={title} style={{ width: 'auto', height: 'auto', maxWidth: 'min(620px, 100%)', maxHeight: '62vh' }} />
              {showGuide && (
                <div aria-hidden style={{ position: 'absolute', left: '3%', bottom: '8%', width: '16%', aspectRatio: '1 / 1', borderRadius: '50%', border: '2px dashed rgba(255,255,255,.95)', background: 'rgba(0,0,0,.3)', display: 'grid', placeItems: 'center', color: '#fff', fontSize: 11, fontWeight: 800, lineHeight: 1.2, textAlign: 'center', padding: 4 }}>
                  {uiText(locale, '头像遮挡', 'Avatar overlap')}
                </div>
              )}
            </div>
          ) : (
            <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultTitle}</div>
          )}
          <span className="ws-aside-hint">1500 × 500 · 3:1</span>
        </div>
      </div>
      <WsAside label={c.options}>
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
        <WsSection title={uiText(locale, '参考线', 'Guides')}>
          <WsSwitch checked={showGuide} onChange={setShowGuide} label={uiText(locale, '显示头像遮挡参考线', 'Show avatar-overlap guide')} hint={uiText(locale, '左下角会被头像覆盖', 'The bottom-left corner is covered by your avatar')} />
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile || tool.busy} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{uiText(locale, '下载 PNG', 'Download PNG')}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '把标题放在画面中上部，避开左下角头像遮挡区域。', 'Keep the headline in the upper-middle area and clear of the avatar overlap at the bottom left.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}