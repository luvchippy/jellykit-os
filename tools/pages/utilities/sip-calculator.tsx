'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** SIP Calculator: future value of a monthly investment plan (T5). */
export default function SipCalculatorPage({ locale }: PageProps) {
  const tool = useTool('sip-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const read = (key: string): number => {
    const m = out.match(new RegExp(key + ': (-?[\\d.]+)'));
    return m ? Number(m[1]) : NaN;
  };
  const invested = read('invested');
  const value = read('value');
  const gain = read('gain');
  const gainPct = Number.isFinite(invested) && invested > 0 ? (gain / invested) * 100 : NaN;
  const money = (n: number) => (Number.isFinite(n) ? Math.round(n).toLocaleString() : '—');
  const investedShare = Number.isFinite(invested) && Number.isFinite(value) && value > 0 ? Math.min(100, Math.max(0, (invested / value) * 100)) : 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out || c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '定投计划', 'Investment plan')}>
          <FieldGrid cols={3}>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '每月定投', 'Monthly investment')}</span>
              <input className="ws-input" type="number" min={0} value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="rate" />
            <FieldControl tool={tool} locale={locale} name="years" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          <div className="tk-result-grid" style={{ padding: 14 }}>
            <div className="tk-result-tile tk-result-tile--wide">
              <span>{uiText(locale, '未来价值', 'Future value')}</span>
              <strong className="mono" style={{ fontSize: 34 }}>{money(value)}</strong>
              <small>{uiText(locale, '预计收益', 'Estimated gain')} {money(gain)}{Number.isFinite(gainPct) ? ' (+' + gainPct.toFixed(1) + '%)' : ''}</small>
            </div>
            <div className="tk-result-tile">
              <span>{uiText(locale, '累计投入', 'Invested')}</span>
              <strong className="mono">{money(invested)}</strong>
            </div>
            <div className="tk-result-tile">
              <span>{uiText(locale, '收益', 'Gain')}</span>
              <strong className="mono">{money(gain)}</strong>
            </div>
          </div>
          {Number.isFinite(invested) && Number.isFinite(value) && value > 0 && (
            <div style={{ padding: '0 14px 14px' }}>
              <div style={{ display: 'flex', height: 10, borderRadius: 999, overflow: 'hidden', border: '1px solid var(--edge)' }}>
                <div style={{ width: investedShare + '%', background: 'var(--accent)' }} />
                <div style={{ flex: 1, background: 'var(--accent-2)' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--ink-3)', marginTop: 6 }}>
                <span>{uiText(locale, '投入', 'Invested')} {investedShare.toFixed(1)}%</span>
                <span>{uiText(locale, '收益', 'Gain')} {(100 - investedShare).toFixed(1)}%</span>
              </div>
            </div>
          )}
        </Card>
      </Center>
    </>
  );
}
