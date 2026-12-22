'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** VAT / GST / Sales Tax: add or extract tax from a price, shown as three tiles (T5). */
export default function VatCalculatorPage({ locale }: PageProps) {
  const tool = useTool('vat-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const map: Record<string, string> = {};
  for (const line of out.split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) map[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  const netInside = (map['from gross'] ?? '').replace(/^net\s*/, '');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? out.split('\n').join(' · ') : c.emptyResultBody}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Price')}</span>
              <input className="ws-input" type="number" min={0} step="0.01" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '输入不含税价格', 'Enter the net (tax-exclusive) price')}</small>
            </label>
            <FieldControl tool={tool} locale={locale} name="rate" />
          </FieldGrid>
        </Card>
        <Card title={c.result} meta={specText(locale, 'VAT %') + ' ' + String(tool.opts.rate ?? '') + '%'}>
          {out ? (
            <div className="tk-result-grid tk-card-body--pad">
              <div className="tk-result-tile">
                <span>{uiText(locale, '税额', 'Tax')}</span>
                <strong className="mono">{map.VAT ?? '—'}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '含税价', 'Gross')}</span>
                <strong className="mono">{map.gross ?? '—'}</strong>
              </div>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '按含税价反推净额', 'Net from gross')}</span>
                <strong className="mono">{netInside || '—'}</strong>
                <small>{uiText(locale, '若含税总价为', 'If the gross price is')} {Number(tool.text) || 0}</small>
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
