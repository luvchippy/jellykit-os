'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const UNITS: { key: string; symbol: string; name: string }[] = [
  { key: 'C', symbol: '°C', name: 'Celsius' },
  { key: 'F', symbol: '°F', name: 'Fahrenheit' },
  { key: 'K', symbol: 'K', name: 'Kelvin' },
];

/** Temperature Converter: value + source scale, then one tile per destination scale (T5). */
export default function TemperatureConverterPage({ locale }: PageProps) {
  const tool = useTool('temperature-converter');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const values: Record<string, string> = {};
  for (const line of out.split('\n')) {
    const m = line.match(/^([CFK]):\s*(.+)$/);
    if (m) values[m[1]] = m[2];
  }
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? out.split('\n').map((line) => line.trim()).join(' · ') : c.emptyResultBody}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '数值', 'Value')}</span>
              <input className="ws-input" type="number" step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="from" />
          </FieldGrid>
        </Card>
        <Card title={c.result} meta={tool.opts.from ? String(tool.opts.from).toUpperCase() : undefined} bodyClassName="tk-card-body--pad">
          {out ? (
            <div className="tk-result-grid">
              {UNITS.map((unit) => (
                <div key={unit.key} className="tk-result-tile">
                  <span>{specText(locale, unit.name)}</span>
                  <strong className="mono">{values[unit.key] ?? '—'} <small>{unit.symbol}</small></strong>
                </div>
              ))}
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
