'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function parseRows(text: string): { unit: string; value: string }[] {
  return text
    .split(/\r?\n/)
    .map((line) => {
      const i = line.indexOf(': ');
      return i < 0 ? { unit: '', value: '' } : { unit: line.slice(0, i).trim(), value: line.slice(i + 2).trim() };
    })
    .filter((row) => row.unit && row.value);
}

function unitLabel(locale: string, unit: string): string {
  if (unit === 'b') return uiText(locale, '字节 (B)', 'Bytes (B)');
  return unit;
}

/** Bytes Converter: bytes in, binary and decimal byte units out (T5). */
export default function BytesConverterPage({ locale }: PageProps) {
  const tool = useTool('bytes-converter');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const rows = parseRows(out);
  const raw = Number(tool.text);
  const valid = tool.text.trim() !== '' && Number.isFinite(raw);
  const bits = valid ? new Intl.NumberFormat(locale === 'zh' ? 'zh-CN' : locale, { maximumFractionDigits: 0 }).format(raw * 8) : '';
  const kb = rows.find((row) => row.unit === 'KB')?.value ?? '';
  const mb = rows.find((row) => row.unit === 'MB')?.value ?? '';
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={rows.length ? 'ok' : undefined}>
        {tool.error ? tool.error : rows.length ? tool.text + ' B = ' + kb + ' KB = ' + mb + ' MB' : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '字节数', 'Bytes')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <div className="tk-form">
            <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
              <span className="ws-field-label">{uiText(locale, '字节数', 'Bytes')}</span>
              <input
                className="ws-input"
                type="number"
                min={0}
                step="any"
                placeholder="1048576"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
              />
            </label>
          </div>
        </Card>
        <Card title={c.result}>
          {rows.length ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              {rows.map((row) => (
                <div className={'tk-result-tile' + (row.unit === 'b' ? ' tk-result-tile--wide' : '')} key={row.unit}>
                  <span>{unitLabel(locale, row.unit)}</span>
                  <strong className="mono">{row.value}</strong>
                </div>
              ))}
              {valid ? (
                <div className="tk-result-tile">
                  <span>{uiText(locale, '比特 (bit)', 'Bits')}</span>
                  <strong className="mono">{bits}</strong>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
