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
/** Conversion Rate Calculator: conversions over visitors with a rate tile and fill bar (T5). */
export default function ConversionRatePage({ locale }: PageProps) {
  const tool = useTool('conversion-rate');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const rate = out.endsWith(' conversion rate') ? out.slice(0, -' conversion rate'.length) : out;
  const rateNumber = Math.min(100, Math.max(0, parseFloat(rate) || 0));
  const conversions = Number(tool.text) || 0;
  const visitors = Number(tool.opts.visitors ?? 0) || 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : tool.result ? 'ok' : undefined}>
        {tool.error ? tool.error : !tool.result ? c.emptyResultTitle : tool.busy ? c.running : `${uiText(locale, '转化率', 'Conversion rate')} ${rate}`}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '转化次数', 'Conversions')}</span>
              <input className="ws-input" type="number" min={0} step={1} value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '完成目标动作的访客数量。', 'Visitors who completed the target action.')}</small>
            </label>
            <FieldControl tool={tool} locale={locale} name="visitors" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {tool.result ? (
            <>
              <div className="tk-result-grid" style={{ padding: 14 }}>
                <Tile label={uiText(locale, '转化率', 'Conversion rate')} value={rate} wide hint={uiText(locale, '转化次数 ÷ 访客数 × 100', 'Conversions ÷ visitors × 100')} />
                <Tile label={uiText(locale, '转化次数', 'Conversions')} value={String(conversions)} />
                <Tile label={uiText(locale, '访客数', 'Visitors')} value={String(visitors)} />
              </div>
              <div style={{ padding: '0 14px 16px' }}>
                <div style={{ height: 10, borderRadius: 999, background: 'var(--field)', border: '1px solid var(--edge)', overflow: 'hidden' }}>
                  <div style={{ width: rateNumber + '%', height: '100%', background: 'var(--accent)', borderRadius: 999 }} />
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
