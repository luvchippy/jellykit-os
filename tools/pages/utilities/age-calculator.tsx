'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const DAY = 86400000;

function parseDate(value: string): Date | null {
  const v = value.trim();
  if (!v) return null;
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

function fmtDate(d: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : locale, { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' }).format(d);
}

/** Age Calculator: birth date in, exact age plus next-birthday countdown (T5). */
export default function AgeCalculatorPage({ locale }: PageProps) {
  const tool = useTool('age-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const warn = tool.result?.tone === 'warn' || tool.result?.tone === 'error';
  const m = out.match(/^(-?\d+)\s+years?\s+(-?\d+)\s+months?\s+(-?\d+)\s+days?$/);
  const birth = parseDate(tool.text);
  const now = new Date();
  let totalDays = '';
  let nextBirthday = '';
  let untilNext = '';
  if (birth && m) {
    totalDays = String(Math.max(0, Math.floor((now.getTime() - birth.getTime()) / DAY)));
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let next = new Date(today.getFullYear(), birth.getMonth(), birth.getDate());
    if (next.getTime() < today.getTime()) next = new Date(today.getFullYear() + 1, birth.getMonth(), birth.getDate());
    nextBirthday = fmtDate(next, locale);
    untilNext = String(Math.ceil((next.getTime() - today.getTime()) / DAY));
  }
  const hasResult = Boolean(m);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={warn ? 'warn' : hasResult ? 'ok' : undefined}>
        {tool.error ? tool.error : hasResult ? out : (out || c.inputPlaceholder)}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '出生日期', 'Date of birth')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <div className="tk-form">
            <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
              <span className="ws-field-label">{uiText(locale, '出生日期', 'Date of birth')}</span>
              <input
                className="ws-input"
                type="date"
                value={/^\d{4}-\d{2}-\d{2}$/.test(tool.text) ? tool.text : ''}
                onChange={(e) => tool.setText(e.target.value)}
              />
            </label>
          </div>
        </Card>
        <Card title={c.result}>
          {hasResult && m ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile">
                <span>{uiText(locale, '年', 'Years')}</span>
                <strong className="mono">{m[1]}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '月', 'Months')}</span>
                <strong className="mono">{m[2]}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '天', 'Days')}</span>
                <strong className="mono">{m[3]}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '总天数', 'Total days lived')}</span>
                <strong className="mono">{totalDays}</strong>
              </div>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '下一个生日', 'Next birthday')}</span>
                <strong>{nextBirthday}</strong>
                <small>{uiText(locale, '还有', 'In') + ' ' + untilNext + ' ' + uiText(locale, '天', 'days')}</small>
              </div>
            </div>
          ) : (
            <div className="tk-empty-hint">{warn ? out : c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
