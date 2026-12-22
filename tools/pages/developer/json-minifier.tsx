'use client';

import { useMemo } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { CodeEditor } from '@/components/CodeEditor';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const bytesOf = (value: string) => new TextEncoder().encode(value).length;

/** JSON Minifier: input and one-line output with size savings (T2). */
export default function JsonMinifierPage({ locale }: PageProps) {
  const tool = useTool('json-minifier');
  const c = wsCopy(locale);
  const out = tool.result?.text ?? '';
  const stats = useMemo(() => {
    const inBytes = bytesOf(tool.text);
    const outBytes = bytesOf(out);
    const saved = inBytes > 0 && out ? Math.max(0, Math.round((1 - outBytes / inBytes) * 100)) : 0;
    return { inBytes, outBytes, saved };
  }, [tool.text, out]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('json-minifier')!, locale);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? formatBytes(stats.inBytes) + ' → ' + formatBytes(stats.outBytes) + ' · ' + stats.saved + '% ' + uiText(locale, '更小', 'smaller') : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title="JSON"
            meta={tool.text ? formatBytes(stats.inBytes) : undefined}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <CodeEditor value={tool.text} onChange={tool.setText} language="json" placeholder={c.inputPlaceholder} ariaLabel="JSON input" className="ws-code-editor" />
          </WsPanel>
          <WsPanel
            title={title}
            meta={out ? formatBytes(stats.outBytes) : undefined}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            {out ? (
              <CodeEditor value={out} language="json" readOnly ariaLabel={title} wrap className="ws-code-editor" />
            ) : (
              <div className="tk-empty-hint" data-tone={tool.error ? 'error' : undefined}>{tool.error || c.emptyResultTitle}</div>
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '体积', 'Size')}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{c.input}</span><strong>{formatBytes(stats.inBytes)}</strong></div>
            <div className="wc-stat"><span>{c.result}</span><strong>{formatBytes(stats.outBytes)}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '节省', 'Saved')}</span><strong>{stats.saved}%</strong></div>
            <div className="wc-stat"><span>{c.chars}</span><strong>{out ? out.length : 0}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '去掉所有多余空白，只保留一行有效 JSON。', 'All redundant whitespace is removed, leaving one line of valid JSON.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
