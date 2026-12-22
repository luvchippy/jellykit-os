'use client';

import { useMemo } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const parseValues = (text: string) => text.split(/[,\s]+/).map((token) => token.trim()).filter(Boolean).map(Number).filter((value) => Number.isFinite(value));
const quantile = (sorted: number[], p: number): number => {
  if (!sorted.length) return NaN;
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
};
const fmt = (value: number) => (Number.isFinite(value) ? (Number.isInteger(value) ? String(value) : value.toFixed(3)) : '—');
const TABLE_PERCENTILES = [10, 25, 50, 75, 90, 95, 99];

/** Percentile Calculator: T5 centred input with percentile tiles, IQR and a P10–P99 table. */
export default function PercentileCalculatorPage({ locale }: PageProps) {
  const tool = useTool('percentile-calculator');
  const c = wsCopy(locale);
  const out = tool.result?.text ?? '';
  const sorted = useMemo(() => parseValues(tool.text).sort((a, b) => a - b), [tool.text]);
  if (!tool.spec) return <ToolLoading />;
  const p = Number(tool.opts.p ?? 90);
  const value = quantile(sorted, p);
  const q1 = quantile(sorted, 25);
  const q2 = quantile(sorted, 50);
  const q3 = quantile(sorted, 75);
  const iqr = q3 - q1;
  const hasValues = sorted.length > 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `P${p} = ${fmt(value)} · ${sorted.length} ${uiText(locale, '个值', 'values')}` : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card
          title={c.input}
          meta={`${sorted.length} ${uiText(locale, '个值', 'values')}`}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <textarea className="t5-input" aria-label={c.input} placeholder={uiText(locale, '用逗号或空格分隔的数字', 'Numbers separated by commas or spaces')} value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} />
          <FieldGrid>
            <FieldControl tool={tool} locale={locale} name="p" />
          </FieldGrid>
        </Card>
        <div className="tk-result-grid">
          <div className="tk-result-tile"><span>{uiText(locale, '数量', 'Count')}</span><strong>{sorted.length}</strong></div>
          <div className="tk-result-tile"><span>P{p}</span><strong>{hasValues ? fmt(value) : '—'}</strong></div>
          <div className="tk-result-tile"><span>{uiText(locale, '中位数 (P50)', 'Median (P50)')}</span><strong>{hasValues ? fmt(q2) : '—'}</strong></div>
          <div className="tk-result-tile"><span>{uiText(locale, '第一四分位数 (Q1)', 'First quartile (Q1)')}</span><strong>{hasValues ? fmt(q1) : '—'}</strong></div>
          <div className="tk-result-tile"><span>{uiText(locale, '第三四分位数 (Q3)', 'Third quartile (Q3)')}</span><strong>{hasValues ? fmt(q3) : '—'}</strong></div>
          <div className="tk-result-tile"><span>{uiText(locale, '四分位距 (IQR)', 'IQR (Q3 − Q1)')}</span><strong>{hasValues ? fmt(iqr) : '—'}</strong></div>
          <div className="tk-result-tile"><span>{specText(locale, 'Min')}</span><strong>{hasValues ? fmt(sorted[0]) : '—'}</strong></div>
          <div className="tk-result-tile"><span>{specText(locale, 'Max')}</span><strong>{hasValues ? fmt(sorted[sorted.length - 1]) : '—'}</strong></div>
        </div>
        <Card title={uiText(locale, '百分位表 (P10–P99)', 'Percentiles (P10–P99)')}>
          {hasValues ? (
            <div style={{ overflow: 'auto' }}>
              <table className="json-table">
                <thead><tr><th>{specText(locale, 'Percentile')}</th><th>{uiText(locale, '值', 'Value')}</th></tr></thead>
                <tbody>{TABLE_PERCENTILES.map((q) => <tr key={q}><td>P{q}</td><td>{fmt(quantile(sorted, q))}</td></tr>)}</tbody>
              </table>
            </div>
          ) : <div className="tk-empty-hint">{c.emptyResultBody}</div>}
        </Card>
        <Card title={c.result}>
          {out ? <pre className="tk-pre">{out}</pre> : <div className="tk-empty-hint">{c.emptyResultBody}</div>}
        </Card>
      </Center>
    </>
  );
}
