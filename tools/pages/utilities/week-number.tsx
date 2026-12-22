'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { isoWeek } from '@/lib/ops/date';
import { Card, Center, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function parseIsoDate(input: string): { y: number; m: number; d: number } | null {
  const match = input.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const probe = new Date(y, m - 1, d);
  if (probe.getFullYear() !== y || probe.getMonth() !== m - 1 || probe.getDate() !== d) return null;
  return { y, m, d };
}

function formatDay(date: Date): string {
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
}

/** Week Number: ISO week plus day-of-year and the Monday–Sunday span of that week (T5). */
export default function WeekNumberPage({ locale }: PageProps) {
  const tool = useTool('week-number');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const specWeek = (out.match(/(\d+)/) ?? [])[1] ?? '';
  const parsed = parseIsoDate(tool.text);
  const week = parsed ? String(isoWeek(new Date(parsed.y, parsed.m - 1, parsed.d))) : specWeek;
  let extra: { dayOfYear: number; weekday: string; monday: string; sunday: string } | null = null;
  if (parsed) {
    const date = new Date(parsed.y, parsed.m - 1, parsed.d);
    const dayOfYear = Math.floor((Date.UTC(parsed.y, parsed.m - 1, parsed.d) - Date.UTC(parsed.y, 0, 1)) / 86400000) + 1;
    const offset = (date.getDay() + 6) % 7;
    const monday = new Date(parsed.y, parsed.m - 1, parsed.d - offset);
    const sunday = new Date(parsed.y, parsed.m - 1, parsed.d - offset + 6);
    extra = {
      dayOfYear,
      weekday: date.toLocaleDateString(locale, { weekday: 'long' }),
      monday: formatDay(monday),
      sunday: formatDay(sunday),
    };
  }
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : week ? 'ok' : undefined}>
        {tool.error ? tool.error : out || uiText(locale, '请选择日期', 'Pick a date')}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '日期', 'Date')}</span>
              <input className="ws-input" type="date" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
              {extra ? <small>{extra.weekday}</small> : null}
            </label>
          </FieldGrid>
        </Card>
        <Card title={c.result} meta={week ? 'ISO ' + week : undefined}>
          {week ? (
            <div className="tk-result-grid tk-card-body--pad">
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, 'ISO 周数', 'ISO week')}</span>
                <strong className="mono">{week}</strong>
              </div>
              {extra ? (
                <>
                  <div className="tk-result-tile">
                    <span>{uiText(locale, '一年中的第几天', 'Day of year')}</span>
                    <strong className="mono">{extra.dayOfYear}</strong>
                  </div>
                  <div className="tk-result-tile">
                    <span>{uiText(locale, '星期', 'Weekday')}</span>
                    <strong>{extra.weekday}</strong>
                  </div>
                  <div className="tk-result-tile">
                    <span>{uiText(locale, '本周开始（周一）', 'Week starts (Monday)')}</span>
                    <strong className="mono">{extra.monday}</strong>
                  </div>
                  <div className="tk-result-tile">
                    <span>{uiText(locale, '本周结束（周日）', 'Week ends (Sunday)')}</span>
                    <strong className="mono">{extra.sunday}</strong>
                  </div>
                </>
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
