'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function pairs(text: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const line of text.split(/\r?\n/)) {
    const at = line.indexOf(': ');
    if (at > 0) result[line.slice(0, at)] = line.slice(at + 2);
  }
  return result;
}

function Tile({ label, value, hint, wide = false }: { label: string; value: string; hint?: string; wide?: boolean }) {
  return (
    <div className={'tk-result-tile' + (wide ? ' tk-result-tile--wide' : '')}>
      <span>{label}</span>
      <strong className="mono">{value}</strong>
      {hint ? <small>{hint}</small> : null}
    </div>
  );
}
/** Freelance Rate Calculator: annual income target plus billable hours/weeks produce rate tiles (T5). */
export default function FreelanceRateCalculatorPage({ locale }: PageProps) {
  const tool = useTool('freelance-rate-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const m = pairs(out);
  const hourly = m['hourly'] ?? '—';
  const daily = m['daily (8h)'] ?? '—';
  const target = Number(tool.text) || 0;
  const hours = Number(tool.opts.hours ?? 0) || 0;
  const weeks = Number(tool.opts.weeks ?? 0) || 0;
  const weekly = weeks > 0 ? (target / weeks).toFixed(2) : '—';
  const monthly = (target / 12).toFixed(2);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : tool.result ? 'ok' : undefined}>
        {tool.error ? tool.error : !tool.result ? c.emptyResultTitle : tool.busy ? c.running : `${uiText(locale, '时薪', 'Hourly')} ${hourly} · ${uiText(locale, '日薪', 'Daily')} ${daily}`}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '年收入目标', 'Annual income target')}</span>
              <input className="ws-input" type="number" min={0} step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '希望每年实际拿到的收入。', 'The take-home income you want each year.')}</small>
            </label>
            <FieldControl tool={tool} locale={locale} name="hours" />
            <FieldControl tool={tool} locale={locale} name="weeks" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {tool.result ? (
            <div className="tk-result-grid" style={{ padding: 14 }}>
              <Tile label={uiText(locale, '时薪', 'Hourly rate')} value={hourly} hint={`${target.toFixed(2)} ÷ (${hours} × ${weeks})`} />
              <Tile label={uiText(locale, '日薪（8 小时）', 'Daily rate (8h)')} value={daily} hint={uiText(locale, '时薪 × 8', 'Hourly × 8')} />
              <Tile label={uiText(locale, '每周目标', 'Weekly target')} value={weekly} hint={uiText(locale, '年收入目标 ÷ 每年周数', 'Target ÷ weeks per year')} />
              <Tile label={uiText(locale, '每月目标', 'Monthly target')} value={monthly} hint={uiText(locale, '年收入目标 ÷ 12', 'Target ÷ 12')} />
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
