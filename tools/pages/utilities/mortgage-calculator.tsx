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

/** Mortgage Calculator: monthly payment and loan breakdown as reading-style rows (T5). */
export default function MortgageCalculatorPage({ locale }: PageProps) {
  const tool = useTool('mortgage-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const map = parseLines(out);
  const monthly = map.monthly ?? '';
  const total = map['total paid'] ?? '';
  const interest = map.interest ?? '';
  const rate = Number(tool.opts.rate ?? 4.2);
  const years = Number(tool.opts.years ?? 30);
  const totalNum = Number(total);
  const interestNum = Number(interest);
  const share = totalNum > 0 && Number.isFinite(interestNum) ? (interestNum / totalNum) * 100 : null;
  const principal = Number(tool.text);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : monthly ? 'ok' : undefined}>
        {tool.error ? tool.error : monthly ? uiText(locale, '月供 ', 'Monthly ') + monthly + ' · ' + rate + '% · ' + years + uiText(locale, ' 年', ' yr') : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '房贷信息', 'Mortgage details')}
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
        <Card title={c.result} meta={monthly ? uiText(locale, '等额本息', 'Fixed monthly payment') : undefined}>
          {monthly ? (
            <>
              <div className="tk-result-grid" style={{ padding: 16 }}>
                <div className="tk-result-tile tk-result-tile--wide">
                  <span>{uiText(locale, '每月还款', 'Monthly repayment')}</span>
                  <strong className="mono" style={{ fontSize: 30 }}>{monthly}</strong>
                  <small>{Number.isFinite(principal) ? principal : tool.text} · {years} {uiText(locale, '年', 'yr')} · {Math.round(years * 12)} {uiText(locale, '期', 'payments')}</small>
                </div>
              </div>
              <ResultRow label={uiText(locale, '还款总额', 'Total paid')} value={total} />
              <ResultRow label={uiText(locale, '总利息', 'Total interest')} value={interest} />
              <ResultRow label={uiText(locale, '本金', 'Principal')} value={Number.isFinite(principal) ? String(principal) : tool.text} />
              <ResultRow label={uiText(locale, '利息占总额', 'Interest share of total')} value={share === null ? '—' : share.toFixed(1) + '%'} />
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
