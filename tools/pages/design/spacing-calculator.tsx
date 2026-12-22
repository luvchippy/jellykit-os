'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, FieldControl, FieldGrid, PageProps, ResultPre, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Spacing Calculator: base unit + steps, visualised as proportional bars with the CSS variables output (T5). */
export default function SpacingCalculatorPage({ locale }: PageProps) {
  const tool = useTool('spacing-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;

  const out = tool.result?.text ?? '';
  const rows = out.split(/\r?\n/).map((line) => {
    const m = line.match(/^--space-(\d+):\s*([\d.]+)px;?$/);
    return m ? { name: '--space-' + m[1], px: Number(m[2]) } : null;
  }).filter((row): row is { name: string; px: number } => row !== null);
  const maxPx = Math.max(1, ...rows.map((row) => row.px));
  const base = Number(tool.text) || 0;

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? rows.length + ' ' + uiText(locale, '级 · 基础', 'steps · base') + ' ' + base + 'px' : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '间距参数', 'Spacing parameters')} meta={specText(locale, 'Steps') + ' · ' + tool.opts.steps}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '基础间距 (px)', 'Base spacing (px)')}</span>
              <input
                className="ws-input"
                type="number"
                inputMode="decimal"
                min={1}
                step="any"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                placeholder="4"
              />
            </label>
            <FieldControl tool={tool} locale={locale} name="steps" />
          </FieldGrid>
          <div className="tk-toolbar" style={{ padding: '0 16px 16px', gap: 6 }}>
            {[2, 4, 8].map((value) => (
              <button key={value} className="chip-btn" type="button" data-active={base === value} onClick={() => tool.setText(String(value))}>{value}px</button>
            ))}
          </div>
        </Card>
        <Card title={c.result} meta={out ? rows.length + ' ' + uiText(locale, '个变量', 'variables') : undefined}>
          {out ? (
            <>
              <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {rows.map((row) => (
                  <div key={row.name} style={{ display: 'grid', gridTemplateColumns: '84px minmax(0, 1fr) 62px', alignItems: 'center', gap: 10 }}>
                    <span className="mono" style={{ fontSize: 12, color: 'var(--ink-3)' }}>{row.name}</span>
                    <span style={{ height: 12, borderRadius: 6, background: 'var(--accent)', opacity: 0.85, width: Math.max(3, (row.px / maxPx) * 100) + '%' }} />
                    <strong className="mono" style={{ fontSize: 12, textAlign: 'end' }}>{row.px}px</strong>
                  </div>
                ))}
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
