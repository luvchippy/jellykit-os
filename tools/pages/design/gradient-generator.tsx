'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText } from '@/lib/format';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { CopyIconButton, FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const normalize = (value: string): string | null => {
  const m = value.trim().match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((ch) => ch + ch).join('');
  return '#' + h.toLowerCase();
};

const readColors = (text: string): [string, string] => {
  const parts = text.trim().split(/[\s,]+/).filter(Boolean);
  return [normalize(parts[0] ?? '') ?? '#0b1f66', normalize(parts[1] ?? '') ?? '#8ea2ff'];
};

/** Gradient Generator: live gradient, stop swatches and copyable CSS (T6). */
export default function GradientGeneratorPage({ locale }: PageProps) {
  const tool = useTool('gradient-generator');
  const c = wsCopy(locale);
  const [copiedCss, setCopiedCss] = useState(false);
  if (!tool.spec) return <ToolLoading />;
  const [from, to] = readColors(tool.text);
  const angle = Number(tool.opts.angle ?? 135);
  const out = tool.result?.text ?? '';
  const firstLine = out.split('\n')[0]?.trim() ?? '';
  const gradient = firstLine.startsWith('linear-gradient') ? firstLine : `linear-gradient(${angle}deg, ${from}, ${to})`;
  const css = `background: ${gradient};`;
  const stops = out.split('\n').slice(2).map((s) => s.trim()).filter((s) => /^#[0-9a-f]{6}$/i.test(s));
  const setColor = (index: 0 | 1, value: string) => tool.setText(index === 0 ? `${value} ${to}` : `${from} ${value}`);
  const copyCss = async () => {
    if (!(await copyText(css))) return;
    setCopiedCss(true);
    window.setTimeout(() => setCopiedCss(false), 1400);
  };
  const presets: [string, string][] = [['#0b1f66', '#8ea2ff'], ['#ff8a5c', '#ffd36e'], ['#0f766e', '#a7f3d0'], ['#7c3aed', '#f0abfc'], ['#111827', '#6b7280'], ['#be123c', '#fda4af']];
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : `${angle}° · ${from} → ${to} · ${stops.length || 2} ${uiText(locale, '个色标', 'stops')}`}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel title={specText(locale, 'Preview')} meta={`${angle}°`}>
            <div className="ws-drop-body">
              <div className="tk-frame-canvas" style={{ borderRadius: 12, border: '1px solid var(--edge)' }}>
                <div style={{ width: '100%', height: 250, borderRadius: 14, background: gradient, boxShadow: 'var(--sh)' }} />
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                  {(stops.length ? stops : [from, to]).map((s, i) => (
                    <span key={s + i} title={s} style={{ width: 34, height: 34, borderRadius: 999, background: s, border: '1px solid var(--edge)', boxShadow: 'var(--sh-sm)' }} />
                  ))}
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
        <WsSection title={uiText(locale, '颜色', 'Colours')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '起始色', 'From')}</span>
              <input className="ws-input ws-color" type="color" value={from} onChange={(e) => setColor(0, e.target.value)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '结束色', 'To')}</span>
              <input className="ws-input ws-color" type="color" value={to} onChange={(e) => setColor(1, e.target.value)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '颜色值（空格分隔）', 'Colour values (space separated)')}</span>
              <input className="ws-input mono" value={tool.text} onChange={(e) => tool.setText(e.target.value)} placeholder="#0b1f66 #8ea2ff" spellCheck={false} />
            </label>
          </div>
        </WsSection>
        <WsSection title={specText(locale, 'Angle')}>
          <FieldControl tool={tool} locale={locale} name="angle" />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <button key={a} type="button" className={'btn' + (angle === a ? ' btn-primary' : '')} style={{ height: 28, padding: '0 9px', fontSize: 11.5 }} onClick={() => tool.setOpt('angle', a)}>{a}°</button>
            ))}
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '预设', 'Presets')}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            {presets.map(([a, b]) => (
              <button key={a + b} type="button" title={`${a} → ${b}`} aria-label={`${a} → ${b}`} onClick={() => tool.setText(`${a} ${b}`)} style={{ height: 34, borderRadius: 10, border: '1px solid var(--edge)', background: `linear-gradient(135deg, ${a}, ${b})`, cursor: 'pointer' }} />
            ))}
          </div>
        </WsSection>
      </WsAside>
    </>
  );
}
