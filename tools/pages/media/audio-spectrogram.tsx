'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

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

function fft(re: Float32Array, im: Float32Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i]; re[i] = re[j]; re[j] = tr;
      const ti = im[i]; im[i] = im[j]; im[j] = ti;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let j = 0; j < len / 2; j++) {
        const ur = re[i + j];
        const ui = im[i + j];
        const vr = re[i + j + len / 2] * cr - im[i + j + len / 2] * ci;
        const vi = re[i + j + len / 2] * ci + im[i + j + len / 2] * cr;
        re[i + j] = ur + vr;
        im[i + j] = ui + vi;
        re[i + j + len / 2] = ur - vr;
        im[i + j + len / 2] = ui - vi;
        const ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = ncr;
      }
    }
  }
}

interface SpectroStats { dominant: number; note: string; sampleRate: number; duration: number; channels: number; }

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
function noteName(freq: number): string {
  if (!(freq > 0)) return '—';
  const midi = Math.round(69 + 12 * Math.log2(freq / 440));
  return NOTE_NAMES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
}

function heat(t: number): [number, number, number] {
  if (t < 0.5) {
    const u = t / 0.5;
    return [Math.round(10 + 50 * u), Math.round(12 + 70 * u), Math.round(40 + 190 * u)];
  }
  const u = (t - 0.5) / 0.5;
  return [Math.round(60 + 195 * u), Math.round(82 + 150 * u), Math.round(230 - 100 * u)];
}

function renderSpectrogram(buffer: AudioBuffer, canvas: HTMLCanvasElement): SpectroStats {
  const sr = buffer.sampleRate;
  const src = buffer.getChannelData(0);
  const fftSize = 1024;
  const bins = fftSize / 2;
  const maxCols = 800;
  const hop = Math.max(128, Math.floor(Math.max(1, src.length - fftSize) / maxCols));
  const cols = Math.max(1, Math.min(maxCols, Math.floor(Math.max(0, src.length - fftSize) / hop) + 1));
  const win = new Float32Array(fftSize);
  for (let i = 0; i < fftSize; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (fftSize - 1));
  const re = new Float32Array(fftSize);
  const im = new Float32Array(fftSize);
  const mags = new Float32Array(cols * bins);
  const avg = new Float64Array(bins);
  let maxMag = 0;
  for (let x = 0; x < cols; x++) {
    const start = x * hop;
    for (let i = 0; i < fftSize; i++) {
      re[i] = (src[start + i] ?? 0) * win[i];
      im[i] = 0;
    }
    fft(re, im);
    for (let y = 0; y < bins; y++) {
      const m = Math.sqrt(re[y] * re[y] + im[y] * im[y]);
      mags[x * bins + y] = m;
      avg[y] += m;
      if (m > maxMag) maxMag = m;
    }
  }
  canvas.width = cols;
  canvas.height = bins;
  const g = canvas.getContext('2d');
  if (g) {
    const img = g.createImageData(cols, bins);
    const scale = maxMag > 0 ? 1 / maxMag : 1;
    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < bins; y++) {
        const t = Math.min(1, Math.pow(mags[x * bins + y] * scale, 0.35));
        const [r, gr, b] = heat(t);
        const p = ((bins - 1 - y) * cols + x) * 4;
        img.data[p] = r;
        img.data[p + 1] = gr;
        img.data[p + 2] = b;
        img.data[p + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  }
  let bestBin = 1;
  for (let y = 1; y < bins; y++) {
    if (avg[y] > avg[bestBin]) bestBin = y;
  }
  const dominant = (bestBin * sr) / fftSize;
  return { dominant, note: noteName(dominant), sampleRate: sr, duration: buffer.duration, channels: buffer.numberOfChannels };
}

/** Audio Spectrogram: real browser STFT heatmap with dominant-pitch readout (the spec only rendered a waveform). */
export default function AudioSpectrogramPage({ locale }: PageProps) {
  const tool = useTool('audio-spectrogram', { auto: false });
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [stats, setStats] = useState<SpectroStats | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const file = tool.files[0];

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    let alive = true;
    const timer = window.setTimeout(async () => {
      if (!file) { setStats(null); setErr(''); setBusy(false); return; }
      setBusy(true);
      setErr('');
      try {
        await new Promise((r) => window.setTimeout(r, 30));
        const buffer = await decodeAudioFile(file);
        if (!alive) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const next = renderSpectrogram(buffer, canvas);
        if (alive) setStats(next);
      } catch (e) {
        if (alive) { setStats(null); setErr(e instanceof Error ? e.message : String(e)); }
      } finally {
        if (alive) setBusy(false);
      }
    }, 80);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [file]);

  const downloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas || !file) return;
    canvas.toBlob((blob) => { if (blob) downloadBlob(blob, file.name.replace(/\.[^.]+$/, '') + '-spectrogram.png'); }, 'image/png');
  };

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('audio-spectrogram')!, locale);
  const hasFile = Boolean(file);

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!stats} onClick={downloadPng}>
          <Icon name="download" size={14} />{c.export} PNG
        </button>
      </ToolActions>
      <ToolStatus tone={err ? 'error' : stats ? 'ok' : undefined}>
        {err ? err : stats ? `${uiText(locale, '主音高', 'Dominant pitch')} ${stats.dominant.toFixed(1)} Hz (${stats.note}) · ${stats.duration.toFixed(2)}s` : busy ? c.running : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '音频文件', 'Audio file')}
            meta={hasFile ? `${file!.name}` : undefined}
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
                hint={uiText(locale, '本地计算 STFT，生成频率随时间变化的频谱图', 'Computes an STFT locally to draw frequency over time')}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {srcUrl && <audio controls src={srcUrl} style={{ width: '100%' }} />}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel title={title} meta={stats ? `${uiText(locale, '主音高', 'Dominant')} ${stats.note}` : busy ? c.running : undefined}>
              <div className="ws-drop-body">
                {stats ? (
                  <>
                    <div style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid var(--edge)', background: '#0a0c28' }}>
                      <canvas ref={canvasRef} style={{ width: '100%', height: 'auto', display: 'block' }} />
                    </div>
                    <div className="tk-result-grid">
                      <div className="tk-result-tile"><span>{uiText(locale, '主音高', 'Dominant pitch')}</span><strong className="mono">{stats.dominant.toFixed(1)} Hz</strong><small>{stats.note}</small></div>
                      <div className="tk-result-tile"><span>{uiText(locale, '时长', 'Duration')}</span><strong className="mono">{stats.duration.toFixed(2)} s</strong></div>
                      <div className="tk-result-tile"><span>{uiText(locale, '采样率', 'Sample rate')}</span><strong className="mono">{stats.sampleRate} Hz</strong></div>
                      <div className="tk-result-tile"><span>{uiText(locale, '声道数', 'Channels')}</span><strong className="mono">{stats.channels}</strong></div>
                    </div>
                    <button className="btn btn-primary ws-btn-full" type="button" onClick={downloadPng}>
                      <Icon name="download" size={14} />{uiText(locale, '下载频谱图 PNG', 'Download spectrogram PNG')}
                    </button>
                  </>
                ) : (
                  <WsEmpty icon="image" title={busy ? c.running : err || c.emptyResultTitle} body={err ? undefined : uiText(locale, '频谱图会显示在这里。', 'The spectrogram appears here.')} />
                )}
              </div>
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '分析设置', 'Analysis')}>
          <p className="ws-aside-hint">{uiText(locale, '使用 1024 点 Hann 窗做短时傅里叶变换，颜色越亮表示该频率能量越强；平均能量最大的频点显示为主音高。', 'Runs a 1024-point Hann-window STFT. Brighter colours mean stronger energy at that frequency; the bin with the highest average energy is reported as the dominant pitch.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!stats} onClick={downloadPng}>
            <Icon name="download" size={14} />{uiText(locale, '下载 PNG', 'Download PNG')}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '解码、FFT 与绘图全部在浏览器本地完成，音频不会上传。', 'Decoding, FFT and drawing all run locally in your browser; audio is never uploaded.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
