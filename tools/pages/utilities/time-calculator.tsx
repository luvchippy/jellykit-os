'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Time Calculator: add or subtract two durations, showing a big HH:MM:SS clock (T5). */
export default function TimeCalculatorPage({ locale }: PageProps) {
  const tool = useTool('time-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const lines = out.split('\n');
  const clock = lines[0] ?? '';
  const totalSeconds = (lines.find((line) => line.startsWith('total seconds:')) ?? '').replace('total seconds:', '').trim();
  const totalMinutes = (lines.find((line) => line.startsWith('total minutes:')) ?? '').replace('total minutes:', '').trim();
  const totalHours = totalMinutes ? (Number(totalMinutes) / 60).toFixed(2) : '';
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? clock : c.emptyResultBody}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid cols={3}>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '第一时间', 'First time')}</span>
              <input className="ws-input mono" value={tool.text} placeholder="1:30:00" onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '支持 HH:MM:SS、MM:SS、秒数或 1h 30m', 'HH:MM:SS, MM:SS, seconds or 1h 30m')}</small>
            </label>
            <FieldControl tool={tool} locale={locale} name="op" />
            <FieldControl tool={tool} locale={locale} name="value" />
          </FieldGrid>
        </Card>
        <Card title={c.result} meta={specText(locale, 'Operation') + ': ' + specText(locale, String(tool.opts.op) === 'sub' ? 'Subtract' : 'Add')}>
          {out ? (
            <>
              <div className="tk-time">{clock}</div>
              <div className="tk-result-grid tk-card-body--pad">
                <div className="tk-result-tile">
                  <span>{uiText(locale, '总秒数', 'Total seconds')}</span>
                  <strong className="mono">{totalSeconds || '—'}</strong>
                </div>
                <div className="tk-result-tile">
                  <span>{uiText(locale, '总分钟数', 'Total minutes')}</span>
                  <strong className="mono">{totalMinutes || '—'}</strong>
                  <small>{totalHours ? uiText(locale, '小时', 'hours') + ': ' + totalHours : ''}</small>
                </div>
              </div>
            </>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
