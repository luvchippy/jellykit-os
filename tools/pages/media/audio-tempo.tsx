'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

async function decodeAudioFile(file: File | Blob): Promise<AudioBuffer> {
  const AC: typeof AudioContext = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AC();
  try {
    const data = await file.arrayBuffer();
    return await ctx.decodeAudioData(data.slice(0));
  } finally {
    void ctx.close();
  }
}

function encodeWav(channels: Float32Array[], sampleRate: number): Blob {
  const numChannels = channels.length;
  const frames = channels[0]?.length ?? 0;
  const blockAlign = numChannels * 2;
  const dataSize = frames * blockAlign;
  const out = new ArrayBuffer(44 + dataSize);
  const view = new DataView(out);
  const write = (offset: number, text: string) => { for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i)); };
  write(0, 'RIFF'); view.setUint32(4, 36 + dataSize, true); write(8, 'WAVE'); write(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true); view.setUint16(34, 16, true); write(36, 'data'); view.setUint32(40, dataSize, true);
  let offset = 44;
  for (let i = 0; i < frames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const s = Math.max(-1, Math.min(1, channels[ch][i] ?? 0));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([out], { type: 'audio/wav' });
}

function paintWave(canvas: HTMLCanvasElement | null, buffer: AudioBuffer) {
  if (!canvas) return;
  const w = canvas.width;
  const h = canvas.height;
  const g = canvas.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, w, h);
  const accent = getComputedStyle(canvas).getPropertyValue('--accent').trim() || '#3554f5';
  g.fillStyle = 'rgba(128,128,128,0.25)';
  g.fillRect(0, h / 2, w, 1);
  const data = buffer.getChannelData(0);
  const step = Math.max(1, Math.floor(data.length / w));
  g.fillStyle = accent;
  for (let x = 0; x < w; x++) {
    let min = 1;
    let max = -1;
    for (let i = 0; i < step; i++) {
      const v = data[x * step + i] ?? 0;
      if (v < min) min = v;
      if (v > max) max = v;
    }
    const y1 = (1 + min) * (h / 2);
    const y2 = (1 + max) * (h / 2);
    g.fillRect(x, Math.min(y1, y2), 1, Math.max(1, Math.abs(y2 - y1)));
  }
}

/** Time stretch with overlap-add: changes duration by ratio while keeping pitch. */
function timeStretch(input: AudioBuffer, ratio: number): AudioBuffer {
  const channels = input.numberOfChannels;
  const sr = input.sampleRate;
  const srcLen = input.length;
  const outLen = Math.max(1, Math.round(srcLen / ratio));
  const out = new AudioBuffer({ numberOfChannels: channels, length: outLen, sampleRate: sr });
  const grain = Math.max(256, Math.round(sr * 0.06));
  const hop = Math.floor(grain / 2);
  const win = new Float32Array(grain);
  for (let i = 0; i < grain; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / grain);
  const weights = new Float32Array(outLen);
  for (let k = 0; k * hop < srcLen; k++) {
    const outBase = Math.round((k * hop) / ratio);
    if (outBase >= outLen) break;
    for (let n = 0; n < grain; n++) {
      const oi = outBase + n;
      if (oi >= outLen) break;
      weights[oi] += win[n];
    }
  }
  for (let ch = 0; ch < channels; ch++) {
    const src = input.getChannelData(ch);
    const dst = out.getChannelData(ch);
    for (let k = 0; k * hop < srcLen; k++) {
      const inBase = k * hop;
      const outBase = Math.round(inBase / ratio);
      if (outBase >= outLen) break;
      for (let n = 0; n < grain; n++) {
        const oi = outBase + n;
        const si = inBase + n;
        if (oi >= outLen || si >= srcLen) break;
        dst[oi] += src[si] * win[n];
      }
    }
    for (let i = 0; i < outLen; i++) {
      if (weights[i] > 0.00001) dst[i] /= weights[i];
    }
  }
  return out;
}

/** Change Tempo (Keep Pitch): real browser time-stretch; the spec engine ignored the tempo option. */
export default function AudioTempoPage({ locale }: PageProps) {
  const tool = useTool('audio-tempo', { auto: false });
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [outUrl, setOutUrl] = useState('');
  const [out, setOut] = useState<{ blob: Blob; name: string; duration: number; buffer: AudioBuffer } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const srcCanvas = useRef<HTMLCanvasElement | null>(null);
  const outCanvas = useRef<HTMLCanvasElement | null>(null);
  const file = tool.files[0];
  const tempo = Number(tool.opts.tempo ?? 120);

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    let alive = true;
    if (!file) return;
    decodeAudioFile(file).then((buf) => { if (alive) paintWave(srcCanvas.current, buf); }).catch(() => {});
    return () => { alive = false; };
  }, [file]);

  useEffect(() => {
    let alive = true;
    const timer = window.setTimeout(async () => {
      if (!file) { setOut(null); setErr(''); setBusy(false); return; }
      setBusy(true);
      setErr('');
      try {
        const input = await decodeAudioFile(file);
        const changed = timeStretch(input, Math.max(0.5, Math.min(2, tempo / 100)));
        const channels = Array.from({ length: changed.numberOfChannels }, (_, ch) => changed.getChannelData(ch));
        const blob = encodeWav(channels, changed.sampleRate);
        if (!alive) return;
        setOut({ blob, name: file.name.replace(/\.[^.]+$/, '') + '-tempo.wav', duration: changed.duration, buffer: changed });
      } catch (e) {
        if (alive) { setOut(null); setErr(e instanceof Error ? e.message : String(e)); }
      } finally {
        if (alive) setBusy(false);
      }
    }, 180);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [file, tempo]);

  useEffect(() => {
    if (!out) { setOutUrl(''); return; }
    const url = URL.createObjectURL(out.blob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [out]);

  useEffect(() => {
    if (out) paintWave(outCanvas.current, out.buffer);
  }, [out]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('audio-tempo')!, locale);
  const hasFile = Boolean(file);

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!out} onClick={() => { if (out) downloadBlob(out.blob, out.name); }}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={err ? 'error' : out ? 'ok' : undefined}>
        {err ? err : out ? `${tempo}% · ${out.duration.toFixed(2)}s · ${formatBytes(out.blob.size)}` : busy ? c.running : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '原音频', 'Original audio')}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'audio/*'}
                label={uiText(locale, '拖入音频，或点击选择', 'Drop an audio file, or click to choose')}
                hint={uiText(locale, '修改右侧节奏后自动重新拉伸', 'Change tempo in the rail to stretch automatically')}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {srcUrl && (
                <>
                  <audio controls src={srcUrl} style={{ width: '100%' }} />
                  <canvas ref={srcCanvas} width={900} height={120} style={{ width: '100%', height: 120, display: 'block', borderRadius: 10, background: 'var(--field)' }} />
                </>
              )}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel
              title={title}
              meta={out ? formatBytes(out.blob.size) : busy ? c.running : undefined}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(out.blob, out.name)}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outUrl && out ? (
                <div className="ws-drop-body">
                  <audio controls src={outUrl} style={{ width: '100%' }} />
                  <canvas ref={outCanvas} width={900} height={120} style={{ width: '100%', height: 120, display: 'block', borderRadius: 10, background: 'var(--field)' }} />
                  <div className="tk-file-card">
                    <Icon name="file-text" size={16} />
                    <span>{out.name}</span>
                    <small>{formatBytes(out.blob.size)}</small>
                  </div>
                  <button className="btn btn-primary ws-btn-full" type="button" onClick={() => downloadBlob(out.blob, out.name)}>
                    <Icon name="download" size={14} />{uiText(locale, '下载节奏结果', 'Download tempo-changed audio')}
                  </button>
                </div>
              ) : (
                <WsEmpty icon="play" title={busy ? c.running : err || c.emptyResultTitle} body={err ? undefined : uiText(locale, '节奏调整后的 WAV 会显示在这里。', 'The tempo-changed WAV appears here.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '节奏', 'Tempo')}>
          <FieldControl tool={tool} locale={locale} name="tempo" />
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '使用重叠相加（OLA）时间拉伸，保持音高不变：120% 更快，80% 更慢。', 'Uses overlap-add time stretching that keeps the pitch: 120% is faster, 80% is slower.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!out} onClick={() => { if (out) downloadBlob(out.blob, out.name); }}>
            <Icon name="download" size={14} />{uiText(locale, '下载 WAV', 'Download WAV')}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '拉伸与 WAV 编码全部在浏览器本地完成，音频不会上传。', 'Stretching and WAV encoding run locally in your browser; audio is never uploaded.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
