'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText } from '@/lib/format';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { CopyIconButton, FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const CORNERS = ['tl', 'tr', 'br', 'bl'] as const;

/** Border Radius: per-corner controls, a uniform slider and a live preview tile (T6). */
export default function BorderRadiusPage({ locale }: PageProps) {
  const tool = useTool('border-radius');
  const c = wsCopy(locale);
  const [copiedCss, setCopiedCss] = useState(false);
  useEffect(() => {
    if (tool.spec && !tool.result && !tool.busy && !tool.error) void tool.run();
  }, [tool.spec, tool.result, tool.busy, tool.error, tool.opts, tool.text, tool.files, tool.run]);
  if (!tool.spec) return <ToolLoading />;
  const tl = Number(tool.opts.tl ?? 12);
  const tr = Number(tool.opts.tr ?? 12);
  const br = Number(tool.opts.br ?? 12);
  const bl = Number(tool.opts.bl ?? 12);
  const out = (tool.result?.text ?? '').trim();
  const radius = out.replace(/^border-radius:\s*/i, '').replace(/;\s*$/, '').trim() || `${tl}px ${tr}px ${br}px ${bl}px`;
  const css = `border-radius: ${radius};`;
  const uniform = tl === tr && tr === br && br === bl ? tl : Math.round((tl + tr + br + bl) / 4);
  const setAll = (value: number) => CORNERS.forEach((key) => tool.setOpt(key, value));
  const copyCss = async () => {
    if (!(await copyText(css))) return;
    setCopiedCss(true);
    window.setTimeout(() => setCopiedCss(false), 1400);
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : `${tl}px ${tr}px ${br}px ${bl}px`}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel title={specText(locale, 'Preview')} meta={`${Math.max(tl, tr, br, bl)}px`}>
            <div className="ws-drop-body">
              <div className="tk-frame-canvas" style={{ borderRadius: 12, border: '1px solid var(--edge)', minHeight: 360 }}>
                <div style={{ width: 250, height: 210, borderRadius: radius, background: 'linear-gradient(135deg, #3554f5, #8ea2ff)', boxShadow: 'var(--sh)', display: 'grid', placeItems: 'center', transition: 'border-radius .15s ease' }}>
                  <span style={{ color: '#fff', fontWeight: 800, fontSize: 13, fontFamily: 'var(--font-mono)' }}>{tl} · {tr} · {br} · {bl}</span>
                </div>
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
        <WsSection title={uiText(locale, '统一圆角', 'Uniform radius')}>
          <label className="ws-field">
            <span className="ws-field-label">{uiText(locale, '四角同步', 'All corners')}<b>{uniform}px</b></span>
            <input className="ws-range" type="range" min={0} max={100} value={uniform} onChange={(e) => setAll(Number(e.target.value))} />
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
            {[0, 8, 16, 24, 40, 100].map((v) => (
              <button key={v} type="button" className={'btn' + (uniform === v ? ' btn-primary' : '')} style={{ height: 28, padding: '0 10px', fontSize: 11.5 }} onClick={() => setAll(v)}>{v}px</button>
            ))}
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '各个角', 'Per corner')}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            <FieldControl tool={tool} locale={locale} name="tl" />
            <FieldControl tool={tool} locale={locale} name="tr" />
            <FieldControl tool={tool} locale={locale} name="br" />
            <FieldControl tool={tool} locale={locale} name="bl" />
          </div>
        </WsSection>
      </WsAside>
    </>
  );
}
