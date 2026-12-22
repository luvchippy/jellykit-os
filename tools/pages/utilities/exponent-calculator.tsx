'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return '—';
  return Number(n.toPrecision(10)).toString();
}

function nthRoot(base: number, exp: number): number | null {
  if (!Number.isFinite(base) || !Number.isFinite(exp) || exp === 0) return null;
  if (base >= 0) return Math.pow(base, 1 / exp);
  if (Math.abs(exp % 2) === 1) return -Math.pow(-base, 1 / exp);
  return null;
}

/** Exponent & Root Calculator: power from the spec plus the matching n-th root (T5). */
export default function ExponentCalculatorPage({ locale }: PageProps) {
  const tool = useTool('exponent-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const base = Number(tool.text);
  const exp = Number(tool.opts.exp ?? 10);
  const valid = tool.text.trim() !== '' && Number.isFinite(base) && Number.isFinite(exp);
  const root = valid ? nthRoot(base, exp) : null;
  const powerNum = Number(out);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : valid && out ? 'ok' : undefined}>
        {tool.error ? tool.error : valid && out ? tool.text + ' ^ ' + exp + ' = ' + out : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '幂与方根', 'Power & root')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '底数', 'Base')}</span>
              <input className="ws-input" type="number" step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="exp" />
          </FieldGrid>
        </Card>
        <Card title={c.result} meta={valid ? tool.text + ' ^ ' + exp : undefined}>
          {valid && out ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '乘方结果', 'Power')}</span>
                <strong className="mono" style={{ fontSize: 28 }}>{out}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, 'n 次方根', 'n-th root')}</span>
                <strong className="mono">{root === null ? '—' : formatNumber(root)}</strong>
                <small>{tool.text + ' ^ (1/' + exp + ')'}</small>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '科学计数法', 'Scientific notation')}</span>
                <strong className="mono">{Number.isFinite(powerNum) ? powerNum.toExponential(6) : '—'}</strong>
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
