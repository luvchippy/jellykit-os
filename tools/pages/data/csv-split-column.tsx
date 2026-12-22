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

/** Column Splitter: split column + separator in the rail, generated columns previewed as a table (T2). */
export default function CsvSplitColumnPage({ locale }: PageProps) {
  const tool = useTool('csv-split-column');
  const c = wsCopy(locale);
  const [tab, setTab] = useState<'table' | 'text'>('table');
  const out = tool.result?.text ?? '';
  const inRows = useMemo(() => parseCsv(tool.text), [tool.text]);
  const outRows = useMemo(() => (out ? parseCsv(out) : []), [out]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('csv-split-column')!, locale);
  const inCols = inRows[0] ?? [];
  const outCols = outRows[0] ?? [];
  const generated = outCols.filter((name) => !inCols.includes(name));
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `${inCols.length} → ${outCols.length} ${specText(locale, 'Columns')} · ${Math.max(0, outRows.length - 1)} ${specText(locale, 'Rows')}` : c.emptyResultTitle}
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
            meta={`${outCols.length} ${specText(locale, 'Columns')}`}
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
        <WsSection title={uiText(locale, '拆分设置', 'Split settings')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="column" />
            <FieldControl tool={tool} locale={locale} name="separator" />
          </div>
        </WsSection>
        <WsSection title={c.result}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{uiText(locale, '输入列', 'Input columns')}</span><strong>{inCols.length}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '输出列', 'Output columns')}</span><strong>{outCols.length}</strong></div>
            <div className="wc-stat"><span>{specText(locale, 'Rows')}</span><strong>{Math.max(0, outRows.length - 1)}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '拆分列', 'Split column')}</span><strong>{String(tool.opts.column ?? '') || '—'}</strong></div>
          </div>
        </WsSection>
        {generated.length > 0 && (
          <WsSection title={uiText(locale, '新生成的列', 'Generated columns')}>
            <p className="ws-aside-hint">{generated.join(', ')}</p>
          </WsSection>
        )}
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{toolDesc(TOOL_MAP.get('csv-split-column')!, locale)}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
