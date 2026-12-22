'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const normalize = (value: string): string | null => {
  const m = value.trim().match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((ch) => ch + ch).join('');
  return '#' + h.toLowerCase();
};

const hexToRgb = (hex: string) => {
  const h = hex.replace('#', '');
  const int = parseInt(h, 16);
  return { r: (int >> 16) & 255, g: (int >> 8) & 255, b: int & 255 };
};

const rgbToHsl = (r: number, g: number, b: number) => {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === rn ? ((gn - bn) / d + (gn < bn ? 6 : 0)) : max === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4;
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
};

const rgbToHsv = (r: number, g: number, b: number) => {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn), d = max - min;
  let h = 0;
  if (d !== 0) {
    h = max === rn ? ((gn - bn) / d + (gn < bn ? 6 : 0)) : max === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4;
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(max === 0 ? 0 : (d / max) * 100), v: Math.round(max * 100) };
};

const srgbToLinear = (c: number) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
};

const rgbToOklch = (r: number, g: number, b: number) => {
  const lr = srgbToLinear(r), lg = srgbToLinear(g), lb = srgbToLinear(b);
  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;
  const l_ = Math.cbrt(l), m_ = Math.cbrt(m), s_ = Math.cbrt(s);
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bb = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  const C = Math.sqrt(a * a + bb * bb);
  let H = (Math.atan2(bb, a) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { l: L * 100, c: C, h: H };
};

const luminance = (hex: string) => {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
};

const contrast = (a: string, b: string) => {
  const l1 = luminance(a), l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};

const PRESETS = ['#3554f5', '#0b1f66', '#8ea2ff', '#ff8a5c', '#0f766e', '#be123c', '#111827', '#f6dc84'];

/** Color Picker: swatch preview plus HEX / RGB / HSL / HSV / OKLCH readout (T6). */
export default function ColorToolsPage({ locale }: PageProps) {
  const tool = useTool('color-tools');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const raw = tool.text.trim();
  const hex = normalize(raw);
  const out = tool.result?.text ?? '';
  const engine: Record<string, string> = {};
  out.split('\n').forEach((line) => { const i = line.indexOf(':'); if (i > 0) engine[line.slice(0, i).trim()] = line.slice(i + 1).trim(); });
  const rgb = hex ? hexToRgb(hex) : null;
  const hsl = rgb ? rgbToHsl(rgb.r, rgb.g, rgb.b) : null;
  const hsv = rgb ? rgbToHsv(rgb.r, rgb.g, rgb.b) : null;
  const oklch = rgb ? rgbToOklch(rgb.r, rgb.g, rgb.b) : null;
  const lum = hex ? luminance(hex) : 0;
  const onBlack = hex ? contrast(hex, '#000000') : 0;
  const onWhite = hex ? contrast(hex, '#ffffff') : 0;
  const ink = lum > 0.45 ? '#111827' : '#ffffff';
  const rows: [string, string][] = hex && rgb && hsl && hsv && oklch ? [
    ['HEX', engine.HEX ?? hex],
    ['RGB', engine.RGB ?? `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`],
    ['HSL', engine.HSL ?? `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`],
    ['HSV', `hsv(${hsv.h}, ${hsv.s}%, ${hsv.v}%)`],
    ['OKLCH', `oklch(${oklch.l.toFixed(1)}% ${oklch.c.toFixed(3)} ${oklch.h.toFixed(1)})`],
    [uiText(locale, '亮度', 'Luminance'), engine.Luminance ?? lum.toFixed(4)],
    [uiText(locale, '与黑色对比', 'On black'), engine['On black'] ?? `${onBlack.toFixed(2)}:1`],
    [uiText(locale, '与白色对比', 'On white'), engine['On white'] ?? `${onWhite.toFixed(2)}:1`],
  ] : [];
  const pick = (value: string) => { const next = normalize(value); if (next) tool.setText(next); };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={!hex ? 'warn' : out ? 'ok' : undefined}>
        {!hex ? uiText(locale, '请输入 3 或 6 位十六进制颜色，例如 #3554f5', 'Enter a 3 or 6 digit hex colour, e.g. #3554f5') : `${hex} · ${engine.HSL ?? (hsl ? `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)` : '')}`}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel title={specText(locale, 'Preview')} meta={hex ?? raw}>
            <div className="ws-drop-body">
              <div className="tk-frame-canvas" style={{ borderRadius: 12, border: '1px solid var(--edge)', minHeight: 340 }}>
                {hex ? (
                  <div style={{ width: '100%', height: 190, borderRadius: 16, background: hex, border: '1px solid var(--edge)', boxShadow: 'var(--sh)', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', padding: 16 }}>
                    <strong style={{ color: ink, fontFamily: 'var(--font-mono)', fontSize: 22 }}>{hex}</strong>
                    <span style={{ color: ink, fontSize: 12, fontWeight: 700 }}>{rows[1]?.[1]}</span>
                  </div>
                ) : (
                  <div className="tk-empty-hint">{uiText(locale, '无效的十六进制颜色', 'Invalid hex colour')}</div>
                )}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                  {PRESETS.map((p) => (
                    <button key={p} type="button" title={p} aria-label={p} onClick={() => tool.setText(p)} style={{ width: 30, height: 30, borderRadius: 999, background: p, border: hex === p ? '2px solid var(--accent)' : '1px solid var(--edge)', cursor: 'pointer' }} />
                  ))}
                </div>
              </div>
              <div style={{ border: '1px solid var(--edge)', borderRadius: 12, overflow: 'hidden', background: 'var(--surface)' }}>
                {rows.length ? rows.map(([label, value]) => <ResultRow key={label} label={label} value={value} />) : <div className="tk-empty-hint">{c.emptyResultBody}</div>}
              </div>
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Colour')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">HEX</span>
              <input className="ws-input mono" value={tool.text} onChange={(e) => tool.setText(e.target.value)} placeholder="#3554f5" spellCheck={false} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '取色器', 'Colour picker')}</span>
              <input className="ws-input ws-color" type="color" value={hex ?? '#3554f5'} onChange={(e) => pick(e.target.value)} />
            </label>
            <button className="btn ws-btn-full" type="button" onClick={() => tool.setText('#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0'))}>
              <Icon name="wand" size={14} />{uiText(locale, '随机颜色', 'Random colour')}
            </button>
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '预设色', 'Presets')}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {PRESETS.map((p) => (
              <button key={p} type="button" title={p} aria-label={p} onClick={() => tool.setText(p)} style={{ height: 36, borderRadius: 10, background: p, border: hex === p ? '2px solid var(--accent)' : '1px solid var(--edge)', cursor: 'pointer' }} />
            ))}
          </div>
        </WsSection>
      </WsAside>
    </>
  );
}
