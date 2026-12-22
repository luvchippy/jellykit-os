'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function readValue(text: string, key: string): string {
  const line = text.split(/\r?\n/).find((l) => l.startsWith(key + ': '));
  return line ? line.slice(key.length + 2).trim() : '';
}

/** Compound Interest: engine amount/interest plus a yearly schedule with optional monthly contributions (T5). */
export default function CompoundInterestPage({ locale }: PageProps) {
  const tool = useTool('compound-interest');
  const c = wsCopy(locale);
  const [monthlyText, setMonthlyText] = useState('0');
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const engineAmount = readValue(out, 'amount');
  const engineInterest = readValue(out, 'interest');
  const principal = Number(tool.text) || 0;
  const rate = Number(tool.opts.rate ?? 7);
  const years = Math.max(1, Math.min(60, Math.round(Number(tool.opts.years ?? 10))));
  const times = Math.max(1, Math.min(365, Math.round(Number(tool.opts.times ?? 12))));
  const monthly = Math.max(0, Number(monthlyText) || 0);
  const effectiveMonthly = times === 12 ? rate / 100 / 12 : Math.pow(1 + rate / 100 / times, times / 12) - 1;
  const schedule: { year: number; balance: number }[] = [];
  let balance = principal;
  for (let y = 1; y <= years; y++) {
    for (let m = 0; m < 12; m++) balance = balance * (1 + effectiveMonthly) + monthly;
    schedule.push({ year: y, balance });
  }
  const finalBalance = schedule[schedule.length - 1]?.balance ?? principal;
  const contributed = monthly * 12 * years;
  const finalInterest = finalBalance - principal - contributed;
  const hasResult = Boolean(engineAmount);
  const lang = locale === 'zh' ? 'zh-CN' : locale;
  const fmtFixed = (value: number) => new Intl.NumberFormat(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={hasResult ? 'ok' : undefined}>
        {tool.error ? tool.error : hasResult ? engineAmount + ' · +' + engineInterest : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '本金、利率与定投', 'Principal, rate & contributions')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '本金', 'Principal')}</span>
              <input
                className="ws-input"
                type="number"
                min={0}
                step="any"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
              />
            </label>
            <FieldControl tool={tool} locale={locale} name="rate" />
            <FieldControl tool={tool} locale={locale} name="years" />
            <FieldControl tool={tool} locale={locale} name="times" />
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '每月定投', 'Monthly contribution')}</span>
              <input
                className="ws-input"
                type="number"
                min={0}
                step="any"
                value={monthlyText}
                onChange={(e) => setMonthlyText(e.target.value)}
              />
            </label>
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {hasResult ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{monthly > 0 ? uiText(locale, '最终余额（含定投）', 'Final balance (with contributions)') : uiText(locale, '最终金额', 'Final amount')}</span>
                <strong className="mono" style={{ fontSize: 26 }}>{fmtFixed(finalBalance)}</strong>
                <small>{fmtFixed(principal) + ' + ' + fmtFixed(contributed) + ' ' + uiText(locale, '本金与定投', 'principal + contributions')}</small>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '利息', 'Interest')}</span>
                <strong className="mono">{fmtFixed(finalInterest)}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '定投总额', 'Total contributions')}</span>
                <strong className="mono">{fmtFixed(contributed)}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '本金', 'Principal')}</span>
                <strong className="mono">{fmtFixed(principal)}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '引擎结果（不含定投）', 'Engine result (no contributions)')}</span>
                <strong className="mono" style={{ fontSize: 15 }}>{engineAmount} / +{engineInterest}</strong>
              </div>
            </div>
          ) : (
            <div className="tk-empty-hint">{out || c.emptyResultBody}</div>
          )}
        </Card>
        {hasResult ? (
          <Card title={uiText(locale, '逐年增长', 'Yearly growth')}>
            <div className="tk-scroll">
              {schedule.map((item) => (
                <ResultRow
                  key={item.year}
                  label={locale.startsWith('zh') ? '第 ' + item.year + ' 年' : uiText(locale, '第', 'Year') + ' ' + item.year}
                  value={fmtFixed(item.balance)}
                />
              ))}
            </div>
          </Card>
        ) : null}
      </Center>
    </>
  );
}
