'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { CopyIconButton, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type Kind = 'stripes' | 'diagonal' | 'dots' | 'grid' | 'checker';
type Built = { base: string; image: string; size: string; css: string };

const KINDS: Kind[] = ['stripes', 'diagonal', 'dots', 'grid', 'checker'];

function buildPattern(kind: Kind, c1: string, c2: string, size: number, angle: number): Built {
  const s = Math.max(4, Math.round(size));
  if (kind === 'stripes') {
    const image = `repeating-linear-gradient(90deg, ${c1} 0 ${s / 2}px, ${c2} ${s / 2}px ${s}px)`;
    return { base: c1, image, size: `${s}px ${s}px`, css: `background-color: ${c1};\nbackground-image: ${image};\nbackground-size: ${s}px ${s}px;` };
  }
  if (kind === 'diagonal') {
    const image = `repeating-linear-gradient(${angle}deg, ${c1} 0 ${s / 2}px, ${c2} ${s / 2}px ${s}px)`;
    return { base: c1, image, size: `${s}px ${s}px`, css: `background-color: ${c1};\nbackground-image: ${image};\nbackground-size: ${s}px ${s}px;` };
  }
  if (kind === 'dots') {
    const r = Math.max(1, Math.round(s / 4));
    const image = `radial-gradient(circle at center, ${c2} ${r}px, transparent ${r + 0.5}px)`;
    return { base: c1, image, size: `${s}px ${s}px`, css: `background-color: ${c1};\nbackground-image: ${image};\nbackground-size: ${s}px ${s}px;` };
  }
  if (kind === 'grid') {
    const line = Math.max(1, Math.round(s / 10));
    const image = `linear-gradient(${c2} ${line}px, transparent ${line}px), linear-gradient(90deg, ${c2} ${line}px, transparent ${line}px)`;
    return { base: c1, image, size: `${s}px ${s}px`, css: `background-color: ${c1};\nbackground-image: ${image};\nbackground-size: ${s}px ${s}px;` };
  }
  const image = `repeating-conic-gradient(${c2} 0% 25%, ${c1} 0% 50%)`;
  return { base: c1, image, size: `${s}px ${s}px`, css: `background-color: ${c1};\nbackground-image: ${image};\nbackground-size: ${s}px ${s}px;` };
}

function Slider({ label, value, min, max, unit, onChange }: { label: string; value: number; min: number; max: number; unit: string; onChange: (value: number) => void }) {
  return (
    <label className="ws-field">
      <span className="ws-field-label">{label}<b>{value}{unit}</b></span>
      <input className="ws-range" type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

/** CSS Pattern Generator: local pattern builder (the spec returns one fixed sample) with live preview (T6). */
export default function CssPatternGeneratorPage({ locale }: PageProps) {
  const tool = useTool('css-pattern-generator');
  const c = wsCopy(locale);
  const [kind, setKind] = useState<Kind>('diagonal');
  const [c1, setC1] = useState('#eef2ff');
  const [c2, setC2] = useState('#dfe7ff');
  const [size, setSize] = useState(20);
  const [angle, setAngle] = useState(45);
  const [copiedCss, setCopiedCss] = useState(false);
  useEffect(() => {
    if (tool.spec && !tool.result && !tool.busy && !tool.error) void tool.run();
  }, [tool.spec, tool.result, tool.busy, tool.error, tool.opts, tool.text, tool.files, tool.run]);
  if (!tool.spec) return <ToolLoading />;
  const labels: Record<Kind, string> = {
    stripes: uiText(locale, '竖条纹', 'Stripes'),
    diagonal: uiText(locale, '斜条纹', 'Diagonal'),
    dots: uiText(locale, '圆点', 'Dots'),
    grid: uiText(locale, '网格', 'Grid'),
    checker: uiText(locale, '棋盘格', 'Checker'),
  };
  const built = buildPattern(kind, c1, c2, size, angle);
  const css = built.css;
  const out = (tool.result?.text ?? '').trim();
  const copyCss = async () => {
    if (!(await copyText(css))) return;
    setCopiedCss(true);
    window.setTimeout(() => setCopiedCss(false), 1400);
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" onClick={() => void copyCss()}><Icon name={copiedCss ? 'check' : 'copy'} size={14} />{copiedCss ? c.copied : c.copy}</button>
        <button className="ws-act ws-act-primary" type="button" onClick={() => downloadBlob(new Blob([css], { type: 'text/css;charset=utf-8' }), 'pattern.css')}><Icon name="download" size={14} />{c.export}</button>
      </ToolActions>
      <ToolStatus tone="ok">
        {uiText(locale, '浏览器本地生成', 'Generated in browser')} · {labels[kind]} · {size}px
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel title={specText(locale, 'Preview')} meta={`${labels[kind]} · ${size}px`}>
            <div className="ws-drop-body">
              <div className="tk-frame-canvas" style={{ borderRadius: 12, border: '1px solid var(--edge)', minHeight: 300 }}>
                <div style={{ width: '100%', height: 250, borderRadius: 14, backgroundColor: built.base, backgroundImage: built.image, backgroundSize: built.size, border: '1px solid var(--edge)', boxShadow: 'var(--sh)' }} />
              </div>
              <div style={{ border: '1px solid var(--edge)', borderRadius: 12, overflow: 'hidden', background: 'var(--surface)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 12px', borderBottom: '1px solid var(--edge)' }}>
                  <span className="label">{uiText(locale, 'CSS 代码', 'CSS')}</span>
                  <CopyIconButton onClick={() => void copyCss()} label={copiedCss ? c.copied : c.copy} done={copiedCss} disabled={!css} />
                </div>
                <pre className="tk-code">{css}</pre>
              </div>
              {out ? (
                <details style={{ border: '1px solid var(--edge)', borderRadius: 12, background: 'var(--surface)' }}>
                  <summary style={{ padding: '10px 14px', cursor: 'pointer', fontSize: 12, fontWeight: 700, color: 'var(--ink-3)' }}>{uiText(locale, '引擎默认输出', 'Engine default output')}</summary>
                  <pre className="tk-code">{out}</pre>
                </details>
              ) : null}
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '图案', 'Pattern')}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6 }}>
            {KINDS.map((k) => (
              <button key={k} type="button" className={'btn' + (kind === k ? ' btn-primary' : '')} onClick={() => setKind(k)}>{labels[k]}</button>
            ))}
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '颜色', 'Colours')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '底色', 'Base colour')}</span>
              <input className="ws-input ws-color" type="color" value={c1} onChange={(e) => setC1(e.target.value)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '图案色', 'Pattern colour')}</span>
              <input className="ws-input ws-color" type="color" value={c2} onChange={(e) => setC2(e.target.value)} />
            </label>
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '尺寸', 'Size')}>
          <div className="ws-fields">
            <Slider label={uiText(locale, '单元尺寸', 'Tile size')} value={size} min={4} max={80} unit="px" onChange={setSize} />
            <Slider label={specText(locale, 'Angle')} value={angle} min={0} max={180} unit="°" onChange={setAngle} />
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '配色预设', 'Colour presets')}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
            {[['#eef2ff', '#dfe7ff'], ['#0b1f66', '#8ea2ff'], ['#f6dc84', '#111827'], ['#0f766e', '#ccfbf1']].map(([a, b]) => (
              <button key={a + b} type="button" title={`${a} / ${b}`} onClick={() => { setC1(a); setC2(b); }} style={{ height: 36, borderRadius: 10, border: '1px solid var(--edge)', backgroundColor: a, backgroundImage: `repeating-linear-gradient(45deg, ${b} 0 6px, ${a} 6px 12px)`, cursor: 'pointer' }} />
            ))}
          </div>
        </WsSection>
      </WsAside>
    </>
  );
}
