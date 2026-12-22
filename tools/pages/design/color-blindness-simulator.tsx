'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type Kind = 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia';

const KINDS: Kind[] = ['protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'];

const MATRICES: Record<Kind, number[]> = {
  protanopia: [0.567, 0.433, 0, 0.558, 0.442, 0, 0, 0.242, 0.758],
  deuteranopia: [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7],
  tritanopia: [0.95, 0.05, 0, 0, 0.433, 0.567, 0, 0.475, 0.525],
  achromatopsia: [0.299, 0.587, 0.114, 0.299, 0.587, 0.114, 0.299, 0.587, 0.114],
};

const normalize = (value: string): string | null => {
  const m = value.trim().match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((ch) => ch + ch).join('');
  return '#' + h.toLowerCase();
};

const hexToRgb = (hex: string) => {
  const int = parseInt(hex.replace('#', ''), 16);
  return { r: (int >> 16) & 255, g: (int >> 8) & 255, b: int & 255 };
};

const rgbToHex = (r: number, g: number, b: number) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

const simulate = (hex: string, kind: Kind) => {
  const { r, g, b } = hexToRgb(hex);
  const m = MATRICES[kind];
  return rgbToHex(m[0] * r + m[1] * g + m[2] * b, m[3] * r + m[4] * g + m[5] * b, m[6] * r + m[7] * g + m[8] * b);
};

function Swatch({ label, hex, active, onClick }: { label: string; hex: string; active?: boolean; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 8, borderRadius: 12, border: active ? '2px solid var(--accent)' : '1px solid var(--edge)', background: 'var(--surface)', cursor: onClick ? 'pointer' : 'default', textAlign: 'left' }}>
      <span style={{ display: 'block', width: '100%', height: 62, borderRadius: 8, background: hex, border: '1px solid var(--edge)' }} />
      <strong style={{ fontSize: 11, color: 'var(--ink-2)' }}>{label}</strong>
      <small className="mono" style={{ fontSize: 10.5, color: 'var(--ink-3)' }}>{hex}</small>
    </button>
  );
}

/** Color Blindness Simulator: palette swatches and canvas-based image simulation (T6). */
export default function ColorBlindnessSimulatorPage({ locale }: PageProps) {
  const tool = useTool('color-blindness-simulator');
  const c = wsCopy(locale);
  const [kind, setKind] = useState<Kind>('protanopia');
  const [imgFile, setImgFile] = useState<File | null>(null);
  const [imgUrl, setImgUrl] = useState('');
  const [imgError, setImgError] = useState('');
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!imgFile) { setImgUrl(''); return; }
    const url = URL.createObjectURL(imgFile);
    setImgUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imgFile]);

  useEffect(() => {
    if (!imgUrl) { setDims(null); return; }
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    const image = new Image();
    image.onload = () => {
      if (cancelled) return;
      const max = 1400;
      const nw = image.naturalWidth || 1;
      const nh = image.naturalHeight || 1;
      const scale = Math.min(1, max / Math.max(nw, nh));
      const w = Math.max(1, Math.round(nw * scale));
      const h = Math.max(1, Math.round(nh * scale));
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) { setImgError(uiText(locale, '无法创建画布', 'Canvas is not available')); return; }
      ctx.drawImage(image, 0, 0, w, h);
      const m = MATRICES[kind];
      try {
        const data = ctx.getImageData(0, 0, w, h);
        for (let i = 0; i < data.data.length; i += 4) {
          const r = data.data[i], g = data.data[i + 1], b = data.data[i + 2];
          data.data[i] = Math.max(0, Math.min(255, Math.round(m[0] * r + m[1] * g + m[2] * b)));
          data.data[i + 1] = Math.max(0, Math.min(255, Math.round(m[3] * r + m[4] * g + m[5] * b)));
          data.data[i + 2] = Math.max(0, Math.min(255, Math.round(m[6] * r + m[7] * g + m[8] * b)));
        }
        ctx.putImageData(data, 0, 0);
        setDims({ w, h });
        setImgError('');
      } catch {
        setImgError(uiText(locale, '无法读取图片像素（可能受跨域限制）', 'Could not read the image pixels (possibly a cross-origin restriction)'));
      }
    };
    image.onerror = () => { if (!cancelled) setImgError(uiText(locale, '图片加载失败', 'Could not load this image')); };
    image.src = imgUrl;
    return () => { cancelled = true; image.onload = null; image.onerror = null; };
  }, [imgUrl, kind, locale]);

  if (!tool.spec) return <ToolLoading />;
  const raw = tool.text.trim();
  const hex = normalize(raw);
  const out = tool.result?.text ?? '';
  const engine: Record<string, string> = {};
  out.split('\n').forEach((line) => { const i = line.indexOf(':'); if (i > 0) engine[line.slice(0, i).trim()] = line.slice(i + 1).trim(); });
  const labels: Record<Kind, string> = {
    protanopia: uiText(locale, '红色盲 (Protanopia)', 'Protanopia'),
    deuteranopia: uiText(locale, '绿色盲 (Deuteranopia)', 'Deuteranopia'),
    tritanopia: uiText(locale, '蓝色盲 (Tritanopia)', 'Tritanopia'),
    achromatopsia: uiText(locale, '全色盲 (Achromatopsia)', 'Achromatopsia'),
  };
  const pickKind = (next: Kind) => setKind(next);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={imgError ? 'error' : tool.error ? 'error' : !hex ? 'warn' : 'ok'}>
        {imgError ? imgError : tool.error ? tool.error : imgFile ? `${imgFile.name} · ${dims ? `${dims.w} × ${dims.h}` : uiText(locale, '处理中…', 'Processing…')} · ${labels[kind]}` : !hex ? uiText(locale, '请输入十六进制颜色或选择图片', 'Enter a hex colour or choose an image') : `${hex} · ${labels[kind]}`}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel title={specText(locale, 'Preview')} meta={imgFile ? labels[kind] : hex ?? undefined} tools={imgFile ? (
            <button className="ws-icon-btn" type="button" title={c.remove} aria-label={c.remove} onClick={() => { setImgFile(null); setImgError(''); }}><Icon name="close" size={15} /></button>
          ) : undefined}>
            <div className="ws-drop-body">
              {imgUrl ? (
                <div className="tk-frame-canvas" style={{ borderRadius: 12, border: '1px solid var(--edge)', minHeight: 320 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, width: '100%', alignItems: 'start' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
                      <img src={imgUrl} alt={uiText(locale, '原图', 'Original')} style={{ maxWidth: '100%', maxHeight: '44vh', borderRadius: 10, border: '1px solid var(--edge)', objectFit: 'contain' }} />
                      <small className="ws-aside-hint">{uiText(locale, '原图', 'Original')}</small>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
                      <canvas ref={canvasRef} className="tk-canvas" style={{ width: 'auto', maxWidth: '100%', maxHeight: '44vh' }} />
                      <small className="ws-aside-hint">{labels[kind]}</small>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="tk-frame-canvas" style={{ borderRadius: 12, border: '1px solid var(--edge)', minHeight: 320 }}>
                  {hex ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 10, width: '100%' }}>
                      <Swatch label={uiText(locale, '原色', 'Original')} hex={hex} />
                      {KINDS.map((k) => (
                        <Swatch key={k} label={labels[k]} hex={simulate(hex, k)} active={kind === k} onClick={() => pickKind(k)} />
                      ))}
                    </div>
                  ) : (
                    <div className="tk-empty-hint">{uiText(locale, '无效的十六进制颜色', 'Invalid hex colour')}</div>
                  )}
                  <span className="ws-aside-hint">{uiText(locale, '点选一种色觉类型，或在右侧选择图片做整图模拟。', 'Pick a colour-vision type, or choose an image on the right to simulate a whole photo.')}</span>
                </div>
              )}
              <div style={{ border: '1px solid var(--edge)', borderRadius: 12, overflow: 'hidden', background: 'var(--surface)' }}>
                {hex ? (
                  <>
                    {KINDS.map((k) => (
                      <ResultRow key={k} label={labels[k]} value={k === 'protanopia' && engine.protanopia ? engine.protanopia : simulate(hex, k)} />
                    ))}
                  </>
                ) : (
                  <div className="tk-empty-hint">{c.emptyResultBody}</div>
                )}
              </div>
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '颜色', 'Colour')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">HEX</span>
              <input className="ws-input mono" value={tool.text} onChange={(e) => tool.setText(e.target.value)} placeholder="#3554f5" spellCheck={false} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '取色器', 'Colour picker')}</span>
              <input className="ws-input ws-color" type="color" value={hex ?? '#3554f5'} onChange={(e) => tool.setText(e.target.value)} />
            </label>
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '色觉类型', 'Vision type')}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {KINDS.map((k) => (
              <button key={k} type="button" className={'btn ws-btn-full' + (kind === k ? ' btn-primary' : '')} style={{ justifyContent: 'flex-start' }} onClick={() => pickKind(k)}>{labels[k]}</button>
            ))}
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '图片模拟', 'Image simulation')}>
          <div className="ws-fields">
            <input className="ws-input" type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setImgFile(f); setImgError(''); } e.currentTarget.value = ''; }} />
            {imgFile ? <small className="ws-aside-hint">{imgFile.name} · {formatBytes(imgFile.size)}</small> : <small className="ws-aside-hint">{uiText(locale, '可选：上传一张图片，用 canvas 逐像素模拟。图片只在浏览器内处理。', 'Optional: pick an image to simulate pixel by pixel on a canvas. It stays in the browser.')}</small>}
            {imgFile ? <button className="btn ws-btn-full" type="button" onClick={() => { setImgFile(null); setImgError(''); }}><Icon name="trash" size={14} />{uiText(locale, '移除图片', 'Remove image')}</button> : null}
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '采用常见的色盲模拟矩阵；结果用于设计与无障碍检查的近似参考。', 'Uses common colour-blindness simulation matrices as an approximation for design and accessibility checks.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
