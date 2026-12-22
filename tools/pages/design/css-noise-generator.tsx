'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText } from '@/lib/format';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { CopyIconButton, FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** CSS Noise Generator: inline-SVG grain previewed on dark and light surfaces (T6). */
export default function CssNoiseGeneratorPage({ locale }: PageProps) {
  const tool = useTool('css-noise-generator');
  const c = wsCopy(locale);
  const [copiedCss, setCopiedCss] = useState(false);
  useEffect(() => {
    if (tool.spec && !tool.result && !tool.busy && !tool.error) void tool.run();
  }, [tool.spec, tool.result, tool.busy, tool.error, tool.opts, tool.text, tool.files, tool.run]);
  if (!tool.spec) return <ToolLoading />;
  const frequency = Number(tool.opts.frequency ?? 0.8);
  const opacity = Number(tool.opts.opacity ?? 35);
  const out = (tool.result?.text ?? '').trim();
  const bgImage = out.replace(/^background-image:\s*/i, '').replace(/;\s*$/, '').trim();
  const css = out || '';
  const copyCss = async () => {
    if (!(await copyText(css))) return;
    setCopiedCss(true);
    window.setTimeout(() => setCopiedCss(false), 1400);
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : `${uiText(locale, '频率', 'Frequency')} ${frequency} · ${uiText(locale, '不透明度', 'Opacity')} ${opacity}% · ${uiText(locale, '内联 SVG', 'inline SVG')}`}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel title={specText(locale, 'Preview')} meta={`${frequency} · ${opacity}%`}>
            <div className="ws-drop-body">
              <div className="tk-frame-canvas" style={{ borderRadius: 12, border: '1px solid var(--edge)', minHeight: 320 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, width: '100%' }}>
                  <div style={{ height: 200, borderRadius: 14, background: '#0b1f66', backgroundImage: bgImage || undefined, border: '1px solid var(--edge)' }} />
                  <div style={{ height: 200, borderRadius: 14, background: '#f4f6ff', backgroundImage: bgImage || undefined, border: '1px solid var(--edge)' }} />
                </div>
                <span className="ws-aside-hint">{uiText(locale, '同一噪点分别叠加在深色和浅色背景上。', 'The same grain over a dark and a light surface.')}</span>
              </div>
              <div style={{ border: '1px solid var(--edge)', borderRadius: 12, overflow: 'hidden', background: 'var(--surface)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 12px', borderBottom: '1px solid var(--edge)' }}>
                  <span className="label">{uiText(locale, 'CSS 代码', 'CSS')}</span>
                  <CopyIconButton onClick={() => void copyCss()} label={copiedCss ? c.copied : c.copy} done={copiedCss} disabled={!css} />
                </div>
                <pre className="tk-code">{css}</pre>
              </div>
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '颗粒', 'Grain')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="frequency" />
            <FieldControl tool={tool} locale={locale} name="opacity" />
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '使用 feTurbulence 生成的无缝噪点，作为 data URI 内联，不依赖图片文件。', 'Seamless feTurbulence grain embedded as a data URI — no image file needed.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
