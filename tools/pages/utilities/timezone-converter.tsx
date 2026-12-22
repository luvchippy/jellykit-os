'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Time Zone Converter: one instant, rendered as a card-backed list across zones (T5). */
export default function TimezoneConverterPage({ locale }: PageProps) {
  const tool = useTool('timezone-converter');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const rows: [string, string][] = [];
  for (const line of out.split('\n')) {
    const m = line.match(/^(.+?)\s*(\d{1,2} [A-Za-z]{3,} \d{4}.*)$/);
    if (m) rows.push([m[1].trim(), m[2].trim()]);
    else if (line.trim()) {
      const parts = line.trim().split(/\s{2,}/);
      if (parts.length >= 2) rows.push([parts[0], parts.slice(1).join(' ')]);
    }
  }
  const localZone = (() => {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ''; }
  })();
  const nowLabel = uiText(locale, '现在', 'Now');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : rows.length ? 'ok' : undefined}>
        {tool.error ? tool.error : rows.length ? rows.length + ' ' + uiText(locale, '个时区', 'zones') + ' · ' + localZone : c.emptyResultBody}
      </ToolStatus>
      <Center>
        <Card
          title={c.input}
          tools={(
            <button className="ws-icon-btn" type="button" title={nowLabel} aria-label={nowLabel} onClick={() => tool.setText(new Date().toISOString())}>
              <Icon name="clock" size={15} />
            </button>
          )}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '日期时间（ISO）', 'Date & time (ISO)')}</span>
              <input className="ws-input mono" value={tool.text} placeholder="2026-01-01T12:00:00Z" onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '本地时区', 'Local time zone')}: {localZone || '—'}</small>
            </label>
            <FieldControl tool={tool} locale={locale} name="zones" />
          </FieldGrid>
        </Card>
        <Card title={c.result} meta={rows.length ? rows.length + ' ' + specText(locale, 'Zones').toLowerCase() : undefined}>
          {rows.length ? (
            rows.map(([zone, value]) => <ResultRow key={zone} label={<span className="mono">{zone}</span>} value={value} mono={false} />)
          ) : (
            <div className="tk-empty-hint">{out || c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
