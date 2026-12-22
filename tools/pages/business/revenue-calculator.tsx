'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function pairs(text: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const line of text.split(/\r?\n/)) {
    const at = line.indexOf(': ');
    if (at > 0) result[line.slice(0, at)] = line.slice(at + 2);
  }
  return result;
}

function Tile({ label, value, hint, wide = false }: { label: string; value: string; hint?: string; wide?: boolean }) {
  return (
    <div className={'tk-result-tile' + (wide ? ' tk-result-tile--wide' : '')}>
      <span>{label}</span>
      <strong className="mono">{value}</strong>
      {hint ? <small>{hint}</small> : null}
    </div>
  );
}
/** Revenue Calculator: price, units and unit cost produce revenue/cost/profit tiles plus a 12-month growth chart (T5). */
export default function RevenueCalculatorPage({ locale }: PageProps) {
  const tool = useTool('revenue-calculator');
  const c = wsCopy(locale);
  const [growth, setGrowth] = useState(10);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const m = pairs(out);
  const revenue = Number(m['revenue']) || 0;
  const cost = Number(m['cost']) || 0;
  const profit = m['profit'] ?? '—';
  const unitPrice = Number(tool.text) || 0;
  const unitCost = Number(tool.opts.cost ?? 0) || 0;
  const g = (Number(growth) || 0) / 100;
  const projected = Array.from({ length: 12 }, (_, i) => revenue * Math.pow(1 + g, i + 1));
  const peak = Math.max(...projected, 1);
  const last = projected[11] ?? 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : tool.result ? 'ok' : undefined}>
        {tool.error ? tool.error : !tool.result ? c.emptyResultTitle : tool.busy ? c.running : `${uiText(locale, '当前利润', 'Current profit')} ${profit} · ${uiText(locale, '12 个月收入预测', '12-month revenue forecast')} ${last.toFixed(2)}`}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '单价', 'Unit price')}</span>
              <input className="ws-input" type="number" min={0} step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '每件商品的销售价格。', 'The selling price per unit.')}</small>
            </label>
            <FieldControl tool={tool} locale={locale} name="units" />
            <FieldControl tool={tool} locale={locale} name="cost" />
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '月增长率 %', 'Monthly growth %')}</span>
              <input className="ws-input" type="number" min={-100} max={1000} step="0.5" value={growth} onChange={(e) => setGrowth(Number(e.target.value) || 0)} />
              <small>{uiText(locale, '用于未来 12 个月的收入预测。', 'Used for the next 12 months revenue forecast.')}</small>
            </label>
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {tool.result ? (
            <>
              <div className="tk-result-grid" style={{ padding: 14 }}>
                <Tile label={uiText(locale, '当前收入', 'Current revenue')} value={revenue.toFixed(2)} hint={`${unitPrice.toFixed(2)} × ${Number(tool.opts.units ?? 0) || 0}`} />
                <Tile label={uiText(locale, '当前成本', 'Current cost')} value={cost.toFixed(2)} hint={uiText(locale, '单位成本 × 数量', 'Unit cost × units')} />
                <Tile label={uiText(locale, '当前利润', 'Current profit')} value={profit} hint={uiText(locale, '收入 − 成本', 'Revenue − cost')} />
                <Tile label={uiText(locale, '12 个月后收入预测', 'Forecast after 12 months')} value={last.toFixed(2)} hint={`${growth}% ${uiText(locale, '月增长', 'monthly growth')}`} />
              </div>
              <div className="tk-form" style={{ gridTemplateColumns: 'minmax(0, 1fr)', paddingTop: 0 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 120 }}>
                    {projected.map((value, index) => (
                      <div
                        key={index}
                        title={`${index + 1}: ${value.toFixed(2)}`}
                        style={{ flex: 1, minWidth: 0, height: Math.max(2, (value / peak) * 100) + '%', background: 'var(--accent)', opacity: 0.45 + (index + 1) * 0.04, borderRadius: '4px 4px 0 0' }}
                      />
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                    {projected.map((_, index) => (
                      <span key={index} style={{ flex: 1, minWidth: 0, textAlign: 'center', fontSize: 10, color: 'var(--ink-3)' }}>{index + 1}</span>
                    ))}
                  </div>
                  <p className="tk-note" style={{ marginTop: 8 }}>{uiText(locale, '未来 12 个月收入预测（按月复利增长）', 'Projected revenue for the next 12 months (compounded monthly)')}</p>
                </div>
              </div>
            </>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
