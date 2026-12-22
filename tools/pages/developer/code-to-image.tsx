'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { CodeEditor } from '@/components/CodeEditor';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Code to image: edit the snippet on the left, see and export the rendered PNG on the right (T6). */
export default function CodeToImagePage({ locale }: PageProps) {
  const tool = useTool('code-to-image');
  const c = wsCopy(locale);
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('code-to-image')!, locale);
  const img = tool.result?.images?.[0] ?? '';
  const lineCount = tool.text ? tool.text.split(/\r?\n/).length : 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : img ? 'ok' : undefined}>
        {tool.error ? tool.error : img ? 'PNG' + (dims ? ' · ' + dims.w + ' x ' + dims.h : '') + ' · ' + lineCount + ' ' + c.lines : c.emptyResultBody}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={specText(locale, 'Text')}
            meta={lineCount + ' ' + c.lines}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}><Icon name="close" size={15} /></button>
            ) : undefined}
          >
            <div style={{ flex: 1, minHeight: 260, display: 'flex', flexDirection: 'column' }}>
              <CodeEditor value={tool.text} onChange={tool.setText} language="javascript" ariaLabel="Code" className="ws-code-editor" placeholder={c.inputPlaceholder} />
            </div>
          </WsPanel>
          <WsPanel
            title={uiText(locale, '预览', 'Preview')}
            meta={img ? (dims ? dims.w + ' x ' + dims.h : 'PNG') : undefined}
            tools={img ? (
              <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={tool.downloadResult}><Icon name="download" size={15} /></button>
            ) : undefined}
          >
            {img ? (
              <div className="tk-preview">
                <img
                  src={img}
                  alt={title}
                  onLoad={(e) => setDims({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
                />
              </div>
            ) : (
              <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultBody}</div>
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '外观', 'Appearance')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="size" />
            <FieldControl tool={tool} locale={locale} name="background" />
          </div>
        </WsSection>
      </WsAside>
    </>
  );
}
