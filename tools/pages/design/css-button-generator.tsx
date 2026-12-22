'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { CopyIconButton, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type Variant = 'solid' | 'outline' | 'soft' | 'brutal';

const VARIANTS: Variant[] = ['solid', 'outline', 'soft', 'brutal'];

const parse = (hex: string): [number, number, number] => {
  const m = /^#?([0-9a-fA-F]{6})$/.exec(hex.trim());
  const int = parseInt(m ? m[1] : '3554f5', 16);
  return [(int >> 16) & 255, (int >> 8) & 255, int & 255];
};

const toHex = (r: number, g: number, b: number) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

const mix = (a: string, b: string, t: number) => {
  const A = parse(a), B = parse(b);
  return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
};

function Slider({ label, value, min, max, unit, onChange }: { label: string; value: number; min: number; max: number; unit: string; onChange: (value: number) => void }) {
  return (
    <label className="ws-field">
      <span className="ws-field-label">{label}<b>{value}{unit}</b></span>
      <input className="ws-range" type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

/** CSS Button Generator: local solid / outline / soft / neo-brutal builder with hover states (T6). */
export default function CssButtonGeneratorPage({ locale }: PageProps) {
  const tool = useTool('css-button-generator');
  const c = wsCopy(locale);
  const [variant, setVariant] = useState<Variant>('solid');
  const [bg, setBg] = useState('#3554f5');
  const [fg, setFg] = useState('#ffffff');
  const [radius, setRadius] = useState(10);
  const [padX, setPadX] = useState(18);
  const [padY, setPadY] = useState(10);
  const [fontSize, setFontSize] = useState(15);
  const [weight, setWeight] = useState('700');
  const [offset, setOffset] = useState(4);
  const [copiedCss, setCopiedCss] = useState(false);
  if (!tool.spec) return <ToolLoading />;
  const labels: Record<Variant, string> = {
    solid: uiText(locale, '实心', 'Solid'),
    outline: uiText(locale, '描边', 'Outline'),
    soft: uiText(locale, '柔和', 'Soft'),
    brutal: uiText(locale, '新粗野主义', 'Neo-brutal'),
  };
  const common = `padding: ${padY}px ${padX}px; border-radius: ${radius}px; font-size: ${fontSize}px; font-weight: ${weight}; font-family: inherit; cursor: pointer; transition: transform .15s ease, box-shadow .15s ease, background-color .15s ease, color .15s ease, border-color .15s ease;`;
  let base = '';
  let hover = '';
  let active = '';
  if (variant === 'solid') {
    const darker = mix(bg, '#000000', 0.14);
    base = `${common} background: ${bg}; color: ${fg}; border: 1.5px solid ${bg};`;
    hover = `background: ${darker}; border-color: ${darker}; transform: translateY(-1px);`;
    active = 'transform: translateY(0);';
  } else if (variant === 'outline') {
    base = `${common} background: transparent; color: ${bg}; border: 1.5px solid ${bg};`;
    hover = `background: ${bg}; color: ${fg}; transform: translateY(-1px);`;
    active = 'transform: translateY(0);';
  } else if (variant === 'soft') {
    const tint = mix(bg, '#ffffff', 0.86);
    base = `${common} background: ${tint}; color: ${bg}; border: 1.5px solid transparent;`;
    hover = `background: ${bg}; color: ${fg}; transform: translateY(-1px);`;
    active = 'transform: translateY(0);';
  } else {
    const press = Math.max(1, offset - 2);
    base = `${common} background: ${bg}; color: ${fg}; border: 2px solid #111111; box-shadow: ${offset}px ${offset}px 0 #111111;`;
    hover = `transform: translate(-2px, -2px); box-shadow: ${offset + 2}px ${offset + 2}px 0 #111111;`;
    active = `transform: translate(${press}px, ${press}px); box-shadow: ${press}px ${press}px 0 #111111;`;
  }
  const cls = 'jk-btn-preview';
  const previewCss = `.${cls} { ${base} }\n.${cls}:hover { ${hover} }\n.${cls}:active { ${active} }`;
  const css = `.button { ${base} }\n.button:hover { ${hover} }\n.button:active { ${active} }`;
  const out = (tool.result?.text ?? '').trim();
  const label = tool.text.trim() || 'Click me';
  const copyCss = async () => {
    if (!(await copyText(css))) return;
    setCopiedCss(true);
    window.setTimeout(() => setCopiedCss(false), 1400);
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" onClick={() => void copyCss()}><Icon name={copiedCss ? 'check' : 'copy'} size={14} />{copiedCss ? c.copied : c.copy}</button>
        <button className="ws-act ws-act-primary" type="button" onClick={() => downloadBlob(new Blob([css], { type: 'text/css;charset=utf-8' }), 'button.css')}><Icon name="download" size={14} />{c.export}</button>
      </ToolActions>
      <ToolStatus tone="ok">
        {uiText(locale, '浏览器本地生成', 'Generated in browser')} · {labels[variant]} · {radius}px
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel title={uiText(locale, '实时预览（悬停试用）', 'Live preview (try hovering)')} meta={labels[variant]}>
            <div className="ws-drop-body">
              <style>{previewCss}</style>
              <div className="tk-frame-canvas" style={{ borderRadius: 12, border: '1px solid var(--edge)', minHeight: 300 }}>
                <button type="button" className={cls}>{label}</button>
                <div style={{ display: 'flex', gap: 14, marginTop: 10 }}>
                  <div style={{ width: 92, height: 34, borderRadius: radius, background: bg, border: '1px solid var(--edge)' }} title={bg} />
                  <div style={{ width: 92, height: 34, borderRadius: radius, background: fg, border: '1px solid var(--edge)' }} title={fg} />
                </div>
                <span className="ws-aside-hint">{uiText(locale, '把鼠标移到按钮上查看悬停效果。', 'Hover the button to see the hover state.')}</span>
              </div>
              <div style={{ border: '1px solid var(--edge)', borderRadius: 12, overflow: 'hidden', background: 'var(--surface)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 12px', borderBottom: '1px solid var(--edge)' }}>
                  <span className="label">{uiText(locale, 'CSS 代码', 'CSS')}</span>
                  <CopyIconButton onClick={() => void copyCss()} label={copiedCss ? c.copied : c.copy} done={copiedCss} disabled={!css} />
                </div>
                <pre className="tk-code">{css}</pre>
              </div>
              {out || tool.result?.html ? (
                <details style={{ border: '1px solid var(--edge)', borderRadius: 12, background: 'var(--surface)' }}>
                  <summary style={{ padding: '10px 14px', cursor: 'pointer', fontSize: 12, fontWeight: 700, color: 'var(--ink-3)' }}>{uiText(locale, '引擎默认输出', 'Engine default output')}</summary>
                  {out ? <pre className="tk-code">{out}</pre> : null}
                </details>
              ) : null}
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '按钮文字', 'Button label')}>
          <label className="ws-field">
            <span className="ws-field-label">{specText(locale, 'Text')}</span>
            <input className="ws-input" value={tool.text} onChange={(e) => tool.setText(e.target.value)} placeholder="Click me" />
          </label>
        </WsSection>
        <WsSection title={uiText(locale, '样式', 'Style')}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6 }}>
            {VARIANTS.map((v) => (
              <button key={v} type="button" className={'btn' + (variant === v ? ' btn-primary' : '')} onClick={() => setVariant(v)}>{labels[v]}</button>
            ))}
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '颜色', 'Colours')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '主色', 'Accent colour')}</span>
              <input className="ws-input ws-color" type="color" value={bg} onChange={(e) => setBg(e.target.value)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '文字颜色', 'Text colour')}</span>
              <input className="ws-input ws-color" type="color" value={fg} onChange={(e) => setFg(e.target.value)} />
            </label>
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '形状与排版', 'Shape & type')}>
          <div className="ws-fields">
            <Slider label={uiText(locale, '圆角', 'Radius')} value={radius} min={0} max={40} unit="px" onChange={setRadius} />
            <Slider label={uiText(locale, '水平内边距', 'Padding X')} value={padX} min={6} max={40} unit="px" onChange={setPadX} />
            <Slider label={uiText(locale, '垂直内边距', 'Padding Y')} value={padY} min={4} max={24} unit="px" onChange={setPadY} />
            <Slider label={uiText(locale, '字号', 'Font size')} value={fontSize} min={12} max={24} unit="px" onChange={setFontSize} />
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '字重', 'Font weight')}</span>
              <select className="ws-select" value={weight} onChange={(e) => setWeight(e.target.value)}>
                {['500', '600', '700', '800', '900'].map((w) => <option key={w} value={w}>{w}</option>)}
              </select>
            </label>
            {variant === 'brutal' ? <Slider label={uiText(locale, '投影偏移', 'Shadow offset')} value={offset} min={2} max={10} unit="px" onChange={setOffset} /> : null}
          </div>
        </WsSection>
      </WsAside>
    </>
  );
}
