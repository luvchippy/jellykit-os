'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function parseIsoDate(value: string): Date | null {
  const v = value.trim();
  if (!v) return null;
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Add / Subtract Days: pick a date and offset, read the resulting date and weekday (T5). */
export default function AddDaysPage({ locale }: PageProps) {
  const tool = useTool('add-days');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const match = out.match(/^(\d{4}-\d{2}-\d{2})\s*\((.+)\)$/);
  const iso = match?.[1] ?? '';
  const days = Number(tool.opts.days ?? 0);
  const resultDate = parseIsoDate(iso);
  const weekday = resultDate
    ? new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : locale, { weekday: 'long' }).format(resultDate)
    : (match?.[2] ?? '');
  const hasResult = Boolean(iso);
  const signed = (days > 0 ? '+' : '') + days;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : hasResult ? 'ok' : undefined}>
        {tool.error ? tool.error : hasResult ? iso + ' · ' + weekday : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '起始日期与天数', 'Start date & days')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '起始日期', 'Start date')}</span>
              <input
                className="ws-input"
                type="date"
                value={/^\d{4}-\d{2}-\d{2}$/.test(tool.text) ? tool.text : ''}
                onChange={(e) => tool.setText(e.target.value)}
              />
            </label>
            <FieldControl tool={tool} locale={locale} name="days" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {hasResult ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '结果日期', 'Resulting date')}</span>
                <strong className="mono">{iso}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '星期', 'Weekday')}</span>
                <strong>{weekday}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '调整天数', 'Days added')}</span>
                <strong className="mono">{signed}</strong>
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
