'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { copyText } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsSection } from '@/components/Workspace';
import { CopyIconButton, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const value = parseInt(hex.slice(1), 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

/** Random Color Generator: swatch preview plus HEX / RGB / HSL and recent colours (T6). */
export default function RandomColorPage({ locale }: PageProps) {
  const tool = useTool('random-color');
  const c = wsCopy(locale);
  const [history, setHistory] = useState<string[]>([]);
  const [copied, setCopied] = useState('');
  const started = useRef(false);
  useEffect(() => {
    if (!tool.spec || started.current) return;
    started.current = true;
    void tool.run();
  }, [tool.spec, tool.run]);
  const out = (tool.result?.text ?? '').trim().toLowerCase();
  const validHex = /^#[0-9a-f]{6}$/.test(out);
  useEffect(() => {
    if (!validHex) return;
    setHistory((prev) => (prev[0] === out ? prev : [out, ...prev].slice(0, 18)));
  }, [out, validHex]);
  if (!tool.spec) return <ToolLoading />;
  const hex = validHex ? out : '#000000';
  const { r, g, b } = hexToRgb(hex);
  const hsl = rgbToHsl(r, g, b);
  const hexText = hex.toUpperCase();
  const rgbText = 'rgb(' + r + ', ' + g + ', ' + b + ')';
  const hslText = 'hsl(' + hsl.h + ', ' + hsl.s + '%, ' + hsl.l + '%)';
  const copy = async (value: string, key: string) => {
    const ok = await copyText(value);
    if (ok) {
      setCopied(key);
      window.setTimeout(() => setCopied(''), 1400);
    }
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : validHex ? 'ok' : undefined}>
        {tool.error ? tool.error : validHex ? hexText + ' · ' + rgbText : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="tk-frame-canvas tk-checker" style={{ flex: 1, minWidth: 0, borderRadius: 'var(--r-lg)', border: '1.5px solid var(--edge)', overflow: 'hidden' }}>
          <div style={{ width: 'min(320px, 72%)', aspectRatio: '1 / 1', borderRadius: 22, background: hex, border: '1.5px solid var(--edge)', boxShadow: 'var(--sh)' }} />
          <strong className="mono" style={{ fontSize: 'clamp(22px, 4vw, 30px)', letterSpacing: '.02em' }}>{hexText}</strong>
          <span className="tk-note">{uiText(locale, '点击右侧重新生成，或点击历史色块复制 HEX', 'Regenerate from the panel, or click a recent swatch to copy its HEX')}</span>
        </div>
      </div>
      <WsAside label={uiText(locale, '颜色', 'Colour')}>
        <WsSection title={uiText(locale, '当前颜色', 'Current colour')}>
          <div className="ws-fields">
            <div className="ws-field">
              <span className="ws-field-label">HEX</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input className="ws-input mono" readOnly value={hexText} aria-label="HEX" />
                <CopyIconButton onClick={() => void copy(hexText, 'hex')} label={copied === 'hex' ? c.copied : c.copy} done={copied === 'hex'} />
              </div>
            </div>
            <div className="ws-field">
              <span className="ws-field-label">RGB</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input className="ws-input mono" readOnly value={rgbText} aria-label="RGB" />
                <CopyIconButton onClick={() => void copy(rgbText, 'rgb')} label={copied === 'rgb' ? c.copied : c.copy} done={copied === 'rgb'} />
              </div>
            </div>
            <div className="ws-field">
              <span className="ws-field-label">HSL</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input className="ws-input mono" readOnly value={hslText} aria-label="HSL" />
                <CopyIconButton onClick={() => void copy(hslText, 'hsl')} label={copied === 'hsl' ? c.copied : c.copy} done={copied === 'hsl'} />
              </div>
            </div>
          </div>
          <button className="btn btn-primary ws-btn-full" type="button" onClick={() => void tool.run()} disabled={tool.busy}>
            <Icon name="sparkles" size={14} />{tool.busy ? c.running : uiText(locale, '重新生成', 'Generate again')}
          </button>
        </WsSection>
        {history.length > 0 && (
          <WsSection title={uiText(locale, '最近颜色', 'Recent colours')}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8 }}>
              {history.map((item, index) => (
                <button
                  key={item + index}
                  type="button"
                  title={item.toUpperCase()}
                  aria-label={item.toUpperCase()}
                  onClick={() => void copy(item.toUpperCase(), 'h' + index)}
                  style={{ aspectRatio: '1 / 1', borderRadius: 9, background: item, border: '1.5px solid var(--edge)', cursor: 'pointer', boxShadow: copied === 'h' + index ? '0 0 0 3px var(--accent)' : undefined }}
                />
              ))}
            </div>
          </WsSection>
        )}
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '颜色在浏览器内随机生成，格式转换也在本机完成。', 'Colours are generated at random in the browser and converted locally.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
