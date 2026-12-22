'use client';

import { useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolDesc, toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { parseCsv } from '@/lib/ops/csv';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Sort & Filter Data: sort column and filter text in the rail, filtered rows previewed as a table (T2). */
export default function CsvSortFilterPage({ locale }: PageProps) {
  const tool = useTool('csv-sort-filter');
  const c = wsCopy(locale);
  const [tab, setTab] = useState<'table' | 'text'>('table');
  const out = tool.result?.text ?? '';
  const inRows = useMemo(() => parseCsv(tool.text), [tool.text]);
  const outRows = useMemo(() => (out ? parseCsv(out) : []), [out]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('csv-sort-filter')!, locale);
  const columns = inRows[0] ?? [];
  const filtered = Math.max(0, outRows.length - 1);
  const total = Math.max(0, inRows.length - 1);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `${filtered} / ${total} ${specText(locale, 'Rows')}` : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={c.input}
            meta={`${inRows.length} ${specText(locale, 'Rows')}`}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <textarea className="ws-textarea" aria-label={c.input} placeholder={c.inputPlaceholder} value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} wrap="off" />
          </WsPanel>
          <WsPanel
            title={title}
            meta={`${filtered} ${specText(locale, 'Rows')}`}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            <div className="json-tabs" role="tablist">
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'table'} data-active={tab === 'table'} onClick={() => setTab('table')}>{specText(locale, 'Table')}</button>
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'text'} data-active={tab === 'text'} onClick={() => setTab('text')}>{specText(locale, 'Text')}</button>
            </div>
            <div className="json-body">
              {tab === 'table' ? (
                outRows.length ? (
                  <div className="json-table-wrap">
                    <table className="json-table">
                      <thead><tr>{outRows[0].map((cell, i) => <th key={i}>{cell || '—'}</th>)}</tr></thead>
                      <tbody>{outRows.slice(1, 201).map((row, i) => <tr key={i}>{outRows[0].map((_, j) => <td key={j}>{row[j] ?? ''}</td>)}</tr>)}</tbody>
                    </table>
                  </div>
                ) : <div className="tk-empty-hint">{c.emptyResultBody}</div>
              ) : (
                <textarea className="ws-textarea" readOnly aria-label={title} value={out} placeholder={c.emptyResultTitle} spellCheck={false} wrap="off" />
              )}
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '排序与筛选', 'Sort & filter')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="column" />
            <FieldControl tool={tool} locale={locale} name="query" />
          </div>
          {columns.length > 0 && (
            <p className="ws-aside-hint" style={{ marginTop: 10 }}>{columns.join(' · ')}</p>
          )}
        </WsSection>
        <WsSection title={c.result}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{uiText(locale, '筛选后行数', 'Filtered rows')}</span><strong>{filtered}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '总数据行', 'Total rows')}</span><strong>{total}</strong></div>
            <div className="wc-stat"><span>{specText(locale, 'Columns')}</span><strong>{outRows[0]?.length ?? 0}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '筛选文本', 'Filter text')}</span><strong>{String(tool.opts.query ?? '') || '—'}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{toolDesc(TOOL_MAP.get('csv-sort-filter')!, locale)}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
