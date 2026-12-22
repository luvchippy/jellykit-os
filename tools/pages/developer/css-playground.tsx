'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { CodeEditor } from '@/components/CodeEditor';
import { WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const DEFAULT_HTML = '<div class="card">Live CSS preview</div>';

const linesOf = (value: string) => (value ? value.split(/\r?\n/).length : 0);

/** CSS Playground: edit HTML and CSS on the left, live sandboxed preview on the right. */
export default function CssPlaygroundPage({ locale }: PageProps) {
  const tool = useTool('css-playground');
  const c = wsCopy(locale);
  const [html, setHtml] = useState(DEFAULT_HTML);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('css-playground')!, locale);
  const engineHtml = tool.result?.html ?? '';
  const isDefaultHtml = html.trim() === DEFAULT_HTML;
  const srcDoc = isDefaultHtml && engineHtml ? engineHtml : '<style>' + tool.text + '</style>' + html;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : srcDoc ? 'ok' : undefined}>
        {tool.error ? tool.error : uiText(locale, '实时预览已更新', 'Live preview updated') + ' · HTML ' + linesOf(html) + ' ' + c.lines + ' · CSS ' + linesOf(tool.text) + ' ' + c.lines}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <div className="ws-panes" style={{ gridTemplateColumns: '1fr', gridTemplateRows: 'minmax(180px, 1fr) minmax(180px, 1fr)', gap: 12 }}>
            <WsPanel
              title="HTML"
              meta={linesOf(html) + ' ' + c.lines}
              tools={!isDefaultHtml ? (
                <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => setHtml(DEFAULT_HTML)}><Icon name="close" size={15} /></button>
              ) : undefined}
            >
              <CodeEditor value={html} onChange={setHtml} language="html" ariaLabel="HTML" className="ws-code-editor" />
            </WsPanel>
            <WsPanel
              title="CSS"
              meta={linesOf(tool.text) + ' ' + c.lines}
              tools={tool.text ? (
                <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}><Icon name="close" size={15} /></button>
              ) : undefined}
            >
              <CodeEditor value={tool.text} onChange={tool.setText} language="css" ariaLabel="CSS" className="ws-code-editor" />
            </WsPanel>
          </div>
          <WsPanel
            title={uiText(locale, '预览', 'Preview')}
            meta={uiText(locale, '实时', 'Live')}
            tools={engineHtml ? (
              <button className="ws-icon-btn" type="button" title={c.export} aria-label={c.export} onClick={tool.downloadResult}><Icon name="download" size={15} /></button>
            ) : undefined}
          >
            <iframe
              title={title}
              srcDoc={srcDoc}
              sandbox=""
              style={{ flex: 1, width: '100%', minHeight: 240, border: 0, background: '#fff' }}
            />
          </WsPanel>
        </div>
      </div>
    </>
  );
}
