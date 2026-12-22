'use client';

import { useEffect, useRef } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const FALLBACK = ['#0b1f66', '#3554f5', '#8ea2ff'];

const hex6 = (value: string) => (/^#[0-9a-fA-F]{6}$/.test(value) ? value : /^#[0-9a-fA-F]{3}$/.test(value) ? '#' + value.slice(1).split('').map((ch) => ch + ch).join('') : '#3554f5');

/** Mesh Gradient Generator: colour pickers drive the engine, the returned CSS paints the preview (T6). */
export default function MeshGradientGeneratorPage({ locale }: PageProps) {
  const tool = useTool('mesh-gradient-generator');
  const c = wsCopy(locale);
  const previewRef = useRef<HTMLDivElement>(null);
  const out = tool.result?.text ?? '';

  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    el.style.cssText = 'width:100%;height:100%;min-height:200px;border-radius:16px;' + out.replace(/\s*\n\s*/g, ' ');
  }, [out]);

  if (!tool.spec) return <ToolLoading />;

  const colors = tool.text.split(/[\s,]+/).map((part) => part.trim()).filter(Boolean);
  const three = [0, 1, 2].map((i) => colors[i] ?? FALLBACK[i]);
  const setColor = (index: number, value: string) => {
    const next = [...three];
    next[index] = value;
    tool.setText(next.join(' '));
  };
  const randomize = () => {
    const pick = () => '#' + Array.from({ length: 3 }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0')).join('');
    tool.setText([pick(), pick(), pick()].join(' '));
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? colors.length + ' ' + uiText(locale, '种颜色', 'colors') + ' · CSS' : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel title={uiText(locale, '预览', 'Preview')} meta={out ? 'mesh-gradient' : undefined}>
            <div className="tk-frame-canvas" style={{ flex: 1, minHeight: 180, overflow: 'hidden' }}>
              <div ref={previewRef} role="img" aria-label={uiText(locale, '网格渐变预览', 'Mesh gradient preview')} />
            </div>
            <pre className="tk-code" style={{ flex: '0 0 auto', maxHeight: '36%', overflow: 'auto', borderTop: '1px solid var(--edge)' }}>{out || c.emptyResultTitle}</pre>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Colour')}>
          <div className="ws-fields">
            {three.map((hex, index) => (
              <label className="ws-field" key={index}>
                <span className="ws-field-label">{uiText(locale, '颜色 ' + (index + 1), 'Colour ' + (index + 1))}<b className="mono">{hex}</b></span>
                <input className="ws-input ws-color" type="color" value={hex6(hex)} onChange={(e) => setColor(index, e.target.value)} />
              </label>
            ))}
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '快速操作', 'Quick actions')}>
          <button className="btn ws-btn-full" type="button" onClick={randomize}><Icon name="wand" size={14} />{uiText(locale, '随机配色', 'Random colors')}</button>
          <button className="btn ws-btn-full" type="button" onClick={() => tool.setText(FALLBACK.join(' '))}><Icon name="sparkles" size={14} />{c.reset}</button>
        </WsSection>
        <WsSection title={uiText(locale, '颜色输入', 'Colours input')}>
          <label className="ws-field">
            <span className="ws-field-label">{specText(locale, 'Text')}</span>
            <input className="ws-input" type="text" value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} />
          </label>
          <p className="ws-aside-hint">{uiText(locale, '用空格分隔多个 HEX 颜色，前三个颜色用于网格渐变。', 'Separate HEX colours with spaces; the first three paint the mesh.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
