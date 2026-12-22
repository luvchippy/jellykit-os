'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Simple Interest Calculator: interest on a principal without compounding (T5). */
export default function SimpleInterestPage({ locale }: PageProps) {
  const tool = useTool('simple-interest');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const interestMatch = out.match(/interest: (-?[\d.]+)/);
  const interest = interestMatch ? Number(interestMatch[1]) : NaN;
  const principal = Number(tool.text) || 0;
  const rate = Number(tool.opts.rate ?? 7);
  const years = Number(tool.opts.years ?? 5);
  const total = Number.isFinite(interest) ? principal + interest : NaN;
  const annual = (principal * rate) / 100;
  const money = (n: number) => (Number.isFinite(n) ? n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out || c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '本金与期限', 'Principal and term')}>
          <FieldGrid cols={3}>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '本金', 'Principal')}</span>
              <input className="ws-input" type="number" min={0} value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="rate" />
            <FieldControl tool={tool} locale={locale} name="years" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          <div className="tk-result-grid" style={{ padding: 14 }}>
            <div className="tk-result-tile tk-result-tile--wide">
              <span>{uiText(locale, '利息', 'Interest')}</span>
              <strong className="mono" style={{ fontSize: 34 }}>{money(interest)}</strong>
              <small>{money(principal)} × {rate}% × {years} {uiText(locale, '年', 'years')}</small>
            </div>
            <div className="tk-result-tile">
              <span>{uiText(locale, '本息合计', 'Principal + interest')}</span>
              <strong className="mono">{money(total)}</strong>
            </div>
            <div className="tk-result-tile">
              <span>{uiText(locale, '每年利息', 'Interest per year')}</span>
              <strong className="mono">{money(annual)}</strong>
            </div>
          </div>
        </Card>
      </Center>
    </>
  );
}
