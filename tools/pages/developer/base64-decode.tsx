'use client';

import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const countLines = (value: string) => (value ? value.split(/\r?\n/).length : 0);

/** Base64 decoder: paste an encoded string and read the decoded text immediately (T4). */
export default function Base64DecodePage({ locale }: PageProps) {
  const tool = useTool('base64-decode');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('base64-decode')!, locale);
  const out = tool.result?.text ?? '';
  const bytes = out ? new TextEncoder().encode(out).length : 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? bytes + ' bytes · ' + out.length + ' ' + c.chars : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-grid">
            <WsPanel
              title="Base64"
              meta={countLines(tool.text) + ' ' + c.lines}
              tools={tool.text ? (
                <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}><Icon name="close" size={15} /></button>
              ) : undefined}
            >
              <textarea
                className="t4-textarea"
                aria-label="Base64"
                placeholder={c.inputPlaceholder}
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
                wrap="off"
              />
            </WsPanel>
            <WsPanel
              title={title}
              meta={countLines(out) + ' ' + c.lines}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}><Icon name={tool.copied ? 'check' : 'copy'} size={15} /></button>
              ) : undefined}
            >
              <textarea className="t4-textarea" readOnly aria-label={title} value={out} placeholder={tool.error ? tool.error : c.emptyResultTitle} spellCheck={false} wrap="off" />
            </WsPanel>
          </div>
        </div>
      </div>
    </>
  );
}
