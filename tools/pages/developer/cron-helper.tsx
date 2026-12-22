'use client';

import { useMemo } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const MONTH_NAMES = ['', 'jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const DAY_NAMES = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const PRESETS = ['*/5 * * * *', '0 * * * *', '0 9 * * 1-5', '0 0 * * *', '0 0 1 * *'];

function parseValue(token: string, names?: string[]): number | null {
  if (names) {
    const index = names.indexOf(token.toLowerCase());
    if (index >= 0) return index;
  }
  if (!/^\d+$/.test(token)) return null;
  return Number(token);
}

function parseField(field: string, min: number, max: number, names?: string[]): Set<number> | null {
  const result = new Set<number>();
  for (const part of field.split(',')) {
    if (!part) return null;
    const segments = part.split('/');
    if (segments.length > 2) return null;
    const range = segments[0];
    const step = segments[1] === undefined ? 1 : Number(segments[1]);
    if (!Number.isInteger(step) || step <= 0) return null;
    let start: number | null;
    let end: number | null;
    if (range === '*') {
      start = min;
      end = max;
    } else if (range.includes('-')) {
      const bounds = range.split('-');
      if (bounds.length !== 2) return null;
      start = parseValue(bounds[0], names);
      end = parseValue(bounds[1], names);
    } else {
      start = parseValue(range, names);
      end = segments[1] === undefined ? start : max;
    }
    if (start === null || end === null || start < min || end > max || start > end) return null;
    for (let value = start; value <= end; value += step) result.add(value);
  }
  return result.size ? result : null;
}

interface CronSets {
  minute: Set<number>;
  hour: Set<number>;
  dom: Set<number>;
  month: Set<number>;
  dow: Set<number>;
  domStar: boolean;
  dowStar: boolean;
}

function parseCron(expression: string): CronSets | null {
  const parts = expression.trim().split(/\s+/);
  if (parts.length !== 5) return null;
  const minute = parseField(parts[0], 0, 59);
  const hour = parseField(parts[1], 0, 23);
  const dom = parseField(parts[2], 1, 31);
  const month = parseField(parts[3], 1, 12, MONTH_NAMES);
  const dow = parseField(parts[4], 0, 7, DAY_NAMES);
  if (!minute || !hour || !dom || !month || !dow) return null;
  if (dow.has(7)) dow.add(0);
  return { minute, hour, dom, month, dow, domStar: parts[2] === '*', dowStar: parts[4] === '*' };
}

function nextRuns(expression: string, count = 5): Date[] {
  const sets = parseCron(expression);
  if (!sets) return [];
  const out: Date[] = [];
  const cursor = new Date();
  cursor.setSeconds(0, 0);
  cursor.setMinutes(cursor.getMinutes() + 1);
  let guard = 0;
  while (out.length < count && guard < 200000) {
    guard += 1;
    if (!sets.month.has(cursor.getMonth() + 1)) {
      cursor.setMonth(cursor.getMonth() + 1, 1);
      cursor.setHours(0, 0, 0, 0);
      continue;
    }
    const domMatch = sets.dom.has(cursor.getDate());
    const dowMatch = sets.dow.has(cursor.getDay());
    const dayMatch = sets.domStar && sets.dowStar ? true : sets.domStar ? dowMatch : sets.dowStar ? domMatch : domMatch || dowMatch;
    if (!dayMatch) {
      cursor.setDate(cursor.getDate() + 1);
      cursor.setHours(0, 0, 0, 0);
      continue;
    }
    if (!sets.hour.has(cursor.getHours())) {
      cursor.setHours(cursor.getHours() + 1, 0, 0, 0);
      continue;
    }
    if (!sets.minute.has(cursor.getMinutes())) {
      cursor.setMinutes(cursor.getMinutes() + 1, 0, 0);
      continue;
    }
    out.push(new Date(cursor));
    cursor.setMinutes(cursor.getMinutes() + 1, 0, 0);
  }
  return out;
}

/** Cron helper: spec explanation plus a locally computed preview of the next runs (T5). */
export default function CronHelperPage({ locale }: PageProps) {
  const tool = useTool('cron-helper');
  const c = wsCopy(locale);
  const runs = useMemo(() => nextRuns(tool.text), [tool.text]);
  const formatter = useMemo(() => new Intl.DateTimeFormat(locale, { weekday: 'short', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' }), [locale]);
  if (!tool.spec) return <ToolLoading />;
  const desc = tool.result?.text ?? '';
  const valid = runs.length > 0;
  const parts = tool.text.trim() ? tool.text.trim().split(/\s+/).length : 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : valid ? 'ok' : parts ? 'error' : undefined}>
        {tool.error ? tool.error : valid ? runs.length + ' ' + uiText(locale, '次运行已预览', 'runs previewed') : parts ? uiText(locale, '表达式无效（需要 5 段）', 'Invalid expression (5 fields required)') : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, 'Cron 表达式', 'Cron expression')}>
          <div className="tk-form">
            <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
              <span className="ws-field-label">{uiText(locale, '5 段表达式（分 时 日 月 周）', 'Five fields (minute hour day month weekday)')}</span>
              <input
                className="ws-input mono"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                placeholder="*/15 * * * *"
                spellCheck={false}
              />
            </label>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: '0 16px 16px' }}>
            {PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className="chip-btn mono"
                data-active={tool.text.trim() === preset}
                onClick={() => tool.setText(preset)}
              >
                {preset}
              </button>
            ))}
          </div>
        </Card>
        <Card title={c.result} meta={valid ? '5 ' + uiText(locale, '次', 'runs') : undefined}>
          {desc ? (
            <pre className="tk-pre">{desc}</pre>
          ) : (
            <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultBody}</div>
          )}
          {runs.length > 0 && (
            <div style={{ borderTop: '1px solid var(--edge)' }}>
              <div style={{ padding: '10px 14px 6px', fontSize: 11.5, fontWeight: 800, color: 'var(--ink-3)', letterSpacing: '.05em', textTransform: 'uppercase' }}>
                {uiText(locale, '接下来 5 次运行', 'Next 5 runs')}
              </div>
              {runs.map((run, index) => (
                <ResultRow key={index} label={'#' + (index + 1)} value={formatter.format(run)} mono={false} />
              ))}
            </div>
          )}
        </Card>
      </Center>
    </>
  );
}
