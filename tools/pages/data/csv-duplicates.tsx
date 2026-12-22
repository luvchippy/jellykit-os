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

/** Duplicate Row Finder: repeats are highlighted in the rail and listed as a table on the right (T2). */
export default function CsvDuplicatesPage({ locale }: PageProps) {
  const tool = useTool('csv-duplicates');
  const c = wsCopy(locale);
  const [tab, setTab] = useState<'list' | 'text'>('list');
  const out = tool.result?.text ?? '';
  const rows = useMemo(() => parseCsv(tool.text), [tool.text]);
  const analysis = useMemo(() => {
    const seen = new Set<string>();
    const dupRows: string[][] = [];
    const dupIndexes: number[] = [];
    rows.forEach((row, i) => {
      const key = row.join('\u0001');
      if (seen.has(key)) { dupRows.push(row); dupIndexes.push(i + 1); }
      else seen.add(key);
    });
    return { dupRows, dupIndexes, unique: seen.size };
  }, [rows]);
  const dupTable = useMemo(() => (analysis.dupRows.length && out ? parseCsv(out) : []), [analysis.dupRows.length, out]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('csv-duplicates')!, locale);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? (analysis.dupRows.length ? 'warn' : 'ok') : undefined}>
        {tool.error ? tool.error : out ? (analysis.dupRows.length ? `${analysis.dupRows.length} ${uiText(locale, '重复行', 'duplicate rows')}` : out) : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={c.input}
            meta={`${rows.length} ${specText(locale, 'Rows')}`}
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
            meta={`${analysis.dupRows.length} ${uiText(locale, '重复行', 'duplicate rows')}`}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            <div className="json-tabs" role="tablist">
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'list'} data-active={tab === 'list'} onClick={() => setTab('list')}>{uiText(locale, '重复行', 'Duplicates')}</button>
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'text'} data-active={tab === 'text'} onClick={() => setTab('text')}>{specText(locale, 'Text')}</button>
            </div>
            <div className="json-body">
              {tab === 'list' ? (
                !out ? <div className="tk-empty-hint">{c.emptyResultBody}</div>
                : analysis.dupRows.length && dupTable.length ? (
                  <div className="json-table-wrap">
                    <table className="json-table">
                      <thead><tr>{Array.from({ length: Math.max(rows[0]?.length ?? 0, ...dupTable.map((row) => row.length)) }, (_, i) => <th key={i}>{rows[0]?.[i] || `${specText(locale, 'Column')} ${i + 1}`}</th>)}</tr></thead>
                      <tbody>{dupTable.slice(0, 201).map((row, i) => <tr key={i}>{Array.from({ length: Math.max(rows[0]?.length ?? 0, ...dupTable.map((item) => item.length)) }, (_, j) => <td key={j}>{row[j] ?? ''}</td>)}</tr>)}</tbody>
                    </table>
                  </div>
                ) : <div className="tk-empty-hint">{out}</div>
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
            <div className="wc-stat"><span>{specText(locale, 'Rows')}</span><strong>{rows.length}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '重复行', 'Duplicates')}</span><strong>{analysis.dupRows.length}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '唯一行', 'Unique rows')}</span><strong>{analysis.unique}</strong></div>
            <div className="wc-stat"><span>{specText(locale, 'Columns')}</span><strong>{rows[0]?.length ?? 0}</strong></div>
          </div>
        </WsSection>
        {analysis.dupIndexes.length > 0 && (
          <WsSection title={uiText(locale, '重复行号', 'Duplicate row numbers')}>
            <p className="ws-aside-hint">{analysis.dupIndexes.slice(0, 40).join(', ')}{analysis.dupIndexes.length > 40 ? ' …' : ''}</p>
          </WsSection>
        )}
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{toolDesc(TOOL_MAP.get('csv-duplicates')!, locale)}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
