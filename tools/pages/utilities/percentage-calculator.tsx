'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Percentage Calculator: share, percent-of-value, increase and difference tiles (T5). */
export default function PercentageCalculatorPage({ locale }: PageProps) {
  const tool = useTool('percentage-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const lines = out.split(/\r?\n/);
  const share = lines[0]?.match(/is (.+) of/)?.[1] ?? '';
  const percentValue = lines[1]?.split(' = ')[1] ?? '';
  const afterIncrease = lines[2]?.split(' = ')[1] ?? '';
  const value = Number(tool.text);
  const whole = Number(tool.opts.whole ?? 200);
  const diff = Number.isFinite(value) && Number.isFinite(whole) ? whole - value : NaN;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : share ? 'ok' : undefined}>
        {tool.error ? tool.error : share ? tool.text + ' / ' + whole + ' · ' + share : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '数值与总值', 'Value & whole')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '数值', 'Value')}</span>
              <input className="ws-input" type="number" step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="whole" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {share ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile">
                <span>{uiText(locale, '占比', 'Share of total')}</span>
                <strong className="mono" style={{ fontSize: 26 }}>{share}</strong>
                <small>{tool.text} / {whole}</small>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '百分比值', 'Percent of value')}</span>
                <strong className="mono" style={{ fontSize: 26 }}>{percentValue}</strong>
                <small>{tool.text}% × {whole}</small>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '增长后', 'After increase')}</span>
                <strong className="mono" style={{ fontSize: 26 }}>{afterIncrease}</strong>
                <small>{tool.text}% ↑</small>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '差值', 'Difference')}</span>
                <strong className="mono" style={{ fontSize: 26 }}>{Number.isFinite(diff) ? String(Math.round(diff * 100) / 100) : '—'}</strong>
                <small>{whole} − {tool.text}</small>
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
