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

const WIDTH = 2560;
const HEIGHT = 1440;

/** YouTube Banner: full channel art with the centered TV/desktop/mobile safe area marked (T6). */
export default function YoutubeBannerImagePage({ locale }: PageProps) {
  const tool = useTool('youtube-banner-image');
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
  const title = toolTitle(TOOL_MAP.get('youtube-banner-image')!, locale);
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
              <img className="tk-canvas" src={previewUrl} alt={title} style={{ width: 'auto', height: 'auto', maxWidth: 'min(600px, 100%)', maxHeight: '62vh', borderRadius: 0 }} />
              {showGuide && (
                <div aria-hidden style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', width: '60.39%', height: '29.38%', border: '2px dashed rgba(255,255,255,.96)', boxShadow: '0 0 0 9999px rgba(0,0,0,.42)', borderRadius: 6, display: 'grid', placeItems: 'center', color: '#fff', fontSize: 11, fontWeight: 800, textShadow: '0 1px 2px rgba(0,0,0,.6)' }}>
                  1546 × 423
                </div>
              )}
            </div>
          ) : (
            <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultTitle}</div>
          )}
          <span className="ws-aside-hint">2560 × 1440 · {uiText(locale, '中央虚线框为所有设备都可见的安全区域', 'The dashed centre box is the safe area visible on every device')}</span>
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
          <WsSwitch checked={showGuide} onChange={setShowGuide} label={uiText(locale, '显示安全区域', 'Show safe area')} hint={uiText(locale, '1546 × 423，居中', '1546 × 423, centred')} />
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile || tool.busy} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{uiText(locale, '下载 PNG', 'Download PNG')}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, 'YouTube 会在不同设备上裁切频道横幅，把标志和文字留在中央安全区域。', 'YouTube crops channel art differently per device; keep logos and text inside the central safe area.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}