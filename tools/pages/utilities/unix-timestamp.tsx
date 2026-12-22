'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldGrid, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const RESULT_LABELS: Record<string, [string, string]> = {
  Local: ['本地时间', 'Local time'],
  Weekday: ['星期', 'Weekday'],
  Week: ['周数', 'Week'],
  'Timezone offset': ['时区偏移', 'Timezone offset'],
};

/** Unix Timestamp: live epoch clock plus the spec engine's timestamp breakdown (T5). */
export default function UnixTimestampPage({ locale }: PageProps) {
  const tool = useTool('unix-timestamp');
  const c = wsCopy(locale);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const rows: [string, string][] = [];
  for (const line of out.split('\n')) {
    const i = line.indexOf(': ');
    if (i > 0) rows.push([line.slice(0, i), line.slice(i + 2)]);
  }
  const nowLabel = uiText(locale, '使用当前时间', 'Use current time');
  const useNow = () => tool.setText(String(Math.floor(Date.now() / 1000)));
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : out ? 'ok' : undefined}>
        {tool.error
          ? tool.error
          : out
            ? rows[0] ? rows[0][0] + ': ' + rows[0][1] : out.split('\n')[0]
            : uiText(locale, '输入时间戳，或点击“使用当前时间”', 'Enter a timestamp or press "Use current time"')}
      </ToolStatus>
      <Center>
        <Card
          title={c.input}
          tools={(
            <button className="ws-icon-btn" type="button" title={nowLabel} aria-label={nowLabel} onClick={useNow}>
              <Icon name="clock" size={15} />
            </button>
          )}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '时间戳（秒或毫秒）', 'Timestamp (seconds or ms)')}</span>
              <input className="ws-input mono" inputMode="numeric" value={tool.text} placeholder="1700000000" onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '留空时按当前时间解析', 'Empty input falls back to the current time')}</small>
            </label>
            <div className="ws-field">
              <span className="ws-field-label">{uiText(locale, '当前时间', 'Current time')}</span>
              <div className="tk-result-tile">
                <span>{uiText(locale, '当前 Unix 时间戳（秒）', 'Current Unix timestamp (seconds)')}</span>
                <strong className="mono">{Math.floor(now / 1000)}</strong>
                <small>{uiText(locale, '毫秒', 'Milliseconds')}: {now}</small>
              </div>
            </div>
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {rows.length ? (
            rows.map(([key, value]) => {
              const label = RESULT_LABELS[key];
              return <ResultRow key={key} label={label ? uiText(locale, label[0], label[1]) : key} value={value} />;
            })
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
