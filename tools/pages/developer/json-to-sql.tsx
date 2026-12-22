'use client';

import { useMemo } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { CodeEditor } from '@/components/CodeEditor';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function inspectInput(text: string): { rows: number; columns: number } {
  try {
    const data = JSON.parse(text);
    const rows = Array.isArray(data) ? data : [data];
    const first = rows[0];
    const columns = first && typeof first === 'object' && !Array.isArray(first) ? Object.keys(first as Record<string, unknown>).length : 0;
    return { rows: rows.length, columns };
  } catch {
    return { rows: 0, columns: 0 };
  }
}

/** JSON to SQL INSERT: array of objects in, INSERT statements out (T2). */
export default function JsonToSqlPage({ locale }: PageProps) {
  const tool = useTool('json-to-sql');
  const c = wsCopy(locale);
  const out = tool.result?.text ?? '';
  const stats = useMemo(() => inspectInput(tool.text), [tool.text]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('json-to-sql')!, locale);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? stats.rows + ' ' + uiText(locale, '行', 'rows') + ' · ' + stats.columns + ' ' + uiText(locale, '列', 'columns') : c.emptyResultTitle}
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
            meta={out ? out.split(/\r?\n/).length + ' ' + c.lines : undefined}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            {out ? (
              <CodeEditor value={out} language="sql" readOnly ariaLabel={title} className="ws-code-editor" />
            ) : (
              <div className="tk-empty-hint" data-tone={tool.error ? 'error' : undefined}>{tool.error || c.emptyResultTitle}</div>
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.options}>
          <FieldControl tool={tool} locale={locale} name="table" />
        </WsSection>
        <WsSection title={uiText(locale, '摘要', 'Summary')}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{uiText(locale, '行', 'Rows')}</span><strong>{stats.rows}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '列', 'Columns')}</span><strong>{stats.columns}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '语句', 'Statements')}</span><strong>{out ? out.split(/\r?\n/).filter(Boolean).length : 0}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '数字保持为数字，其余值加单引号并转义；表名可在选项栏里修改。', 'Numbers stay numeric; other values are quoted and escaped. Change the table name in the options rail.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
