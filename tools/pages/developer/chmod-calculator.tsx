'use client';

import { Fragment, useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const BITS = [4, 2, 1];

function parseMode(value: string): { special: number; digits: number[] } {
  const clean = value.replace(/[^0-7]/g, '');
  const special = clean.length >= 4 ? Number(clean[0]) : 0;
  const digits = clean.slice(-3).padStart(3, '0').split('').map(Number);
  return { special, digits };
}

function buildMode(special: number, digits: number[]): string {
  return (special > 0 ? String(special) : '') + digits.join('');
}

function symbolicOf(digits: number[]): string {
  return digits.map((digit) => BITS.map((bit, i) => (digit & bit ? 'rwx'[i] : '-')).join('')).join('');
}

/** chmod calculator: permission checkboxes, octal input, symbolic output and umask (T5). */
export default function ChmodCalculatorPage({ locale }: PageProps) {
  const tool = useTool('chmod-calculator');
  const c = wsCopy(locale);
  const [mode, setMode] = useState('755');

  useEffect(() => {
    tool.setText(mode);
  }, [mode, tool.setText]);

  if (!tool.spec) return <ToolLoading />;

  const { special, digits } = parseMode(mode);
  const out = tool.result?.text ?? '';
  const octalOut = out.match(/^octal:\s*(\S+)/m)?.[1] ?? '';
  const symbolic = out.match(/^symbolic:\s*(\S+)/m)?.[1] ?? symbolicOf(digits);
  const invalid = Boolean(out) && !octalOut;
  const umaskDigits = digits.map((d) => 7 - d);
  const umask = umaskDigits.join('');
  const specialFlags = [
    special & 4 ? 'setuid' : '',
    special & 2 ? 'setgid' : '',
    special & 1 ? 'sticky' : '',
  ].filter(Boolean);

  const toggle = (row: number, bit: number) => {
    const next = [...digits];
    next[row] = next[row] ^ bit;
    setMode(buildMode(special, next));
  };
  const toggleSpecial = (bit: number) => setMode(buildMode(special ^ bit, digits));

  const rows: [number, string][] = [
    [0, uiText(locale, '所有者', 'Owner')],
    [1, uiText(locale, '用户组', 'Group')],
    [2, uiText(locale, '其他人', 'Other')],
  ];
  const columns: [number, string][] = [
    [4, uiText(locale, '读', 'Read')],
    [2, uiText(locale, '写', 'Write')],
    [1, uiText(locale, '执行', 'Execute')],
  ];

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error || invalid ? 'error' : octalOut ? 'ok' : undefined}>
        {tool.error ? tool.error : invalid ? out : octalOut ? 'chmod ' + octalOut + ' · ' + symbolic : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '权限', 'Permissions')}>
          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(80px, 1fr) repeat(3, minmax(56px, auto))', gap: '10px 12px', alignItems: 'center', maxWidth: 420 }}>
              <span />
              {columns.map(([bit, label]) => (
                <span key={bit} style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--ink-3)', textAlign: 'center' }}>{label}</span>
              ))}
              {rows.map(([index, name]) => (
                <Fragment key={index}>
                  <span style={{ fontSize: 13, fontWeight: 700 }}>{name}</span>
                  {columns.map(([bit, label]) => (
                    <input
                      key={bit}
                      type="checkbox"
                      style={{ width: 17, height: 17, justifySelf: 'center', accentColor: 'var(--accent)' }}
                      checked={(digits[index] & bit) !== 0}
                      onChange={() => toggle(index, bit)}
                      aria-label={name + ' ' + label}
                    />
                  ))}
                </Fragment>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              {([[4, 'setuid'], [2, 'setgid'], [1, 'sticky']] as [number, string][]).map(([bit, name]) => (
                <label key={name} className="t4-check">
                  <input type="checkbox" checked={(special & bit) !== 0} onChange={() => toggleSpecial(bit)} />
                  {name}
                </label>
              ))}
            </div>
            <label className="ws-field" style={{ maxWidth: 180 }}>
              <span className="ws-field-label">{uiText(locale, '八进制', 'Octal')}</span>
              <input
                className="ws-input mono"
                value={mode}
                onChange={(e) => setMode(e.target.value.replace(/[^0-7]/g, '').slice(0, 4))}
                inputMode="numeric"
                spellCheck={false}
                placeholder="755"
              />
            </label>
          </div>
        </Card>
        <Card title={c.result} meta={octalOut ? 'chmod ' + octalOut : undefined}>
          {octalOut ? (
            <>
              <div className="tk-result-grid" style={{ padding: 14 }}>
                <div className="tk-result-tile"><span>{uiText(locale, '八进制', 'Octal')}</span><strong className="mono">{octalOut}</strong></div>
                <div className="tk-result-tile"><span>{uiText(locale, '符号表示', 'Symbolic')}</span><strong className="mono">{symbolic}</strong></div>
                <div className="tk-result-tile"><span>umask</span><strong className="mono">{umask} ({symbolicOf(umaskDigits)})</strong></div>
                <div className="tk-result-tile"><span>{uiText(locale, '特殊位', 'Special bits')}</span><strong className="mono">{specialFlags.length ? specialFlags.join(', ') : '—'}</strong></div>
              </div>
              <pre className="tk-code">{out}</pre>
            </>
          ) : (
            <div className="tk-empty-hint">{out || (tool.busy ? c.running : c.emptyResultBody)}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
