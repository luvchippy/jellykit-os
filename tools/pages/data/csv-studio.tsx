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

/** CSV Studio: one editor, a table/analysis tabbed preview and live dataset metrics in the rail (T2). */
export default function CsvStudioPage({ locale }: PageProps) {
  const tool = useTool('csv-studio');
  const c = wsCopy(locale);
  const [tab, setTab] = useState<'table' | 'analysis'>('table');
  const out = tool.result?.text ?? '';
  const rows = useMemo(() => parseCsv(tool.text), [tool.text]);
  const width = useMemo(() => (rows.length ? Math.max(...rows.map((row) => row.length)) : 0), [rows]);
  const metrics = useMemo(() => {
    const body = rows.slice(1);
    let cells = 0;
    let missing = 0;
    for (const row of body) {
      cells += row.length;
      for (let i = 0; i < width; i += 1) if ((row[i] ?? '').trim() === '') missing += 1;
    }
    let numeric = 0;
    for (let i = 0; i < width; i += 1) {
      const values = body.map((row) => (row[i] ?? '').trim()).filter(Boolean);
      if (values.length && values.every((value) => Number.isFinite(Number(value)))) numeric += 1;
    }
    return { body: body.length, cells, missing, numeric };
  }, [rows, width]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('csv-studio')!, locale);
  const headers = rows[0] ?? [];
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `${metrics.body} ${specText(locale, 'Rows')} × ${width} ${specText(locale, 'Columns')} · ${metrics.missing} ${uiText(locale, '缺失', 'missing')}` : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={c.input}
            meta={`${rows.length} ${c.lines}`}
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
            meta={`${rows.length} ${specText(locale, 'Rows')}`}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            <div className="json-tabs" role="tablist">
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'table'} data-active={tab === 'table'} onClick={() => setTab('table')}>{specText(locale, 'Table')}</button>
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'analysis'} data-active={tab === 'analysis'} onClick={() => setTab('analysis')}>{uiText(locale, '分析', 'Analysis')}</button>
            </div>
            <div className="json-body">
              {tab === 'table' ? (
                rows.length ? (
                  <div className="json-table-wrap">
                    <table className="json-table">
                      <thead><tr>{Array.from({ length: width }, (_, i) => <th key={i}>{headers[i] || `${specText(locale, 'Column')} ${i + 1}`}</th>)}</tr></thead>
                      <tbody>{rows.slice(1, 201).map((row, ri) => <tr key={ri}>{Array.from({ length: width }, (_, ci) => <td key={ci}>{row[ci] ?? ''}</td>)}</tr>)}</tbody>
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
        <WsSection title={uiText(locale, '数据集', 'Dataset')}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{specText(locale, 'Rows')}</span><strong>{metrics.body}</strong></div>
            <div className="wc-stat"><span>{specText(locale, 'Columns')}</span><strong>{width}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '单元格', 'Cells')}</span><strong>{metrics.cells}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '缺失', 'Missing')}</span><strong>{metrics.missing}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '数值列', 'Numeric columns')}</span><strong>{metrics.numeric}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '行宽', 'Row width')}</span><strong>{width}</strong></div>
          </div>
        </WsSection>
        {headers.length > 0 && (
          <WsSection title={uiText(locale, '列名', 'Columns')}>
            <p className="ws-aside-hint">{headers.map((name, i) => name || `${specText(locale, 'Column')} ${i + 1}`).join(' · ')}</p>
          </WsSection>
        )}
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{toolDesc(TOOL_MAP.get('csv-studio')!, locale)}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
