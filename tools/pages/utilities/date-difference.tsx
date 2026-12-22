'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function parseDate(value: string): Date | null {
  const v = value.trim();
  if (!v) return null;
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

function workingDays(a: Date, b: Date): number {
  const start = new Date(Math.min(a.getTime(), b.getTime()));
  const end = new Date(Math.max(a.getTime(), b.getTime()));
  let count = 0;
  while (start <= end) {
    const day = start.getDay();
    if (day !== 0 && day !== 6) count++;
    start.setDate(start.getDate() + 1);
  }
  return count;
}

function readValue(text: string, key: string): string {
  const line = text.split(/\r?\n/).find((l) => l.startsWith(key + ': '));
  return line ? line.slice(key.length + 2).trim() : '';
}

/** Date Difference: two dates -> days, weeks, months, years, hours, minutes and working days (T5). */
export default function DateDifferencePage({ locale }: PageProps) {
  const tool = useTool('date-difference');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const days = readValue(out, 'days');
  const end = String(tool.opts.end ?? '');
  const a = parseDate(tool.text);
  const b = parseDate(end);
  const work = a && b ? String(workingDays(a, b)) : '';
  const tiles = [
    { label: uiText(locale, '天数', 'Days'), value: days, wide: true },
    { label: uiText(locale, '周数', 'Weeks'), value: readValue(out, 'weeks') },
    { label: uiText(locale, '月数', 'Months'), value: readValue(out, 'months') },
    { label: uiText(locale, '年数', 'Years'), value: readValue(out, 'years') },
    { label: uiText(locale, '工作日', 'Working days'), value: work },
    { label: uiText(locale, '小时', 'Hours'), value: readValue(out, 'hours') },
    { label: uiText(locale, '分钟', 'Minutes'), value: readValue(out, 'minutes') },
  ];
  const hasResult = Boolean(days);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={hasResult ? 'ok' : undefined}>
        {tool.error ? tool.error : hasResult ? days + ' ' + uiText(locale, '天', 'days') + (work ? ' · ' + work + ' ' + uiText(locale, '个工作日', 'working days') : '') : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '开始与结束日期', 'Start & end dates')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '开始日期', 'Start date')}</span>
              <input
                className="ws-input"
                type="date"
                value={/^\d{4}-\d{2}-\d{2}$/.test(tool.text) ? tool.text : ''}
                onChange={(e) => tool.setText(e.target.value)}
              />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '结束日期', 'End date')}</span>
              <input
                className="ws-input"
                type="date"
                value={/^\d{4}-\d{2}-\d{2}$/.test(end) ? end : ''}
                onChange={(e) => tool.setOpt('end', e.target.value)}
              />
            </label>
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {hasResult ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              {tiles.map((tile) => (
                <div className={'tk-result-tile' + (tile.wide ? ' tk-result-tile--wide' : '')} key={tile.label}>
                  <span>{tile.label}</span>
                  <strong className="mono">{tile.value || '—'}</strong>
                </div>
              ))}
            </div>
          ) : (
            <div className="tk-empty-hint">{out || c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
