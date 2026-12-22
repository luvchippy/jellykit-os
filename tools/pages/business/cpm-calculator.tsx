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
/** CPM Calculator: ad spend per thousand impressions with a primary CPM tile (T5). */
export default function CpmCalculatorPage({ locale }: PageProps) {
  const tool = useTool('cpm-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const cpm = out.replace(/^CPM:\s*/, '');
  const spend = Number(tool.text) || 0;
  const impressions = Number(tool.opts.impressions ?? 0) || 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : tool.result ? 'ok' : undefined}>
        {tool.error ? tool.error : !tool.result ? c.emptyResultTitle : tool.busy ? c.running : `CPM ${cpm}`}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '广告总花费', 'Total ad spend')}</span>
              <input className="ws-input" type="number" min={0} step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '购买这些展示所支付的总金额。', 'The total amount paid for these impressions.')}</small>
            </label>
            <FieldControl tool={tool} locale={locale} name="impressions" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {tool.result ? (
            <div className="tk-result-grid" style={{ padding: 14 }}>
              <Tile label={uiText(locale, '千次展示成本（CPM）', 'Cost per 1,000 impressions (CPM)')} value={cpm} wide hint={uiText(locale, '总花费 ÷ 展示次数 × 1000', 'Spend ÷ impressions × 1,000')} />
              <Tile label={uiText(locale, '广告总花费', 'Total ad spend')} value={spend.toFixed(2)} />
              <Tile label={uiText(locale, '展示次数', 'Impressions')} value={String(impressions)} />
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
