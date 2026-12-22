'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, FieldControl, FieldGrid, PageProps, ResultPre, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const num = (value: unknown, fallback: number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

/** Responsive Font Calculator: four fluid-type parameters, a simulated viewport preview and the clamp() output (T5). */
export default function ResponsiveFontCalculatorPage({ locale }: PageProps) {
  const tool = useTool('responsive-font-calculator');
  const c = wsCopy(locale);
  useEffect(() => {
    if (tool.spec && tool.text === '') tool.setText('seed');
  }, [tool.spec, tool.text]);

  const [viewport, setViewport] = useState(1024);
  if (!tool.spec) return <ToolLoading />;

  const out = tool.result?.text ?? '';
  const minSize = num(tool.opts.min, 16);
  const maxSize = num(tool.opts.max, 28);
  const minVw = num(tool.opts.minVw, 320);
  const maxVw = num(tool.opts.maxVw, 1280);
  const span = maxVw - minVw;
  const slope = span === 0 ? 0 : (maxSize - minSize) / span;
  const sliderMax = maxVw > minVw ? maxVw : minVw + 1;
  const vp = Math.min(sliderMax, Math.max(minVw, viewport));
  const sizeAt = (w: number) => Math.min(maxSize, Math.max(minSize, minSize + (w - minVw) * slope));
  const current = sizeAt(vp);

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? uiText(locale, 'clamp() 已生成', 'clamp() ready') + ' · ' + minSize + 'px → ' + maxSize + 'px' : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '参数', 'Parameters')} meta={minVw + '–' + maxVw + 'px'}>
          <FieldGrid>
            <FieldControl tool={tool} locale={locale} name="min" />
            <FieldControl tool={tool} locale={locale} name="max" />
            <FieldControl tool={tool} locale={locale} name="minVw" />
            <FieldControl tool={tool} locale={locale} name="maxVw" />
          </FieldGrid>
        </Card>
        <Card title={c.result} meta={out ? vp + 'px → ' + current.toFixed(2) + 'px' : undefined}>
          {out ? (
            <>
              <div style={{ padding: 16 }}>
                <div className="tk-result-grid" style={{ marginBottom: 12 }}>
                  <div className="tk-result-tile">
                    <span>{uiText(locale, '当前字号', 'Font size now')}</span>
                    <strong>{current.toFixed(2)}px</strong>
                    <small>{uiText(locale, '在', 'at')} {vp}px</small>
                  </div>
                  <div className="tk-result-tile">
                    <span>{uiText(locale, '范围', 'Range')}</span>
                    <strong>{minSize}–{maxSize}px</strong>
                    <small>{minVw}px → {maxVw}px</small>
                  </div>
                </div>
                <div style={{ border: '1px solid var(--edge)', borderRadius: 'var(--r)', background: 'var(--field)', padding: 14, overflow: 'hidden' }}>
                  <div style={{ fontSize: Math.min(current, 96), lineHeight: 1.2, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    Aa {uiText(locale, '随视口缩放的字号', 'Fluid type scales with the viewport')}
                  </div>
                </div>
                <label className="ws-field" style={{ marginTop: 14 }}>
                  <span className="ws-field-label">{uiText(locale, '模拟视口宽度', 'Simulated viewport width')}<b>{vp}px</b></span>
                  <input className="ws-range" type="range" min={minVw} max={sliderMax} step={1} value={vp} onChange={(e) => setViewport(Number(e.target.value))} />
                </label>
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
