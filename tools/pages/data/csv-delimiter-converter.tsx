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

/** CSV Delimiter Converter: two panes, a table preview and From/To selectors in the rail (T2). */
export default function CsvDelimiterConverterPage({ locale }: PageProps) {
  const tool = useTool('csv-delimiter-converter');
  const c = wsCopy(locale);
  const [tab, setTab] = useState<'table' | 'text'>('table');
  const out = tool.result?.text ?? '';
  const from = String(tool.opts.from ?? ',');
  const to = String(tool.opts.to ?? ';');
  const inRows = useMemo(() => parseCsv(tool.text, from), [tool.text, from]);
  const outRows = useMemo(() => (out ? parseCsv(out, to) : []), [out, to]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('csv-delimiter-converter')!, locale);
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
            title={c.input}
            meta={`${inRows.length} ${c.lines}`}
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
            meta={`${outRows.length} ${c.lines}`}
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
        <WsSection title={specText(locale, 'Delimiter')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="from" />
            <FieldControl tool={tool} locale={locale} name="to" />
          </div>
        </WsSection>
        <WsSection title={c.result}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{specText(locale, 'Rows')}</span><strong>{outRows.length}</strong></div>
            <div className="wc-stat"><span>{specText(locale, 'Columns')}</span><strong>{width}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '单元格', 'Cells')}</span><strong>{cells}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '输出行数', 'Output lines')}</span><strong>{out ? out.split(/\r?\n/).length : 0}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{toolDesc(TOOL_MAP.get('csv-delimiter-converter')!, locale)}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
