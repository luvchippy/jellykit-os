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
/** Salary Calculator: annual salary converted into monthly, biweekly, weekly, daily and hourly tiles (T5). */
export default function SalaryCalculatorPage({ locale }: PageProps) {
  const tool = useTool('salary-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const m = pairs(out);
  const monthly = m['monthly'] ?? '—';
  const biweekly = m['biweekly'] ?? '—';
  const hourly = m['hourly'] ?? '—';
  const annual = Number(tool.text) || 0;
  const weekly = (annual / 52).toFixed(2);
  const daily = Number.isFinite(Number(hourly)) ? (Number(hourly) * 8).toFixed(2) : '—';
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : tool.result ? 'ok' : undefined}>
        {tool.error ? tool.error : !tool.result ? c.emptyResultTitle : tool.busy ? c.running : `${uiText(locale, '月薪', 'Monthly')} ${monthly} · ${uiText(locale, '时薪', 'Hourly')} ${hourly}`}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '年薪', 'Annual salary')}</span>
              <input className="ws-input" type="number" min={0} step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '换算成年薪总额（税前或税后均可）。', 'Enter the yearly total, before or after tax.')}</small>
            </label>
            <FieldControl tool={tool} locale={locale} name="hours" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {tool.result ? (
            <div className="tk-result-grid" style={{ padding: 14 }}>
              <Tile label={uiText(locale, '年薪', 'Annual')} value={annual.toFixed(2)} />
              <Tile label={uiText(locale, '月薪', 'Monthly')} value={monthly} hint={uiText(locale, '年薪 ÷ 12', 'Annual ÷ 12')} />
              <Tile label={uiText(locale, '双周薪', 'Biweekly')} value={biweekly} hint={uiText(locale, '年薪 ÷ 26', 'Annual ÷ 26')} />
              <Tile label={uiText(locale, '周薪', 'Weekly')} value={weekly} hint={uiText(locale, '年薪 ÷ 52', 'Annual ÷ 52')} />
              <Tile label={uiText(locale, '日薪（8 小时）', 'Daily (8h)')} value={daily} hint={uiText(locale, '时薪 × 8', 'Hourly × 8')} />
              <Tile label={uiText(locale, '时薪', 'Hourly')} value={hourly} hint={uiText(locale, '年薪 ÷ 每年小时数', 'Annual ÷ hours per year')} />
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
