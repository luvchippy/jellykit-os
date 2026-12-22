'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { CopyIconButton, FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** CSS Blob Generator: organic border-radius shape preview with seed control (T6). */
export default function CssBlobGeneratorPage({ locale }: PageProps) {
  const tool = useTool('css-blob-generator');
  const c = wsCopy(locale);
  const [copiedCss, setCopiedCss] = useState(false);
  useEffect(() => {
    if (tool.spec && !tool.result && !tool.busy && !tool.error) void tool.run();
  }, [tool.spec, tool.result, tool.busy, tool.error, tool.opts, tool.text, tool.files, tool.run]);
  if (!tool.spec) return <ToolLoading />;
  const seed = Number(tool.opts.seed ?? 1);
  const out = (tool.result?.text ?? '').trim();
  const radius = out.replace(/^border-radius:\s*/i, '').replace(/;\s*$/, '').trim() || '42% 58% 63% 37% / 41% 44% 56% 59%';
  const css = `border-radius: ${radius};`;
  const randomize = () => tool.setOpt('seed', Math.floor(Math.random() * 50) + 1);
  const copyCss = async () => {
    if (!(await copyText(css))) return;
    setCopiedCss(true);
    window.setTimeout(() => setCopiedCss(false), 1400);
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : `${uiText(locale, '种子', 'Seed')} ${seed} · ${uiText(locale, '8 个控制点', '8 control points')}`}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel title={specText(locale, 'Preview')} meta={`#${seed}`}>
            <div className="ws-drop-body">
              <div className="tk-frame-canvas" style={{ borderRadius: 12, border: '1px solid var(--edge)', minHeight: 360 }}>
                <div style={{ width: 250, height: 250, borderRadius: radius, background: 'linear-gradient(135deg, #3554f5, #8ea2ff)', boxShadow: 'var(--sh)', transition: 'border-radius .2s ease' }} />
                <span className="ws-aside-hint mono">border-radius: {radius.slice(0, 42)}…</span>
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
        <WsSection title={specText(locale, 'Seed')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="seed" />
            <button className="btn btn-primary ws-btn-full" type="button" onClick={randomize}>
              <Icon name="wand" size={14} />{uiText(locale, '随机形状', 'Random shape')}
            </button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
            {[1, 5, 10, 17, 24, 33, 42, 50].map((s) => (
              <button key={s} type="button" className={'btn' + (seed === s ? ' btn-primary' : '')} style={{ height: 28, padding: '0 10px', fontSize: 11.5 }} onClick={() => tool.setOpt('seed', s)}>#{s}</button>
            ))}
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '纯 CSS 的 border-radius 八值语法，可直接贴到任意元素上。', 'Pure CSS border-radius with eight values — paste it onto any element.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
