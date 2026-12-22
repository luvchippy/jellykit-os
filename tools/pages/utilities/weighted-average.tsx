'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const toNumbers = (raw: string): number[] => raw.split(/[,\s;]+/).map(Number).filter((n) => Number.isFinite(n));

/** Weighted Average: values list with matching weights, result as a big tile (T5). */
export default function WeightedAveragePage({ locale }: PageProps) {
  const tool = useTool('weighted-average');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const match = out.match(/weighted average:\s*([-\d.eE+]+)/);
  const average = match?.[1] ?? '';
  const values = toNumbers(tool.text);
  const weights = toNumbers(String(tool.opts.weights ?? ''));
  const weightSum = weights.reduce((sum, w) => sum + w, 0);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : average ? 'ok' : undefined}>
        {tool.error ? tool.error : average ? out : c.emptyResultBody}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '数值（逗号分隔）', 'Values (comma separated)')}</span>
              <textarea className="ws-input ws-input-area" rows={3} value={tool.text} placeholder="90, 80, 70" onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="weights" />
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          {average ? (
            <div className="tk-result-grid tk-card-body--pad">
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '加权平均数', 'Weighted average')}</span>
                <strong className="mono">{average}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '数值个数', 'Values')}</span>
                <strong className="mono">{values.length}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '权重总和', 'Total weight')}</span>
                <strong className="mono">{weightSum}</strong>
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
