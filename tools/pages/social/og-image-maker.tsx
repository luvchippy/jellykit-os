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

const WIDTH = 1200;
const HEIGHT = 630;

/** Open Graph Image: live canvas preview on the left, copy and colours in the rail (T6). */
export default function OgImageMakerPage({ locale }: PageProps) {
  const tool = useTool('og-image-maker');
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
  const title = toolTitle(TOOL_MAP.get('og-image-maker')!, locale);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : outFile ? 'ok' : undefined}>
        {tool.error ? tool.error : outFile ? `${WIDTH} × ${HEIGHT} · PNG · ${formatBytes(outFile.blob.size)}` : tool.busy ? c.running : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="tk-frame-canvas">
          {previewUrl ? (
            <img className="tk-canvas" src={previewUrl} alt={title} style={{ width: 'auto', height: 'auto', maxWidth: 'min(480px, 100%)', maxHeight: '62vh' }} />
          ) : (
            <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultTitle}</div>
          )}
          <span className="ws-aside-hint">1200 × 630 · {uiText(locale, '推荐比例 1.91:1', 'Recommended ratio 1.91:1')}</span>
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
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile || tool.busy} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{uiText(locale, '下载 PNG', 'Download PNG')}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '用于网站和博客的链接预览图。标题控制在 60 个字符以内，在信息流里更完整。', 'Used for link previews on websites and blogs. Keep the headline within about 60 characters so it stays readable in feeds.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}