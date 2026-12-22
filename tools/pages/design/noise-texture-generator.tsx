'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const SIZES = [128, 256, 512];

function buildNoiseSvg(freq: number, alpha: number, seed: number, size: number): string {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '">'
    + '<filter id="n"><feTurbulence type="fractalNoise" baseFrequency="' + freq + '" numOctaves="4" seed="' + seed + '" stitchTiles="stitch"/>'
    + '<feColorMatrix type="saturate" values="0"/></filter>'
    + '<rect width="' + size + '" height="' + size + '" filter="url(#n)" opacity="' + alpha + '"/></svg>';
}

/** Noise Texture Generator: live inline-SVG grain preview, CSS copy and a real PNG download via canvas (T6). */
export default function NoiseTextureGeneratorPage({ locale }: PageProps) {
  const tool = useTool('noise-texture-generator');
  const c = wsCopy(locale);
  useEffect(() => {
    if (tool.spec && tool.text === '') tool.setText('seed');
  }, [tool.spec, tool.text]);

  const [freq, setFreq] = useState(0.8);
  const [opacity, setOpacity] = useState(35);
  const [seed, setSeed] = useState(7);
  const [size, setSize] = useState(256);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const alpha = Math.max(0.01, Math.min(1, opacity / 100));
  const svg = buildNoiseSvg(freq, alpha, seed, size);
  const uri = 'data:image/svg+xml,' + encodeURIComponent(svg);
  const css = 'background-color: #ffffff;\nbackground-image: url("' + uri + '");\nbackground-size: ' + size + 'px ' + size + 'px;';

  const copyCss = async () => {
    if (await copyText(css)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };
  const downloadPng = async () => {
    setBusy(true);
    setError('');
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('render failed'));
        img.src = url;
      });
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('canvas unavailable');
      ctx.drawImage(img, 0, 0, size, size);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
      if (!blob) throw new Error('PNG encoding failed');
      downloadBlob(blob, 'noise-' + size + '.png');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      URL.revokeObjectURL(url);
      setBusy(false);
    }
  };

  if (!tool.spec) return <ToolLoading />;

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" onClick={() => void copyCss()}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={busy} onClick={() => void downloadPng()}>
          <Icon name="download" size={14} />{busy ? c.running : 'PNG'}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : busy ? undefined : 'ok'}>
        {error ? error : busy ? c.running : size + ' × ' + size + ' · ' + opacity + '% · ' + seed}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel title={uiText(locale, '预览', 'Preview')} meta={size + ' × ' + size}>
            <div className="tk-frame-canvas" style={{ flex: 1, minHeight: 180, overflow: 'hidden' }}>
              <div
                role="img"
                aria-label={uiText(locale, '噪点纹理预览', 'Noise texture preview')}
                style={{
                  width: '100%',
                  height: '100%',
                  minHeight: 220,
                  borderRadius: 16,
                  border: '1px solid var(--edge)',
                  backgroundColor: '#ffffff',
                  backgroundImage: 'url("' + uri + '")',
                  backgroundSize: size + 'px ' + size + 'px',
                  backgroundRepeat: 'repeat',
                }}
              />
            </div>
            <pre className="tk-code" style={{ flex: '0 0 auto', maxHeight: '32%', overflow: 'auto', borderTop: '1px solid var(--edge)' }}>{css}</pre>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '纹理', 'Texture')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Frequency')}<b>{freq.toFixed(2)}</b></span>
              <input className="ws-range" type="range" min={0.1} max={2} step={0.05} value={freq} onChange={(e) => setFreq(Number(e.target.value))} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Opacity %')}<b>{opacity}%</b></span>
              <input className="ws-range" type="range" min={1} max={100} step={1} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Seed')}</span>
              <input className="ws-input" type="number" min={1} max={999} value={seed} onChange={(e) => setSeed(Math.max(1, Math.min(999, Number(e.target.value) || 1)))} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, 'PNG 尺寸', 'PNG size')}</span>
              <select className="ws-select" value={size} onChange={(e) => setSize(Number(e.target.value))}>
                {SIZES.map((s) => <option key={s} value={s}>{s} × {s}</option>)}
              </select>
            </label>
          </div>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={busy} onClick={() => void downloadPng()}>
            <Icon name="download" size={14} />{busy ? c.running : uiText(locale, '下载 PNG', 'Download PNG')}
          </button>
        </WsSection>
        <WsSection title={uiText(locale, '默认 CSS', 'Default CSS')}>
          <pre className="tk-pre" style={{ padding: 10, fontSize: 11, border: '1px solid var(--edge)', borderRadius: 'var(--r)', maxHeight: 140, overflow: 'auto' }}>{tool.result?.text || '—'}</pre>
        </WsSection>
      </WsAside>
    </>
  );
}
