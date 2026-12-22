'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { CopyIconButton, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type Pair = { zh: string; en: string; heading: string; body: string; mono: string; noteZh: string; noteEn: string };

const PAIRS: Pair[] = [
  { zh: '经典编辑', en: 'Classic editorial', heading: 'Georgia, "Times New Roman", serif', body: 'system-ui, -apple-system, "Segoe UI", sans-serif', mono: 'ui-monospace, Consolas, monospace', noteZh: '衬线标题配无衬线正文，适合文章和博客。', noteEn: 'Serif headings with a sans body for articles and blogs.' },
  { zh: '现代几何', en: 'Modern geometric', heading: '"Trebuchet MS", "Segoe UI", sans-serif', body: '"Segoe UI", system-ui, sans-serif', mono: 'ui-monospace, Consolas, monospace', noteZh: '干净利落的无衬线组合，适合产品落地页。', noteEn: 'Crisp sans pairing for product landing pages.' },
  { zh: '技术等宽', en: 'Technical mono', heading: 'ui-monospace, "Cascadia Code", Consolas, monospace', body: 'system-ui, "Segoe UI", sans-serif', mono: 'ui-monospace, "Cascadia Code", Consolas, monospace', noteZh: '等宽标题配无衬线正文，适合开发者和工具站。', noteEn: 'Mono headings with a sans body for developer and tool sites.' },
  { zh: '温暖人文', en: 'Warm humanist', heading: '"Segoe UI", Tahoma, sans-serif', body: 'Georgia, "Times New Roman", serif', mono: 'ui-monospace, Consolas, monospace', noteZh: '无衬线标题配衬线正文，阅读感更柔和。', noteEn: 'Sans headings with a serif body for a softer read.' },
  { zh: '展示衬线', en: 'Display serif', heading: '"Palatino Linotype", "Book Antiqua", Georgia, serif', body: 'system-ui, "Segoe UI", sans-serif', mono: 'ui-monospace, Consolas, monospace', noteZh: '偏古典的展示标题，适合品牌和专题页面。', noteEn: 'Bookish display headings for brand and feature pages.' },
  { zh: '极简无衬线', en: 'Minimal sans', heading: 'system-ui, "Helvetica Neue", Arial, sans-serif', body: 'system-ui, "Helvetica Neue", Arial, sans-serif', mono: 'ui-monospace, Consolas, monospace', noteZh: '同族不同字重的稳妥组合，几乎不会出错。', noteEn: 'One family in different weights — hard to get wrong.' },
];

/** Font Pairing: curated heading / body / mono stacks with a live specimen and CSS variables (T6). */
export default function FontPairingPage({ locale }: PageProps) {
  const tool = useTool('font-pairing');
  const c = wsCopy(locale);
  const [index, setIndex] = useState(0);
  const [copiedCss, setCopiedCss] = useState(false);
  useEffect(() => {
    if (tool.spec && !tool.result && !tool.busy && !tool.error) void tool.run();
  }, [tool.spec, tool.result, tool.busy, tool.error, tool.opts, tool.text, tool.files, tool.run]);
  if (!tool.spec) return <ToolLoading />;
  const pair = PAIRS[index] ?? PAIRS[0];
  const pairName = uiText(locale, pair.zh, pair.en);
  const heading = tool.text.trim() || 'Design is intelligence made visible.';
  const out = (tool.result?.text ?? '').trim();
  const css = `:root {\n  --font-heading: ${pair.heading};\n  --font-body: ${pair.body};\n  --font-mono: ${pair.mono};\n}\n\nh1, h2, h3 {\n  font-family: var(--font-heading);\n}\n\nbody {\n  font-family: var(--font-body);\n}\n\ncode, pre {\n  font-family: var(--font-mono);\n}`;
  const copyCss = async () => {
    if (!(await copyText(css))) return;
    setCopiedCss(true);
    window.setTimeout(() => setCopiedCss(false), 1400);
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" onClick={() => void copyCss()}><Icon name={copiedCss ? 'check' : 'copy'} size={14} />{copiedCss ? c.copied : c.copy}</button>
        <button className="ws-act ws-act-primary" type="button" onClick={() => downloadBlob(new Blob([css], { type: 'text/css;charset=utf-8' }), 'font-pairing.css')}><Icon name="download" size={14} />{c.export}</button>
      </ToolActions>
      <ToolStatus tone="ok">
        {uiText(locale, '浏览器本地生成', 'Generated in browser')} · {pairName}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel title={specText(locale, 'Preview')} meta={pairName}>
            <div className="ws-drop-body">
              <div className="tk-frame-canvas" style={{ borderRadius: 12, border: '1px solid var(--edge)', minHeight: 320, alignItems: 'stretch' }}>
                <div style={{ padding: 24, borderRadius: 14, background: 'var(--surface)', border: '1px solid var(--edge)', boxShadow: 'var(--sh-sm)' }}>
                  <div style={{ fontFamily: pair.heading, fontSize: 36, fontWeight: 700, lineHeight: 1.15, letterSpacing: '-.02em', color: 'var(--ink)' }}>{heading}</div>
                  <p style={{ margin: '12px 0 0', fontFamily: pair.body, fontSize: 15.5, lineHeight: 1.7, color: 'var(--ink-2)' }}>
                    {uiText(locale, '好的字体搭配会把有个性的标题字体和耐读的正文字体放在一起。这段正文使用正文字体排版，便于对比标题与正文的层次和节奏。', 'Good typography pairs a distinctive heading face with a calm, readable body face. This paragraph is set in the body font so you can judge the contrast and rhythm at a glance.')}
                  </p>
                  <div style={{ marginTop: 16, fontFamily: pair.mono, fontSize: 12.5, color: 'var(--ink-3)' }}>{'const pairing = { heading, body, mono };'}</div>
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
        <WsSection title={uiText(locale, '标题文字', 'Heading text')}>
          <label className="ws-field">
            <span className="ws-field-label">{specText(locale, 'Title')}</span>
            <input className="ws-input" value={tool.text} onChange={(e) => tool.setText(e.target.value)} placeholder="Design is intelligence made visible." />
          </label>
        </WsSection>
        <WsSection title={uiText(locale, '搭配方案', 'Pairings')}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {PAIRS.map((p, i) => (
              <button key={p.en} type="button" onClick={() => setIndex(i)} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 10px', borderRadius: 10, border: index === i ? '2px solid var(--accent)' : '1px solid var(--edge)', background: 'var(--surface)', cursor: 'pointer', textAlign: 'left' }}>
                <span style={{ fontFamily: p.heading, fontSize: 20, fontWeight: 700, color: 'var(--ink)', width: 32, textAlign: 'center' }}>Aa</span>
                <span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                  <strong style={{ fontSize: 12.5, color: 'var(--ink)' }}>{uiText(locale, p.zh, p.en)}</strong>
                  <small style={{ fontFamily: p.body, fontSize: 11, color: 'var(--ink-3)', whiteSpace: 'normal' }}>{uiText(locale, p.noteZh, p.noteEn)}</small>
                </span>
              </button>
            ))}
          </div>
        </WsSection>
      </WsAside>
    </>
  );
}
