'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function parseDay(input: string): number | null {
  const match = input.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const probe = new Date(y, m - 1, d);
  if (probe.getFullYear() !== y || probe.getMonth() !== m - 1 || probe.getDate() !== d) return null;
  return Date.UTC(y, m - 1, d);
}

/** Working Days Calculator: inclusive business days between two dates, weekends skipped (T5). */
export default function WorkingDaysPage({ locale }: PageProps) {
  const tool = useTool('working-days');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const count = (out.match(/working days:\s*(\d+)/) ?? [])[1] ?? '';
  const end = String(tool.opts.end ?? '');
  const a = parseDay(tool.text);
  const b = parseDay(end);
  const calendarDays = a !== null && b !== null ? Math.round(Math.abs(b - a) / 86400000) + 1 : 0;
  const weekendDays = count && calendarDays ? Math.max(0, calendarDays - Number(count)) : 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : count ? 'ok' : undefined}>
        {tool.error ? tool.error : out || c.emptyResultBody}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '开始日期', 'Start date')}</span>
              <input className="ws-input" type="date" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'End date')}</span>
              <input className="ws-input" type="date" value={end} onChange={(e) => tool.setOpt('end', e.target.value)} />
            </label>
          </FieldGrid>
          <p className="tk-note" style={{ padding: '0 16px 14px' }}>{uiText(locale, '仅跳过周六和周日，不含法定节假日。', 'Skips Saturdays and Sundays only, not public holidays.')}</p>
        </Card>
        <Card title={c.result}>
          {count ? (
            <div className="tk-result-grid tk-card-body--pad">
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '工作日', 'Working days')}</span>
                <strong className="mono">{count}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '日历天数（含首尾）', 'Calendar days (inclusive)')}</span>
                <strong className="mono">{calendarDays || '—'}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '周末天数', 'Weekend days')}</span>
                <strong className="mono">{calendarDays ? weekendDays : '—'}</strong>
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
