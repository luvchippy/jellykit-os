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

const WIDTH = 1080;
const HEIGHT = 1920;

/** Instagram Story: tall 9:16 preview with top/bottom UI safe-area shading (T6). */
export default function InstagramStoryImagePage({ locale }: PageProps) {
  const tool = useTool('instagram-story-image');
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
  const title = toolTitle(TOOL_MAP.get('instagram-story-image')!, locale);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : outFile ? 'ok' : undefined}>
        {tool.error ? tool.error : outFile ? `${WIDTH} × ${HEIGHT} · PNG · ${formatBytes(outFile.blob.size)}` : tool.busy ? c.running : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="tk-frame-canvas">
          {previewUrl ? (
            <div style={{ position: 'relative', display: 'inline-block', maxWidth: '100%', overflow: 'hidden', borderRadius: 14, lineHeight: 'normal' }}>
              <img className="tk-canvas" src={previewUrl} alt={title} style={{ width: 'auto', height: 'auto', maxWidth: 'min(340px, 100%)', maxHeight: '62vh', borderRadius: 0 }} />
              {showGuide && (
                <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
                  <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '14%', background: 'rgba(0,0,0,.42)', borderBottom: '2px dashed rgba(255,255,255,.9)' }} />
                  <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '20%', background: 'rgba(0,0,0,.42)', borderTop: '2px dashed rgba(255,255,255,.9)' }} />
                  <div style={{ position: 'absolute', left: '6%', right: '6%', top: '14%', bottom: '20%', border: '2px dashed rgba(255,255,255,.95)', borderRadius: 8 }} />
                </div>
              )}
            </div>
          ) : (
            <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultTitle}</div>
          )}
          <span className="ws-aside-hint">1080 × 1920 · 9:16</span>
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
          <WsSwitch checked={showGuide} onChange={setShowGuide} label={uiText(locale, '显示安全区域', 'Show safe areas')} hint={uiText(locale, '顶部 14% 与底部 20% 会被界面遮挡', 'The top 14% and bottom 20% are covered by the app UI')} />
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile || tool.busy} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{uiText(locale, '下载 PNG', 'Download PNG')}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '1080 × 1920 的快拍和 Reels 封面，文字放在中间安全区域内。', 'A 1080 × 1920 Story and Reels cover; keep text inside the middle safe area.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}