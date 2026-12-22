'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, FieldControl, FieldGrid, PageProps, ResultPre, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const RATIOS = [1.125, 1.2, 1.25, 1.333, 1.5, 1.618];

/** Type Scale: base size, ratio presets and a rendered size ladder alongside the engine output (T5). */
export default function TypeScalePage({ locale }: PageProps) {
  const tool = useTool('type-scale');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;

  const out = tool.result?.text ?? '';
  const rows = out.split(/\r?\n/).map((line) => {
    const m = line.match(/^([+-]?\d+):\s*([\d.]+)px\s*\/\s*([\d.]+)px$/);
    return m ? { level: m[1], size: Number(m[2]), line: Number(m[3]) } : null;
  }).filter((row): row is { level: string; size: number; line: number } => row !== null);
  const base = Number(tool.text) || 16;
  const ratio = Number(tool.opts.ratio ?? 1.25);

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? base + 'px · ' + ratio + '× · ' + tool.opts.steps + ' ' + uiText(locale, '级', 'steps') + ' → ' + rows.length + ' ' + uiText(locale, '档', 'sizes') : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '比例参数', 'Scale parameters')} meta={base + 'px × ' + ratio + '^n'}>
          <FieldGrid cols={3}>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '基础字号 (px)', 'Base size (px)')}</span>
              <input
                className="ws-input"
                type="number"
                inputMode="decimal"
                min={1}
                step="any"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                placeholder="16"
              />
            </label>
            <FieldControl tool={tool} locale={locale} name="ratio" />
            <FieldControl tool={tool} locale={locale} name="steps" />
          </FieldGrid>
          <div className="tk-toolbar" style={{ padding: '0 16px 16px', gap: 6 }}>
            <span className="tk-quiet" style={{ fontSize: 11.5, fontWeight: 700 }}>{uiText(locale, '常用比例', 'Common ratios')}</span>
            {RATIOS.map((value) => (
              <button key={value} className="chip-btn" type="button" data-active={Math.abs(ratio - value) < 0.0005} onClick={() => tool.setOpt('ratio', value)}>{value}</button>
            ))}
          </div>
        </Card>
        <Card title={c.result} meta={out ? rows.length + ' ' + uiText(locale, '档字号', 'sizes') : undefined}>
          {out ? (
            <>
              <div style={{ padding: '6px 16px 12px', display: 'flex', flexDirection: 'column' }}>
                {rows.map((row) => (
                  <div key={row.level} style={{ display: 'grid', gridTemplateColumns: '44px minmax(0, 1fr) auto', alignItems: 'baseline', gap: 12, padding: '8px 0', borderBottom: '1px solid var(--edge)' }}>
                    <span className="mono" style={{ fontSize: 12, color: 'var(--ink-3)' }}>{row.level}</span>
                    <span style={{ fontSize: Math.min(row.size, 46), lineHeight: 1.15, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Aa {uiText(locale, '字号', 'Type')}</span>
                    <span className="mono" style={{ fontSize: 12, color: 'var(--ink-2)', textAlign: 'end' }}>{row.size.toFixed(2)}px · {row.line.toFixed(2)}px</span>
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
