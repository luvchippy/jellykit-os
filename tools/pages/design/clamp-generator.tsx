'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { copyText } from '@/lib/format';
import { Card, Center, CopyIconButton, FieldControl, FieldGrid, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const VIEWPORTS = [320, 768, 1024, 1440, 1920];

/** CSS clamp() Generator: three parameters, a per-viewport table and a live resizing specimen (T5). */
export default function ClampGeneratorPage({ locale }: PageProps) {
  const tool = useTool('clamp-generator');
  const c = wsCopy(locale);
  const [copiedCss, setCopiedCss] = useState(false);
  useEffect(() => {
    if (tool.spec && !tool.result && !tool.busy && !tool.error) void tool.run();
  }, [tool.spec, tool.result, tool.busy, tool.error, tool.opts, tool.text, tool.files, tool.run]);
  if (!tool.spec) return <ToolLoading />;
  const min = Number(tool.opts.min ?? 16);
  const vw = Number(tool.opts.vw ?? 4);
  const max = Number(tool.opts.max ?? 48);
  const out = (tool.result?.text ?? '').trim();
  const css = out || `clamp(${min}px, ${vw}vw, ${max}px)`;
  const sizeAt = (viewport: number) => Math.min(max, Math.max(min, (vw / 100) * viewport));
  const copyCss = async () => {
    if (!(await copyText(css))) return;
    setCopiedCss(true);
    window.setTimeout(() => setCopiedCss(false), 1400);
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : 'ok'}>
        {tool.error ? tool.error : `${css} · ${min}px → ${max}px`}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '参数', 'Parameters')} meta="clamp()">
          <FieldGrid cols={3}>
            <FieldControl tool={tool} locale={locale} name="min" />
            <FieldControl tool={tool} locale={locale} name="vw" />
            <FieldControl tool={tool} locale={locale} name="max" />
          </FieldGrid>
        </Card>
        <Card title={c.result} tools={<CopyIconButton onClick={() => void copyCss()} label={copiedCss ? c.copied : c.copy} done={copiedCss} disabled={!css} />}>
          <ResultRow label={uiText(locale, 'CSS 值', 'CSS value')} value={css} />
          {VIEWPORTS.map((vp) => (
            <ResultRow key={vp} label={`${vp}px ${uiText(locale, '视口', 'viewport')}`} value={`${sizeAt(vp).toFixed(2)}px`} />
          ))}
        </Card>
        <Card title={uiText(locale, '实时预览', 'Live preview')}>
          <div style={{ padding: 16 }}>
            <div style={{ fontSize: css, fontWeight: 800, lineHeight: 1.15, letterSpacing: '-.02em' }}>Fluid type scales smoothly</div>
            <p style={{ margin: '10px 0 0', fontSize: css, color: 'var(--ink-3)' }}>
              {uiText(locale, '拖动浏览器窗口宽度，观察这段文字在最小和最大字号之间平滑变化。', 'Resize the browser window and watch this text move between the minimum and maximum size.')}
            </p>
          </div>
        </Card>
      </Center>
    </>
  );
}
