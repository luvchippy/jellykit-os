'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const LABELS: Record<string, string> = { mps: 'm/s', kph: 'km/h', mph: 'mph', kn: 'knot', fps: 'ft/s' };

/** Speed Converter: convert one speed into every supported unit (T5). */
export default function SpeedConverterPage({ locale }: PageProps) {
  const tool = useTool('speed-converter');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const rows = out.split('\n')
    .map((line) => { const i = line.indexOf(':'); return i > 0 ? [line.slice(0, i).trim(), line.slice(i + 1).trim()] as [string, string] : null; })
    .filter((row): row is [string, string] => row !== null);
  const from = String(tool.opts.from ?? 'kph');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? tool.text + ' ' + (LABELS[from] ?? from) : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '速度', 'Speed')}>
          <FieldGrid cols={2}>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '数值', 'Value')}</span>
              <input className="ws-input" type="number" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="from" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {rows.length ? (
            <div className="tk-result-grid" style={{ padding: 14 }}>
              {rows.map(([unit, value]) => (
                <div key={unit} className="tk-result-tile" style={unit === from ? { borderColor: 'var(--accent)' } : undefined}>
                  <span>{specText(locale, LABELS[unit] ?? unit)}{unit === from ? ' · ' + uiText(locale, '原单位', 'source') : ''}</span>
                  <strong className="mono">{value}</strong>
                </div>
              ))}
            </div>
          ) : (
            <div className="tk-empty-hint">{out || c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
