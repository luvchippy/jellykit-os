'use client';

import { useEffect, useRef } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** World Clock: live per-zone times, refreshed from the spec engine every second (T5 list). */
export default function WorldClockPage({ locale }: PageProps) {
  const tool = useTool('world-clock');
  const c = wsCopy(locale);
  const runRef = useRef(tool.run);
  runRef.current = tool.run;
  const ready = Boolean(tool.spec);

  useEffect(() => {
    if (!ready) return;
    void runRef.current();
    const id = window.setInterval(() => { void runRef.current(); }, 1000);
    return () => window.clearInterval(id);
  }, [ready]);

  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const rows: [string, string, string][] = [];
  for (const line of out.split('\n')) {
    const m = line.match(/^(.+?)\s+(\d{2}:\d{2})\s+(\S+)$/);
    if (m) rows.push([m[1].trim(), m[2], m[3]]);
  }
  const localZone = (() => {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ''; }
  })();
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false} />
      <ToolStatus tone={rows.length ? 'ok' : undefined}>
        {tool.error ? tool.error : rows.length ? rows.length + ' ' + uiText(locale, '个城市', 'cities') + ' · ' + localZone : c.emptyResultBody}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '世界时钟', 'World Clock')} meta={localZone}>
          {rows.length ? (
            rows.map(([zone, time, weekday]) => (
              <div key={zone} className="tk-result-row">
                <span className="mono">{zone}</span>
                <strong className="mono" style={{ fontSize: 16 }}>{time} <small className="tk-quiet">{weekday}</small></strong>
              </div>
            ))
          ) : (
            <div className="tk-empty-hint">{out || c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
