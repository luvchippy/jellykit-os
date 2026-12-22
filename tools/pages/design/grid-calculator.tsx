'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { copyText } from '@/lib/format';
import { Card, Center, CopyIconButton, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** 8px Grid Calculator: column maths plus a proportional column preview (T5). */
export default function GridCalculatorPage({ locale }: PageProps) {
  const tool = useTool('grid-calculator');
  const c = wsCopy(locale);
  const [copiedCss, setCopiedCss] = useState(false);
  useEffect(() => {
    if (tool.spec && !tool.result && !tool.busy && !tool.error) void tool.run();
  }, [tool.spec, tool.result, tool.busy, tool.error, tool.opts, tool.text, tool.files, tool.run]);
  if (!tool.spec) return <ToolLoading />;
  const cols = Math.max(1, Math.min(24, Math.round(Number(tool.opts.cols ?? 12))));
  const gap = Math.max(0, Number(tool.opts.gap ?? 24));
  const width = Math.max(1, Number(tool.opts.width ?? 1200));
  const colWidth = (width - gap * (cols - 1)) / cols;
  const out = (tool.result?.text ?? '').trim();
  const css = `grid-template-columns: repeat(${cols}, 1fr);\ngap: ${gap}px;`;
  const copyCss = async () => {
    if (!(await copyText(css))) return;
    setCopiedCss(true);
    window.setTimeout(() => setCopiedCss(false), 1400);
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : colWidth > 0 ? 'ok' : 'warn'}>
        {tool.error ? tool.error : colWidth > 0 ? `${cols} ${uiText(locale, '列', 'columns')} · ${colWidth.toFixed(2)}px / ${uiText(locale, '列', 'column')}` : uiText(locale, '间距总和超过了容器宽度', 'The total gap exceeds the container width')}
      </ToolStatus>
      <Center wide>
        <Card title={uiText(locale, '网格参数', 'Grid settings')} meta={`${cols} × ${gap}px`}>
          <FieldGrid cols={3}>
            <FieldControl tool={tool} locale={locale} name="cols" />
            <FieldControl tool={tool} locale={locale} name="gap" />
            <FieldControl tool={tool} locale={locale} name="width" />
          </FieldGrid>
        </Card>
        <Card title={c.result} tools={<CopyIconButton onClick={() => void copyCss()} label={copiedCss ? c.copied : c.copy} done={copiedCss} disabled={!css} />}>
          <div className="tk-result-grid" style={{ padding: 16 }}>
            <div className="tk-result-tile"><span>{uiText(locale, '单列宽度', 'Column width')}</span><strong className="mono">{colWidth.toFixed(2)}px</strong><small>{uiText(locale, '按容器宽度平均分配', 'shared across the container')}</small></div>
            <div className="tk-result-tile"><span>{uiText(locale, '间距总和', 'Total gaps')}</span><strong className="mono">{(gap * (cols - 1)).toFixed(2)}px</strong><small>{cols - 1} × {gap}px</small></div>
            <div className="tk-result-tile"><span>{uiText(locale, '容器宽度', 'Container width')}</span><strong className="mono">{width}px</strong><small>{uiText(locale, '修改参数实时重算', 'recalculates as you type')}</small></div>
            <div className="tk-result-tile"><span>{uiText(locale, '8px 对齐', '8px snap')}</span><strong className="mono">{Math.round(colWidth / 8) * 8}px</strong><small>{uiText(locale, '最近的对齐值', 'nearest multiple of 8')}</small></div>
          </div>
          {out ? <pre className="tk-code">{out}</pre> : null}
        </Card>
        <Card title={uiText(locale, '列宽示意', 'Column preview')} meta={`${width}px`}>
          <div style={{ padding: 16, overflowX: 'auto' }}>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: Math.min(gap, 24), minWidth: 280, padding: 10, borderRadius: 12, border: '1px solid var(--edge)', background: 'var(--field)' }}>
              {Array.from({ length: cols }, (_, i) => (
                <div key={i} title={`${uiText(locale, '第', 'Column')} ${i + 1}`} style={{ height: 74, borderRadius: 6, background: 'color-mix(in srgb, var(--accent) 20%, transparent)', border: '1px solid color-mix(in srgb, var(--accent) 42%, transparent)', display: 'grid', placeItems: 'center', fontSize: 10, fontWeight: 700, color: 'var(--ink-2)', fontFamily: 'var(--font-mono)' }}>{i + 1}</div>
              ))}
            </div>
            <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '示意中间距超过 24px 时按 24px 显示。', 'Gaps wider than 24px are drawn at 24px in this preview.')}</p>
          </div>
        </Card>
      </Center>
    </>
  );
}
