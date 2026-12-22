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
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** JSON to TypeScript: JSON editor on the left, interface output on the right (T2). */
export default function JsonToTypeScriptPage({ locale }: PageProps) {
  const tool = useTool('json-to-typescript');
  const c = wsCopy(locale);
  const out = tool.result?.text ?? '';
  const stats = useMemo(() => ({
    lines: out ? out.split(/\r?\n/).length : 0,
    bytes: new TextEncoder().encode(out).length,
    interfaces: (out.match(/\binterface\b/g) ?? []).length,
  }), [out]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('json-to-typescript')!, locale);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? stats.lines + ' ' + c.lines + ' · ' + formatBytes(stats.bytes) : c.emptyResultTitle}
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
            meta={out ? stats.lines + ' ' + c.lines : undefined}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            {out ? (
              <CodeEditor value={out} language="javascript" readOnly ariaLabel={title} className="ws-code-editor" />
            ) : (
              <div className="tk-empty-hint" data-tone={tool.error ? 'error' : undefined}>{tool.error || c.emptyResultTitle}</div>
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.options}>
          <FieldControl tool={tool} locale={locale} name="name" />
        </WsSection>
        <WsSection title={uiText(locale, '摘要', 'Summary')}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{uiText(locale, '接口', 'Interfaces')}</span><strong>{stats.interfaces}</strong></div>
            <div className="wc-stat"><span>{c.lines}</span><strong>{stats.lines}</strong></div>
            <div className="wc-stat"><span>{c.result}</span><strong>{formatBytes(stats.bytes)}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '根据示例 JSON 推断字段类型并生成 interface；数组按第一个元素推断。', 'Infers field types from the sample JSON and generates an interface; arrays are inferred from their first item.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
