'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, FieldControl, FieldGrid, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

function simplify(a: number, b: number): string {
  if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) return '—';
  if (Number.isInteger(a) && Number.isInteger(b)) {
    const g = gcd(Math.abs(a), Math.abs(b)) || 1;
    return a / g + ' : ' + b / g;
  }
  return a + ' : ' + b;
}

/** Ratio Calculator: simplify a : b and scale it to a : b = x : c (T5). */
export default function RatioCalculatorPage({ locale }: PageProps) {
  const tool = useTool('ratio-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const a = tool.text.trim() === '' ? NaN : Number(tool.text);
  const b = Number(tool.opts.b ?? 4);
  const scale = Number(tool.opts.c ?? 9);
  const match = out.match(/^\s*(.+?):(.+?)\s*=\s*(.+?):(.+?)\s*$/);
  const x = match ? match[3] : '';
  const valid = Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(scale) && b !== 0 && match !== null;
  const decimal = Number.isFinite(a) && Number.isFinite(b) && b !== 0 ? (a / b).toFixed(4) : '—';
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : tool.result?.tone === 'error' ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out || c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '比例', 'Ratio')} meta="a : b = x : c">
          <FieldGrid cols={3}>
            <label className="ws-field">
              <span className="ws-field-label">a</span>
              <input className="ws-input" type="number" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="b" />
            <FieldControl tool={tool} locale={locale} name="c" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {valid ? (
            <>
              <div className="tk-result-grid" style={{ padding: 14 }}>
                <div className="tk-result-tile tk-result-tile--wide">
                  <span>{uiText(locale, '等价比例', 'Equivalent ratio')}</span>
                  <strong className="mono">{out}</strong>
                </div>
                <div className="tk-result-tile">
                  <span>{uiText(locale, '化简 a : b', 'Simplified a : b')}</span>
                  <strong className="mono">{simplify(a, b)}</strong>
                </div>
                <div className="tk-result-tile">
                  <span>{uiText(locale, '比值', 'Decimal value')}</span>
                  <strong className="mono">{decimal}</strong>
                </div>
              </div>
              <ResultRow label="x" value={x} />
              <ResultRow label={uiText(locale, '缩放倍数', 'Scale factor')} value={(Number.isFinite(scale) && b !== 0 ? (scale / b).toFixed(4) : '—') + ' ×'} />
            </>
          ) : (
            <div className="tk-empty-hint">{b === 0 ? uiText(locale, 'b 不能为 0', 'b cannot be 0') : out || c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
