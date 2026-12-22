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

/** CSV Validator: ragged rows are highlighted in the table and the engine report lists every issue (T2). */
export default function CsvValidatorPage({ locale }: PageProps) {
  const tool = useTool('csv-validator');
  const c = wsCopy(locale);
  const [tab, setTab] = useState<'table' | 'report'>('table');
  const out = tool.result?.text ?? '';
  const rows = useMemo(() => parseCsv(tool.text), [tool.text]);
  const width = rows[0]?.length ?? 0;
  const analysis = useMemo(() => {
    const bad = rows.map((row, i) => ({ index: i, cells: row.length })).filter((item) => item.cells !== width);
    const seen = new Set<string>();
    const duplicateHeaders: string[] = [];
    for (const header of rows[0] ?? []) {
      const key = header.trim();
      if (!key) continue;
      if (seen.has(key)) duplicateHeaders.push(key);
      else seen.add(key);
    }
    const quotes = (tool.text.match(/"/g) ?? []).length;
    const unclosedQuotes = quotes % 2 !== 0;
    return { bad, duplicateHeaders, unclosedQuotes, issues: bad.length + duplicateHeaders.length + (unclosedQuotes ? 1 : 0) };
  }, [rows, width, tool.text]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('csv-validator')!, locale);
  const badIndexes = new Set(analysis.bad.map((item) => item.index));
  const tone = analysis.issues ? 'warn' : 'ok';
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? tone : undefined}>
        {tool.error ? tool.error : out ? out.split(/\r?\n/)[0] : c.emptyResultTitle}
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
            meta={out ? `${analysis.issues} ${uiText(locale, '个问题', 'issues')}` : undefined}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            <div className="json-tabs" role="tablist">
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'table'} data-active={tab === 'table'} onClick={() => setTab('table')}>{specText(locale, 'Table')}</button>
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'report'} data-active={tab === 'report'} onClick={() => setTab('report')}>{uiText(locale, '报告', 'Report')}</button>
            </div>
            <div className="json-body">
              {tab === 'table' ? (
                rows.length ? (
                  <div className="json-table-wrap">
                    <table className="json-table">
                      <thead><tr>{Array.from({ length: width }, (_, i) => <th key={i}>{rows[0]?.[i] || `${specText(locale, 'Column')} ${i + 1}`}</th>)}</tr></thead>
                      <tbody>
                        {rows.slice(1, 201).map((row, ri) => {
                          const index = ri + 1;
                          const bad = badIndexes.has(index);
                          return (
                            <tr key={index} style={bad ? { background: 'color-mix(in srgb, var(--danger) 13%, transparent)' } : undefined}>
                              {Array.from({ length: width }, (_, ci) => <td key={ci}>{row[ci] ?? ''}</td>)}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : <div className="tk-empty-hint">{c.emptyResultBody}</div>
              ) : (
                <div className="ws-result-scroll">
                  <div className="wc-grid" style={{ marginBottom: 12 }}>
                    <div className="wc-stat"><span>{specText(locale, 'Rows')}</span><strong>{rows.length}</strong></div>
                    <div className="wc-stat"><span>{specText(locale, 'Columns')}</span><strong>{width}</strong></div>
                    <div className="wc-stat"><span>{uiText(locale, '列数不齐的行', 'Ragged rows')}</span><strong>{analysis.bad.length}</strong></div>
                    <div className="wc-stat"><span>{uiText(locale, '重复表头', 'Duplicate headers')}</span><strong>{analysis.duplicateHeaders.length}</strong></div>
                  </div>
                  {(analysis.duplicateHeaders.length > 0 || analysis.unclosedQuotes) && (
                    <ul style={{ margin: '0 0 12px', paddingInlineStart: 18, fontSize: 12.5, color: 'var(--ink-2)' }}>
                      {analysis.duplicateHeaders.length > 0 && <li>{uiText(locale, '重复表头', 'Duplicate headers')}: {[...new Set(analysis.duplicateHeaders)].join(', ')}</li>}
                      {analysis.unclosedQuotes && <li>{uiText(locale, '引号未闭合', 'Unclosed quotes')}</li>}
                    </ul>
                  )}
                  {out ? <pre className="tk-pre" style={{ padding: 0 }}>{out}</pre> : <div className="tk-empty-hint">{c.emptyResultTitle}</div>}
                </div>
              )}
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.result}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{specText(locale, 'Rows')}</span><strong>{rows.length}</strong></div>
            <div className="wc-stat"><span>{specText(locale, 'Columns')}</span><strong>{width}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '列数不齐的行', 'Ragged rows')}</span><strong>{analysis.bad.length}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '问题', 'Issues')}</span><strong>{analysis.issues}</strong></div>
          </div>
        </WsSection>
        {analysis.bad.length > 0 && (
          <WsSection title={uiText(locale, '问题行号', 'Issue row numbers')}>
            <p className="ws-aside-hint">{analysis.bad.slice(0, 40).map((item) => `${uiText(locale, '行', 'row')} ${item.index + 1} (${item.cells})`).join(', ')}{analysis.bad.length > 40 ? ' …' : ''}</p>
          </WsSection>
        )}
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{toolDesc(TOOL_MAP.get('csv-validator')!, locale)}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
