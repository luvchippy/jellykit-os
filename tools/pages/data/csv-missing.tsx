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

/** Missing Value Analyzer: heat-mapped grid with empty cells highlighted, plus per-column counts (T2). */
export default function CsvMissingPage({ locale }: PageProps) {
  const tool = useTool('csv-missing');
  const c = wsCopy(locale);
  const [tab, setTab] = useState<'heatmap' | 'report'>('heatmap');
  const out = tool.result?.text ?? '';
  const rows = useMemo(() => parseCsv(tool.text), [tool.text]);
  const width = useMemo(() => (rows.length ? Math.max(...rows.map((r) => r.length)) : 0), [rows]);
  const counts = useMemo(() => Array.from({ length: width }, (_, col): number => rows.reduce<number>((sum, row, i) => (i === 0 ? sum : sum + ((row[col] ?? '').trim() === '' ? 1 : 0)), 0)), [rows, width]);
  const totalMissing = useMemo(() => rows.slice(1).reduce<number>((sum, row) => sum + Array.from({ length: width }, (_, col): number => ((row[col] ?? '').trim() === '' ? 1 : 0)).reduce<number>((a, b) => a + b, 0), 0), [rows, width]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('csv-missing')!, locale);
  const maxCount = Math.max(1, ...counts);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? (totalMissing ? 'warn' : 'ok') : undefined}>
        {tool.error ? tool.error : out ? `${totalMissing} ${uiText(locale, '个空单元格', 'empty cells')}` : c.emptyResultTitle}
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
            meta={`${totalMissing} ${uiText(locale, '缺失', 'missing')}`}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            <div className="json-tabs" role="tablist">
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'heatmap'} data-active={tab === 'heatmap'} onClick={() => setTab('heatmap')}>{uiText(locale, '热力图', 'Heatmap')}</button>
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'report'} data-active={tab === 'report'} onClick={() => setTab('report')}>{uiText(locale, '报告', 'Report')}</button>
            </div>
            <div className="json-body">
              {tab === 'heatmap' ? (
                rows.length ? (
                  <div className="json-table-wrap">
                    <table className="json-table">
                      <thead><tr>{Array.from({ length: width }, (_, i) => <th key={i}>{rows[0]?.[i] || `${specText(locale, 'Column')} ${i + 1}`}</th>)}</tr></thead>
                      <tbody>
                        {rows.slice(1, 201).map((row, ri) => (
                          <tr key={ri}>
                            {Array.from({ length: width }, (_, ci) => {
                              const empty = (row[ci] ?? '').trim() === '';
                              return <td key={ci} style={empty ? { background: 'color-mix(in srgb, var(--danger) 16%, transparent)', color: 'var(--danger)', fontWeight: 700 } : undefined}>{empty ? '∅' : row[ci]}</td>;
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <div className="tk-empty-hint">{c.emptyResultBody}</div>
              ) : (
                <div className="ws-result-scroll">
                  {out ? <pre className="tk-pre" style={{ padding: 0 }}>{out}</pre> : <div className="tk-empty-hint">{c.emptyResultBody}</div>}
                </div>
              )}
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '每列缺失', 'Missing per column')}>
          {width > 0 ? (
            <div className="wc-freq">
              {Array.from({ length: width }, (_, i) => (
                <div className="wc-freq-row" key={i}>
                  <span>{rows[0]?.[i] || `${specText(locale, 'Column')} ${i + 1}`}</span>
                  <i style={{ width: `${Math.round((counts[i] / maxCount) * 100)}%` }} />
                  <b>{counts[i]}</b>
                </div>
              ))}
            </div>
          ) : <p className="ws-aside-hint">{c.emptyResultBody}</p>}
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{toolDesc(TOOL_MAP.get('csv-missing')!, locale)}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
