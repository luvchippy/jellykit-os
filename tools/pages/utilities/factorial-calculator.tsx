'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldGrid, PageProps, ResultPre, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Factorial Calculator: exact n! from the spec, shown with digit count (T5). */
export default function FactorialCalculatorPage({ locale }: PageProps) {
  const tool = useTool('factorial-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const raw = Number(tool.text);
  const valid = tool.text.trim() !== '' && Number.isFinite(raw);
  const n = Math.min(170, Math.max(0, Math.floor(raw || 0)));
  const capped = valid && raw > 170;
  const negative = valid && raw < 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={capped || negative ? 'warn' : out ? 'ok' : undefined}>
        {tool.error
          ? tool.error
          : out
            ? n + '! · ' + out.length + ' ' + uiText(locale, '位数字', 'digits') + (capped ? ' · ' + uiText(locale, '已限制到 170', 'capped at 170') : '')
            : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '阶乘输入', 'Factorial input')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '整数 n', 'Integer n')}</span>
              <input className="ws-input" type="number" min={0} max={170} step={1} value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '支持 0–170 的精确整数阶乘', 'Exact integer factorial for 0–170')}</small>
            </label>
          </FieldGrid>
        </Card>
        <Card title={c.result} meta={out ? n + '!' : undefined}>
          {out ? (
            <>
              <div className="tk-result-grid" style={{ padding: 16 }}>
                <div className="tk-result-tile">
                  <span>{uiText(locale, '阶乘', 'Factorial')}</span>
                  <strong className="mono">{n}!</strong>
                </div>
                <div className="tk-result-tile">
                  <span>{uiText(locale, '位数', 'Digits')}</span>
                  <strong className="mono">{out.length}</strong>
                </div>
                <div className="tk-result-tile tk-result-tile--wide">
                  <span>{uiText(locale, '精确结果', 'Exact value')}</span>
                  <strong className="mono" style={{ fontSize: 16, wordBreak: 'break-word' }}>{out.length > 40 ? out.slice(0, 40) + '…' : out}</strong>
                </div>
              </div>
              <ResultPre>{out}</ResultPre>
            </>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
