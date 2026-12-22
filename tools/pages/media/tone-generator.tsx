'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function encodeMonoWav(samples: Float32Array, sampleRate: number): Blob {
  const frames = samples.length;
  const bytes = new Uint8Array(44 + frames * 2);
  const view = new DataView(bytes.buffer);
  const write = (off: number, s: string) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
  write(0, 'RIFF'); view.setUint32(4, 36 + frames * 2, true); write(8, 'WAVE'); write(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true); write(36, 'data');
  view.setUint32(40, frames * 2, true);
  for (let i = 0; i < frames; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([bytes], { type: 'audio/wav' });
}

type Wave = 'sine' | 'square' | 'sawtooth' | 'triangle';

function renderTone(freq: number, duration: number, wave: Wave, volume: number): Blob {
  const sr = 44100;
  const frames = Math.max(1, Math.ceil(duration * sr));
  const samples = new Float32Array(frames);
  const amp = Math.max(0.01, Math.min(1, volume / 100)) * 0.6;
  for (let i = 0; i < frames; i++) {
    const phase = (freq * i) / sr;
    const t = phase - Math.floor(phase);
    let v: number;
    if (wave === 'square') v = t < 0.5 ? 1 : -1;
    else if (wave === 'sawtooth') v = 2 * t - 1;
    else if (wave === 'triangle') v = 1 - 4 * Math.abs(t - 0.5);
    else v = Math.sin(2 * Math.PI * t);
    const fade = Math.min(1, i / 220, (frames - i) / 220);
    samples[i] = v * amp * fade;
  }
  return encodeMonoWav(samples, sr);
}

/** Tone Generator: pick a waveform, frequency and duration, then play or download the WAV. */
export default function ToneGeneratorPage({ locale }: PageProps) {
  const tool = useTool('tone-generator', { auto: false });
  const c = wsCopy(locale);
  const [wave, setWave] = useState<Wave>('sine');
  const [volume, setVolume] = useState(40);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState('');
  const rawFreq = Number(tool.opts.frequency ?? 440);
  const rawDuration = Number(tool.opts.duration ?? 2);
  const freq = Number.isFinite(rawFreq) ? Math.min(20000, Math.max(20, rawFreq)) : 440;
  const duration = Number.isFinite(rawDuration) ? Math.min(30, Math.max(0.2, rawDuration)) : 2;

  useEffect(() => {
    if (!tool.spec) return;
    const timer = window.setTimeout(() => {
      try { setBlob(renderTone(freq, duration, wave, volume)); } catch { setBlob(null); }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [tool.spec, freq, duration, wave, volume]);

  useEffect(() => {
    if (!blob) { setUrl(''); return; }
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('tone-generator')!, locale);
  const fileName = `tone-${Math.round(freq)}hz-${wave}.wav`;
  const download = () => { if (blob) downloadBlob(blob, fileName); };
  const waveOptions: { value: Wave; zh: string; en: string }[] = [
    { value: 'sine', zh: '正弦波', en: 'Sine' },
    { value: 'square', zh: '方波', en: 'Square' },
    { value: 'sawtooth', zh: '锯齿波', en: 'Sawtooth' },
    { value: 'triangle', zh: '三角波', en: 'Triangle' },
  ];

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!blob} onClick={download}>
          <Icon name="download" size={14} />{c.download}
        </button>
      </ToolActions>
      <ToolStatus tone={blob ? 'ok' : undefined}>
        {blob ? `${fileName} · ${duration.toFixed(2)}s · ${formatBytes(blob.size)}` : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={title} meta={`${Math.round(freq)} Hz`}>
          <FieldGrid>
            <FieldControl tool={tool} locale={locale} name="frequency" />
            <FieldControl tool={tool} locale={locale} name="duration" />
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '波形', 'Waveform')}</span>
              <select className="ws-select" value={wave} onChange={(e) => setWave(e.target.value as Wave)}>
                {waveOptions.map((o) => <option key={o.value} value={o.value}>{uiText(locale, o.zh, o.en)}</option>)}
              </select>
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '音量', 'Volume')}<b>{volume}%</b></span>
              <input className="ws-range" type="range" min={1} max={100} step={1} value={volume} onChange={(e) => setVolume(Number(e.target.value))} />
            </label>
          </FieldGrid>
        </Card>
        <Card title={c.result} meta={blob ? formatBytes(blob.size) : undefined}>
          {url ? (
            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="tk-preview" style={{ minHeight: 0 }}><audio controls src={url} style={{ width: '100%', display: 'block' }} /></div>
              <div className="tk-result-grid">
                <div className="tk-result-tile"><span>{uiText(locale, '频率', 'Frequency')}</span><strong>{Math.round(freq)} Hz</strong></div>
                <div className="tk-result-tile"><span>{uiText(locale, '时长', 'Duration')}</span><strong>{duration.toFixed(2)}s</strong></div>
                <div className="tk-result-tile"><span>{uiText(locale, '波形', 'Waveform')}</span><strong>{uiText(locale, waveOptions.find((o) => o.value === wave)!.zh, waveOptions.find((o) => o.value === wave)!.en)}</strong></div>
                <div className="tk-result-tile"><span>{uiText(locale, '文件大小', 'File size')}</span><strong>{blob ? formatBytes(blob.size) : '—'}</strong></div>
              </div>
              <div className="tk-actions-row">
                <button className="btn btn-primary" type="button" onClick={download}><Icon name="download" size={14} />{c.download}</button>
              </div>
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultTitle}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
