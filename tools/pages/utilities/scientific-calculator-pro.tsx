'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface HistoryItem { expr: string; value: string }

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 170) return NaN;
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

function choose(n: number, r: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) return NaN;
  let result = 1;
  for (let i = 1; i <= r; i++) result = (result * (n - r + i)) / i;
  return Math.round(result);
}

/** Expand factorial / combination / caret expressions the spec engine does not cover. */
function evalSpecial(expression: string): string | null {
  if (!/[!^]|\bC\(/.test(expression)) return null;
  let expr = expression.replace(/\bnCr\(/g, 'C(');
  const comb = /C\(\s*([^(),]+?)\s*,\s*([^(),]+?)\s*\)/;
  for (let i = 0; i < 20 && comb.test(expr); i++) {
    expr = expr.replace(comb, (_match: string, a: string, b: string) => String(choose(Number(a), Number(b))));
  }
  const fact = /(\d+(?:\.\d+)?)\s*!/;
  for (let i = 0; i < 20 && fact.test(expr); i++) {
    expr = expr.replace(fact, (_match: string, a: string) => String(factorial(Number(a))));
  }
  const js = expr
    .replace(/\bpi\b/g, 'Math.PI')
    .replace(/\bsin\(/g, 'Math.sin(')
    .replace(/\bcos\(/g, 'Math.cos(')
    .replace(/\btan\(/g, 'Math.tan(')
    .replace(/\bsqrt\(/g, 'Math.sqrt(')
    .replace(/\blog\(/g, 'Math.log10(')
    .replace(/\bln\(/g, 'Math.log(')
    .replace(/\babs\(/g, 'Math.abs(')
    .replace(/\^/g, '**');
  try {
    const value = Function('"use strict"; return (' + js + ')')();
    return String(value);
  } catch {
    return 'Invalid expression';
  }
}

const DISPLAY: Record<string, string> = { 'sqrt(': '√(', pi: 'π', 'C(': 'nCr' };
const INSERT: Record<string, string> = { '÷': '/', '×': '*', '−': '-', '^': '**' };

/** Scientific Calculator Pro: trig/log/power keypad, factorial, nCr, memory and history (T5). */
export default function ScientificCalculatorProPage({ locale }: PageProps) {
  const tool = useTool('scientific-calculator-pro');
  const c = wsCopy(locale);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [memory, setMemory] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const pending = useRef(false);
  const pendingExpr = useRef('');

  useEffect(() => {
    if (!pending.current) return;
    pending.current = false;
    const value = tool.result?.text;
    if (value === undefined || tool.result?.tone === 'error' || value === 'Invalid expression') return;
    if (pendingExpr.current) {
      setHistory((prev) => [{ expr: pendingExpr.current, value }, ...prev].slice(0, 24));
    }
  }, [tool.result]);

  if (!tool.spec) return <ToolLoading />;
  const special = evalSpecial(tool.text);
  const engineOut = tool.result?.text ?? '';
  const out = special !== null ? special : engineOut;
  const invalid = out === 'Invalid expression' || (special === null && tool.result?.tone === 'error');

  const evaluate = () => {
    const expr = tool.text.trim();
    if (!expr) return;
    const local = evalSpecial(expr);
    if (local !== null) {
      if (local !== 'Invalid expression' && Number.isFinite(Number(local))) {
        setHistory((prev) => [{ expr, value: local }, ...prev].slice(0, 24));
      }
      return;
    }
    pendingExpr.current = expr;
    pending.current = true;
    void tool.run();
  };
  const press = (key: string) => {
    if (key === 'C') { tool.setText(''); return; }
    if (key === '⌫') { tool.setText(tool.text.slice(0, -1)); return; }
    if (key === '=') { evaluate(); return; }
    if (key === 'M+') {
      const value = Number(out);
      if (out && !invalid && Number.isFinite(value)) setMemory(value);
      return;
    }
    if (key === 'MR') {
      if (memory !== null) tool.setText(tool.text + String(memory));
      return;
    }
    if (key === 'MC') { setMemory(null); return; }
    tool.setText(tool.text + (INSERT[key] ?? key));
  };
  const copy = async () => {
    if (!out) return;
    const ok = await copyText(out);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };
  const exportResult = () => {
    if (!out) return;
    downloadBlob(new Blob([out], { type: 'text/plain;charset=utf-8' }), 'scientific-calculator-pro.txt');
  };
  const rows: string[][] = [
    ['sin(', 'cos(', 'tan(', 'ln('],
    ['log(', 'sqrt(', 'abs(', 'pi'],
    ['7', '8', '9', '÷'],
    ['4', '5', '6', '×'],
    ['1', '2', '3', '−'],
    ['0', '.', '(', ')'],
    ['C', '⌫', '^', '!'],
    ['C(', 'M+', 'MR', 'MC'],
    ['='],
  ];
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" onClick={() => void copy()} disabled={!out}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
        </button>
        <button className="ws-act ws-act-primary" type="button" onClick={exportResult} disabled={!out}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error || invalid ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : invalid ? uiText(locale, '表达式无效', 'Invalid expression') : out ? tool.text.trim() + ' = ' + out : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '表达式', 'Expression')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => tool.setText('')}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input
              className="ws-input mono"
              style={{ height: 46, fontSize: 18 }}
              value={tool.text}
              placeholder="sin(pi/2)"
              onChange={(e) => tool.setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); evaluate(); } }}
              spellCheck={false}
            />
            <div className="tk-result-tile tk-result-tile--wide" style={{ background: 'var(--field)', border: '0' }}>
              <span>{c.result}</span>
              <strong className="mono" style={{ fontSize: 'clamp(26px, 5vw, 36px)', color: invalid ? '#c0392b' : undefined }}>{tool.busy ? c.running : (out || '—')}</strong>
              {special !== null && <small>{uiText(locale, '阶乘、乘方与组合数在本机展开计算', 'Factorial, powers and combinations are expanded locally')}</small>}
            </div>
            <div className="tk-result-row" style={{ padding: '8px 0', borderBottom: 0 }}>
              <span>{uiText(locale, '存储 M', 'Memory M')}</span>
              <strong className="mono">{memory !== null ? memory : '—'}</strong>
            </div>
          </div>
        </Card>
        <Card title={uiText(locale, '键盘', 'Keypad')}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8, padding: 16 }}>
            {rows.flat().map((key) => (
              <button
                key={key}
                className={'btn' + (key === '=' ? ' btn-primary' : '')}
                type="button"
                onClick={() => press(key)}
                style={{ height: 42, gridColumn: key === '=' ? '1 / -1' : undefined, fontSize: 14, padding: 0 }}
              >
                {DISPLAY[key] ?? key}
              </button>
            ))}
          </div>
        </Card>
        <Card
          title={uiText(locale, '历史记录', 'History')}
          meta={history.length > 0 ? String(history.length) : undefined}
          tools={history.length > 0 ? (
            <button className="ws-icon-btn" type="button" title={uiText(locale, '清空历史', 'Clear history')} aria-label={uiText(locale, '清空历史', 'Clear history')} onClick={() => setHistory([])}>
              <Icon name="trash" size={15} />
            </button>
          ) : undefined}
        >
          {history.length === 0 ? (
            <div className="tk-empty-hint">{uiText(locale, '按 = 计算后，算式会记录在这里', 'Press = to record a calculation here')}</div>
          ) : history.map((item, index) => (
            <button
              key={index}
              type="button"
              onClick={() => tool.setText(item.expr)}
              style={{ display: 'flex', justifyContent: 'space-between', gap: 12, width: '100%', padding: '10px 14px', border: 0, borderBottom: '1px solid var(--edge)', background: 'transparent', color: 'var(--ink)', fontSize: 13, textAlign: 'start', cursor: 'pointer' }}
            >
              <span className="mono">{item.expr}</span>
              <strong className="mono">{item.value}</strong>
            </button>
          ))}
        </Card>
      </Center>
    </>
  );
}
