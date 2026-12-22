'use client';

import { useMemo } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const parseValues = (text: string) => text.split(/[,\s]+/).map((token) => token.trim()).filter(Boolean).map(Number).filter((value) => Number.isFinite(value));
const fmt = (value: number) => (Number.isFinite(value) ? (Number.isInteger(value) ? String(value) : value.toFixed(4)) : '—');

/** Standard Deviation Calculator: T5 input with population/sample variance and deviation tiles. */
export default function StandardDeviationPage({ locale }: PageProps) {
  const tool = useTool('standard-deviation');
  const c = wsCopy(locale);
  const out = tool.result?.text ?? '';
  const computed = useMemo(() => {
    const values = parseValues(tool.text);
    const n = values.length;
    if (!n) return { values, n, mean: NaN, sum: NaN, popVar: NaN, popSd: NaN, sampleVar: NaN, sampleSd: NaN, min: NaN, max: NaN };
    const sum = values.reduce((acc, value) => acc + value, 0);
    const mean = sum / n;
    const squares = values.reduce((acc, value) => acc + (value - mean) ** 2, 0);
    const popVar = squares / n;
    const sampleVar = squares / Math.max(1, n - 1);
    return { values, n, mean, sum, popVar, popSd: Math.sqrt(popVar), sampleVar, sampleSd: Math.sqrt(sampleVar), min: Math.min(...values), max: Math.max(...values) };
  }, [tool.text]);
  if (!tool.spec) return <ToolLoading />;
  const { n, mean, sum, popVar, popSd, sampleVar, sampleSd, min, max } = computed;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `${n} ${uiText(locale, '个值', 'values')} · ${uiText(locale, '平均值', 'mean')} ${fmt(mean)} · ${uiText(locale, '标准差', 'sd')} ${fmt(popSd)}` : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card
          title={c.input}
          meta={`${n} ${uiText(locale, '个值', 'values')}`}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <textarea className="t5-input" aria-label={c.input} placeholder={uiText(locale, '用逗号或空格分隔的数字', 'Numbers separated by commas or spaces')} value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} />
        </Card>
        <div className="tk-result-grid">
          <div className="tk-result-tile"><span>{uiText(locale, '数量', 'Count')}</span><strong>{n}</strong></div>
          <div className="tk-result-tile"><span>{uiText(locale, '平均值', 'Mean')}</span><strong>{fmt(mean)}</strong></div>
          <div className="tk-result-tile"><span>{uiText(locale, '总和', 'Sum')}</span><strong>{fmt(sum)}</strong></div>
          <div className="tk-result-tile"><span>{uiText(locale, '总体标准差', 'Population SD')}</span><strong>{fmt(popSd)}</strong></div>
          <div className="tk-result-tile"><span>{uiText(locale, '总体方差', 'Population variance')}</span><strong>{fmt(popVar)}</strong></div>
          <div className="tk-result-tile"><span>{uiText(locale, '样本标准差', 'Sample SD')}</span><strong>{fmt(sampleSd)}</strong></div>
          <div className="tk-result-tile"><span>{uiText(locale, '样本方差', 'Sample variance')}</span><strong>{fmt(sampleVar)}</strong><small>n − 1</small></div>
          <div className="tk-result-tile"><span>{specText(locale, 'Min')}</span><strong>{fmt(min)}</strong></div>
          <div className="tk-result-tile"><span>{specText(locale, 'Max')}</span><strong>{fmt(max)}</strong></div>
        </div>
        <Card title={c.result}>
          {out ? <pre className="tk-pre">{out}</pre> : <div className="tk-empty-hint">{c.emptyResultBody}</div>}
        </Card>
      </Center>
    </>
  );
}
