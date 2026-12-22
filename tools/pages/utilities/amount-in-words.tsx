'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Amount in Words: cheque-style English words for a numeric amount (T5). */
export default function AmountInWordsPage({ locale }: PageProps) {
  const tool = useTool('amount-in-words');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const value = Number(tool.text);
  const valid = Number.isFinite(value) && tool.text.trim() !== '';
  const abs = Math.abs(value);
  const whole = Math.trunc(abs);
  const cents = Math.round((abs - whole) * 100);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={valid && out ? 'ok' : undefined}>
        {tool.error ? tool.error : out || c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '金额', 'Amount')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '金额', 'Amount')}</span>
              <input
                className="ws-input"
                type="text"
                inputMode="decimal"
                placeholder="1234.56"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
              />
            </label>
            <FieldControl tool={tool} locale={locale} name="currency" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {out ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '大写金额', 'Amount in words')}</span>
                <strong style={{ textTransform: 'capitalize' }}>{out}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '整数部分', 'Whole part')}</span>
                <strong className="mono">{String(whole)}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '小数部分', 'Cents')}</span>
                <strong className="mono">{String(cents).padStart(2, '0') + '/100'}</strong>
              </div>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{specText(locale, 'Currency')}</span>
                <strong>{String(tool.opts.currency ?? '')}</strong>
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
