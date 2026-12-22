'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Savings Goal Calculator: how long until a savings target is reached (T5). */
export default function SavingsGoalPage({ locale }: PageProps) {
  const tool = useTool('savings-goal');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const monthsMatch = out.match(/months needed: (\d+)/);
  const yearsMatch = out.match(/≈ ([\d.]+) years/);
  const months = monthsMatch ? Number(monthsMatch[1]) : null;
  const years = yearsMatch ? yearsMatch[1] : '';
  const monthly = Number(tool.opts.monthly ?? 500);
  const contributed = months !== null && Number.isFinite(monthly) ? months * monthly : NaN;
  const money = (n: number) => (Number.isFinite(n) ? n.toLocaleString(undefined, { maximumFractionDigits: 2 }) : '—');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out || c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '储蓄计划', 'Savings plan')}>
          <FieldGrid cols={3}>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '目标金额', 'Goal amount')}</span>
              <input className="ws-input" type="number" min={0} value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="monthly" />
            <FieldControl tool={tool} locale={locale} name="rate" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          <div className="tk-result-grid" style={{ padding: 14 }}>
            <div className="tk-result-tile tk-result-tile--wide">
              <span>{uiText(locale, '所需月数', 'Months needed')}</span>
              <strong className="mono" style={{ fontSize: 34 }}>{months !== null ? months : '—'}</strong>
              <small>{uiText(locale, '每月存入', 'Saving')} {money(monthly)} · {specText(locale, 'Annual rate %')} {tool.opts.rate ?? ''}%</small>
            </div>
            <div className="tk-result-tile">
              <span>{specText(locale, 'Years')}</span>
              <strong className="mono">{years ? '≈ ' + years : '—'}</strong>
            </div>
            <div className="tk-result-tile">
              <span>{uiText(locale, '累计投入', 'Total contributed')}</span>
              <strong className="mono">{money(contributed)}</strong>
            </div>
          </div>
        </Card>
      </Center>
    </>
  );
}
