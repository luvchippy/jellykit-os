'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { CopyIconButton, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type StackKey = 'system' | 'serif' | 'mono';

const STACKS: Record<StackKey, string> = {
  system: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, "Cascadia Code", Consolas, monospace',
};

function Slider({ label, value, min, max, step, unit, onChange }: { label: string; value: number; min: number; max: number; step: number; unit: string; onChange: (value: number) => void }) {
  return (
    <label className="ws-field">
      <span className="ws-field-label">{label}<b>{value}{unit}</b></span>
      <input className="ws-range" type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

/** Font Inspector: load a local font file with FontFace and preview it at multiple sizes (T6). */
export default function FontInspectorPage({ locale }: PageProps) {
  const tool = useTool('font-inspector');
  const c = wsCopy(locale);
  const [family, setFamily] = useState('');
  const [fileName, setFileName] = useState('');
  const [fontError, setFontError] = useState('');
  const [stack, setStack] = useState<StackKey>('system');
  const [size, setSize] = useState(40);
  const [lineHeight, setLineHeight] = useState(1.3);
  const [letterSpacing, setLetterSpacing] = useState(0);
  const [copiedCss, setCopiedCss] = useState(false);
  const faceRef = useRef<FontFace | null>(null);

  useEffect(() => () => {
    if (faceRef.current) { document.fonts.delete(faceRef.current); faceRef.current = null; }
  }, []);

  if (!tool.spec) return <ToolLoading />;
  const stackLabels: Record<StackKey, string> = {
    system: uiText(locale, '系统无衬线', 'System sans'),
    serif: uiText(locale, '衬线', 'Serif'),
    mono: uiText(locale, '等宽', 'Monospace'),
  };
  const fontStack = family ? `"${family}", ${STACKS[stack]}` : STACKS[stack];
  const snippet = `font-family: ${fontStack};`;
  const out = (tool.result?.text ?? '').trim();
  const sample = tool.text || 'The quick brown fox';
  const loadFont = async (file: File) => {
    setFontError('');
    try {
      if (typeof FontFace === 'undefined') throw new Error(uiText(locale, '当前浏览器不支持 FontFace API', 'This browser does not support the FontFace API'));
      const buffer = await file.arrayBuffer();
      const name = 'jk-font-' + Date.now();
      const face = new FontFace(name, buffer);
      const loaded = await face.load();
      document.fonts.add(loaded);
      if (faceRef.current) document.fonts.delete(faceRef.current);
      faceRef.current = loaded;
      setFamily(name);
      setFileName(file.name);
    } catch (e) {
      setFontError(e instanceof Error ? e.message : String(e));
    }
  };
  const clearFont = () => {
    if (faceRef.current) { document.fonts.delete(faceRef.current); faceRef.current = null; }
    setFamily('');
    setFileName('');
    setFontError('');
  };
  const copyCss = async () => {
    if (!(await copyText(snippet))) return;
    setCopiedCss(true);
    window.setTimeout(() => setCopiedCss(false), 1400);
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={fontError ? 'error' : tool.error ? 'error' : family ? 'ok' : undefined}>
        {fontError ? fontError : tool.error ? tool.error : family ? `${fileName} · ${uiText(locale, '本地字体已加载', 'local font loaded')}` : `${stackLabels[stack]} · ${size}px`}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel title={specText(locale, 'Preview')} meta={fileName || stackLabels[stack]}>
            <div className="ws-drop-body">
              <div className="tk-frame-canvas" style={{ borderRadius: 12, border: '1px solid var(--edge)', minHeight: 340, alignItems: 'stretch' }}>
                <div style={{ padding: 24, borderRadius: 14, background: 'var(--surface)', border: '1px solid var(--edge)', boxShadow: 'var(--sh-sm)', fontFamily: fontStack, fontSize: size, lineHeight, letterSpacing: `${letterSpacing}px`, color: 'var(--ink)', overflowWrap: 'anywhere', minHeight: 130 }}>
                  {sample}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, justifyContent: 'center', alignItems: 'baseline', fontFamily: fontStack, color: 'var(--ink)' }}>
                  {[48, 32, 24, 16, 12].map((s) => <span key={s} style={{ fontSize: s, lineHeight: 1.2 }} title={`${s}px`}>Aa</span>)}
                </div>
                <div style={{ fontFamily: fontStack, fontSize: 14, lineHeight: 1.7, color: 'var(--ink-2)', textAlign: 'center', overflowWrap: 'anywhere' }}>
                  <div>ABCDEFGHIJKLMNOPQRSTUVWXYZ</div>
                  <div>abcdefghijklmnopqrstuvwxyz</div>
                  <div>{'0123456789 !@#$%&*()[]{}<>/? · 永字八法'}</div>
                </div>
              </div>
              <div style={{ border: '1px solid var(--edge)', borderRadius: 12, overflow: 'hidden', background: 'var(--surface)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 12px', borderBottom: '1px solid var(--edge)' }}>
                  <span className="label">{uiText(locale, 'CSS 代码', 'CSS')}</span>
                  <CopyIconButton onClick={() => void copyCss()} label={copiedCss ? c.copied : c.copy} done={copiedCss} disabled={!snippet} />
                </div>
                <pre className="tk-code">{snippet}</pre>
              </div>
              {out ? (
                <details style={{ border: '1px solid var(--edge)', borderRadius: 12, background: 'var(--surface)' }}>
                  <summary style={{ padding: '10px 14px', cursor: 'pointer', fontSize: 12, fontWeight: 700, color: 'var(--ink-3)' }}>{uiText(locale, '引擎读数', 'Engine readout')}</summary>
                  <pre className="tk-code">{out}</pre>
                </details>
              ) : null}
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '文字样本', 'Sample text')}>
          <label className="ws-field">
            <span className="ws-field-label">{specText(locale, 'Text')}</span>
            <textarea className="ws-input ws-input-area" rows={3} value={tool.text} onChange={(e) => tool.setText(e.target.value)} placeholder="The quick brown fox" />
          </label>
        </WsSection>
        <WsSection title={uiText(locale, '本地字体文件', 'Local font file')}>
          <div className="ws-fields">
            <input className="ws-input" type="file" accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2" onChange={(e) => { const f = e.target.files?.[0]; if (f) void loadFont(f); e.currentTarget.value = ''; }} />
            {fileName ? (
              <button className="btn ws-btn-full" type="button" onClick={clearFont}><Icon name="trash" size={14} />{uiText(locale, '移除本地字体', 'Remove local font')}</button>
            ) : (
              <small className="ws-aside-hint">{uiText(locale, '支持 TTF、OTF、WOFF、WOFF2；字体只在浏览器内加载。', 'Supports TTF, OTF, WOFF and WOFF2; the font is loaded only in your browser.')}</small>
            )}
            {fontError ? <small style={{ color: '#b42318', fontSize: 11.5 }}>{fontError}</small> : null}
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '回退字体栈', 'Fallback stack')}</span>
              <select className="ws-select" value={stack} onChange={(e) => setStack(e.target.value as StackKey)}>
                {(Object.keys(STACKS) as StackKey[]).map((key) => <option key={key} value={key}>{stackLabels[key]}</option>)}
              </select>
            </label>
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '排版', 'Typography')}>
          <div className="ws-fields">
            <Slider label={specText(locale, 'Font size')} value={size} min={12} max={96} step={1} unit="px" onChange={setSize} />
            <Slider label={uiText(locale, '行高', 'Line height')} value={lineHeight} min={1} max={2} step={0.05} unit="" onChange={setLineHeight} />
            <Slider label={uiText(locale, '字距', 'Letter spacing')} value={letterSpacing} min={-2} max={8} step={0.5} unit="px" onChange={setLetterSpacing} />
          </div>
        </WsSection>
      </WsAside>
    </>
  );
}
