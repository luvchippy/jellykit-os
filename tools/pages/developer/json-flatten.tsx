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

function countFlatKeys(text: string): number {
  try {
    const value = JSON.parse(text);
    if (value && typeof value === 'object' && !Array.isArray(value)) return Object.keys(value).length;
    if (Array.isArray(value)) return value.length;
    return 0;
  } catch {
    return 0;
  }
}

/** JSON Flatten: nested JSON in, dot-path JSON out with a summary rail (T2). */
export default function JsonFlattenPage({ locale }: PageProps) {
  const tool = useTool('json-flatten');
  const c = wsCopy(locale);
  const out = tool.result?.text ?? '';
  const stats = useMemo(() => ({ inBytes: bytesOf(tool.text), outBytes: bytesOf(out), keys: countFlatKeys(out) }), [tool.text, out]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('json-flatten')!, locale);
  const lines = out ? out.split(/\r?\n/).length : 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? stats.keys + ' ' + uiText(locale, '个扁平键', 'flat keys') + ' · ' + stats.outBytes + ' B' : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title="JSON"
            meta={tool.text ? tool.text.split(/\r?\n/).length + ' ' + c.lines : undefined}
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
            meta={out ? lines + ' ' + c.lines : undefined}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            {out ? (
              <CodeEditor value={out} language="json" readOnly ariaLabel={title} className="ws-code-editor" />
            ) : (
              <div className="tk-empty-hint" data-tone={tool.error ? 'error' : undefined}>{tool.error || c.emptyResultTitle}</div>
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '摘要', 'Summary')}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{uiText(locale, '扁平键', 'Flat keys')}</span><strong>{stats.keys}</strong></div>
            <div className="wc-stat"><span>{c.inputType}</span><strong>{formatBytes(stats.inBytes)}</strong></div>
            <div className="wc-stat"><span>{c.outputType}</span><strong>{formatBytes(stats.outBytes)}</strong></div>
            <div className="wc-stat"><span>{c.lines}</span><strong>{lines}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '嵌套对象的每一层用点号连接成键，数组作为值保留。', 'Nested objects become dot-separated keys; arrays stay as values.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
