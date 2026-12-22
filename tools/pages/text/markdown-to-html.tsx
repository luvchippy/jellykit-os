'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lines = (value: string) => (value ? value.split(/\r?\n/).length : 0);

/** Markdown to HTML: dual-pane converter with an .html export action (T4). */
export default function MarkdownToHtmlPage({ locale }: PageProps) {
  const tool = useTool('markdown-to-html');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('markdown-to-html')!, locale);
  const out = tool.result?.text ?? '';
  const exportHtml = () => {
    if (!out) return;
    downloadBlob(new Blob([out], { type: 'text/html;charset=utf-8' }), 'markdown.html');
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!out} onClick={exportHtml}>
          <Icon name="download" size={14} />{uiText(locale, '导出 HTML', 'Export HTML')}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : lines(tool.text) + ' ' + c.lines + ' → ' + lines(out) + ' ' + c.lines + ' · ' + [...out].length + ' ' + c.chars}
      </ToolStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-grid">
            <WsPanel
              title={specText(locale, 'Text')}
              meta={lines(tool.text) + ' ' + c.lines}
              tools={tool.text ? (
                <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                  <Icon name="close" size={15} />
                </button>
              ) : undefined}
            >
              <textarea className="t4-textarea" aria-label={specText(locale, 'Text')} placeholder={c.inputPlaceholder} value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} wrap="off" />
            </WsPanel>
            <WsPanel
              title={title}
              meta={'HTML · ' + lines(out) + ' ' + c.lines}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                  <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
                </button>
              ) : undefined}
            >
              <textarea className="t4-textarea" readOnly aria-label={title} value={out} placeholder={c.emptyResultTitle} spellCheck={false} wrap="off" />
            </WsPanel>
          </div>
        </div>
      </div>
    </>
  );
}
