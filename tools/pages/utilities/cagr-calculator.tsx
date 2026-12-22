'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** CAGR Calculator: start value, end value and years -> compound annual growth rate (T5). */
export default function CagrCalculatorPage({ locale }: PageProps) {
  const tool = useTool('cagr-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const m = out.match(/^CAGR:\s*(.+)$/);
  const cagr = m ? m[1].trim() : '';
  const start = Number(tool.text);
  const end = Number(tool.opts.end ?? 250000);
  const years = Number(tool.opts.years ?? 5);
  const valid = start > 0 && end > 0 && years > 0;
  const growth = valid ? (((end - start) / start) * 100).toFixed(2) + '%' : '—';
  const multiple = valid ? (end / start).toFixed(2) + '×' : '—';
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={cagr ? 'ok' : undefined}>
        {tool.error ? tool.error : cagr ? out : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '起始值、结束值与年数', 'Start, end & years')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '初始值', 'Start value')}</span>
              <input
                className="ws-input"
                type="number"
                min={0}
                step="any"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
              />
            </label>
            <FieldControl tool={tool} locale={locale} name="end" />
            <FieldControl tool={tool} locale={locale} name="years" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {cagr ? (
            <div className="tk-result-grid" style={{ padding: 16 }}>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '年复合增长率', 'CAGR')}</span>
                <strong className="mono" style={{ fontSize: 30 }}>{cagr}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '总增长', 'Total growth')}</span>
                <strong className="mono">{growth}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '倍数', 'Multiple')}</span>
                <strong className="mono">{multiple}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '初始值', 'Start value')}</span>
                <strong className="mono">{String(tool.text)}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '年数', 'Years')}</span>
                <strong className="mono">{String(years)}</strong>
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
