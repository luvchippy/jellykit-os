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

/** CSV Formatter: aligned monospace table on the right, padded cell widths in the rail (T2). */
export default function CsvFormatterPage({ locale }: PageProps) {
  const tool = useTool('csv-formatter');
  const c = wsCopy(locale);
  const [tab, setTab] = useState<'aligned' | 'table'>('aligned');
  const out = tool.result?.text ?? '';
  const rows = useMemo(() => parseCsv(tool.text), [tool.text]);
  const width = useMemo(() => (rows.length ? Math.max(...rows.map((r) => r.length)) : 0), [rows]);
  const widest = useMemo(() => {
    const cols = Array.from({ length: width }, (_, i) => Math.max(0, ...rows.map((r) => (r[i] ?? '').length)));
    return cols;
  }, [rows, width]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('csv-formatter')!, locale);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `${rows.length} ${specText(locale, 'Rows')} × ${width} ${specText(locale, 'Columns')}` : c.emptyResultTitle}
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
            meta={out ? `${out.split(/\r?\n/).length} ${c.lines}` : undefined}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            <div className="json-tabs" role="tablist">
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'aligned'} data-active={tab === 'aligned'} onClick={() => setTab('aligned')}>{uiText(locale, '对齐文本', 'Aligned')}</button>
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'table'} data-active={tab === 'table'} onClick={() => setTab('table')}>{specText(locale, 'Table')}</button>
            </div>
            <div className="json-body">
              {tab === 'aligned' ? (
                <div className="ws-result-scroll">
                  {out ? <pre className="tk-pre" style={{ padding: 0 }}>{out}</pre> : <div className="tk-empty-hint">{c.emptyResultBody}</div>}
                </div>
              ) : rows.length ? (
                <div className="json-table-wrap">
                  <table className="json-table">
                    <thead><tr>{Array.from({ length: width }, (_, i) => <th key={i}>{rows[0]?.[i] || `${specText(locale, 'Column')} ${i + 1}`}</th>)}</tr></thead>
                    <tbody>{rows.slice(1, 201).map((row, ri) => <tr key={ri}>{Array.from({ length: width }, (_, ci) => <td key={ci}>{row[ci] ?? ''}</td>)}</tr>)}</tbody>
                  </table>
                </div>
              ) : <div className="tk-empty-hint">{c.emptyResultBody}</div>}
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Column')}>
          {width > 0 ? (
            <div className="wc-grid">
              {widest.slice(0, 12).map((size, i) => (
                <div className="wc-stat" key={i}>
                  <span>{rows[0]?.[i] || `${specText(locale, 'Column')} ${i + 1}`}</span>
                  <strong>{size}</strong>
                  <small>{uiText(locale, '字符宽度', 'chars wide')}</small>
                </div>
              ))}
            </div>
          ) : <p className="ws-aside-hint">{c.emptyResultBody}</p>}
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{toolDesc(TOOL_MAP.get('csv-formatter')!, locale)}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
