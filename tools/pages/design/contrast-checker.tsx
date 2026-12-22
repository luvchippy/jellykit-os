'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const normalize = (value: string): string | null => {
  const m = value.trim().match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((ch) => ch + ch).join('');
  return '#' + h.toLowerCase();
};

const luminance = (hex: string) => {
  const h = hex.replace('#', '');
  const int = parseInt(h, 16);
  const parts = [(int >> 16) & 255, (int >> 8) & 255, int & 255];
  const lin = parts.map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
};

const contrast = (a: string, b: string) => {
  const l1 = luminance(a), l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};

const PASS = { color: '#0f7a3d', background: 'rgba(31,157,85,.14)' };
const FAIL = { color: '#b42318', background: 'rgba(214,69,69,.14)' };

/** Contrast Checker: swatch pair, readable sample and WCAG AA / AAA verdicts (T6). */
export default function ContrastCheckerPage({ locale }: PageProps) {
  const tool = useTool('contrast-checker');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const parts = tool.text.trim().split(/[\s,]+/).filter(Boolean);
  const fg = normalize(parts[0] ?? '') ?? '#000000';
  const bg = normalize(parts[1] ?? '') ?? '#ffffff';
  const valid = Boolean(normalize(parts[0] ?? '') && normalize(parts[1] ?? ''));
  const out = tool.result?.text ?? '';
  const lines = out.split('\n').map((line) => line.trim()).filter(Boolean);
  const ratioMatch = lines[0]?.match(/([\d.]+):1/);
  const normEngine: Record<string, string> = {};
  lines.slice(1).forEach((line) => { const i = line.lastIndexOf(':'); if (i > 0) normEngine[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim(); });
  const ratio = ratioMatch ? Number(ratioMatch[1]) : contrast(fg, bg);
  const statusOf = (key: string, threshold: number) => {
    const engine = normEngine[key];
    if (engine === 'pass') return true;
    if (engine === 'fail') return false;
    return ratio >= threshold;
  };
  const aaNormal = statusOf('aa normal text', 4.5);
  const aaLarge = statusOf('aa large text', 3);
  const aaa = statusOf('aaa', 7);
  const uiPair = ratio >= 3;
  const setColor = (index: 0 | 1, value: string) => tool.setText(index === 0 ? `${value} ${bg}` : `${fg} ${value}`);
  const swap = () => tool.setText(`${bg} ${fg}`);
  const badge = (ok: boolean) => (
    <span style={{ padding: '2px 9px', borderRadius: 999, fontSize: 11.5, fontWeight: 800, color: ok ? PASS.color : FAIL.color, background: ok ? PASS.background : FAIL.background }}>{ok ? uiText(locale, '通过', 'Pass') : uiText(locale, '未通过', 'Fail')}</span>
  );
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={!valid ? 'warn' : tool.error ? 'error' : ratio >= 4.5 ? 'ok' : 'warn'}>
        {!valid ? uiText(locale, '需要两个十六进制颜色，例如 #1b2a6b #ffffff', 'Two hex colours are needed, e.g. #1b2a6b #ffffff') : `${ratio.toFixed(2)}:1 · AA ${aaNormal ? '✓' : '✗'} · AAA ${aaa ? '✓' : '✗'}`}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel title={specText(locale, 'Preview')} meta={`${ratio.toFixed(2)}:1`}>
            <div className="ws-drop-body">
              <div className="tk-frame-canvas" style={{ borderRadius: 12, border: '1px solid var(--edge)', minHeight: 340 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, width: '100%' }}>
                  <div style={{ height: 84, borderRadius: 12, background: fg, border: '1px solid var(--edge)', display: 'flex', alignItems: 'flex-end', padding: 10 }}>
                    <span style={{ color: luminance(fg) > 0.45 ? '#111827' : '#ffffff', fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700 }}>{uiText(locale, '前景', 'Foreground')} {fg}</span>
                  </div>
                  <div style={{ height: 84, borderRadius: 12, background: bg, border: '1px solid var(--edge)', display: 'flex', alignItems: 'flex-end', padding: 10 }}>
                    <span style={{ color: luminance(bg) > 0.45 ? '#111827' : '#ffffff', fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700 }}>{uiText(locale, '背景', 'Background')} {bg}</span>
                  </div>
                </div>
                <div style={{ width: '100%', borderRadius: 14, background: bg, color: fg, padding: 20, border: '1px solid var(--edge)', boxShadow: 'var(--sh-sm)' }}>
                  <div style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.15 }}>{uiText(locale, '大号文字 28px', 'Large text 28px')}</div>
                  <p style={{ margin: '8px 0 0', fontSize: 15, lineHeight: 1.55 }}>{uiText(locale, '16px 正文在这里展示这对前景色与背景色的实际阅读效果。', 'Body copy at 16px shows how this foreground and background pair reads in practice.')}</p>
                  <div style={{ marginTop: 14, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ padding: '6px 12px', borderRadius: 8, border: `1px solid ${fg}`, fontWeight: 700, fontSize: 13 }}>{uiText(locale, '按钮文字', 'Button label')}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                  <strong style={{ fontSize: 42, fontWeight: 800, letterSpacing: '-.02em' }}>{ratio.toFixed(2)}:1</strong>
                  <span className="ws-aside-hint">{uiText(locale, '对比度', 'contrast ratio')}</span>
                </div>
              </div>
              <div style={{ border: '1px solid var(--edge)', borderRadius: 12, overflow: 'hidden', background: 'var(--surface)' }}>
                <ResultRow label={uiText(locale, '对比度', 'Contrast ratio')} value={`${ratio.toFixed(2)}:1`} />
                <ResultRow label={uiText(locale, 'AA 正文（4.5:1）', 'AA normal text (4.5:1)')} value={badge(aaNormal)} mono={false} />
                <ResultRow label={uiText(locale, 'AA 大字（3:1）', 'AA large text (3:1)')} value={badge(aaLarge)} mono={false} />
                <ResultRow label={uiText(locale, 'AAA（7:1）', 'AAA (7:1)')} value={badge(aaa)} mono={false} />
                <ResultRow label={uiText(locale, '界面组件（3:1）', 'UI components (3:1)')} value={badge(uiPair)} mono={false} />
              </div>
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '颜色', 'Colours')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '前景', 'Foreground')}</span>
              <input className="ws-input ws-color" type="color" value={fg} onChange={(e) => setColor(0, e.target.value)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '背景', 'Background')}</span>
              <input className="ws-input ws-color" type="color" value={bg} onChange={(e) => setColor(1, e.target.value)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '颜色对（空格分隔）', 'Colour pair (space separated)')}</span>
              <input className="ws-input mono" value={tool.text} onChange={(e) => tool.setText(e.target.value)} placeholder="#1b2a6b #ffffff" spellCheck={false} />
            </label>
            <button className="btn ws-btn-full" type="button" onClick={swap}>
              <IconSwap />{uiText(locale, '交换前景与背景', 'Swap foreground and background')}
            </button>
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '示例配色', 'Sample pairs')}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
            {[['#1b2a6b', '#ffffff'], ['#111827', '#f6dc84'], ['#ffffff', '#3554f5'], ['#475569', '#ffffff']].map(([a, b]) => (
              <button key={a + b} type="button" title={`${a} / ${b}`} onClick={() => tool.setText(`${a} ${b}`)} style={{ height: 36, borderRadius: 10, border: '1px solid var(--edge)', background: b, color: a, fontWeight: 800, fontSize: 12, cursor: 'pointer' }}>Aa</button>
            ))}
          </div>
        </WsSection>
      </WsAside>
    </>
  );
}

function IconSwap() {
  return <span aria-hidden style={{ display: 'inline-block', fontWeight: 800 }}>⇄</span>;
}
