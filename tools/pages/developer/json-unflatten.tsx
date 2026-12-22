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

function keyCount(text: string): number {
  try {
    const value = JSON.parse(text);
    return value && typeof value === 'object' && !Array.isArray(value) ? Object.keys(value).length : 0;
  } catch {
    return 0;
  }
}

/** JSON Unflatten: dot-path JSON in, nested JSON out (T2). */
export default function JsonUnflattenPage({ locale }: PageProps) {
  const tool = useTool('json-unflatten');
  const c = wsCopy(locale);
  const out = tool.result?.text ?? '';
  const stats = useMemo(() => ({ paths: keyCount(tool.text), top: keyCount(out), outBytes: bytesOf(out) }), [tool.text, out]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('json-unflatten')!, locale);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? stats.paths + ' ' + uiText(locale, '条路径', 'paths') + ' → ' + stats.top + ' ' + uiText(locale, '个顶层键', 'top-level keys') : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={uiText(locale, '扁平 JSON', 'Flat JSON')}
            meta={tool.text ? tool.text.split(/\r?\n/).length + ' ' + c.lines : undefined}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <CodeEditor value={tool.text} onChange={tool.setText} language="json" placeholder={c.inputPlaceholder} ariaLabel="Flat JSON input" className="ws-code-editor" />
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
            <div className="wc-stat"><span>{uiText(locale, '路径', 'Paths')}</span><strong>{stats.paths}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '顶层键', 'Top-level keys')}</span><strong>{stats.top}</strong></div>
            <div className="wc-stat"><span>{c.result}</span><strong>{formatBytes(stats.outBytes)}</strong></div>
            <div className="wc-stat"><span>{c.lines}</span><strong>{out ? out.split(/\r?\n/).length : 0}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '把 a.b.c 这样的点路径键重新展开成嵌套对象。', 'Dot-separated keys such as a.b.c are expanded back into nested objects.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
