'use client';

import { useMemo } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { parseCsv } from '@/lib/ops/csv';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface ColStat {
  name: string;
  type: 'number' | 'text' | 'empty' | 'mixed';
  nonEmpty: number;
  missing: number;
  unique: number;
  min?: number;
  max?: number;
  mean?: number;
  median?: number;
  sd?: number;
  top: { value: string; count: number }[];
  outliers: number[];
}

const quantile = (sorted: number[], p: number): number => {
  if (!sorted.length) return NaN;
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
};

const fmt = (value?: number): string => {
  if (value === undefined || !Number.isFinite(value)) return '—';
  return Number.isInteger(value) ? String(value) : value.toFixed(3);
};

const isNumeric = (value: string): boolean => value.trim() !== '' && Number.isFinite(Number(value));

function analyzeColumn(rows: string[][], col: number, name: string): ColStat {
  const body = rows.slice(1);
  const raw = body.map((row) => (row[col] ?? '').trim());
  const nonEmpty = raw.filter(Boolean);
  const missing = raw.length - nonEmpty.length;
  const numeric = nonEmpty.filter(isNumeric).map(Number);
  const type: ColStat['type'] = nonEmpty.length === 0 ? 'empty' : numeric.length === nonEmpty.length ? 'number' : numeric.length === 0 ? 'text' : 'mixed';
  const freq = new Map<string, number>();
  for (const value of nonEmpty) freq.set(value, (freq.get(value) ?? 0) + 1);
  const top = [...freq.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5).map(([value, count]) => ({ value, count }));
  const stat: ColStat = { name, type, nonEmpty: nonEmpty.length, missing, unique: freq.size, top, outliers: [] };
  if (numeric.length) {
    const sorted = [...numeric].sort((a, b) => a - b);
    const mean = numeric.reduce((sum, value) => sum + value, 0) / numeric.length;
    const mid = Math.floor(sorted.length / 2);
    stat.min = sorted[0];
    stat.max = sorted[sorted.length - 1];
    stat.mean = mean;
    stat.median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    stat.sd = Math.sqrt(numeric.reduce((sum, value) => sum + (value - mean) ** 2, 0) / numeric.length);
    if (sorted.length >= 4) {
      const q1 = quantile(sorted, 25);
      const q3 = quantile(sorted, 75);
      const iqr = q3 - q1;
      stat.outliers = sorted.filter((value) => value < q1 - 1.5 * iqr || value > q3 + 1.5 * iqr);
    }
  }
  return stat;
}

/** CSV Analyzer: T5 centred input with overview tiles, per-column stats and outlier breakdown. */
export default function CsvAnalyzerPage({ locale }: PageProps) {
  const tool = useTool('csv-analyzer');
  const c = wsCopy(locale);
  const out = tool.result?.text ?? '';
  const analysis = useMemo(() => {
    const rows = parseCsv(tool.text);
    const header = rows[0] ?? [];
    const width = rows.length ? Math.max(...rows.map((row) => row.length)) : 0;
    const body = rows.slice(1);
    const columns = Array.from({ length: width }, (_, col) => analyzeColumn(rows, col, header[col] || `${specText(locale, 'Column')} ${col + 1}`));
    const numericCols = columns.filter((col) => col.type === 'number' || col.type === 'mixed').length;
    const missing = columns.reduce((sum, col) => sum + col.missing, 0);
    const outliers = columns.reduce((sum, col) => sum + col.outliers.length, 0);
    const cells = body.reduce((sum, row) => sum + row.length, 0);
    return { rows, width, body, columns, numericCols, missing, outliers, cells };
  }, [tool.text, locale]);
  if (!tool.spec) return <ToolLoading />;
  const typeLabel = (type: ColStat['type']) => {
    if (type === 'number') return uiText(locale, '数值', 'Numeric');
    if (type === 'text') return uiText(locale, '文本', 'Text');
    if (type === 'empty') return uiText(locale, '空', 'Empty');
    return uiText(locale, '混合', 'Mixed');
  };
  const maxTop = Math.max(1, ...analysis.columns.flatMap((col) => col.top.map((item) => item.count)));
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `${analysis.body.length} ${specText(locale, 'Rows')} × ${analysis.width} ${specText(locale, 'Columns')} · ${analysis.numericCols} ${uiText(locale, '个数值列', 'numeric columns')} · ${analysis.missing} ${uiText(locale, '缺失', 'missing')}` : c.emptyResultTitle}
      </ToolStatus>
      <Center wide>
        <Card
          title={c.input}
          meta={`${analysis.rows.length} ${c.lines}`}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <textarea className="t5-input" aria-label={c.input} placeholder={c.inputPlaceholder} value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} />
        </Card>
        <div className="tk-result-grid">
          <div className="tk-result-tile"><span>{specText(locale, 'Rows')}</span><strong>{analysis.body.length}</strong><small>{uiText(locale, '不含表头', 'excluding header')}</small></div>
          <div className="tk-result-tile"><span>{specText(locale, 'Columns')}</span><strong>{analysis.width}</strong><small>{analysis.cells} {uiText(locale, '单元格', 'cells')}</small></div>
          <div className="tk-result-tile"><span>{uiText(locale, '数值列', 'Numeric columns')}</span><strong>{analysis.numericCols}</strong></div>
          <div className="tk-result-tile"><span>{uiText(locale, '缺失值', 'Missing values')}</span><strong>{analysis.missing}</strong></div>
          <div className="tk-result-tile"><span>{uiText(locale, '异常值', 'Outliers')}</span><strong>{analysis.outliers}</strong><small>{uiText(locale, 'IQR 方法', 'IQR method')}</small></div>
          <div className="tk-result-tile"><span>{uiText(locale, '列类型', 'Column types')}</span><strong>{new Set(analysis.columns.map((col) => col.type)).size || '—'}</strong></div>
        </div>
        <Card title={uiText(locale, '列分析', 'Column analysis')} meta={`${analysis.columns.length} ${specText(locale, 'Columns')}`}>
          {analysis.columns.length ? (
            <div style={{ overflow: 'auto' }}>
              <table className="json-table">
                <thead>
                  <tr>
                    <th>{specText(locale, 'Column')}</th>
                    <th>{specText(locale, 'Type')}</th>
                    <th>{uiText(locale, '非空', 'Non-empty')}</th>
                    <th>{uiText(locale, '缺失', 'Missing')}</th>
                    <th>{uiText(locale, '唯一值', 'Unique')}</th>
                    <th>{specText(locale, 'Min')}</th>
                    <th>{specText(locale, 'Max')}</th>
                    <th>{uiText(locale, '平均值', 'Mean')}</th>
                    <th>{uiText(locale, '中位数', 'Median')}</th>
                    <th>{uiText(locale, '标准差', 'Std dev')}</th>
                    <th>{uiText(locale, '异常值', 'Outliers')}</th>
                  </tr>
                </thead>
                <tbody>
                  {analysis.columns.map((col, i) => (
                    <tr key={i}>
                      <td>{col.name}</td>
                      <td>{typeLabel(col.type)}</td>
                      <td>{col.nonEmpty}</td>
                      <td>{col.missing}</td>
                      <td>{col.unique}</td>
                      <td>{fmt(col.min)}</td>
                      <td>{fmt(col.max)}</td>
                      <td>{fmt(col.mean)}</td>
                      <td>{fmt(col.median)}</td>
                      <td>{fmt(col.sd)}</td>
                      <td>{col.outliers.length ? col.outliers.join(', ') : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <div className="tk-empty-hint">{c.emptyResultBody}</div>}
        </Card>
        <Card title={uiText(locale, '分布与异常值', 'Distribution & outliers')}>
          {analysis.columns.length ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14, padding: 16 }}>
              {analysis.columns.map((col, i) => (
                <div key={i} style={{ border: '1px solid var(--edge)', borderRadius: 'var(--r)', padding: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                    <strong style={{ fontSize: 13 }}>{col.name}</strong>
                    <small style={{ color: 'var(--ink-3)' }}>{typeLabel(col.type)}</small>
                  </div>
                  {col.top.length ? (
                    <div className="wc-freq">
                      {col.top.map((item) => (
                        <div className="wc-freq-row" key={item.value}>
                          <span>{item.value}</span>
                          <i style={{ width: `${Math.round((item.count / maxTop) * 100)}%` }} />
                          <b>{item.count}</b>
                        </div>
                      ))}
                    </div>
                  ) : <p className="tk-note">{uiText(locale, '没有值', 'No values')}</p>}
                  {col.outliers.length > 0 && (
                    <p className="tk-note" style={{ marginTop: 8 }}>{uiText(locale, '异常值', 'Outliers')}: {col.outliers.join(', ')}</p>
                  )}
                </div>
              ))}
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
