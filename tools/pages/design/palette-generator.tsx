'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const hex6 = (value: string) => (/^#[0-9a-fA-F]{6}$/.test(value) ? value : /^#[0-9a-fA-F]{3}$/.test(value) ? '#' + value.slice(1).split('').map((ch) => ch + ch).join('') : '#3554f5');

function readable(hex: string): string {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((ch) => ch + ch).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return '#ffffff';
  const n = parseInt(h, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#111111' : '#ffffff';
}

/** Palette Generator: colour input drives the engine palette, swatches copy each shade (T6). */
export default function PaletteGeneratorPage({ locale }: PageProps) {
  const tool = useTool('palette-generator');
  const c = wsCopy(locale);
  const [copiedIndex, setCopiedIndex] = useState(-1);
  const [copiedAll, setCopiedAll] = useState(false);

  const out = tool.result?.text ?? '';
  const swatches = out.split(/\r?\n/).map((line) => line.trim()).filter((line) => /^#[0-9a-fA-F]{3,8}$/.test(line));
  const copyColor = async (hex: string, index: number) => {
    if (await copyText(hex)) {
      setCopiedIndex(index);
      window.setTimeout(() => setCopiedIndex(-1), 1400);
    }
  };
  const copyAll = async () => {
    if (out && await copyText(out)) {
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 1400);
    }
  };
  const randomize = () => {
    const hex = '#' + Array.from({ length: 3 }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0')).join('');
    tool.setText(hex);
  };

  if (!tool.spec) return <ToolLoading />;

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {copiedAll ? c.copied : tool.error ? tool.error : out ? swatches.length + ' ' + uiText(locale, '个色块', 'swatches') + ' · ' + tool.text.trim() : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel
            title={uiText(locale, '色板', 'Swatches')}
            meta={out ? swatches.length + ' ' + uiText(locale, '色', 'colours') : undefined}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={copiedAll ? c.copied : c.copy} aria-label={c.copy} onClick={() => void copyAll()}>
                <Icon name={copiedAll ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: 16 }}>
              {swatches.length ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 12 }}>
                  {swatches.map((hex, index) => (
                    <button
                      key={hex + index}
                      type="button"
                      title={c.copy}
                      aria-label={c.copy + ' ' + hex}
                      onClick={() => void copyColor(hex, index)}
                      style={{
                        position: 'relative',
                        minHeight: 112,
                        display: 'flex',
                        alignItems: 'flex-end',
                        justifyContent: 'space-between',
                        padding: 10,
                        borderRadius: 'var(--r)',
                        border: '1px solid var(--edge)',
                        background: hex,
                        color: readable(hex),
                        cursor: 'pointer',
                        boxShadow: 'var(--sh-sm)',
                      }}
                    >
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 800 }}>{hex}</span>
                      <Icon name={copiedIndex === index ? 'check' : 'copy'} size={15} />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="tk-empty-hint">{c.emptyResultBody}</div>
              )}
            </div>
            <pre className="tk-code" style={{ flex: '0 0 auto', maxHeight: '26%', overflow: 'auto', borderTop: '1px solid var(--edge)' }}>{out || c.emptyResultTitle}</pre>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Colour')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '基色', 'Base colour')}<b className="mono">{tool.text.trim()}</b></span>
              <input className="ws-input ws-color" type="color" value={hex6(tool.text.trim())} onChange={(e) => tool.setText(e.target.value)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">HEX</span>
              <input className="ws-input" type="text" value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} placeholder="#3554f5" />
            </label>
          </div>
          <button className="btn ws-btn-full" type="button" onClick={randomize}><Icon name="wand" size={14} />{uiText(locale, '随机颜色', 'Random colour')}</button>
        </WsSection>
        <WsSection title={uiText(locale, '说明', 'Notes')}>
          <p className="ws-aside-hint">{uiText(locale, '色板按基色的色相与明度生成 6 个和谐色，点击色块即可复制 HEX。', 'Six harmonious shades are derived from the base hue and lightness. Click a swatch to copy its HEX.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
