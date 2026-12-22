'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type Shape = 'raised' | 'inset' | 'concave' | 'convex';

const hexToRgb = (hex: string): [number, number, number] => {
  let h = hex.replace('#', '').trim();
  if (h.length === 3) h = h.split('').map((ch) => ch + ch).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: string, b: string, t: number) => {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return '#' + [r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t]
    .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
};
const hex6 = (value: string) => (/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#e6ebff');

/** Neumorphism Generator: soft UI surface presets with live shadow colours (T6). */
export default function NeumorphismGeneratorPage({ locale }: PageProps) {
  const tool = useTool('neumorphism-generator');
  const c = wsCopy(locale);
  useEffect(() => {
    if (tool.spec && tool.text === '') tool.setText('seed');
  }, [tool.spec, tool.text]);

  const [bg, setBg] = useState('#e6ebff');
  const [shape, setShape] = useState<Shape>('raised');
  const [distance, setDistance] = useState(8);
  const [blur, setBlur] = useState(16);
  const [radius, setRadius] = useState(20);
  const [copied, setCopied] = useState(false);

  const color = hex6(bg);
  const light = mix(color, '#ffffff', 0.72);
  const dark = mix(color, '#1b2440', 0.2);
  const ink = mix(color, '#1b2440', 0.58);
  const d = distance;
  const shadows = d + 'px ' + d + 'px ' + blur + 'px ' + dark + ', -' + d + 'px -' + d + 'px ' + blur + 'px ' + light;
  const insetShadows = 'inset ' + d + 'px ' + d + 'px ' + blur + 'px ' + dark + ', inset -' + d + 'px -' + d + 'px ' + blur + 'px ' + light;
  let css = '';
  if (shape === 'raised') css = 'background: ' + color + ';\nbox-shadow: ' + shadows + ';\nborder-radius: ' + radius + 'px;';
  else if (shape === 'inset') css = 'background: ' + color + ';\nbox-shadow: ' + insetShadows + ';\nborder-radius: ' + radius + 'px;';
  else if (shape === 'concave') css = 'background: linear-gradient(145deg, ' + light + ', ' + dark + ');\nbox-shadow: ' + shadows + ';\nborder-radius: ' + radius + 'px;';
  else css = 'background: linear-gradient(145deg, ' + dark + ', ' + light + ');\nbox-shadow: ' + shadows + ';\nborder-radius: ' + radius + 'px;';

  const copyCss = async () => {
    if (await copyText(css)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };
  const downloadCss = () => downloadBlob(new Blob([css], { type: 'text/css;charset=utf-8' }), 'neumorphism.css');

  if (!tool.spec) return <ToolLoading />;

  const shapeLabel: Record<Shape, string> = {
    raised: uiText(locale, '外凸', 'Raised'),
    inset: uiText(locale, '内凹 / 按下', 'Inset / pressed'),
    concave: uiText(locale, '凹面', 'Concave'),
    convex: uiText(locale, '凸面', 'Convex'),
  };
  const style: CSSProperties = {
    width: 190,
    height: 190,
    borderRadius: radius,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    color: ink,
    fontWeight: 700,
    fontSize: 14,
  };
  if (shape === 'raised') { style.background = color; style.boxShadow = shadows; }
  else if (shape === 'inset') { style.background = color; style.boxShadow = insetShadows; }
  else if (shape === 'concave') { style.background = 'linear-gradient(145deg, ' + light + ', ' + dark + ')'; style.boxShadow = shadows; }
  else { style.background = 'linear-gradient(145deg, ' + dark + ', ' + light + ')'; style.boxShadow = shadows; }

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
      <ToolStatus tone={tool.busy ? undefined : 'ok'}>
        {copied ? c.copied : tool.busy ? c.running : shapeLabel[shape] + ' · ' + distance + '/' + blur + 'px'}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel title={uiText(locale, '预览', 'Preview')} meta={shapeLabel[shape]}>
            <div className="tk-frame-canvas" style={{ flex: 1, minHeight: 180, overflow: 'hidden', background: color, transition: 'background .2s ease' }}>
              <div style={style}>
                <Icon name="palette" size={30} />
                <span>{shapeLabel[shape]}</span>
              </div>
            </div>
            <pre className="tk-code" style={{ flex: '0 0 auto', maxHeight: '36%', overflow: 'auto', borderTop: '1px solid var(--edge)' }}>{css}</pre>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '表面', 'Surface')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '样式', 'Shape')}</span>
              <select className="ws-select" value={shape} onChange={(e) => setShape(e.target.value as Shape)}>
                {(Object.keys(shapeLabel) as Shape[]).map((key) => <option key={key} value={key}>{shapeLabel[key]}</option>)}
              </select>
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Background colour')}<b className="mono">{color}</b></span>
              <input className="ws-input ws-color" type="color" value={color} onChange={(e) => setBg(e.target.value)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '阴影距离', 'Distance')}<b>{d}px</b></span>
              <input className="ws-range" type="range" min={2} max={30} step={1} value={distance} onChange={(e) => setDistance(Number(e.target.value))} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Blur')}<b>{blur}px</b></span>
              <input className="ws-range" type="range" min={0} max={60} step={1} value={blur} onChange={(e) => setBlur(Number(e.target.value))} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '圆角', 'Radius')}<b>{radius}px</b></span>
              <input className="ws-range" type="range" min={0} max={80} step={1} value={radius} onChange={(e) => setRadius(Number(e.target.value))} />
            </label>
          </div>
          <p className="ws-aside-hint">{uiText(locale, '亮面与暗面阴影由表面颜色自动派生。', 'Light and dark shadows are derived from the surface colour automatically.')}</p>
        </WsSection>
        <WsSection title={uiText(locale, '默认 CSS', 'Default CSS')}>
          <pre className="tk-pre" style={{ padding: 10, fontSize: 11.5, border: '1px solid var(--edge)', borderRadius: 'var(--r)' }}>{tool.result?.text || '—'}</pre>
        </WsSection>
      </WsAside>
    </>
  );
}
