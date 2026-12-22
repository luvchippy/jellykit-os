'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Split Bill Calculator: split a bill and an optional tip between people (T5). */
export default function SplitBillPage({ locale }: PageProps) {
  const tool = useTool('split-bill');
  const c = wsCopy(locale);
  const [tipPct, setTipPct] = useState(0);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const baseMatch = out.match(/each pays: (-?[\d.]+)/);
  const baseEach = baseMatch ? Number(baseMatch[1]) : NaN;
  const people = Math.max(1, Number(tool.opts.people ?? 4));
  const amount = Number(tool.text) || 0;
  const baseTotal = Number.isFinite(baseEach) ? baseEach * people : NaN;
  const tip = Number.isFinite(baseTotal) ? (baseTotal * tipPct) / 100 : NaN;
  const total = Number.isFinite(baseTotal) ? baseTotal + tip : NaN;
  const each = Number.isFinite(total) ? total / people : NaN;
  const money = (n: number) => (Number.isFinite(n) ? n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? money(each) + ' × ' + people : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '账单', 'Bill')}>
          <FieldGrid cols={3}>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '账单金额', 'Bill amount')}</span>
              <input className="ws-input" type="number" min={0} step={0.01} value={tool.text} onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <FieldControl tool={tool} locale={locale} name="people" />
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Tip %')}</span>
              <input className="ws-input" type="number" min={0} max={100} step={1} value={tipPct} onChange={(e) => setTipPct(Math.max(0, Number(e.target.value) || 0))} />
            </label>
          </FieldGrid>
        </Card>
        <Card title={c.result}>
          <div className="tk-result-grid" style={{ padding: 14 }}>
            <div className="tk-result-tile tk-result-tile--wide">
              <span>{uiText(locale, '每人应付', 'Each pays')}</span>
              <strong className="mono" style={{ fontSize: 34 }}>{money(each)}</strong>
              <small>{people} {uiText(locale, '人', 'people')} · {specText(locale, 'Tip %')} {tipPct}%</small>
            </div>
            <div className="tk-result-tile">
              <span>{uiText(locale, '总计', 'Total')}</span>
              <strong className="mono">{money(total)}</strong>
            </div>
            <div className="tk-result-tile">
              <span>{uiText(locale, '小费', 'Tip')}</span>
              <strong className="mono">{money(tip)}</strong>
            </div>
            <div className="tk-result-tile">
              <span>{uiText(locale, '账单金额', 'Bill amount')}</span>
              <strong className="mono">{money(amount)}</strong>
            </div>
            <div className="tk-result-tile">
              <span>{uiText(locale, '不含小费（每人）', 'Base each')}</span>
              <strong className="mono">{money(baseEach)}</strong>
            </div>
          </div>
        </Card>
      </Center>
    </>
  );
}
