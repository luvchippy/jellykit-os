'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection, WsSwitch } from '@/components/Workspace';
import { CopyIconButton, FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type Layer = { x: number; y: number; blur: number; spread: number; color: string; opacity: number; inset: boolean };

const layerCss = (layer: Layer): string => {
  const alpha = Math.round((Math.max(0, Math.min(100, layer.opacity)) / 100) * 255).toString(16).padStart(2, '0');
  const color = /^#[0-9a-fA-F]{6}$/.test(layer.color) ? layer.color : '#0b1f66';
  return `${layer.inset ? 'inset ' : ''}${layer.x}px ${layer.y}px ${layer.blur}px ${layer.spread}px ${color}${alpha}`;
};

/** Shadow Generator: live card preview with a base layer from the engine plus extra stacked layers (T6). */
export default function CssShadowPage({ locale }: PageProps) {
  const tool = useTool('css-shadow');
  const c = wsCopy(locale);
  const [copiedCss, setCopiedCss] = useState(false);
  const [extra, setExtra] = useState<Layer[]>([]);
  useEffect(() => {
    if (tool.spec && !tool.result && !tool.busy && !tool.error) void tool.run();
  }, [tool.spec, tool.result, tool.busy, tool.error, tool.opts, tool.text, tool.files, tool.run]);
  if (!tool.spec) return <ToolLoading />;
  const base = (tool.result?.text ?? '').replace(/;\s*$/, '').trim();
  const layers = [...(base ? [base] : []), ...extra.map(layerCss)];
  const shadow = layers.join(', ');
  const css = shadow ? `box-shadow: ${shadow};` : '';
  const addLayer = () => setExtra((prev) => [...prev, { x: 0, y: 4, blur: 12, spread: 0, color: '#0b1f66', opacity: 20, inset: false }]);
  const updateLayer = (index: number, patch: Partial<Layer>) => setExtra((prev) => prev.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  const removeLayer = (index: number) => setExtra((prev) => prev.filter((_, i) => i !== index));
  const copyCss = async () => {
    if (!(await copyText(css))) return;
    setCopiedCss(true);
    window.setTimeout(() => setCopiedCss(false), 1400);
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : css ? 'ok' : undefined}>
        {tool.error ? tool.error : `${layers.length} ${uiText(locale, '层阴影', 'shadow layers')}`}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel title={specText(locale, 'Preview')} meta={`${layers.length} ${uiText(locale, '层', 'layers')}`}>
            <div className="ws-drop-body">
              <div className="tk-frame-canvas" style={{ borderRadius: 12, border: '1px solid var(--edge)', minHeight: 360 }}>
                <div style={{ width: 220, height: 150, borderRadius: 18, background: '#ffffff', display: 'grid', placeItems: 'center', boxShadow: shadow || 'none', transition: 'box-shadow .2s ease' }}>
                  <span style={{ color: '#0b1f66', fontWeight: 800, fontSize: 14 }}>box-shadow</span>
                </div>
              </div>
              <div style={{ border: '1px solid var(--edge)', borderRadius: 12, overflow: 'hidden', background: 'var(--surface)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 12px', borderBottom: '1px solid var(--edge)' }}>
                  <span className="label">{uiText(locale, 'CSS 代码', 'CSS')}</span>
                  <CopyIconButton onClick={() => void copyCss()} label={copiedCss ? c.copied : c.copy} done={copiedCss} disabled={!css} />
                </div>
                <pre className="tk-code">{css || 'box-shadow: …;'}</pre>
              </div>
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '基础层', 'Base layer')}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            <FieldControl tool={tool} locale={locale} name="x" />
            <FieldControl tool={tool} locale={locale} name="y" />
            <FieldControl tool={tool} locale={locale} name="blur" />
            <FieldControl tool={tool} locale={locale} name="spread" />
          </div>
          <div className="ws-fields" style={{ marginTop: 10 }}>
            <FieldControl tool={tool} locale={locale} name="color" />
            <FieldControl tool={tool} locale={locale} name="opacity" />
            <FieldControl tool={tool} locale={locale} name="inset" />
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '叠加层', 'Extra layers')} extra={<button className="ws-icon-btn" type="button" title={uiText(locale, '添加阴影层', 'Add shadow layer')} aria-label={uiText(locale, '添加阴影层', 'Add shadow layer')} onClick={addLayer}><Icon name="plus" size={15} /></button>}>
          {extra.length === 0 ? (
            <p className="ws-aside-hint">{uiText(locale, '点 + 叠加第二、第三层阴影，导出时会用逗号合并。', 'Use + to stack a second or third shadow; export joins them with commas.')}</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {extra.map((layer, i) => (
                <div key={i} style={{ border: '1px solid var(--edge)', borderRadius: 10, padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <strong style={{ fontSize: 12 }}>{uiText(locale, '阴影层', 'Layer')} {i + 2}</strong>
                    <button className="ws-icon-btn" type="button" title={c.remove} aria-label={c.remove} onClick={() => removeLayer(i)}><Icon name="trash" size={14} /></button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6 }}>
                    {(['x', 'y', 'blur', 'spread'] as const).map((key) => (
                      <label key={key} className="ws-field" style={{ fontSize: 11 }}>
                        <span className="ws-field-label">{key.toUpperCase()}</span>
                        <input className="ws-input" style={{ padding: '5px 6px' }} type="number" value={layer[key]} onChange={(e) => updateLayer(i, { [key]: Number(e.target.value) } as Partial<Layer>)} />
                      </label>
                    ))}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, alignItems: 'end' }}>
                    <label className="ws-field" style={{ fontSize: 11 }}>
                      <span className="ws-field-label">{specText(locale, 'Colour')}</span>
                      <input className="ws-input ws-color" type="color" value={layer.color} onChange={(e) => updateLayer(i, { color: e.target.value })} />
                    </label>
                    <label className="ws-field" style={{ fontSize: 11 }}>
                      <span className="ws-field-label">{specText(locale, 'Opacity %')}<b>{layer.opacity}</b></span>
                      <input className="ws-range" type="range" min={1} max={100} value={layer.opacity} onChange={(e) => updateLayer(i, { opacity: Number(e.target.value) })} />
                    </label>
                  </div>
                  <WsSwitch checked={layer.inset} onChange={(value) => updateLayer(i, { inset: value })} label={specText(locale, 'Inset')} />
                </div>
              ))}
            </div>
          )}
        </WsSection>
      </WsAside>
    </>
  );
}
