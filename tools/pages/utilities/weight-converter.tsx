'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Weight Converter: one value converted into every weight unit as a tile grid (T5). */
export default function WeightConverterPage({ locale }: PageProps) {
  const tool = useTool('weight-converter');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const rows: [string, string][] = [];
  for (const line of out.split('\n')) {
    const m = line.match(/^([\w]+):\s*(.+)$/);
    if (m) rows.push([m[1], m[2]]);
  }
  const from = String(tool.opts.from ?? 'kg');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : rows.length ? 'ok' : undefined}>
        {tool.error ? tool.error : rows.length ? tool.text + ' ' + specText(locale, from) + ' → ' + rows.length + ' ' + uiText(locale, '个单位', 'units') : c.emptyResultBody}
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
        <Card title={specText(locale, 'Weight')} meta={tool.text + ' ' + specText(locale, from)}>
          {rows.length ? (
            <div className="tk-result-grid tk-card-body--pad">
              {rows.map(([unit, value]) => (
                <div key={unit} className="tk-result-tile">
                  <span>{specText(locale, unit)}</span>
                  <strong className="mono">{value}</strong>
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
