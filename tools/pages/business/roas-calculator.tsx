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
/** ROAS Calculator: ad revenue over ad spend with a ROAS tile and supporting profit tiles (T5). */
export default function RoasCalculatorPage({ locale }: PageProps) {
  const tool = useTool('roas-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const roas = out.replace(/^ROAS:\s*/, '');
  const revenue = Number(tool.text) || 0;
  const spend = Number(tool.opts.spend ?? 0) || 0;
  const adProfit = (revenue - spend).toFixed(2);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : tool.result ? 'ok' : undefined}>
        {tool.error ? tool.error : !tool.result ? c.emptyResultTitle : tool.busy ? c.running : `ROAS ${roas} · ${uiText(locale, '广告利润', 'Ad profit')} ${adProfit}`}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '广告收入', 'Revenue from ads')}</span>
              <input className="ws-input" type="number" min={0} step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '广告带来的总销售收入。', 'Total sales revenue attributed to ads.')}</small>
            </label>
            <FieldControl tool={tool} locale={locale} name="spend" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {tool.result ? (
            <div className="tk-result-grid" style={{ padding: 14 }}>
              <Tile label="ROAS" value={roas} wide hint={uiText(locale, '每投入 1 元广告费带来的收入', 'Revenue generated per 1 unit of ad spend')} />
              <Tile label={uiText(locale, '广告收入', 'Revenue from ads')} value={revenue.toFixed(2)} />
              <Tile label={uiText(locale, '广告支出', 'Ad spend')} value={spend.toFixed(2)} />
              <Tile label={uiText(locale, '广告利润', 'Ad profit')} value={adProfit} wide hint={uiText(locale, '广告收入 − 广告支出', 'Revenue − spend')} />
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
