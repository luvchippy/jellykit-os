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
/** CTR Calculator: clicks over impressions with a rate tile and fill bar (T5). */
export default function CtrCalculatorPage({ locale }: PageProps) {
  const tool = useTool('ctr-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const ctr = out.replace(/^CTR:\s*/, '');
  const ctrNumber = Math.min(100, Math.max(0, parseFloat(ctr) || 0));
  const clicks = Number(tool.text) || 0;
  const impressions = Number(tool.opts.impressions ?? 0) || 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : tool.result ? 'ok' : undefined}>
        {tool.error ? tool.error : !tool.result ? c.emptyResultTitle : tool.busy ? c.running : `CTR ${ctr}`}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '点击次数', 'Clicks')}</span>
              <input className="ws-input" type="number" min={0} step={1} value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '广告被点击的次数。', 'How many times the ad was clicked.')}</small>
            </label>
            <FieldControl tool={tool} locale={locale} name="impressions" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {tool.result ? (
            <>
              <div className="tk-result-grid" style={{ padding: 14 }}>
                <Tile label={uiText(locale, '点击率（CTR）', 'Click-through rate (CTR)')} value={ctr} wide hint={uiText(locale, '点击次数 ÷ 展示次数 × 100', 'Clicks ÷ impressions × 100')} />
                <Tile label={uiText(locale, '点击次数', 'Clicks')} value={String(clicks)} />
                <Tile label={uiText(locale, '展示次数', 'Impressions')} value={String(impressions)} />
              </div>
              <div style={{ padding: '0 14px 16px' }}>
                <div style={{ height: 10, borderRadius: 999, background: 'var(--field)', border: '1px solid var(--edge)', overflow: 'hidden' }}>
                  <div style={{ width: ctrNumber + '%', height: '100%', background: 'var(--accent)', borderRadius: 999 }} />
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
