'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function parseLines(out: string): Record<string, string> {
  const map: Record<string, string> = {};
  for (const line of out.split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i > 0) map[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return map;
}

/** Loan Calculator: monthly payment tiles, total interest bar and a total row (T5). */
export default function LoanCalculatorPage({ locale }: PageProps) {
  const tool = useTool('loan-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const map = parseLines(out);
  const monthly = map.monthly ?? '';
  const total = map['total paid'] ?? '';
  const interest = map.interest ?? '';
  const rate = Number(tool.opts.rate ?? 5);
  const years = Number(tool.opts.years ?? 20);
  const totalNum = Number(total);
  const interestNum = Number(interest);
  const share = totalNum > 0 && Number.isFinite(interestNum) ? Math.max(0, Math.min(100, (interestNum / totalNum) * 100)) : null;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : monthly ? 'ok' : undefined}>
        {tool.error ? tool.error : monthly ? uiText(locale, '月供 ', 'Monthly ') + monthly + ' · ' + rate + '% · ' + years + uiText(locale, ' 年', ' yr') : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '贷款条件', 'Loan details')}
          meta={rate + '% · ' + years + uiText(locale, ' 年', ' yr')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid cols={3}>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '贷款金额', 'Loan amount')}</span>
              <input className="ws-input" type="number" min={0} step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="rate" />
            <FieldControl tool={tool} locale={locale} name="years" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {monthly ? (
            <>
              <div className="tk-result-grid" style={{ padding: 16 }}>
                <div className="tk-result-tile">
                  <span>{uiText(locale, '月供', 'Monthly payment')}</span>
                  <strong className="mono" style={{ fontSize: 26 }}>{monthly}</strong>
                </div>
                <div className="tk-result-tile">
                  <span>{uiText(locale, '总利息', 'Total interest')}</span>
                  <strong className="mono" style={{ fontSize: 26 }}>{interest}</strong>
                </div>
                {share !== null ? (
                  <div className="tk-result-tile tk-result-tile--wide">
                    <span>{uiText(locale, '本金与利息占比', 'Principal vs interest')}</span>
                    <div style={{ display: 'flex', height: 10, borderRadius: 999, overflow: 'hidden', background: 'var(--edge)' }}>
                      <div style={{ width: (100 - share) + '%', background: 'var(--accent)' }} />
                      <div style={{ width: share + '%', background: 'var(--ink-3)', opacity: 0.55 }} />
                    </div>
                    <small>{uiText(locale, '本金', 'Principal')} {(100 - share).toFixed(1)}% · {uiText(locale, '利息', 'Interest')} {share.toFixed(1)}%</small>
                  </div>
                ) : null}
              </div>
              <ResultRow label={uiText(locale, '还款总额', 'Total paid')} value={total} />
              <ResultRow label={uiText(locale, '还款期数', 'Payments')} value={String(Math.round(years * 12))} />
            </>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
