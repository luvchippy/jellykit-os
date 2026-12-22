'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function readValue(text: string, key: string): string {
  const line = text.split(/\r?\n/).find((l) => l.startsWith(key + ': '));
  return line ? line.slice(key.length + 2).trim() : '';
}

/** DPI & Print Size: pixels and DPI -> inches, centimetres and millimetres (T5). */
export default function DpiCalculatorPage({ locale }: PageProps) {
  const tool = useTool('dpi-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const inches = readValue(out, 'inches');
  const cm = readValue(out, 'cm');
  const inchNum = Number(inches);
  const mm = Number.isFinite(inchNum) ? (inchNum * 25.4).toFixed(3) : '';
  const dpiValue = Number(tool.opts.dpi ?? 300);
  const hasResult = Boolean(inches);
  const tiles = [
    { label: uiText(locale, '英寸', 'Inches'), value: inches, wide: true },
    { label: uiText(locale, '厘米', 'Centimetres'), value: cm },
    { label: uiText(locale, '毫米', 'Millimetres'), value: mm },
    { label: 'DPI', value: String(dpiValue) },
    { label: uiText(locale, '像素', 'Pixels'), value: tool.text },
  ];
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={hasResult ? 'ok' : undefined}>
        {tool.error ? tool.error : hasResult ? tool.text + ' px @ ' + dpiValue + ' DPI = ' + inches + ' in' : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '像素与 DPI', 'Pixels & DPI')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '像素', 'Pixels')}</span>
              <input
                className="ws-input"
                type="number"
                min={0}
                step="any"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
              />
            </label>
            <FieldControl tool={tool} locale={locale} name="dpi" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {hasResult ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              {tiles.map((tile) => (
                <div className={'tk-result-tile' + (tile.wide ? ' tk-result-tile--wide' : '')} key={tile.label}>
                  <span>{tile.label}</span>
                  <strong className="mono">{tile.value || '—'}</strong>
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
