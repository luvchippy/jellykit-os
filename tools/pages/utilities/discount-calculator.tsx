'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function readValue(text: string, key: string): string {
  const line = text.split(/\r?\n/).find((l) => l.startsWith(key + ': '));
  return line ? line.slice(key.length + 2).trim() : '';
}

/** Discount Calculator: sale price and savings, with an optional extra stacked discount (T5). */
export default function DiscountCalculatorPage({ locale }: PageProps) {
  const tool = useTool('discount-calculator');
  const c = wsCopy(locale);
  const [extraText, setExtraText] = useState('0');
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const finalPrice = readValue(out, 'final');
  const saved = readValue(out, 'you save');
  const price = Number(tool.text) || 0;
  const percent = Number(tool.opts.percent ?? 20);
  const extra = Math.max(0, Math.min(100, Number(extraText) || 0));
  const finalNum = Number(finalPrice);
  const stackedFinal = Number.isFinite(finalNum) && finalNum > 0 ? finalNum * (1 - extra / 100) : 0;
  const stackedSaved = price - stackedFinal;
  const lang = locale === 'zh' ? 'zh-CN' : locale;
  const fmt = (value: number) => new Intl.NumberFormat(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
  const hasResult = Boolean(finalPrice);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={hasResult ? 'ok' : undefined}>
        {tool.error ? tool.error : hasResult ? finalPrice + ' · ' + uiText(locale, '节省', 'save') + ' ' + saved : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '原价与折扣', 'Price & discount')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '原价', 'Original price')}</span>
              <input
                className="ws-input"
                type="number"
                min={0}
                step="0.01"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
              />
            </label>
            <FieldControl tool={tool} locale={locale} name="percent" />
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '额外折扣 %', 'Extra discount %')}</span>
              <input
                className="ws-input"
                type="number"
                min={0}
                max={100}
                step="0.1"
                value={extraText}
                onChange={(e) => setExtraText(e.target.value)}
              />
            </label>
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {hasResult ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '折后价', 'Final price')}</span>
                <strong className="mono" style={{ fontSize: 28 }}>{finalPrice}</strong>
                <small>{percent + '% ' + uiText(locale, '折扣', 'off') + ' · ' + uiText(locale, '原价', 'original') + ' ' + fmt(price)}</small>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '节省金额', 'You save')}</span>
                <strong className="mono">{saved}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '原价', 'Original price')}</span>
                <strong className="mono">{fmt(price)}</strong>
              </div>
              {extra > 0 ? (
                <>
                  <div className="tk-result-tile tk-result-tile--wide">
                    <span>{uiText(locale, '叠加折扣后', 'After stacked discount')}</span>
                    <strong className="mono" style={{ fontSize: 26 }}>{fmt(stackedFinal)}</strong>
                    <small>{uiText(locale, '再打', 'extra') + ' ' + extra + '% ' + uiText(locale, '折扣', 'off')}</small>
                  </div>
                  <div className="tk-result-tile tk-result-tile--wide">
                    <span>{uiText(locale, '总共节省', 'Total saved')}</span>
                    <strong className="mono">{fmt(stackedSaved)}</strong>
                  </div>
                </>
              ) : null}
            </div>
          ) : (
            <div className="tk-empty-hint">{out || c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
