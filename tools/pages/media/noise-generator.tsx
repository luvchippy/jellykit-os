'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type NoiseKind = 'white' | 'pink' | 'brown';

function encodeMonoWav(samples: Float32Array, sampleRate: number): Blob {
  const dataSize = samples.length * 2;
  const out = new ArrayBuffer(44 + dataSize);
  const view = new DataView(out);
  const write = (offset: number, text: string) => { for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i)); };
  write(0, 'RIFF'); view.setUint32(4, 36 + dataSize, true); write(8, 'WAVE'); write(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true); write(36, 'data'); view.setUint32(40, dataSize, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([out], { type: 'audio/wav' });
}

function makeNoise(kind: NoiseKind, seconds: number, sampleRate = 44100): Float32Array {
  const len = Math.max(1, Math.ceil(seconds * sampleRate));
  const data = new Float32Array(len);
  if (kind === 'white') {
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.3;
    return data;
  }
  if (kind === 'pink') {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;
      data[i] = Math.max(-1, Math.min(1, pink * 0.11));
    }
    return data;
  }
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = Math.max(-1, Math.min(1, last * 3.5));
  }
  return data;
}

function paintNoise(canvas: HTMLCanvasElement | null, samples: Float32Array) {
  if (!canvas) return;
  const w = canvas.width;
  const h = canvas.height;
  const g = canvas.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(128,128,128,0.25)';
  g.fillRect(0, h / 2, w, 1);
  g.fillStyle = '#3554f5';
  const step = Math.max(1, Math.floor(samples.length / w));
  for (let x = 0; x < w; x++) {
    let min = 1;
    let max = -1;
    for (let i = 0; i < step; i++) {
      const v = samples[x * step + i] ?? 0;
      if (v < min) min = v;
      if (v > max) max = v;
    }
    const y1 = (1 + min) * (h / 2);
    const y2 = (1 + max) * (h / 2);
    g.fillRect(x, Math.min(y1, y2), 1, Math.max(1, Math.abs(y2 - y1)));
  }
}

/** White / Pink / Brown Noise: T5 generator with all three colours (the spec only made white noise), player and waveform. */
export default function NoiseGeneratorPage({ locale }: PageProps) {
  const tool = useTool('noise-generator', { auto: false });
  const c = wsCopy(locale);
  const [kind, setKind] = useState<NoiseKind>('white');
  const [out, setOut] = useState<{ blob: Blob; url: string; seconds: number; samples: Float32Array } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const duration = Number(tool.opts.duration ?? 2);

  useEffect(() => {
    if (!tool.spec) return;
    let alive = true;
    let url = '';
    const timer = window.setTimeout(() => {
      const samples = makeNoise(kind, Math.max(0.2, Math.min(30, duration)));
      const blob = encodeMonoWav(samples, 44100);
      url = URL.createObjectURL(blob);
      if (!alive) { URL.revokeObjectURL(url); return; }
      setOut((prev) => { if (prev) URL.revokeObjectURL(prev.url); return { blob, url, seconds: duration, samples }; });
    }, 140);
    return () => { alive = false; window.clearTimeout(timer); if (url) URL.revokeObjectURL(url); };
  }, [tool.spec, kind, duration]);

  useEffect(() => {
    if (out) paintNoise(canvasRef.current, out.samples);
  }, [out]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('noise-generator')!, locale);
  const kindLabel = kind === 'white' ? uiText(locale, '白噪音', 'White noise') : kind === 'pink' ? uiText(locale, '粉红噪音', 'Pink noise') : uiText(locale, '棕色噪音', 'Brown noise');
  const fileName = 'noise-' + kind + '.wav';

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!out} onClick={() => { if (out) downloadBlob(out.blob, fileName); }}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={out ? 'ok' : undefined}>
        {out ? `${kindLabel} · ${duration}s · ${formatBytes(out.blob.size)}` : c.running}
      </ToolStatus>
      <Center>
        <Card title={title} meta={kindLabel}>
          <FieldGrid cols={2}>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '噪音类型', 'Noise type')}</span>
              <select className="ws-select" value={kind} onChange={(e) => setKind(e.target.value as NoiseKind)}>
                <option value="white">{uiText(locale, '白噪音', 'White noise')}</option>
                <option value="pink">{uiText(locale, '粉红噪音', 'Pink noise')}</option>
                <option value="brown">{uiText(locale, '棕色噪音', 'Brown noise')}</option>
              </select>
              <small>{uiText(locale, '白噪音各频段等能量，粉红噪音低频更多，棕色噪音更低沉', 'White is equal energy per frequency, pink favors low frequencies, brown is deeper still')}</small>
            </label>
            <FieldControl tool={tool} locale={locale} name="duration" />
          </FieldGrid>
          <div style={{ padding: '0 16px 16px' }}>
            <p className="tk-note">{uiText(locale, '噪音在浏览器内实时生成，适合专注、助眠或声学测试。播放时请留意音量。', 'Noise is generated in your browser for focus, sleep or acoustic tests. Mind the volume when playing.')}</p>
          </div>
        </Card>
        <Card title={c.result} meta={out ? formatBytes(out.blob.size) : undefined}>
          <div className="tk-frame-canvas" style={{ alignItems: 'stretch', gap: 14 }}>
            <canvas ref={canvasRef} width={900} height={140} style={{ width: '100%', height: 140, display: 'block', borderRadius: 12, background: 'var(--surface-2)', border: '1px solid var(--edge)' }} />
            {out ? <audio controls src={out.url} style={{ width: '100%' }} /> : null}
            <div className="tk-result-grid">
              <div className="tk-result-tile"><span>{uiText(locale, '类型', 'Type')}</span><strong>{kindLabel}</strong></div>
              <div className="tk-result-tile"><span>{uiText(locale, '时长', 'Duration')}</span><strong className="mono">{duration} s</strong></div>
              <div className="tk-result-tile"><span>{uiText(locale, '采样率', 'Sample rate')}</span><strong className="mono">44.1 kHz</strong></div>
              <div className="tk-result-tile"><span>{uiText(locale, '声道', 'Channels')}</span><strong className="mono">Mono</strong></div>
            </div>
            <button className="btn btn-primary ws-btn-full" type="button" disabled={!out} onClick={() => { if (out) downloadBlob(out.blob, fileName); }}>
              <Icon name="download" size={14} />{uiText(locale, '下载噪音 WAV', 'Download noise WAV')}
            </button>
          </div>
        </Card>
      </Center>
    </>
  );
}
