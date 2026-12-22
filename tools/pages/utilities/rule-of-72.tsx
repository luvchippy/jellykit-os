'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const COMMON = [2, 4, 6, 8, 10, 12];

/** Rule of 72: years needed for an investment to double (T5). */
export default function RuleOf72Page({ locale }: PageProps) {
  const tool = useTool('rule-of-72');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const rate = Number(tool.text);
  const match = out.match(/~([\d.]+) years at ([\d.]+)%/);
  const years = match ? match[1] : '';
  const validRate = tool.text.trim() !== '' && Number.isFinite(rate) && rate > 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out || c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={specText(locale, 'Annual rate %')}>
          <div className="tk-form">
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Annual rate %')}</span>
              <input className="ws-input" type="number" min={0} step={0.1} value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '假设收益按固定利率复利增长', 'Assumes a fixed compounded return')}</small>
            </label>
          </div>
        </Card>
        <Card title={c.result}>
          <div className="tk-result-grid" style={{ padding: 14 }}>
            <div className="tk-result-tile tk-result-tile--wide">
              <span>{uiText(locale, '翻倍时间', 'Time to double')}</span>
              <strong className="mono" style={{ fontSize: 34 }}>{years ? '≈ ' + years + ' ' + uiText(locale, '年', 'years') : '—'}</strong>
              <small>{validRate && years ? '72 ÷ ' + rate + ' = ' + years : ''}</small>
            </div>
            <div className="tk-result-tile tk-result-tile--wide">
              <span>{uiText(locale, '常见利率', 'Common rates')}</span>
              <div className="tk-actions-row" style={{ marginTop: 4 }}>
                {COMMON.map((r) => (
                  <button key={r} className="ws-mini-btn mono" type="button" onClick={() => tool.setText(String(r))} title={r + '%'}>
                    {r}% → {(72 / r).toFixed(1)}y
                  </button>
                ))}
              </div>
            </div>
          </div>
          <ResultRow label={uiText(locale, '公式', 'Formula')} value="t = 72 ÷ r" />
        </Card>
      </Center>
    </>
  );
}
