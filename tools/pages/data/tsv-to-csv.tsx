'use client';

import { useMemo } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolDesc } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { parseCsv } from '@/lib/ops/csv';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const countLines = (value: string) => (value ? value.split(/\r?\n/).length : 0);

/** TSV → CSV: the output pane stacks the raw CSV above a parsed table preview (T2). */
export default function TsvToCsvPage({ locale }: PageProps) {
  const tool = useTool('tsv-to-csv');
  const c = wsCopy(locale);
  const out = tool.result?.text ?? '';
  const inRows = useMemo(() => parseCsv(tool.text, '\t'), [tool.text]);
  const outRows = useMemo(() => (out ? parseCsv(out, ',') : []), [out]);
  if (!tool.spec) return <ToolLoading />;
  const width = outRows[0]?.length ?? 0;
  const cells = outRows.reduce((sum, row) => sum + row.length, 0);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `${inRows.length} → ${outRows.length} ${c.lines} · ${width} ${specText(locale, 'Columns')}` : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title="TSV"
            meta={`${countLines(tool.text)} ${c.lines}`}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <textarea className="ws-textarea" aria-label="TSV" placeholder={c.inputPlaceholder} value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} wrap="off" />
          </WsPanel>
          <WsPanel
            title="CSV"
            meta={`${outRows.length} ${c.lines}`}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            <textarea className="ws-textarea" style={{ flex: '0 0 40%', borderBottom: '1px solid var(--edge)' }} readOnly aria-label="CSV" value={out} placeholder={c.emptyResultTitle} spellCheck={false} wrap="off" />
            <div className="json-table-wrap" style={{ flex: 1 }}>
              {outRows.length ? (
                <table className="json-table">
                  <thead><tr>{outRows[0].map((cell, i) => <th key={i}>{cell || '—'}</th>)}</tr></thead>
                  <tbody>{outRows.slice(1, 201).map((row, i) => <tr key={i}>{outRows[0].map((_, j) => <td key={j}>{row[j] ?? ''}</td>)}</tr>)}</tbody>
                </table>
              ) : <div className="tk-empty-hint">{c.emptyResultBody}</div>}
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.result}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{specText(locale, 'Rows')}</span><strong>{outRows.length}</strong></div>
            <div className="wc-stat"><span>{specText(locale, 'Columns')}</span><strong>{width}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '单元格', 'Cells')}</span><strong>{cells}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '输出行数', 'Output lines')}</span><strong>{countLines(out)}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{toolDesc(TOOL_MAP.get('tsv-to-csv')!, locale)}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
