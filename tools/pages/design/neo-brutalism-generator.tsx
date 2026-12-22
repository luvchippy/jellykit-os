'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const PRESETS: { name: string; bg: string; ink: string; border: number; radius: number; offset: number; blur: number }[] = [
  { name: 'Classic', bg: '#f6dc84', ink: '#111111', border: 2, radius: 6, offset: 4, blur: 0 },
  { name: 'Pink', bg: '#ff9ecb', ink: '#111111', border: 3, radius: 12, offset: 6, blur: 0 },
  { name: 'Mint', bg: '#9ff5c8', ink: '#0b1f66', border: 2, radius: 4, offset: 5, blur: 0 },
  { name: 'Blue', bg: '#8ea2ff', ink: '#0b1f66', border: 3, radius: 8, offset: 6, blur: 8 },
];

/** Neo-Brutalism Generator: live hard-shadow preview with local CSS output (T6). The engine result is kept as the default CSS reference. */
export default function NeoBrutalismGeneratorPage({ locale }: PageProps) {
  const tool = useTool('neo-brutalism-generator');
  const c = wsCopy(locale);
  useEffect(() => {
    if (tool.spec && tool.text === '') tool.setText('seed');
  }, [tool.spec, tool.text]);

  const [bg, setBg] = useState('#f6dc84');
  const [ink, setInk] = useState('#111111');
  const [border, setBorder] = useState(2);
  const [radius, setRadius] = useState(6);
  const [offset, setOffset] = useState(4);
  const [blur, setBlur] = useState(0);
  const [label, setLabel] = useState(uiText(locale, '点我', 'Click me'));
  const [copied, setCopied] = useState(false);

  const css = [
    'background: ' + bg + ';',
    'color: ' + ink + ';',
    'border: ' + border + 'px solid ' + ink + ';',
    'border-radius: ' + radius + 'px;',
    'box-shadow: ' + offset + 'px ' + offset + 'px ' + blur + 'px ' + ink + ';',
    'padding: 14px 26px;',
    'font-size: 16px;',
    'font-weight: 800;',
    'cursor: pointer;',
  ].join('\n');

  const copyCss = async () => {
    if (await copyText(css)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };
  const downloadCss = () => downloadBlob(new Blob([css], { type: 'text/css;charset=utf-8' }), 'neo-brutalism.css');

  if (!tool.spec) return <ToolLoading />;

  const style: CSSProperties = {
    background: bg,
    color: ink,
    border: border + 'px solid ' + ink,
    borderRadius: radius,
    boxShadow: offset + 'px ' + offset + 'px ' + blur + 'px ' + ink,
    padding: '16px 30px',
    fontSize: 18,
    fontWeight: 800,
    cursor: 'pointer',
    fontFamily: 'inherit',
  };
  const applyPreset = (p: typeof PRESETS[number]) => {
    setBg(p.bg); setInk(p.ink); setBorder(p.border); setRadius(p.radius); setOffset(p.offset); setBlur(p.blur);
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" onClick={() => void copyCss()}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
        </button>
        <button className="ws-act ws-act-primary" type="button" onClick={downloadCss}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.busy ? undefined : css ? 'ok' : undefined}>
        {copied ? c.copied : tool.busy ? c.running : uiText(locale, '已生成 CSS', 'CSS ready') + ' · ' + border + 'px / r' + radius}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel title={uiText(locale, '预览', 'Preview')} meta={border + 'px · r' + radius}>
            <div className="tk-frame-canvas" style={{ flex: 1, minHeight: 180, overflow: 'hidden', background: '#f5f2ea' }}>
              <button type="button" style={style}>{label || 'Button'}</button>
            </div>
            <pre className="tk-code" style={{ flex: '0 0 auto', maxHeight: '36%', overflow: 'auto', borderTop: '1px solid var(--edge)' }}>{css}</pre>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '预设', 'Presets')}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {PRESETS.map((p) => <button key={p.name} className="chip-btn" type="button" onClick={() => applyPreset(p)}>{p.name}</button>)}
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '按钮', 'Button')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Text')}</span>
              <input className="ws-input" type="text" value={label} onChange={(e) => setLabel(e.target.value)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Background colour')}</span>
              <input className="ws-input ws-color" type="color" value={bg} onChange={(e) => setBg(e.target.value)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Colour')}</span>
              <input className="ws-input ws-color" type="color" value={ink} onChange={(e) => setInk(e.target.value)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '边框宽度', 'Border width')}<b>{border}px</b></span>
              <input className="ws-range" type="range" min={0} max={10} step={1} value={border} onChange={(e) => setBorder(Number(e.target.value))} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '圆角', 'Radius')}<b>{radius}px</b></span>
              <input className="ws-range" type="range" min={0} max={40} step={1} value={radius} onChange={(e) => setRadius(Number(e.target.value))} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '阴影偏移', 'Shadow offset')}<b>{offset}px</b></span>
              <input className="ws-range" type="range" min={-12} max={20} step={1} value={offset} onChange={(e) => setOffset(Number(e.target.value))} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Blur')}<b>{blur}px</b></span>
              <input className="ws-range" type="range" min={0} max={40} step={1} value={blur} onChange={(e) => setBlur(Number(e.target.value))} />
            </label>
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '默认 CSS', 'Default CSS')}>
          <pre className="tk-pre" style={{ padding: 10, fontSize: 11.5, border: '1px solid var(--edge)', borderRadius: 'var(--r)' }}>{tool.result?.text || '—'}</pre>
        </WsSection>
      </WsAside>
    </>
  );
}
