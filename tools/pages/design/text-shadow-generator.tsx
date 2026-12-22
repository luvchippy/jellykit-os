'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface Layer { id: number; x: number; y: number; blur: number; color: string }

type PresetKey = 'soft' | '3d' | 'brutal' | 'glow';

const PRESET_DATA: Record<PresetKey, Omit<Layer, 'id'>[]> = {
  soft: [{ x: 0, y: 6, blur: 14, color: '#64748b' }],
  '3d': [
    { x: 1, y: 1, blur: 0, color: '#cbd5e1' },
    { x: 2, y: 2, blur: 0, color: '#94a3b8' },
    { x: 3, y: 3, blur: 0, color: '#64748b' },
    { x: 4, y: 4, blur: 0, color: '#334155' },
  ],
  brutal: [{ x: 4, y: 4, blur: 0, color: '#111111' }],
  glow: [{ x: 0, y: 0, blur: 10, color: '#22d3ee' }, { x: 0, y: 0, blur: 24, color: '#a855f7' }],
};

const hex6 = (value: string) => (/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#0b1f66');

/** Text Shadow Generator: stacked shadow layers, presets, live preview and copyable CSS (T6). */
export default function TextShadowGeneratorPage({ locale }: PageProps) {
  const tool = useTool('text-shadow-generator');
  const c = wsCopy(locale);
  useEffect(() => {
    if (tool.spec && tool.text === '') tool.setText('seed');
  }, [tool.spec, tool.text]);

  const nextId = useRef(2);
  const [layers, setLayers] = useState<Layer[]>([{ id: 1, x: 2, y: 2, blur: 0, color: '#0b1f66' }]);
  const [text, setText] = useState(uiText(locale, '文字阴影', 'Text Shadow'));
  const [activePreset, setActivePreset] = useState<PresetKey | ''>('');
  const [copied, setCopied] = useState(false);

  const shadow = layers.map((l) => l.x + 'px ' + l.y + 'px ' + l.blur + 'px ' + l.color).join(', ');
  const css = 'text-shadow: ' + shadow + ';';

  const copyCss = async () => {
    if (await copyText(css)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };
  const downloadCss = () => downloadBlob(new Blob([css], { type: 'text/css;charset=utf-8' }), 'text-shadow.css');
  const applyPreset = (key: PresetKey) => {
    setLayers(PRESET_DATA[key].map((layer) => ({ ...layer, id: nextId.current++ })));
    setActivePreset(key);
  };
  const updateLayer = (id: number, key: 'x' | 'y' | 'blur' | 'color', value: number | string) => {
    setActivePreset('');
    setLayers((prev) => prev.map((layer) => (layer.id === id ? { ...layer, [key]: value } : layer)));
  };
  const addLayer = () => {
    setActivePreset('');
    setLayers((prev) => [...prev, { id: nextId.current++, x: 0, y: 4, blur: 8, color: '#0b1f66' }]);
  };
  const removeLayer = (id: number) => {
    setActivePreset('');
    setLayers((prev) => (prev.length > 1 ? prev.filter((layer) => layer.id !== id) : prev));
  };

  if (!tool.spec) return <ToolLoading />;

  const presets: { key: PresetKey; label: string }[] = [
    { key: 'soft', label: uiText(locale, '柔和', 'Soft') },
    { key: '3d', label: uiText(locale, '3D 立体', '3D stack') },
    { key: 'brutal', label: uiText(locale, '新粗野主义', 'Neo-brutal') },
    { key: 'glow', label: uiText(locale, '霓虹发光', 'Neon glow') },
  ];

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
        {copied ? c.copied : tool.busy ? c.running : layers.length + ' ' + uiText(locale, '层阴影', 'shadow layers') + ' · CSS'}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel title={uiText(locale, '预览', 'Preview')} meta={layers.length + ' ' + uiText(locale, '层', 'layers')}>
            <div className="tk-frame-canvas" style={{ flex: 1, minHeight: 180, overflow: 'hidden', padding: 16 }}>
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  minHeight: 200,
                  borderRadius: 16,
                  background: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 20,
                  overflow: 'hidden',
                  border: '1px solid var(--edge)',
                }}
              >
                <span
                  style={{
                    fontSize: 'clamp(34px, 7vw, 72px)',
                    fontWeight: 800,
                    lineHeight: 1.1,
                    color: '#0f172a',
                    textAlign: 'center',
                    overflowWrap: 'anywhere',
                    maxWidth: '100%',
                    textShadow: shadow,
                  }}
                >
                  {text || 'Text'}
                </span>
              </div>
            </div>
            <pre className="tk-code" style={{ flex: '0 0 auto', maxHeight: '26%', overflow: 'auto', borderTop: '1px solid var(--edge)' }}>{css}</pre>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '预设', 'Presets')}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {presets.map((preset) => (
              <button key={preset.key} className="chip-btn" type="button" data-active={activePreset === preset.key} onClick={() => applyPreset(preset.key)}>{preset.label}</button>
            ))}
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '预览文字', 'Preview text')}>
          <label className="ws-field">
            <span className="ws-field-label">{specText(locale, 'Text')}</span>
            <input className="ws-input" type="text" value={text} onChange={(e) => setText(e.target.value)} />
          </label>
        </WsSection>
        <WsSection title={uiText(locale, '阴影图层', 'Shadow layers')}>
          <div className="ws-fields">
            {layers.map((layer, index) => (
              <div key={layer.id} style={{ border: '1px solid var(--edge)', borderRadius: 'var(--r)', padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="label">{uiText(locale, '图层', 'Layer') + ' ' + (index + 1)}</span>
                  <button className="ws-icon-btn" type="button" title={c.remove} aria-label={c.remove} disabled={layers.length <= 1} onClick={() => removeLayer(layer.id)}>
                    <Icon name="trash" size={13} />
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <label className="ws-field">
                    <span className="ws-field-label">{specText(locale, 'X')}</span>
                    <input className="ws-input" type="number" value={layer.x} onChange={(e) => updateLayer(layer.id, 'x', Number(e.target.value) || 0)} />
                  </label>
                  <label className="ws-field">
                    <span className="ws-field-label">{specText(locale, 'Y')}</span>
                    <input className="ws-input" type="number" value={layer.y} onChange={(e) => updateLayer(layer.id, 'y', Number(e.target.value) || 0)} />
                  </label>
                  <label className="ws-field">
                    <span className="ws-field-label">{specText(locale, 'Blur')}</span>
                    <input className="ws-input" type="number" min={0} value={layer.blur} onChange={(e) => updateLayer(layer.id, 'blur', Math.max(0, Number(e.target.value) || 0))} />
                  </label>
                  <label className="ws-field">
                    <span className="ws-field-label">{specText(locale, 'Colour')}</span>
                    <input className="ws-input ws-color" type="color" value={hex6(layer.color)} onChange={(e) => updateLayer(layer.id, 'color', e.target.value)} />
                  </label>
                </div>
              </div>
            ))}
          </div>
          <button className="btn ws-btn-full" type="button" onClick={addLayer}>
            <Icon name="plus" size={14} />{uiText(locale, '添加图层', 'Add layer')}
          </button>
        </WsSection>
        <WsSection title={uiText(locale, '默认 CSS', 'Default CSS')}>
          <pre className="tk-pre" style={{ padding: 10, fontSize: 11.5, border: '1px solid var(--edge)', borderRadius: 'var(--r)' }}>{tool.result?.text || '—'}</pre>
        </WsSection>
      </WsAside>
    </>
  );
}
