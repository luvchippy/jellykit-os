'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { formatBytes, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function Waveform({ source }: { source: Blob | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let alive = true;
    if (!source) return;
    (async () => {
      try {
        const ctx = new AudioContext();
        const buffer = await ctx.decodeAudioData((await source.arrayBuffer()).slice(0));
        void ctx.close().catch(() => {});
        if (!alive) return;
        const canvas = ref.current;
        if (!canvas) return;
        const width = Math.max(1, Math.floor(canvas.clientWidth || 640));
        const height = 110;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        const c = canvas.getContext('2d');
        if (!c) return;
        c.scale(dpr, dpr);
        c.clearRect(0, 0, width, height);
        const data = buffer.getChannelData(0);
        const step = Math.max(1, Math.floor(data.length / width));
        c.fillStyle = '#4f6bff';
        for (let x = 0; x < width; x++) {
          let min = 1;
          let max = -1;
          const base = x * step;
          for (let i = 0; i < step && base + i < data.length; i++) {
            const v = data[base + i];
            if (v < min) min = v;
            if (v > max) max = v;
          }
          const y1 = ((1 + min) / 2) * height;
          const y2 = ((1 + max) / 2) * height;
          c.fillRect(x, y1, 1, Math.max(1, y2 - y1));
        }
      } catch {
        /* ignore decode errors */
      }
    })();
    return () => { alive = false; };
  }, [source]);
  return <canvas ref={ref} aria-hidden style={{ display: 'block', width: '100%', height: 110, borderRadius: 10, background: 'var(--field)' }} />;
}

function encodeWav(buffer: AudioBuffer): Blob {
  const channels = buffer.numberOfChannels;
  const frames = buffer.length;
  const bytes = new Uint8Array(44 + frames * channels * 2);
  const view = new DataView(bytes.buffer);
  const write = (off: number, s: string) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
  write(0, 'RIFF'); view.setUint32(4, 36 + frames * channels * 2, true); write(8, 'WAVE'); write(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, channels, true);
  view.setUint32(24, buffer.sampleRate, true); view.setUint32(28, buffer.sampleRate * channels * 2, true);
  view.setUint16(32, channels * 2, true); view.setUint16(34, 16, true); write(36, 'data');
  view.setUint32(40, frames * channels * 2, true);
  const data = Array.from({ length: channels }, (_, ch) => buffer.getChannelData(ch));
  let off = 44;
  for (let i = 0; i < frames; i++) {
    for (let ch = 0; ch < channels; ch++) {
      const s = Math.max(-1, Math.min(1, data[ch][i]));
      view.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      off += 2;
    }
  }
  return new Blob([bytes], { type: 'audio/wav' });
}

type ChannelMode = 'mono' | 'stereo' | 'swap' | 'left' | 'right';

interface ChannelResult { blob: Blob; inChannels: number; outChannels: number; }

async function convertChannels(file: File, mode: ChannelMode): Promise<ChannelResult> {
  const ctx = new AudioContext();
  try {
    const buffer = await ctx.decodeAudioData((await file.arrayBuffer()).slice(0));
    const sr = buffer.sampleRate;
    const n = buffer.length;
    const inChannels = buffer.numberOfChannels;
    const src = Array.from({ length: inChannels }, (_, ch) => buffer.getChannelData(ch));
    const mono = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let ch = 0; ch < inChannels; ch++) sum += src[ch][i];
      mono[i] = sum / inChannels;
    }
    if (mode === 'mono') {
      const out = ctx.createBuffer(1, n, sr);
      out.getChannelData(0).set(mono);
      return { blob: encodeWav(out), inChannels, outChannels: 1 };
    }
    if (mode === 'stereo') {
      const out = ctx.createBuffer(2, n, sr);
      out.getChannelData(0).set(mono);
      out.getChannelData(1).set(mono);
      return { blob: encodeWav(out), inChannels, outChannels: 2 };
    }
    if (mode === 'swap') {
      const out = ctx.createBuffer(2, n, sr);
      out.getChannelData(0).set(src[1] ?? src[0]);
      out.getChannelData(1).set(src[0]);
      return { blob: encodeWav(out), inChannels, outChannels: 2 };
    }
    const out = ctx.createBuffer(1, n, sr);
    out.getChannelData(0).set(mode === 'right' ? src[1] ?? src[0] : src[0]);
    return { blob: encodeWav(out), inChannels, outChannels: 1 };
  } finally {
    void ctx.close().catch(() => {});
  }
}

const AUDIO_STYLE = { width: '100%', display: 'block' } as const;

/** Stereo ↔ Mono: mix down, duplicate, swap or extract channels in the browser. */
export default function StereoToMonoPage({ locale }: PageProps) {
  const tool = useTool('stereo-to-mono', { auto: false });
  const c = wsCopy(locale);
  const [mode, setMode] = useState<ChannelMode>('mono');
  const [srcUrl, setSrcUrl] = useState('');
  const [outUrl, setOutUrl] = useState('');
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [info, setInfo] = useState<{ inChannels: number; outChannels: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const runRef = useRef(0);
  const file = tool.files[0];
  const outName = file ? file.name.replace(/\.[^.]+$/, '') + '-' + mode + '.wav' : 'channels.wav';

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!outBlob) { setOutUrl(''); return; }
    const url = URL.createObjectURL(outBlob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [outBlob]);

  useEffect(() => {
    if (!file || !tool.spec) {
      setOutBlob(null);
      setInfo(null);
      setError('');
      setBusy(false);
      return;
    }
    let alive = true;
    const mine = ++runRef.current;
    setBusy(true);
    setError('');
    const timer = window.setTimeout(async () => {
      try {
        const result = await convertChannels(file, mode);
        if (!alive || runRef.current !== mine) return;
        setOutBlob(result.blob);
        setInfo({ inChannels: result.inChannels, outChannels: result.outChannels });
      } catch (e) {
        if (!alive || runRef.current !== mine) return;
        setOutBlob(null);
        setInfo(null);
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (alive && runRef.current === mine) setBusy(false);
      }
    }, 200);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [file, mode, tool.spec]);

  if (!tool.spec) return <ToolLoading />;
  const hasFile = Boolean(file);
  const modes: { value: ChannelMode; zh: string; en: string }[] = [
    { value: 'mono', zh: '混成单声道', en: 'Mix to mono' },
    { value: 'stereo', zh: '复制为立体声', en: 'Duplicate to stereo' },
    { value: 'swap', zh: '交换左右声道', en: 'Swap L / R' },
    { value: 'left', zh: '仅左声道', en: 'Left channel only' },
    { value: 'right', zh: '仅右声道', en: 'Right channel only' },
  ];

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!outBlob || busy} onClick={() => { if (outBlob) downloadBlob(outBlob, outName); }}>
          <Icon name="download" size={14} />{c.download}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : busy ? undefined : outBlob ? 'ok' : undefined}>
        {error ? error : busy ? c.running : outBlob && info ? `${outName} · ${info.inChannels} → ${info.outChannels} ch · ${formatBytes(outBlob.size)}` : hasFile ? c.running : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '原始音频', 'Original audio')}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.clear(); setInfo(null); setError(''); }}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone accept={tool.spec.accept ?? 'audio/*'} label={c.dropLabel} hint={c.dropHint} onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }} />
              {file && srcUrl ? (
                <>
                  <div className="tk-preview" style={{ minHeight: 0 }}><audio controls src={srcUrl} style={AUDIO_STYLE} /></div>
                  <Waveform source={file} />
                </>
              ) : null}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel title={uiText(locale, '输出音频', 'Output audio')} meta={outBlob ? formatBytes(outBlob.size) : busy ? c.running : undefined}>
              <div className="ws-drop-body">
                {outBlob && outUrl && info ? (
                  <>
                    <div className="tk-preview" style={{ minHeight: 0 }}><audio controls src={outUrl} style={AUDIO_STYLE} /></div>
                    <Waveform source={outBlob} />
                    <div className="tk-result-grid">
                      <div className="tk-result-tile"><span>{uiText(locale, '输入声道', 'Input channels')}</span><strong>{info.inChannels}</strong></div>
                      <div className="tk-result-tile"><span>{uiText(locale, '输出声道', 'Output channels')}</span><strong>{info.outChannels}</strong></div>
                    </div>
                  </>
                ) : (
                  <WsEmpty icon="play" title={busy ? c.running : c.emptyResultTitle} body={uiText(locale, '选择声道处理方式后会自动生成 WAV。', 'Pick a channel mode and the WAV is generated automatically.')} />
                )}
              </div>
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Mode')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '声道模式', 'Channel mode')}</span>
              <select className="ws-select" value={mode} onChange={(e) => setMode(e.target.value as ChannelMode)}>
                {modes.map((m) => <option key={m.value} value={m.value}>{uiText(locale, m.zh, m.en)}</option>)}
              </select>
            </label>
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn ws-btn-full" type="button" disabled={!outBlob || busy} onClick={() => { if (outBlob) downloadBlob(outBlob, outName); }}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
