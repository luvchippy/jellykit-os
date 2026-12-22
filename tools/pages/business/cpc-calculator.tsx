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
/** CPC Calculator: ad spend over clicks with a primary CPC tile and supporting spend/clicks tiles (T5). */
export default function CpcCalculatorPage({ locale }: PageProps) {
  const tool = useTool('cpc-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const cpc = out.replace(/^CPC:\s*/, '');
  const spend = Number(tool.text) || 0;
  const clicks = Number(tool.opts.clicks ?? 0) || 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : tool.result ? 'ok' : undefined}>
        {tool.error ? tool.error : !tool.result ? c.emptyResultTitle : tool.busy ? c.running : `CPC ${cpc}`}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '广告总花费', 'Total ad spend')}</span>
              <input className="ws-input" type="number" min={0} step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '广告系列产生的全部点击花费。', 'The total cost of all clicks in the campaign.')}</small>
            </label>
            <FieldControl tool={tool} locale={locale} name="clicks" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {tool.result ? (
            <div className="tk-result-grid" style={{ padding: 14 }}>
              <Tile label={uiText(locale, '单次点击成本（CPC）', 'Cost per click (CPC)')} value={cpc} wide hint={uiText(locale, '总花费 ÷ 点击次数', 'Spend ÷ clicks')} />
              <Tile label={uiText(locale, '广告总花费', 'Total ad spend')} value={spend.toFixed(2)} />
              <Tile label={uiText(locale, '点击次数', 'Clicks')} value={String(clicks)} />
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
