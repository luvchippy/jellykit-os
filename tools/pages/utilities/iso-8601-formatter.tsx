'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** ISO 8601 Formatter: one timestamp rendered as ISO, RFC 2822, Unix and weekday (T5). */
export default function Iso8601FormatterPage({ locale }: PageProps) {
  const tool = useTool('iso-8601-formatter');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const lines = out.split(/\r?\n/);
  const iso = lines[0] ?? '';
  const dateOnly = lines[1] ?? '';
  const dateTime = lines[2] ?? '';
  const parsed = tool.text.trim() ? new Date(tool.text) : null;
  const validDate = Boolean(parsed && !Number.isNaN(parsed.getTime()));
  const rfc = validDate && parsed ? parsed.toUTCString() : '';
  const unix = validDate && parsed ? Math.floor(parsed.getTime() / 1000) : null;
  const weekday = dateOnly
    ? new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : locale, { weekday: 'long', timeZone: 'UTC' }).format(new Date(dateOnly + 'T00:00:00Z'))
    : '';
  const setNow = () => tool.setText(new Date().toISOString());
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : iso ? 'ok' : undefined}>
        {tool.error ? tool.error : iso || c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '时间戳', 'Timestamp')}
          tools={(
            <button className="ws-icon-btn" type="button" title={uiText(locale, '现在', 'Now')} aria-label={uiText(locale, '现在', 'Now')} onClick={setNow}>
              <Icon name="clock" size={15} />
            </button>
          )}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, 'ISO 时间字符串', 'ISO timestamp')}</span>
              <input className="ws-input mono" type="text" value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} />
              <small>{uiText(locale, '例如 2026-01-01T12:00:00Z 或 2026-01-01', 'e.g. 2026-01-01T12:00:00Z or 2026-01-01')}</small>
            </label>
          </FieldGrid>
          <div className="tk-actions-row" style={{ padding: '0 16px 16px' }}>
            <button className="btn" type="button" onClick={setNow}>
              <Icon name="clock" size={14} />{uiText(locale, '使用当前时间', 'Use current time')}
            </button>
            <button className="btn" type="button" onClick={tool.reset}>{c.reset}</button>
          </div>
        </Card>
        <Card title={c.result} meta={weekday || undefined}>
          {iso ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>ISO 8601</span>
                <strong className="mono" style={{ fontSize: 18, wordBreak: 'break-all' }}>{iso}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '日期', 'Date')}</span>
                <strong className="mono">{dateOnly}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '日期时间', 'Date & time')}</span>
                <strong className="mono">{dateTime}</strong>
              </div>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>RFC 2822</span>
                <strong className="mono" style={{ fontSize: 16 }}>{rfc || '—'}</strong>
              </div>
              <div className="tk-result-tile">
                <span>Unix (s)</span>
                <strong className="mono">{unix === null ? '—' : String(unix)}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '星期', 'Weekday')}</span>
                <strong>{weekday || '—'}</strong>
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
