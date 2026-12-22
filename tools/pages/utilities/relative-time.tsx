'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const pad = (n: number) => String(n).padStart(2, '0');

function toLocalInput(d: Date): string {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
}

/** Relative Time: pick any date and see “3 days ago” / “in 2 hours” (T5). */
export default function RelativeTimePage({ locale }: PageProps) {
  const tool = useTool('relative-time');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const date = new Date(tool.text);
  const valid = tool.text.trim() !== '' && !Number.isNaN(date.getTime());
  const setOffset = (ms: number) => tool.setText(new Date(Date.now() + ms).toISOString());
  const presets: [string, number][] = [
    [uiText(locale, '−3 天', '−3 days'), -3 * 86400000],
    [uiText(locale, '现在', 'Now'), 0],
    [uiText(locale, '+1 小时', '+1 hour'), 3600000],
    [uiText(locale, '+1 天', '+1 day'), 86400000],
  ];
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={out ? 'ok' : undefined}>{tool.error ? tool.error : out || c.emptyResultTitle}</ToolStatus>
      <Center>
        <Card title={uiText(locale, '日期与时间', 'Date and time')}>
          <div className="tk-form">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '目标时间', 'Target time')}</span>
              <input
                className="ws-input"
                type="datetime-local"
                step={1}
                value={valid ? toLocalInput(date) : ''}
                onChange={(e) => tool.setText(e.target.value ? new Date(e.target.value).toISOString() : '')}
              />
              <small>{uiText(locale, '按本机时区解释输入', 'Interpreted in this device’s time zone')}</small>
            </label>
          </div>
          <div className="tk-actions-row" style={{ padding: '0 16px 16px' }}>
            {presets.map(([label, ms]) => (
              <button key={label} className="ws-mini-btn" type="button" onClick={() => setOffset(ms)}>{label}</button>
            ))}
          </div>
        </Card>
        <Card title={c.result}>
          <div className="tk-result-grid" style={{ padding: 14 }}>
            <div className="tk-result-tile tk-result-tile--wide">
              <span>{uiText(locale, '相对时间', 'Relative time')}</span>
              <strong style={{ fontSize: 28 }}>{out || '—'}</strong>
            </div>
          </div>
          <ResultRow label={uiText(locale, '本地时间', 'Local time')} value={valid ? date.toLocaleString() : '—'} />
          <ResultRow label="UTC" value={valid ? date.toUTCString() : '—'} />
          <ResultRow label="ISO 8601" value={valid ? date.toISOString() : '—'} />
        </Card>
      </Center>
    </>
  );
}
