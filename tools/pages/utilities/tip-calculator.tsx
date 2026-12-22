'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Tip Calculator: bill, tip percentage and party size, with big split tiles (T5). */
export default function TipCalculatorPage({ locale }: PageProps) {
  const tool = useTool('tip-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const map: Record<string, string> = {};
  for (const line of out.split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) map[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.result?.tone === 'error' ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? out.split('\n').join(' · ') : c.emptyResultBody}
      </ToolStatus>
      <Center>
        <Card title={c.input}>
          <FieldGrid cols={3}>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '账单金额', 'Bill amount')}</span>
              <input className="ws-input" type="number" min={0} step="0.01" value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="tip" />
            <FieldControl tool={tool} locale={locale} name="people" />
          </FieldGrid>
        </Card>
        <Card title={c.result} meta={specText(locale, 'Tip %') + ' ' + String(tool.opts.tip ?? '') + '%'}>
          {out ? (
            <div className="tk-result-grid tk-card-body--pad">
              <div className="tk-result-tile">
                <span>{uiText(locale, '小费', 'Tip')}</span>
                <strong className="mono">{map.tip ?? '—'}</strong>
              </div>
              <div className="tk-result-tile">
                <span>{uiText(locale, '总计', 'Total')}</span>
                <strong className="mono">{map.total ?? '—'}</strong>
              </div>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '每人应付', 'Per person')} · {String(tool.opts.people ?? 1)} {specText(locale, 'People').toLowerCase()}</span>
                <strong className="mono">{map['per person'] ?? '—'}</strong>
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
