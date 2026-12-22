'use client';

import { useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolDesc, toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { parseCsv } from '@/lib/ops/csv';
import { Icon } from '@/components/icons';
import { CodeEditor } from '@/components/CodeEditor';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** JSON → CSV: one tabbed editor (JSON input / CSV output / table preview) plus delimiter settings (T3). */
export default function JsonToCsvPage({ locale }: PageProps) {
  const tool = useTool('json-to-csv');
  const c = wsCopy(locale);
  const [tab, setTab] = useState<'table' | 'json' | 'csv'>('table');
  const out = tool.result?.text ?? '';
  const delimiter = String(tool.opts.delimiter ?? ',');
  const outRows = useMemo(() => (out ? parseCsv(out, delimiter) : []), [out, delimiter]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('json-to-csv')!, locale);
  const records = Math.max(0, outRows.length - 1);
  const width = outRows[0]?.length ?? 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `${records} ${uiText(locale, '条记录', 'records')} · ${width} ${specText(locale, 'Columns')}` : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel
            title={title}
            meta={`${tool.text ? tool.text.split(/\r?\n/).length : 0} ${c.lines}`}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <div className="json-tabs" role="tablist">
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'json'} data-active={tab === 'json'} onClick={() => setTab('json')}>JSON</button>
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'csv'} data-active={tab === 'csv'} onClick={() => setTab('csv')}>CSV</button>
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'table'} data-active={tab === 'table'} onClick={() => setTab('table')}>{specText(locale, 'Table')}</button>
            </div>
            <div className="json-body">
              {tab === 'json' && <CodeEditor value={tool.text} onChange={tool.setText} language="json" placeholder={c.inputPlaceholder} ariaLabel="JSON" className="ws-code-editor" />}
              {tab === 'csv' && (out ? <CodeEditor value={out} language="text" readOnly wrap ariaLabel="CSV" className="ws-code-editor" /> : <div className="tk-empty-hint">{tool.error ? tool.error : c.emptyResultTitle}</div>)}
              {tab === 'table' && (outRows.length ? (
                <div className="json-table-wrap">
                  <table className="json-table">
                    <thead><tr>{outRows[0].map((cell, i) => <th key={i}>{cell || '—'}</th>)}</tr></thead>
                    <tbody>{outRows.slice(1, 201).map((row, i) => <tr key={i}>{outRows[0].map((_, j) => <td key={j}>{row[j] ?? ''}</td>)}</tr>)}</tbody>
                  </table>
                </div>
              ) : <div className="tk-empty-hint">{tool.error ? tool.error : c.emptyResultBody}</div>)}
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Delimiter')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="delimiter" />
          </div>
        </WsSection>
        <WsSection title={c.result}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{specText(locale, 'Records')}</span><strong>{records}</strong></div>
            <div className="wc-stat"><span>{specText(locale, 'Columns')}</span><strong>{width}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '输出行数', 'Output lines')}</span><strong>{out ? out.split(/\r?\n/).length : 0}</strong></div>
            <div className="wc-stat"><span>{specText(locale, 'Delimiter')}</span><strong>{JSON.stringify(delimiter)}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{toolDesc(TOOL_MAP.get('json-to-csv')!, locale)}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
