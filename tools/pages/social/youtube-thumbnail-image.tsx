'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const WIDTH = 1280;
const HEIGHT = 720;

/** YouTube Thumbnail: 1280×720 preview plus a small feed-size proof below it (T6). */
export default function YoutubeThumbnailImagePage({ locale }: PageProps) {
  const tool = useTool('youtube-thumbnail-image');
  const c = wsCopy(locale);
  const [previewUrl, setPreviewUrl] = useState('');
  const outFile = tool.result?.files?.[0];

  useEffect(() => {
    if (!outFile) { setPreviewUrl(''); return; }
    const url = URL.createObjectURL(outFile.blob);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [outFile]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('youtube-thumbnail-image')!, locale);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : outFile ? 'ok' : undefined}>
        {tool.error ? tool.error : outFile ? `${WIDTH} × ${HEIGHT} · PNG · ${formatBytes(outFile.blob.size)}` : tool.busy ? c.running : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="tk-frame-canvas">
          {previewUrl ? (
            <>
              <img className="tk-canvas" src={previewUrl} alt={title} style={{ width: 'auto', height: 'auto', maxWidth: 'min(560px, 100%)', maxHeight: '58vh' }} />
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <img src={previewUrl} alt="" aria-hidden style={{ width: 240, maxWidth: '100%', height: 'auto', borderRadius: 8, boxShadow: 'var(--sh-sm)' }} />
                <span className="ws-aside-hint">{uiText(locale, '信息流尺寸预览', 'Feed-size preview')}</span>
              </div>
            </>
          ) : (
            <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultTitle}</div>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Text')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Title')}</span>
              <textarea className="ws-input ws-input-area" rows={2} value={tool.text} placeholder={c.inputPlaceholder} onChange={(e) => tool.setText(e.target.value)} />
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
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile || tool.busy} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{uiText(locale, '下载 PNG', 'Download PNG')}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '用 3–5 个词的短标题，缩到信息流尺寸时仍然清晰可读。', 'Use a short 3–5 word headline so it stays legible at feed size.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}