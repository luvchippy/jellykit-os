'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function parseLines(out: string): Record<string, string> {
  const map: Record<string, string> = {};
  for (const line of out.split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i > 0) map[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return map;
}

/** GCD & LCM: two integer inputs and a coprime check (T5). */
export default function GcdLcmPage({ locale }: PageProps) {
  const tool = useTool('gcd-lcm');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const map = parseLines(out);
  const gcd = map.gcd ?? '';
  const lcm = map.lcm ?? '';
  const parts = tool.text.split(/[,\s;]+/);
  const a = parts[0] ?? '';
  const b = parts[1] ?? '';
  const setA = (value: string) => tool.setText(value + (b !== '' ? ', ' + b : ''));
  const setB = (value: string) => tool.setText(a + (value !== '' ? ', ' + value : ''));
  const both = a !== '' && b !== '';
  const coprime = both && gcd === '1';
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : gcd ? 'ok' : undefined}>
        {tool.error ? tool.error : gcd ? 'gcd(' + a + ', ' + b + ') = ' + gcd + ' · lcm = ' + lcm : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '两个整数', 'Two integers')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '第一个整数', 'First integer')}</span>
              <input className="ws-input" type="number" step={1} value={a} onChange={(e) => setA(e.target.value)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '第二个整数', 'Second integer')}</span>
              <input className="ws-input" type="number" step={1} value={b} onChange={(e) => setB(e.target.value)} />
            </label>
          </FieldGrid>
        </Card>
        <Card title={c.result} meta={both ? a + ', ' + b : undefined}>
          {gcd ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile">
                <span>{uiText(locale, '最大公约数 GCD', 'Greatest common divisor')}</span>
                <strong className="mono" style={{ fontSize: 28 }}>{gcd}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '最小公倍数 LCM', 'Least common multiple')}</span>
                <strong className="mono" style={{ fontSize: 28 }}>{lcm}</strong>
              </div>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '互质判断', 'Coprime')}</span>
                <strong>{coprime ? uiText(locale, '互质（最大公约数为 1）', 'Coprime (GCD is 1)') : uiText(locale, '不互质', 'Not coprime')}</strong>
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
