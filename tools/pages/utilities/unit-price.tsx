'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Unit Price Comparison: price divided by quantity (g, ml or pieces) in one clear tile (T5). */
export default function UnitPricePage({ locale }: PageProps) {
  const tool = useTool('unit-price');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const m = out.match(/unit price:\s*([^\s]+)/);
  const unitPrice = m?.[1] ?? '';
  const price = Number(tool.text);
  const qty = Number(tool.opts.qty ?? 0);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out || c.emptyResultBody}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Price')}</span>
              <input className="ws-input" type="number" min={0} step="0.01" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="qty" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {out ? (
            <div className="tk-result-grid tk-card-body--pad">
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '单价', 'Unit price')}</span>
                <strong className="mono">{unitPrice || '—'}</strong>
                <small>{uiText(locale, '每单位（克 / 毫升 / 件）的价格', 'Price per unit (g / ml / piece)')}</small>
              </div>
              <div className="tk-result-tile">
                <span>{specText(locale, 'Price')}</span>
                <strong className="mono">{Number.isFinite(price) ? price.toFixed(2) : '—'}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{specText(locale, 'Quantity')}</span>
                <strong className="mono">{qty || '—'}</strong>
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
