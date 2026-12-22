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
/** ROI Calculator: return vs cost with an extra years field for annualised return (T5). */
export default function RoiCalculatorPage({ locale }: PageProps) {
  const tool = useTool('roi-calculator');
  const c = wsCopy(locale);
  const [years, setYears] = useState(1);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const roi = out.replace(/^ROI:\s*/, '');
  const gain = Number(tool.text) || 0;
  const cost = Number(tool.opts.cost ?? 0) || 0;
  const net = gain - cost;
  const y = Math.max(0.01, Number(years) || 1);
  const ratio = cost > 0 ? gain / cost : NaN;
  const annualized = Number.isFinite(ratio) && ratio > 0 ? ((Math.pow(ratio, 1 / y) - 1) * 100).toFixed(2) + '%' : '—';
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : tool.result ? (net < 0 ? 'warn' : 'ok') : undefined}>
        {tool.error ? tool.error : !tool.result ? c.emptyResultTitle : tool.busy ? c.running : `ROI ${roi} · ${uiText(locale, '年化回报', 'Annualised return')} ${annualized}`}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '总回报', 'Total return')}</span>
              <input className="ws-input" type="number" min={0} step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '投资最终收回的总金额（含本金）。', 'The total amount returned, including the original investment.')}</small>
            </label>
            <FieldControl tool={tool} locale={locale} name="cost" />
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '投资年数', 'Years invested')}</span>
              <input className="ws-input" type="number" min={1} max={100} step={0.5} value={years} onChange={(e) => setYears(Number(e.target.value) || 1)} />
              <small>{uiText(locale, '用于折算年化回报率。', 'Used to annualise the return.')}</small>
            </label>
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {tool.result ? (
            <div className="tk-result-grid" style={{ padding: 14 }}>
              <Tile label={uiText(locale, '投资回报率（ROI）', 'Return on investment (ROI)')} value={roi} hint={uiText(locale, '(总回报 − 成本) ÷ 成本', '(Return − cost) ÷ cost')} />
              <Tile label={uiText(locale, '年化回报', 'Annualised return')} value={annualized} hint={`${uiText(locale, '按', 'over')} ${y} ${uiText(locale, '年复利折算', 'year(s)')}`} />
              <Tile label={uiText(locale, '净收益', 'Net gain')} value={net.toFixed(2)} hint={uiText(locale, '总回报 − 成本', 'Return − cost')} />
              <Tile label={uiText(locale, '总回报', 'Total return')} value={gain.toFixed(2)} />
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
