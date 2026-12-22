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

/** Inflation Calculator: future cost and purchasing power for an amount (T5). */
export default function InflationCalculatorPage({ locale }: PageProps) {
  const tool = useTool('inflation-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const map = parseLines(out);
  const future = map['future cost'] ?? '';
  const purchasing = map['purchasing power'] ?? '';
  const amount = Number(tool.text);
  const rate = Number(tool.opts.rate ?? 3);
  const years = Number(tool.opts.years ?? 10);
  const futureNum = Number(future);
  const cumulative = amount > 0 && Number.isFinite(futureNum) ? (futureNum / amount - 1) * 100 : null;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : future ? 'ok' : undefined}>
        {tool.error
          ? tool.error
          : future
            ? rate + '% · ' + years + uiText(locale, ' 年 · 未来成本 ', ' yr · future cost ') + future
            : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '通胀参数', 'Inflation inputs')}
          meta={rate + '% · ' + years + uiText(locale, ' 年', ' yr')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid cols={3}>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '当前金额', 'Current amount')}</span>
              <input className="ws-input" type="number" step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="rate" />
            <FieldControl tool={tool} locale={locale} name="years" />
          </FieldGrid>
        </Card>
        <Card title={c.result} meta={years + ' ' + uiText(locale, '年后', 'years later')}>
          {future ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile">
                <span>{uiText(locale, '未来成本', 'Future cost')}</span>
                <strong className="mono" style={{ fontSize: 24 }}>{future}</strong>
                <small>{uiText(locale, '同样商品将花费', 'Same basket will cost')}</small>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '购买力', 'Purchasing power')}</span>
                <strong className="mono" style={{ fontSize: 24 }}>{purchasing}</strong>
                <small>{uiText(locale, '今天这笔钱值', 'Today’s money is worth')}</small>
              </div>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '累计通胀', 'Cumulative inflation')}</span>
                <strong className="mono">{cumulative === null ? '—' : '+' + cumulative.toFixed(2) + '%'}</strong>
                <small>{uiText(locale, '按复利计算的物价涨幅', 'Compounded price increase')}</small>
              </div>
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
