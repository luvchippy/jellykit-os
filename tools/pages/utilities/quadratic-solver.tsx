'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, FieldGrid, PageProps, ResultPre, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const fmt = (n: number): string => {
  if (!Number.isFinite(n)) return '—';
  const rounded = Number(n.toFixed(6));
  return String(rounded);
};

/** Quadratic Equation Solver: real and complex roots of ax² + bx + c = 0 (T5). */
export default function QuadraticSolverPage({ locale }: PageProps) {
  const tool = useTool('quadratic-solver');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const raw = tool.text.trim().split(/[,\s;]+/);
  const cells = [raw[0] ?? '', raw[1] ?? '', raw[2] ?? ''];
  const setCell = (index: number, value: string) => {
    const next = [...cells];
    next[index] = value;
    tool.setText(next.join(' ').replace(/\s+/g, ' ').trim());
  };
  const a = cells[0] === '' ? 0 : Number(cells[0]);
  const b = cells[1] === '' ? 0 : Number(cells[1]);
  const cc = cells[2] === '' ? 0 : Number(cells[2]);
  const out = tool.result?.text ?? '';
  const m = out.match(/x₁ = ([^\n]+)\nx₂ = ([^\n]+)\ndiscriminant = ([^\n]+)/);
  const noReal = out.startsWith('No real roots');
  const disc = Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(cc) ? b * b - 4 * a * cc : NaN;
  const linear = a === 0 && b !== 0 ? -cc / b : null;
  const hasInput = tool.text.trim() !== '' && raw.length >= 3 && Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(cc);
  const re = a !== 0 ? -b / (2 * a) : 0;
  const im = a !== 0 && disc < 0 ? Math.sqrt(-disc) / Math.abs(2 * a) : 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error || (hasInput && a === 0) ? 'warn' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : a === 0 && hasInput ? uiText(locale, 'a 不能为 0，这是线性方程', 'a cannot be 0 — this is a linear equation') : out || c.emptyResultBody}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '系数', 'Coefficients')} meta="ax² + bx + c = 0">
          <FieldGrid cols={3}>
            <label className="ws-field">
              <span className="ws-field-label">a</span>
              <input className="ws-input" type="number" value={cells[0]} onChange={(e) => setCell(0, e.target.value)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">b</span>
              <input className="ws-input" type="number" value={cells[1]} onChange={(e) => setCell(1, e.target.value)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">c</span>
              <input className="ws-input" type="number" value={cells[2]} onChange={(e) => setCell(2, e.target.value)} />
            </label>
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {hasInput && a !== 0 && (m || noReal) ? (
            <>
              <div className="tk-result-grid" style={{ padding: 14 }}>
                <div className="tk-result-tile tk-result-tile--wide">
                  <span>{uiText(locale, '方程', 'Equation')}</span>
                  <strong className="mono">{fmt(a) + 'x² ' + (b < 0 ? '− ' : '+ ') + fmt(Math.abs(b)) + 'x ' + (cc < 0 ? '− ' : '+ ') + fmt(Math.abs(cc)) + ' = 0'}</strong>
                </div>
                {noReal ? (
                  <>
                    <div className="tk-result-tile">
                      <span>x₁ · {uiText(locale, '复根', 'Complex root')}</span>
                      <strong className="mono">{fmt(re) + ' + ' + fmt(im) + 'i'}</strong>
                    </div>
                    <div className="tk-result-tile">
                      <span>x₂ · {uiText(locale, '复根', 'Complex root')}</span>
                      <strong className="mono">{fmt(re) + ' − ' + fmt(im) + 'i'}</strong>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="tk-result-tile">
                      <span>x₁</span>
                      <strong className="mono">{m ? m[1] : '—'}</strong>
                    </div>
                    <div className="tk-result-tile">
                      <span>x₂</span>
                      <strong className="mono">{m ? m[2] : '—'}</strong>
                    </div>
                  </>
                )}
                <div className="tk-result-tile tk-result-tile--wide">
                  <span>{uiText(locale, '判别式', 'Discriminant')}</span>
                  <strong className="mono">{Number.isFinite(disc) ? fmt(disc) : '—'}</strong>
                  <small>{disc > 0 ? uiText(locale, '两个不同实根', 'two distinct real roots') : disc === 0 ? uiText(locale, '一个重实根', 'one repeated real root') : uiText(locale, '无实根，为共轭复根', 'no real roots — conjugate complex roots')}</small>
                </div>
              </div>
            </>
          ) : linear !== null && hasInput ? (
            <>
              <div className="tk-result-grid" style={{ padding: 14 }}>
                <div className="tk-result-tile tk-result-tile--wide">
                  <span>{uiText(locale, '线性方程根', 'Linear root')}</span>
                  <strong className="mono">x = {fmt(linear)}</strong>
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
