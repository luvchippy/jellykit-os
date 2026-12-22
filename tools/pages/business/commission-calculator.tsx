'use client';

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
/** Commission Calculator: sale amount and rate produce commission, payout and rate tiles (T5). */
export default function CommissionCalculatorPage({ locale }: PageProps) {
  const tool = useTool('commission-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const m = pairs(out);
  const commission = m['commission'] ?? '—';
  const sale = Number(tool.text) || 0;
  const rate = Number(tool.opts.rate ?? 0) || 0;
  const payout = (sale + (Number(commission) || 0)).toFixed(2);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : tool.result ? 'ok' : undefined}>
        {tool.error ? tool.error : !tool.result ? c.emptyResultTitle : tool.busy ? c.running : `${uiText(locale, '佣金', 'Commission')} ${commission} · ${uiText(locale, '总回款', 'Total payout')} ${payout}`}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '销售额', 'Sales amount')}</span>
              <input className="ws-input" type="number" min={0} step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '计算佣金所依据的销售金额。', 'The sale amount the commission is based on.')}</small>
            </label>
            <FieldControl tool={tool} locale={locale} name="rate" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {tool.result ? (
            <div className="tk-result-grid" style={{ padding: 14 }}>
              <Tile label={uiText(locale, '佣金', 'Commission')} value={commission} hint={`${rate}% × ${sale.toFixed(2)}`} />
              <Tile label={uiText(locale, '销售额', 'Sales amount')} value={sale.toFixed(2)} />
              <Tile label={uiText(locale, '佣金率', 'Commission rate')} value={rate + '%'} />
              <Tile label={uiText(locale, '总回款', 'Total payout')} value={payout} hint={uiText(locale, '销售额 + 佣金', 'Sales + commission')} />
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
