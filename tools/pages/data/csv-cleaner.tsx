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
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** CSV Cleaner: trimmed result table beside the raw input, with before/after counts in the rail (T2). */
export default function CsvCleanerPage({ locale }: PageProps) {
  const tool = useTool('csv-cleaner');
  const c = wsCopy(locale);
  const [tab, setTab] = useState<'table' | 'text'>('table');
  const out = tool.result?.text ?? '';
  const inRows = useMemo(() => parseCsv(tool.text), [tool.text]);
  const outRows = useMemo(() => (out ? parseCsv(out) : []), [out]);
  const stats = useMemo(() => {
    let trimmed = 0;
    for (const row of inRows) for (const cell of row) if (cell !== cell.trim()) trimmed += 1;
    const removed = Math.max(0, inRows.length - outRows.length);
    return { trimmed, removed };
  }, [inRows, outRows]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('csv-cleaner')!, locale);
  const width = outRows[0]?.length ?? 0;
  const cells = outRows.reduce((sum, row) => sum + row.length, 0);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `${inRows.length} → ${outRows.length} ${specText(locale, 'Rows')} · ${stats.trimmed} ${uiText(locale, '修剪单元格', 'trimmed cells')}` : c.emptyResultTitle}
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
            meta={`${outRows.length} ${specText(locale, 'Rows')}`}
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
        <WsSection title={c.result}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{uiText(locale, '处理前', 'Before')}</span><strong>{inRows.length}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '处理后', 'After')}</span><strong>{outRows.length}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '移除的空行', 'Removed empty rows')}</span><strong>{stats.removed}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '修剪的单元格', 'Trimmed cells')}</span><strong>{stats.trimmed}</strong></div>
            <div className="wc-stat"><span>{specText(locale, 'Columns')}</span><strong>{width}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '单元格', 'Cells')}</span><strong>{cells}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{toolDesc(TOOL_MAP.get('csv-cleaner')!, locale)}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
