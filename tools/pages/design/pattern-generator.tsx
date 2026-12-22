'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type PatternKind = 'dots' | 'grid' | 'stripes' | 'waves' | 'checker' | 'triangles';

function patternCss(kind: PatternKind, fg: string, bg: string, size: number, stroke: number, angle: number): string {
  const p = size;
  const s = stroke;
  if (kind === 'grid') {
    return 'background-color: ' + bg + ';\nbackground-image: linear-gradient(' + fg + ' ' + s + 'px, transparent ' + s + 'px), linear-gradient(90deg, ' + fg + ' ' + s + 'px, transparent ' + s + 'px);\nbackground-size: ' + p + 'px ' + p + 'px;';
  }
  if (kind === 'stripes') {
    return 'background: repeating-linear-gradient(' + angle + 'deg, ' + fg + ' 0, ' + fg + ' ' + s + 'px, ' + bg + ' ' + s + 'px, ' + bg + ' ' + p + 'px);';
  }
  if (kind === 'waves') {
    return 'background-color: ' + bg + ';\nbackground-image: radial-gradient(circle at 100% 50%, transparent 20%, ' + fg + ' 21%, ' + fg + ' 34%, transparent 35%, transparent), radial-gradient(circle at 0 50%, transparent 20%, ' + fg + ' 21%, ' + fg + ' 34%, transparent 35%, transparent);\nbackground-size: ' + p + 'px ' + p + 'px;';
  }
  if (kind === 'checker') {
    return 'background-color: ' + bg + ';\nbackground-image: conic-gradient(' + fg + ' 25%, transparent 0 50%, ' + fg + ' 0 75%, transparent 0);\nbackground-size: ' + p + 'px ' + p + 'px;';
  }
  if (kind === 'triangles') {
    return 'background-color: ' + bg + ';\nbackground-image: linear-gradient(135deg, ' + fg + ' 25%, transparent 25%), linear-gradient(225deg, ' + fg + ' 25%, transparent 25%), linear-gradient(45deg, ' + fg + ' 25%, transparent 25%), linear-gradient(315deg, ' + fg + ' 25%, transparent 25%);\nbackground-position: ' + (p / 2) + 'px 0, ' + (p / 2) + 'px 0, 0 0, 0 0;\nbackground-size: ' + p + 'px ' + p + 'px;';
  }
  return 'background-color: ' + bg + ';\nbackground-image: radial-gradient(circle, ' + fg + ' ' + (s * 0.9) + 'px, transparent ' + (s * 1.1) + 'px);\nbackground-size: ' + p + 'px ' + p + 'px;';
}

/** Pattern Generator: six tileable CSS patterns with a live preview and copyable CSS (T6). */
export default function PatternGeneratorPage({ locale }: PageProps) {
  const tool = useTool('pattern-generator');
  const c = wsCopy(locale);
  useEffect(() => {
    if (tool.spec && tool.text === '') tool.setText('seed');
  }, [tool.spec, tool.text]);

  const previewRef = useRef<HTMLDivElement>(null);
  const [kind, setKind] = useState<PatternKind>('dots');
  const [fg, setFg] = useState('#8ea2ff');
  const [bg, setBg] = useState('#ffffff');
  const [size, setSize] = useState(20);
  const [stroke, setStroke] = useState(2);
  const [angle, setAngle] = useState(45);
  const [copied, setCopied] = useState(false);

  const css = patternCss(kind, fg, bg, size, stroke, angle);

  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    el.style.cssText = 'width:100%;height:100%;min-height:220px;border-radius:16px;border:1px solid var(--edge);' + css.replace(/\n/g, ' ');
  }, [css]);

  const copyCss = async () => {
    if (await copyText(css)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };
  const downloadCss = () => downloadBlob(new Blob([css], { type: 'text/css;charset=utf-8' }), 'pattern.css');

  if (!tool.spec) return <ToolLoading />;

  const kinds: Record<PatternKind, string> = {
    dots: uiText(locale, '圆点', 'Dots'),
    grid: uiText(locale, '网格', 'Grid'),
    stripes: uiText(locale, '条纹', 'Stripes'),
    waves: uiText(locale, '波浪', 'Waves'),
    checker: uiText(locale, '格子', 'Checker'),
    triangles: uiText(locale, '几何三角', 'Triangles'),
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
      <ToolStatus tone={copied ? 'ok' : undefined}>
        {copied ? c.copied : kinds[kind] + ' · ' + size + 'px · ' + stroke + 'px'}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel title={uiText(locale, '预览', 'Preview')} meta={kinds[kind] + ' · ' + size + 'px'}>
            <div className="tk-frame-canvas" style={{ flex: 1, minHeight: 180, overflow: 'hidden' }}>
              <div ref={previewRef} role="img" aria-label={uiText(locale, '图案预览', 'Pattern preview')} />
            </div>
            <pre className="tk-code" style={{ flex: '0 0 auto', maxHeight: '36%', overflow: 'auto', borderTop: '1px solid var(--edge)' }}>{css}</pre>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '图案', 'Pattern')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Type')}</span>
              <select className="ws-select" value={kind} onChange={(e) => setKind(e.target.value as PatternKind)}>
                {(Object.keys(kinds) as PatternKind[]).map((key) => <option key={key} value={key}>{kinds[key]}</option>)}
              </select>
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '前景色', 'Foreground')}<b className="mono">{fg}</b></span>
              <input className="ws-input ws-color" type="color" value={fg} onChange={(e) => setFg(e.target.value)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Background colour')}<b className="mono">{bg}</b></span>
              <input className="ws-input ws-color" type="color" value={bg} onChange={(e) => setBg(e.target.value)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Size')}<b>{size}px</b></span>
              <input className="ws-range" type="range" min={6} max={80} step={1} value={size} onChange={(e) => setSize(Number(e.target.value))} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '粗细', 'Thickness')}<b>{stroke}px</b></span>
              <input className="ws-range" type="range" min={1} max={12} step={1} value={stroke} onChange={(e) => setStroke(Number(e.target.value))} />
            </label>
            {kind === 'stripes' && (
              <label className="ws-field">
                <span className="ws-field-label">{specText(locale, 'Angle')}<b>{angle}°</b></span>
                <input className="ws-range" type="range" min={0} max={180} step={1} value={angle} onChange={(e) => setAngle(Number(e.target.value))} />
              </label>
            )}
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '默认 CSS', 'Default CSS')}>
          <pre className="tk-pre" style={{ padding: 10, fontSize: 11.5, border: '1px solid var(--edge)', borderRadius: 'var(--r)' }}>{tool.result?.text || '—'}</pre>
        </WsSection>
      </WsAside>
    </>
  );
}
