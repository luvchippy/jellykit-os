'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function parseLines(out: string): Record<string, string> {
  const map: Record<string, string> = {};
  for (const line of out.split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i > 0) map[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return map;
}

/** Logarithm Calculator: ln, log10, log2 and a custom base from the spec (T5). */
export default function LogarithmCalculatorPage({ locale }: PageProps) {
  const tool = useTool('logarithm-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const map = parseLines(out);
  const value = Number(tool.text);
  const base = Number(tool.opts.base ?? 10);
  const valid = tool.text.trim() !== '' && Number.isFinite(value) && value > 0 && Number.isFinite(base) && base > 0 && base !== 1;
  const help = uiText(locale, '数值需大于 0，底数需大于 0 且不等于 1', 'Value must be > 0; base must be > 0 and not 1');
  const customKey = 'log' + base;
  const custom = map[customKey] ?? '—';
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error || (out && !valid) ? 'warn' : valid && out ? 'ok' : undefined}>
        {tool.error ? tool.error : out && !valid ? help : valid && out ? 'log' + base + '(' + tool.text + ') = ' + custom : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '对数输入', 'Logarithm input')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '数值', 'Value')}</span>
              <input className="ws-input" type="number" step="any" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="base" />
          </FieldGrid>
        </Card>
        <Card title={c.result} meta={'log' + base + '(' + tool.text + ')'}>
          {valid && out ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile">
                <span>ln</span>
                <strong className="mono">{map.ln ?? '—'}</strong>
                <small>{uiText(locale, '自然对数', 'natural log')}</small>
              </div>
              <div className="tk-result-tile">
                <span>log10</span>
                <strong className="mono">{map.log10 ?? '—'}</strong>
                <small>{uiText(locale, '常用对数', 'common log')}</small>
              </div>
              <div className="tk-result-tile">
                <span>log2</span>
                <strong className="mono">{map.log2 ?? '—'}</strong>
                <small>{uiText(locale, '二进制对数', 'binary log')}</small>
              </div>
              <div className="tk-result-tile">
                <span>log{base}</span>
                <strong className="mono">{custom}</strong>
                <small>{uiText(locale, '任意底数', 'custom base')}</small>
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
