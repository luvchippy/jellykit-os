'use client';

import { useMemo } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const parseValues = (text: string) => text.split(/[,\s]+/).map((token) => token.trim()).filter(Boolean).map(Number).filter((value) => Number.isFinite(value));
const rankPercentile = (sorted: number[], p: number): number => {
  if (!sorted.length) return NaN;
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.round((p / 100) * (sorted.length - 1))))];
};
const fmt = (value: number) => (Number.isFinite(value) ? (Number.isInteger(value) ? String(value) : value.toFixed(4)) : '—');

/** Statistics Calculator: T5 input with summary tiles, mode, percentiles and IQR outliers. */
export default function StatisticsCalculatorPage({ locale }: PageProps) {
  const tool = useTool('statistics-calculator');
  const c = wsCopy(locale);
  const out = tool.result?.text ?? '';
  const computed = useMemo(() => {
    const values = parseValues(tool.text);
    const n = values.length;
    if (!n) return { values, sorted: [] as number[], n, sum: NaN, mean: NaN, median: NaN, min: NaN, max: NaN, sd: NaN, mode: '—', outliers: [] as number[], q1: NaN, q3: NaN };
    const sorted = [...values].sort((a, b) => a - b);
    const sum = values.reduce((acc, value) => acc + value, 0);
    const mean = sum / n;
    const mid = Math.floor(n / 2);
    const median = n % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    const sd = Math.sqrt(values.reduce((acc, value) => acc + (value - mean) ** 2, 0) / n);
    const freq = new Map<number, number>();
    for (const value of values) freq.set(value, (freq.get(value) ?? 0) + 1);
    const maxFreq = Math.max(...freq.values());
    const modes = maxFreq > 1 ? [...freq.entries()].filter(([, count]) => count === maxFreq).map(([value]) => value).sort((a, b) => a - b) : [];
    const q1 = rankPercentile(sorted, 25);
    const q3 = rankPercentile(sorted, 75);
    const iqr = q3 - q1;
    const outliers = n >= 4 ? sorted.filter((value) => value < q1 - 1.5 * iqr || value > q3 + 1.5 * iqr) : [];
    return { values, sorted, n, sum, mean, median, min: sorted[0], max: sorted[n - 1], sd, mode: modes.length ? modes.join(', ') : '—', outliers, q1, q3 };
  }, [tool.text]);
  if (!tool.spec) return <ToolLoading />;
  const p90 = rankPercentile(computed.sorted, 90);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `${computed.n} ${uiText(locale, '个值', 'values')} · ${uiText(locale, '平均值', 'mean')} ${fmt(computed.mean)} · ${computed.outliers.length} ${uiText(locale, '异常值', 'outliers')}` : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card
          title={c.input}
          meta={`${computed.n} ${uiText(locale, '个值', 'values')}`}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <textarea className="t5-input" aria-label={c.input} placeholder={uiText(locale, '用逗号或空格分隔的数字', 'Numbers separated by commas or spaces')} value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} />
        </Card>
        <div className="tk-result-grid">
          <div className="tk-result-tile"><span>{uiText(locale, '数量', 'Count')}</span><strong>{computed.n}</strong></div>
          <div className="tk-result-tile"><span>{uiText(locale, '总和', 'Sum')}</span><strong>{fmt(computed.sum)}</strong></div>
          <div className="tk-result-tile"><span>{uiText(locale, '平均值', 'Mean')}</span><strong>{fmt(computed.mean)}</strong></div>
          <div className="tk-result-tile"><span>{uiText(locale, '中位数', 'Median')}</span><strong>{fmt(computed.median)}</strong></div>
          <div className="tk-result-tile"><span>{uiText(locale, '众数', 'Mode')}</span><strong>{computed.mode}</strong></div>
          <div className="tk-result-tile"><span>{uiText(locale, '标准差', 'Std dev')}</span><strong>{fmt(computed.sd)}</strong></div>
          <div className="tk-result-tile"><span>{specText(locale, 'Min')}</span><strong>{fmt(computed.min)}</strong></div>
          <div className="tk-result-tile"><span>{specText(locale, 'Max')}</span><strong>{fmt(computed.max)}</strong></div>
          <div className="tk-result-tile"><span>P25</span><strong>{fmt(computed.q1)}</strong></div>
          <div className="tk-result-tile"><span>P75</span><strong>{fmt(computed.q3)}</strong></div>
          <div className="tk-result-tile"><span>P90</span><strong>{fmt(p90)}</strong></div>
          <div className="tk-result-tile"><span>{uiText(locale, '异常值', 'Outliers')}</span><strong>{computed.outliers.length}</strong></div>
        </div>
        <Card title={uiText(locale, '异常值 (IQR)', 'Outliers (IQR)')}>
          {computed.n === 0 ? <div className="tk-empty-hint">{c.emptyResultBody}</div> : computed.outliers.length ? (
            <div style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {computed.outliers.map((value, i) => <code key={i} className="mono" style={{ padding: '4px 9px', border: '1px solid var(--edge)', borderRadius: 8, background: 'var(--field)' }}>{fmt(value)}</code>)}
            </div>
          ) : <div className="tk-empty-hint">{uiText(locale, '没有异常值', 'No outliers')}</div>}
        </Card>
        <Card title={c.result}>
          {out ? <pre className="tk-pre">{out}</pre> : <div className="tk-empty-hint">{c.emptyResultBody}</div>}
        </Card>
      </Center>
    </>
  );
}
