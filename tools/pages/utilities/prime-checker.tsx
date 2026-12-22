'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function isPrime(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  if (n < 4) return true;
  if (n % 2 === 0) return false;
  for (let i = 3; i * i <= n; i += 2) if (n % i === 0) return false;
  return true;
}

function nextPrime(n: number): number {
  let candidate = Math.max(2, Math.floor(n) + 1);
  while (!isPrime(candidate)) candidate += 1;
  return candidate;
}

/** Prime Number Checker: verdict, factorization and next prime (T5). */
export default function PrimeCheckerPage({ locale }: PageProps) {
  const tool = useTool('prime-checker');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const lines = out.split(/\r?\n/);
  const first = lines[0] ?? '';
  const verdictLine = first.endsWith('is prime') ? (uiText(locale, '是质数', 'Prime')) : uiText(locale, '不是质数', 'Not prime');
  const factors = out.split('factorization:')[1]?.trim() ?? '';
  const raw = Number(tool.text);
  const valid = tool.text.trim() !== '' && Number.isInteger(raw);
  const n = valid ? raw : 0;
  const next = valid && n < 1e9 ? nextPrime(n) : null;
  const help = uiText(locale, '请输入整数', 'Enter a whole number');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' || (out && !valid) ? 'warn' : valid && out ? 'ok' : undefined}>
        {tool.error ? tool.error : out && !valid ? help : valid && out ? first : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '待检测整数', 'Number to test')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '数字', 'Number')}</span>
              <input className="ws-input mono" type="number" step={1} value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
              <small>{uiText(locale, '例如 97、104729', 'e.g. 97, 104729')}</small>
            </label>
          </FieldGrid>
        </Card>
        <Card title={c.result} meta={valid ? String(n) : undefined}>
          {valid && out ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '质数判断', 'Primality')}</span>
                <strong style={{ fontSize: 26 }}>{verdictLine}</strong>
                <small>{n} {uiText(locale, '的质因数', 'factor check')}</small>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '质因数分解', 'Prime factorization')}</span>
                <strong className="mono" style={{ fontSize: 20 }}>{factors || '—'}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '下一个质数', 'Next prime')}</span>
                <strong className="mono" style={{ fontSize: 20 }}>{next === null ? '—' : String(next)}</strong>
                <small>{uiText(locale, '大于当前数字', 'Greater than this number')}</small>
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
