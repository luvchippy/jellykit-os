'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function parseLines(out: string): Record<string, string> {
  const map: Record<string, string> = {};
  for (const line of out.split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i > 0) map[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return map;
}

/** EMI Calculator: equal monthly instalment with a hero EMI tile and interest-share bar (T5). */
export default function EmiCalculatorPage({ locale }: PageProps) {
  const tool = useTool('emi-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const map = parseLines(out);
  const emi = map.EMI ?? '';
  const total = map.total ?? '';
  const interest = map.interest ?? '';
  const principal = Number(tool.text);
  const totalNum = Number(total);
  const interestNum = Number(interest);
  const rate = Number(tool.opts.rate ?? 8.5);
  const years = Number(tool.opts.years ?? 15);
  const share = totalNum > 0 && Number.isFinite(interestNum) ? Math.max(0, Math.min(100, (interestNum / totalNum) * 100)) : null;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : emi ? 'ok' : undefined}>
        {tool.error
          ? tool.error
          : emi
            ? emi + ' / ' + uiText(locale, '月', 'month') + ' · ' + rate + '% · ' + years + uiText(locale, ' 年', ' yr')
            : c.inputPlaceholder}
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
          {emi ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '每月等额还款 (EMI)', 'Monthly instalment (EMI)')}</span>
                <strong className="mono" style={{ fontSize: 30 }}>{emi}</strong>
                <small>{uiText(locale, '本金', 'Principal')} {Number.isFinite(principal) ? principal : tool.text} · {rate}% · {years} {uiText(locale, '年', 'yr')}</small>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '还款总额', 'Total payment')}</span>
                <strong className="mono">{total}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '总利息', 'Total interest')}</span>
                <strong className="mono">{interest}</strong>
              </div>
              {share !== null ? (
                <div className="tk-result-tile tk-result-tile--wide">
                  <span>{uiText(locale, '利息占比', 'Interest share')}</span>
                  <div style={{ display: 'flex', height: 10, borderRadius: 999, overflow: 'hidden', background: 'var(--edge)' }}>
                    <div style={{ width: share + '%', background: 'var(--accent)' }} />
                  </div>
                  <small>{share.toFixed(1)}% · {uiText(locale, '其余为本金', 'the rest is principal')}</small>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
