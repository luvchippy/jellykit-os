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
/** Break-even Calculator: fixed costs plus unit price/variable cost rendered as result tiles (T5). */
export default function BreakEvenCalculatorPage({ locale }: PageProps) {
  const tool = useTool('break-even-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const m = pairs(out);
  const margin = m['margin per unit'] ?? '—';
  const units = m['break-even units'] ?? '—';
  const never = units === 'never';
  const price = Number(tool.opts.price ?? 0) || 0;
  const fixed = Number(tool.text) || 0;
  const revenue = never || !Number.isFinite(Number(units)) ? '—' : (Number(units) * price).toFixed(2);
  const unitsText = never ? uiText(locale, '无法达到', 'Never') : units;
  const warn = uiText(locale, '单价必须高于可变成本才能达到盈亏平衡。', 'The price must be higher than the variable cost to break even.');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : tool.result ? (never ? 'warn' : 'ok') : undefined}>
        {tool.error ? tool.error : !tool.result ? c.emptyResultTitle : tool.busy ? c.running : never ? warn : `${uiText(locale, '盈亏平衡销量', 'Break-even units')} ${units} · ${uiText(locale, '盈亏平衡收入', 'Break-even revenue')} ${revenue}`}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '固定成本', 'Fixed costs')}</span>
              <input className="ws-input" type="number" min={0} step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '房租、工资等不随销量变化的成本。', 'Costs that do not change with sales volume.')}</small>
            </label>
            <FieldControl tool={tool} locale={locale} name="price" />
            <FieldControl tool={tool} locale={locale} name="variable" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {tool.result ? (
            <div className="tk-result-grid" style={{ padding: 14 }}>
              <Tile label={uiText(locale, '单位边际贡献', 'Contribution margin / unit')} value={margin} hint={uiText(locale, '单价 − 可变成本', 'Price − variable cost')} />
              <Tile label={uiText(locale, '盈亏平衡销量', 'Break-even units')} value={unitsText} hint={uiText(locale, '固定成本 ÷ 单位边际贡献', 'Fixed costs ÷ contribution margin')} />
              <Tile label={uiText(locale, '盈亏平衡收入', 'Break-even revenue')} value={revenue} hint={uiText(locale, '盈亏平衡销量 × 单价', 'Units × price')} />
              <Tile label={uiText(locale, '固定成本', 'Fixed costs')} value={fixed.toFixed(2)} />
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
