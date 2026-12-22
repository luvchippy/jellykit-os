'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function parseDuration(input: string): number | null {
  const raw = input.trim();
  if (!raw) return null;
  if (/^P/i.test(raw)) {
    const m = raw.toUpperCase().match(/^P(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/);
    if (!m || m.slice(1).every((v) => v === undefined)) return null;
    return Number(m[1] ?? 0) * 86400 + Number(m[2] ?? 0) * 3600 + Number(m[3] ?? 0) * 60 + Number(m[4] ?? 0);
  }
  const parts = raw.split('+').map((s) => s.trim()).filter(Boolean);
  if (!parts.length) return null;
  let total = 0;
  for (const part of parts) {
    const colon = part.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
    if (colon) {
      total += colon[3] !== undefined
        ? Number(colon[1]) * 3600 + Number(colon[2]) * 60 + Number(colon[3])
        : Number(colon[1]) * 60 + Number(colon[2]);
      continue;
    }
    if (/^\d+(?:\.\d+)?$/.test(part)) { total += Number(part); continue; }
    const re = /(\d+(?:\.\d+)?)\s*(小时|分钟|h|m|s|时|分|秒)/g;
    let matched = false;
    let partTotal = 0;
    let mm: RegExpExecArray | null;
    while ((mm = re.exec(part))) {
      matched = true;
      const v = Number(mm[1]);
      const u = mm[2];
      partTotal += u === 'h' || u === '小时' || u === '时' ? v * 3600 : u === 'm' || u === '分钟' || u === '分' ? v * 60 : v;
    }
    if (!matched) return null;
    const leftover = part.replace(/(\d+(?:\.\d+)?)\s*(小时|分钟|h|m|s|时|分|秒)/g, '').replace(/[\s,]/g, '');
    if (leftover) return null;
    total += partTotal;
  }
  return total;
}

function isoDuration(total: number): string {
  const sec = Math.round(total * 1000) / 1000;
  const days = Math.floor(sec / 86400);
  let rem = sec - days * 86400;
  const hours = Math.floor(rem / 3600);
  rem -= hours * 3600;
  const minutes = Math.floor(rem / 60);
  const seconds = Math.round((rem - minutes * 60) * 1000) / 1000;
  const time = (hours ? hours + 'H' : '')
    + (minutes ? minutes + 'M' : '')
    + (seconds || (!days && !hours && !minutes) ? seconds + 'S' : '');
  return 'P' + (days ? days + 'D' : '') + (time ? 'T' + time : '');
}

/** Duration Calculator: sums "1h 30m + 2:20:00" style expressions and converts to ISO 8601 (T5). */
export default function DurationCalculatorPage({ locale }: PageProps) {
  const tool = useTool('duration-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const hasInput = tool.text.trim() !== '';
  const total = parseDuration(tool.text);
  const valid = total !== null;
  const totalMs = valid ? Math.round((total as number) * 1000) : 0;
  const hh = Math.floor(totalMs / 3600000);
  const mm = Math.floor((totalMs % 3600000) / 60000);
  const ss = Math.floor((totalMs % 60000) / 1000);
  const hhmmss = [hh, mm, ss].map((v) => String(v).padStart(2, '0')).join(':');
  const iso = valid ? isoDuration(total as number) : '';
  const secText = valid ? (Number.isInteger(total) ? String(total) : (total as number).toFixed(3)) : '';
  const minText = valid ? ((total as number) / 60).toFixed(2) : '';
  const hourText = valid ? ((total as number) / 3600).toFixed(3) : '';
  const dayText = valid ? ((total as number) / 86400).toFixed(3) : '';
  const engineFirst = out.split(/\r?\n/)[0] ?? '';
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={hasInput && !valid ? 'error' : valid ? 'ok' : undefined}>
        {tool.error ? tool.error : !hasInput ? c.inputPlaceholder : !valid ? uiText(locale, '无法解析时长', 'Could not parse the duration') : hhmmss + ' · ' + iso}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '时长表达式', 'Duration expression')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <div className="tk-form">
            <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
              <span className="ws-field-label">{uiText(locale, '时长', 'Duration')}</span>
              <input
                className="ws-input"
                type="text"
                placeholder="1h 30m + 2:20:00"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
              />
            </label>
          </div>
          <p className="tk-note" style={{ padding: '0 16px 14px' }}>
            {uiText(locale, '支持 1h 30m + 2:20:00、90m、2:20:00、PT1H30M 等写法，用 + 相加。', 'Supports 1h 30m + 2:20:00, 90m, 2:20:00 and PT1H30M; add parts with +.')}
          </p>
        </Card>
        <Card title={c.result}>
          {valid ? (
            <>
              <div className="tk-result-grid" style={{ padding: 16 }}>
                <div className="tk-result-tile tk-result-tile--wide">
                  <span>HH:MM:SS</span>
                  <strong className="mono" style={{ fontSize: 26 }}>{hhmmss}</strong>
                </div>
                <div className="tk-result-tile tk-result-tile--wide">
                  <span>ISO 8601</span>
                  <strong className="mono">{iso}</strong>
                </div>
                <div className="tk-result-tile">
                  <span>{uiText(locale, '总秒数', 'Total seconds')}</span>
                  <strong className="mono">{secText}</strong>
                </div>
                <div className="tk-result-tile">
                  <span>{uiText(locale, '总分钟数', 'Total minutes')}</span>
                  <strong className="mono">{minText}</strong>
                </div>
                <div className="tk-result-tile">
                  <span>{uiText(locale, '总小时数', 'Total hours')}</span>
                  <strong className="mono">{hourText}</strong>
                </div>
                <div className="tk-result-tile">
                  <span>{uiText(locale, '总天数', 'Total days')}</span>
                  <strong className="mono">{dayText}</strong>
                </div>
              </div>
              <div style={{ borderTop: '1px solid var(--edge)' }}>
                <ResultRow label={uiText(locale, '引擎结果（数字输入）', 'Engine result (numeric input)')} value={engineFirst || '—'} />
              </div>
            </>
          ) : (
            <div className="tk-empty-hint">
              {hasInput
                ? uiText(locale, '无法解析，请使用 1h 30m + 2:20:00 这样的格式。', 'Could not parse. Try a format like “1h 30m + 2:20:00”.')
                : c.emptyResultBody}
            </div>
          )}
        </Card>
      </Center>
    </>
  );
}
