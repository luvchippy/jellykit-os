'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function parseRows(text: string): { unit: string; value: string }[] {
  return text
    .split(/\r?\n/)
    .map((line) => {
      const i = line.indexOf(': ');
      return i < 0 ? { unit: line.trim(), value: '' } : { unit: line.slice(0, i).trim(), value: line.slice(i + 2).trim() };
    })
    .filter((row) => row.unit && row.value !== '');
}

/** Length Converter: one length value and source unit, every length unit as a tile (T5). */
export default function LengthConverterPage({ locale }: PageProps) {
  const tool = useTool('length-converter');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const rows = parseRows(out);
  const from = String(tool.opts.from ?? 'cm');
  const value = Number(tool.text);
  const valid = tool.text.trim() !== '' && Number.isFinite(value);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={rows.length ? 'ok' : undefined}>
        {tool.error
          ? tool.error
          : rows.length
            ? tool.text + ' ' + from + ' · ' + rows.length + ' ' + uiText(locale, '个单位', 'units')
            : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '长度换算', 'Convert length')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '数值', 'Value')}</span>
              <input className="ws-input" type="number" step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="from" />
          </FieldGrid>
        </Card>
        <Card title={c.result} meta={rows.length ? tool.text + ' ' + from : undefined}>
          {rows.length ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              {rows.map((row) => (
                <div className="tk-result-tile" key={row.unit}>
                  <span>{row.unit === from ? row.unit + ' · ' + uiText(locale, '原单位', 'source') : row.unit}</span>
                  <strong className="mono">{row.value}</strong>
                </div>
              ))}
            </div>
          ) : (
            <div className="tk-empty-hint">{valid ? c.emptyResultBody : c.inputPlaceholder}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
