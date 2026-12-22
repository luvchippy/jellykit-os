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
/** Markup Calculator: cost and markup % produce selling price, margin and markup amount tiles (T5). */
export default function MarkupCalculatorPage({ locale }: PageProps) {
  const tool = useTool('markup-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const m = pairs(out);
  const price = m['price'] ?? '—';
  const margin = m['margin'] ?? '—';
  const cost = Number(tool.text) || 0;
  const markup = Number(tool.opts.markup ?? 0) || 0;
  const gain = Number.isFinite(Number(price)) ? (Number(price) - cost).toFixed(2) : '—';
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : tool.result ? 'ok' : undefined}>
        {tool.error ? tool.error : !tool.result ? c.emptyResultTitle : tool.busy ? c.running : `${uiText(locale, '售价', 'Price')} ${price} · ${uiText(locale, '利润率', 'Margin')} ${margin}`}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '成本', 'Cost')}</span>
              <input className="ws-input" type="number" min={0} step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '商品的进货或生产成本。', 'What the item costs you to buy or make.')}</small>
            </label>
            <FieldControl tool={tool} locale={locale} name="markup" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {tool.result ? (
            <div className="tk-result-grid" style={{ padding: 14 }}>
              <Tile label={uiText(locale, '售价', 'Selling price')} value={price} hint={uiText(locale, '成本 × (1 + 加价率)', 'Cost × (1 + markup)')} />
              <Tile label={uiText(locale, '利润率', 'Profit margin')} value={margin} hint={uiText(locale, '利润 ÷ 售价', 'Profit ÷ price')} />
              <Tile label={uiText(locale, '加价金额', 'Markup amount')} value={gain} hint={`${markup}%`} />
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
