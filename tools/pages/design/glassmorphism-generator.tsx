'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { CopyIconButton, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const parse = (hex: string): [number, number, number] => {
  const m = /^#?([0-9a-fA-F]{6})$/.exec(hex.trim());
  const int = parseInt(m ? m[1] : 'ffffff', 16);
  return [(int >> 16) & 255, (int >> 8) & 255, int & 255];
};

function Slider({ label, value, min, max, unit, onChange }: { label: string; value: number; min: number; max: number; unit: string; onChange: (value: number) => void }) {
  return (
    <label className="ws-field">
      <span className="ws-field-label">{label}<b>{value}{unit}</b></span>
      <input className="ws-range" type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

/** Glassmorphism Generator: local frosted-glass builder with live backdrop preview (T6). */
export default function GlassmorphismGeneratorPage({ locale }: PageProps) {
  const tool = useTool('glassmorphism-generator');
  const c = wsCopy(locale);
  const [tint, setTint] = useState('#ffffff');
  const [alpha, setAlpha] = useState(18);
  const [blur, setBlur] = useState(12);
  const [saturation, setSaturation] = useState(120);
  const [radius, setRadius] = useState(16);
  const [borderWidth, setBorderWidth] = useState(1);
  const [borderAlpha, setBorderAlpha] = useState(35);
  const [shadow, setShadow] = useState(18);
  const [copiedCss, setCopiedCss] = useState(false);
  useEffect(() => {
    if (tool.spec && !tool.result && !tool.busy && !tool.error) void tool.run();
  }, [tool.spec, tool.result, tool.busy, tool.error, tool.opts, tool.text, tool.files, tool.run]);
  if (!tool.spec) return <ToolLoading />;
  const [r, g, b] = parse(tint);
  const a = (alpha / 100).toFixed(2);
  const ba = (borderAlpha / 100).toFixed(2);
  const shadowAlpha = (shadow / 100).toFixed(2);
  const filter = `blur(${blur}px) saturate(${saturation}%)`;
  const background = `rgba(${r}, ${g}, ${b}, ${a})`;
  const border = `${borderWidth}px solid rgba(${r}, ${g}, ${b}, ${ba})`;
  const boxShadow = `0 8px 32px rgba(11, 31, 102, ${shadowAlpha})`;
  const css = `background: ${background};\nbackdrop-filter: ${filter};\n-webkit-backdrop-filter: ${filter};\nborder: ${border};\nborder-radius: ${radius}px;\nbox-shadow: ${boxShadow};`;
  const glassStyle: CSSProperties = {
    background,
    backdropFilter: filter,
    WebkitBackdropFilter: filter,
    border,
    borderRadius: radius,
    boxShadow,
  };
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
        <button className="ws-act ws-act-primary" type="button" onClick={() => downloadBlob(new Blob([css], { type: 'text/css;charset=utf-8' }), 'glass.css')}><Icon name="download" size={14} />{c.export}</button>
      </ToolActions>
      <ToolStatus tone="ok">
        {uiText(locale, '浏览器本地生成', 'Generated in browser')} · blur {blur}px · {alpha}%
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel title={specText(locale, 'Preview')} meta={`blur ${blur}px`}>
            <div className="ws-drop-body">
              <div className="tk-frame-canvas" style={{ borderRadius: 12, border: '1px solid var(--edge)', minHeight: 320, padding: 0, overflow: 'hidden' }}>
                <div style={{ position: 'relative', width: '100%', minHeight: 320, padding: 24, display: 'grid', placeItems: 'center', overflow: 'hidden', background: 'linear-gradient(135deg, #ff9a9e 0%, #fad0c4 24%, #a18cd1 56%, #3554f5 100%)' }}>
                  <span aria-hidden style={{ position: 'absolute', width: 170, height: 170, borderRadius: '50%', background: '#f6dc84', top: 18, left: 34, opacity: .9 }} />
                  <span aria-hidden style={{ position: 'absolute', width: 150, height: 150, borderRadius: '50%', background: '#34d399', bottom: 14, right: 28, opacity: .85 }} />
                  <span aria-hidden style={{ position: 'absolute', width: 90, height: 90, borderRadius: 24, background: '#ffffff', top: 40, right: 90, transform: 'rotate(18deg)', opacity: .55 }} />
                  <div style={{ position: 'relative', width: 'min(340px, 100%)', padding: 22, color: '#ffffff', textShadow: '0 1px 2px rgba(0, 0, 0, .18)', ...glassStyle }}>
                    <strong style={{ fontSize: 20, letterSpacing: '-.01em' }}>Frosted glass</strong>
                    <p style={{ margin: '8px 0 0', fontSize: 13.5, lineHeight: 1.55, opacity: .92 }}>{uiText(locale, '半透明卡片叠加背景模糊，适合叠在色彩丰富的背景上。', 'A translucent card with backdrop blur, designed to sit over a colourful background.')}</p>
                  </div>
                </div>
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
        <WsSection title={uiText(locale, '玻璃', 'Glass')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '色调', 'Tint')}</span>
              <input className="ws-input ws-color" type="color" value={tint} onChange={(e) => setTint(e.target.value)} />
            </label>
            <Slider label={uiText(locale, '不透明度', 'Opacity')} value={alpha} min={0} max={60} unit="%" onChange={setAlpha} />
            <Slider label={specText(locale, 'Blur')} value={blur} min={0} max={40} unit="px" onChange={setBlur} />
            <Slider label={uiText(locale, '饱和度', 'Saturation')} value={saturation} min={100} max={200} unit="%" onChange={setSaturation} />
            <Slider label={uiText(locale, '圆角', 'Radius')} value={radius} min={0} max={40} unit="px" onChange={setRadius} />
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '边框与阴影', 'Border & shadow')}>
          <div className="ws-fields">
            <Slider label={uiText(locale, '边框宽度', 'Border width')} value={borderWidth} min={0} max={4} unit="px" onChange={setBorderWidth} />
            <Slider label={uiText(locale, '边框不透明度', 'Border opacity')} value={borderAlpha} min={0} max={100} unit="%" onChange={setBorderAlpha} />
            <Slider label={uiText(locale, '阴影强度', 'Shadow strength')} value={shadow} min={0} max={40} unit="%" onChange={setShadow} />
          </div>
        </WsSection>
      </WsAside>
    </>
  );
}
