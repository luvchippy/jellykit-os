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
/** Profit Margin Calculator: revenue and cost produce profit, margin and markup tiles, flagging losses (T5). */
export default function ProfitMarginPage({ locale }: PageProps) {
  const tool = useTool('profit-margin');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const m = pairs(out);
  const profit = m['profit'] ?? '—';
  const margin = m['margin'] ?? '—';
  const markup = m['markup'] ?? '—';
  const revenue = Number(tool.text) || 0;
  const cost = Number(tool.opts.cost ?? 0) || 0;
  const loss = revenue - cost < 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : tool.result ? (loss ? 'warn' : 'ok') : undefined}>
        {tool.error ? tool.error : !tool.result ? c.emptyResultTitle : tool.busy ? c.running : `${uiText(locale, '利润', 'Profit')} ${profit} · ${uiText(locale, '利润率', 'Margin')} ${margin}${loss ? ' · ' + uiText(locale, '当前为亏损', 'currently at a loss') : ''}`}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '收入', 'Revenue')}</span>
              <input className="ws-input" type="number" min={0} step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '销售商品或服务获得的总收入。', 'Total income from selling the product or service.')}</small>
            </label>
            <FieldControl tool={tool} locale={locale} name="cost" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {tool.result ? (
            <div className="tk-result-grid" style={{ padding: 14 }}>
              <Tile label={uiText(locale, '利润', 'Profit')} value={profit} hint={uiText(locale, '收入 − 成本', 'Revenue − cost')} />
              <Tile label={uiText(locale, '利润率', 'Profit margin')} value={margin} hint={uiText(locale, '利润 ÷ 收入', 'Profit ÷ revenue')} />
              <Tile label={uiText(locale, '加价率', 'Markup')} value={markup} hint={uiText(locale, '利润 ÷ 成本', 'Profit ÷ cost')} />
              <Tile label={uiText(locale, '成本', 'Cost')} value={cost.toFixed(2)} />
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
