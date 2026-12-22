'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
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

interface SilenceResult { blob: Blob; before: number; after: number; segments: number; }

async function removeSilence(file: File, thresholdDb: number, minSilence: number, padding: number): Promise<SilenceResult> {
  const ctx = new AudioContext();
  try {
    const buffer = await ctx.decodeAudioData((await file.arrayBuffer()).slice(0));
    const sr = buffer.sampleRate;
    const channels = buffer.numberOfChannels;
    const n = buffer.length;
    const win = Math.max(1, Math.floor(sr * 0.02));
    const threshold = Math.pow(10, thresholdDb / 20);
    const data: Float32Array[] = [];
    for (let ch = 0; ch < channels; ch++) data.push(buffer.getChannelData(ch));
    const active: boolean[] = [];
    for (let start = 0; start < n; start += win) {
      const end = Math.min(n, start + win);
      let sum = 0;
      let count = 0;
      for (let ch = 0; ch < channels; ch++) {
        const d = data[ch];
        for (let i = start; i < end; i += 4) { const v = d[i]; sum += v * v; count++; }
      }
      active.push(Math.sqrt(sum / Math.max(1, count)) > threshold);
    }
    const activeIdx: number[] = [];
    for (let i = 0; i < active.length; i++) if (active[i]) activeIdx.push(i);
    if (!activeIdx.length) throw new Error('NO_SIGNAL');
    const ranges: [number, number][] = [];
    let segStart = activeIdx[0];
    let prev = activeIdx[0];
    for (let k = 1; k < activeIdx.length; k++) {
      const cur = activeIdx[k];
      const silent = (cur - prev - 1) * (win / sr);
      if (silent >= minSilence) {
        ranges.push([segStart, prev]);
        segStart = cur;
      }
      prev = cur;
    }
    ranges.push([segStart, prev]);
    const padSamples = Math.round(padding * sr);
    const spans: [number, number][] = [];
    for (const [a, b] of ranges) {
      const s = Math.max(0, a * win - padSamples);
      const e = Math.min(n, (b + 1) * win + padSamples);
      if (spans.length && s <= spans[spans.length - 1][1]) spans[spans.length - 1][1] = Math.max(spans[spans.length - 1][1], e);
      else spans.push([s, e]);
    }
    const total = spans.reduce((sum, [s, e]) => sum + (e - s), 0);
    if (total <= 0) throw new Error('NO_SIGNAL');
    const out = ctx.createBuffer(channels, total, sr);
    let offset = 0;
    for (const [s, e] of spans) {
      for (let ch = 0; ch < channels; ch++) out.getChannelData(ch).set(data[ch].subarray(s, e), offset);
      offset += e - s;
    }
    return { blob: encodeWav(out), before: buffer.duration, after: total / sr, segments: spans.length };
  } finally {
    void ctx.close().catch(() => {});
  }
}

const AUDIO_STYLE = { width: '100%', display: 'block' } as const;

/** Remove Silence: detect quiet gaps on the client and cut them out of the recording. */
export default function RemoveSilencePage({ locale }: PageProps) {
  const tool = useTool('remove-silence', { auto: false });
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [outUrl, setOutUrl] = useState('');
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [stats, setStats] = useState<{ before: number; after: number; segments: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [thresholdDb, setThresholdDb] = useState(-40);
  const [minSilence, setMinSilence] = useState(0.3);
  const [padding, setPadding] = useState(0.05);
  const runRef = useRef(0);
  const file = tool.files[0];
  const outName = file ? file.name.replace(/\.[^.]+$/, '') + '-silence-removed.wav' : 'silence-removed.wav';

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
      setStats(null);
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
        const result = await removeSilence(file, thresholdDb, minSilence, padding);
        if (!alive || runRef.current !== mine) return;
        setOutBlob(result.blob);
        setStats({ before: result.before, after: result.after, segments: result.segments });
      } catch (e) {
        if (!alive || runRef.current !== mine) return;
        setOutBlob(null);
        setStats(null);
        const message = e instanceof Error ? e.message : String(e);
        setError(message === 'NO_SIGNAL' ? uiText(locale, '阈值以上没有检测到声音，请调低阈值后重试。', 'No audio was found above the threshold — try lowering it.') : message);
      } finally {
        if (alive && runRef.current === mine) setBusy(false);
      }
    }, 200);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [file, thresholdDb, minSilence, padding, tool.spec, locale]);

  if (!tool.spec) return <ToolLoading />;
  const hasFile = Boolean(file);
  const removed = stats ? Math.max(0, stats.before - stats.after) : 0;

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!outBlob || busy} onClick={() => { if (outBlob) downloadBlob(outBlob, outName); }}>
          <Icon name="download" size={14} />{c.download}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : busy ? undefined : outBlob ? 'ok' : undefined}>
        {error ? error : busy ? c.running : outBlob && stats ? `${outName} · ${stats.after.toFixed(2)}s (−${removed.toFixed(2)}s)` : hasFile ? c.running : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '原始音频', 'Original audio')}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.clear(); setStats(null); setError(''); }}>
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
            <WsPanel title={uiText(locale, '去除静音后', 'Silence removed')} meta={outBlob ? formatBytes(outBlob.size) : busy ? c.running : undefined}>
              <div className="ws-drop-body">
                {outBlob && outUrl && stats ? (
                  <>
                    <div className="tk-preview" style={{ minHeight: 0 }}><audio controls src={outUrl} style={AUDIO_STYLE} /></div>
                    <Waveform source={outBlob} />
                    <div className="tk-result-grid">
                      <div className="tk-result-tile"><span>{uiText(locale, '原始时长', 'Before')}</span><strong>{stats.before.toFixed(2)}s</strong></div>
                      <div className="tk-result-tile"><span>{uiText(locale, '处理后时长', 'After')}</span><strong>{stats.after.toFixed(2)}s</strong></div>
                      <div className="tk-result-tile"><span>{uiText(locale, '剪掉', 'Removed')}</span><strong>{removed.toFixed(2)}s</strong></div>
                      <div className="tk-result-tile"><span>{uiText(locale, '保留片段', 'Segments')}</span><strong>{stats.segments}</strong></div>
                    </div>
                  </>
                ) : (
                  <WsEmpty icon="play" title={busy ? c.running : error || c.emptyResultTitle} body={uiText(locale, '自动剪掉首尾静音和超过最小时长的停顿。', 'Leading, trailing and long internal pauses are cut automatically.')} />
                )}
              </div>
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '静音检测', 'Silence detection')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '静音阈值 (dB)', 'Silence threshold (dB)')}<b>{thresholdDb}</b></span>
              <input className="ws-range" type="range" min={-80} max={0} step={1} value={thresholdDb} onChange={(e) => setThresholdDb(Number(e.target.value))} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '最短停顿 (秒)', 'Minimum pause (s)')}</span>
              <input className="ws-input" type="number" min={0.05} max={10} step={0.05} value={minSilence} onChange={(e) => setMinSilence(Math.max(0.05, Number(e.target.value) || 0.05))} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '保留余量 (秒)', 'Padding (s)')}</span>
              <input className="ws-input" type="number" min={0} max={2} step={0.01} value={padding} onChange={(e) => setPadding(Math.max(0, Number(e.target.value) || 0))} />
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
