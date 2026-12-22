'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Modulo Calculator: remainder from the spec, true modulo and integer quotient side by side (T5). */
export default function ModuloCalculatorPage({ locale }: PageProps) {
  const tool = useTool('modulo-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const a = Number(tool.text);
  const divisor = Number(tool.opts.divisor ?? 5);
  const valid = tool.text.trim() !== '' && Number.isFinite(a) && Number.isFinite(divisor) && divisor !== 0;
  const remainder = valid ? a % divisor : NaN;
  const modulo = valid ? ((a % divisor) + divisor) % divisor : NaN;
  const quotient = valid ? Math.trunc(a / divisor) : NaN;
  const specRemainder = out.includes('=') ? out.slice(out.indexOf('=') + 1).trim() : '';
  const help = uiText(locale, '除数不能为 0', 'Divisor cannot be 0');
  const same = valid && Math.abs(remainder - modulo) < 1e-12;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error || (out && !valid) ? 'warn' : valid && out ? 'ok' : undefined}>
        {tool.error ? tool.error : out && !valid ? help : valid && out ? out : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '被除数与除数', 'Dividend & divisor')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '被除数', 'Dividend')}</span>
              <input className="ws-input" type="number" step={1} value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="divisor" />
          </FieldGrid>
        </Card>
        <Card title={c.result} meta={valid ? tool.text + ' mod ' + divisor : undefined}>
          {valid && out ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile">
                <span>{uiText(locale, '取余 (a % b)', 'Remainder (a % b)')}</span>
                <strong className="mono" style={{ fontSize: 26 }}>{specRemainder || String(remainder)}</strong>
                <small>{uiText(locale, '与 JS 取余一致', 'matches JS remainder')}</small>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '取模 (非负)', 'Modulo (non-negative)')}</span>
                <strong className="mono" style={{ fontSize: 26 }}>{String(modulo)}</strong>
                <small>{uiText(locale, '结果符号跟随除数', 'sign follows the divisor')}</small>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '整数商', 'Integer quotient')}</span>
                <strong className="mono" style={{ fontSize: 26 }}>{String(quotient)}</strong>
                <small>{uiText(locale, '向零截断', 'truncated toward zero')}</small>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '取模与取余', 'Modulo vs remainder')}</span>
                <strong>{same ? uiText(locale, '两者一致', 'Identical') : uiText(locale, '相差 ' + Math.abs(divisor), 'Differ by ' + Math.abs(divisor))}</strong>
                <small>{quotient} × {divisor} + {remainder} = {a}</small>
              </div>
            </div>
          ) : (
            <div className="tk-empty-hint">{out && !valid ? help : c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
