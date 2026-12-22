'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { CodeEditor } from '@/components/CodeEditor';
import { WsEmpty, WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** HTML / CSS / JS Playground: code editor on the left, sandboxed live preview on the right. */
export default function HtmlPlaygroundPage({ locale }: PageProps) {
  const tool = useTool('html-playground');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const html = tool.result?.html ?? '';
  const previewTitle = uiText(locale, '实时预览', 'Live preview');
  const lineCount = tool.text ? tool.text.split(/\r?\n/).length : 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : html ? 'ok' : undefined}>
        {tool.error ? tool.error : html ? `${lineCount} ${c.lines} · ${[...tool.text].length} ${c.chars}` : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title="HTML"
            meta={`${lineCount} ${c.lines}`}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <CodeEditor
              value={tool.text}
              onChange={tool.setText}
              language="html"
              placeholder={c.inputPlaceholder}
              ariaLabel="HTML"
            />
          </WsPanel>
          <WsPanel
            title={previewTitle}
            meta={tool.busy ? c.running : undefined}
            tools={html ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            {html ? (
              <iframe
                title={previewTitle}
                srcDoc={html}
                sandbox="allow-scripts"
                style={{ flex: 1, width: '100%', minHeight: 0, border: 0, background: '#fff' }}
              />
            ) : (
              <WsEmpty icon="code" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
            )}
          </WsPanel>
        </div>
      </div>
    </>
  );
}
