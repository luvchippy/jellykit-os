'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { formatBytes, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type Format = 'webm' | 'mp4' | 'wav';
const MIME_PREFS: Record<'webm' | 'mp4', string[]> = {
  webm: ['audio/webm;codecs=opus', 'audio/webm'],
  mp4: ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4'],
};
const pickMime = (preferred: string[]): string => {
  if (typeof MediaRecorder === 'undefined') return '';
  for (const mime of preferred) if (MediaRecorder.isTypeSupported(mime)) return mime;
  return '';
};
const fmtTime = (seconds: number) => {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
};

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

/** Voice Recorder: live microphone waveform, MediaRecorder capture and optional WAV export. */
export default function VoiceRecorderPage({ locale }: PageProps) {
  const tool = useTool('voice-recorder', { auto: false });
  const c = wsCopy(locale);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [format, setFormat] = useState<Format>('webm');
  const [supported, setSupported] = useState<{ webm: boolean; mp4: boolean }>({ webm: true, mp4: false });
  const [converting, setConverting] = useState(false);
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [outUrl, setOutUrl] = useState('');
  const [outName, setOutName] = useState('recording.webm');
  const [outDuration, setOutDuration] = useState(0);
  const [error, setError] = useState('');
  const streamRef = useRef<MediaStream | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef(0);
  const startedAtRef = useRef(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const aliveRef = useRef(true);

  useEffect(() => {
    if (typeof MediaRecorder === 'undefined') { setSupported({ webm: false, mp4: false }); return; }
    setSupported({
      webm: MIME_PREFS.webm.some((mime) => MediaRecorder.isTypeSupported(mime)),
      mp4: MIME_PREFS.mp4.some((mime) => MediaRecorder.isTypeSupported(mime)),
    });
  }, []);

  useEffect(() => {
    if (!outBlob) { setOutUrl(''); return; }
    const url = URL.createObjectURL(outBlob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [outBlob]);

  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => setElapsed((Date.now() - startedAtRef.current) / 1000), 250);
    return () => window.clearInterval(id);
  }, [recording]);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      const rec = recRef.current;
      if (rec && rec.state !== 'inactive') { try { rec.stop(); } catch { /* ignore */ } }
      releaseResources();
    };
  }, []);

  function releaseResources() {
    if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = 0; }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (audioCtxRef.current) { void audioCtxRef.current.close().catch(() => {}); audioCtxRef.current = null; }
    analyserRef.current = null;
  }

  async function finalize(raw: Blob, chosen: Format) {
    setConverting(true);
    try {
      if (chosen === 'wav') {
        const ctx = new AudioContext();
        try {
          const buffer = await ctx.decodeAudioData((await raw.arrayBuffer()).slice(0));
          const wav = encodeWav(buffer);
          if (aliveRef.current) { setOutBlob(wav); setOutName('recording.wav'); }
        } finally {
          void ctx.close().catch(() => {});
        }
      } else if (aliveRef.current) {
        setOutBlob(raw);
        setOutName(chosen === 'mp4' ? 'recording.m4a' : 'recording.webm');
      }
    } catch (e) {
      if (aliveRef.current) setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (aliveRef.current) setConverting(false);
    }
  }

  if (!tool.spec) return <ToolLoading />;

  const start = async () => {
    if (recording || converting) return;
    setError('');
    setOutBlob(null);
    setOutDuration(0);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error(uiText(locale, '当前浏览器不支持麦克风录音。', 'Microphone recording is not supported in this browser.'));
      if (typeof MediaRecorder === 'undefined') throw new Error(uiText(locale, '当前浏览器不支持 MediaRecorder。', 'MediaRecorder is not supported in this browser.'));
      const chosenFormat = format;
      const preferred = chosenFormat === 'mp4' ? MIME_PREFS.mp4 : MIME_PREFS.webm;
      const mime = pickMime(preferred);
      if (!mime) throw new Error(uiText(locale, '当前浏览器不支持所选录音格式。', 'The selected audio format is not supported in this browser.'));
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const audioCtx = new AudioContext();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      void audioCtx.resume().catch(() => {});
      audioCtxRef.current = audioCtx;
      analyserRef.current = analyser;
      const recorder = new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 160_000 });
      chunksRef.current = [];
      recorder.ondataavailable = (event) => { if (event.data.size) chunksRef.current.push(event.data); };
      recorder.onstop = () => {
        const raw = new Blob(chunksRef.current, { type: mime });
        const duration = (Date.now() - startedAtRef.current) / 1000;
        releaseResources();
        recRef.current = null;
        if (!aliveRef.current) return;
        setRecording(false);
        setElapsed(duration);
        setOutDuration(duration);
        void finalize(raw, chosenFormat);
      };
      recRef.current = recorder;
      startedAtRef.current = Date.now();
      setElapsed(0);
      recorder.start(200);
      setRecording(true);
      const data = new Uint8Array(analyser.fftSize);
      const draw = () => {
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            analyser.getByteTimeDomainData(data);
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            const w = Math.max(1, Math.floor(canvas.clientWidth || 480));
            const h = 150;
            if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
              canvas.width = Math.floor(w * dpr);
              canvas.height = Math.floor(h * dpr);
            }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);
            ctx.strokeStyle = '#4f6bff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 0; i < data.length; i++) {
              const x = (i / (data.length - 1)) * w;
              const y = (data[i] / 128) * (h / 2);
              if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
        }
        rafRef.current = requestAnimationFrame(draw);
      };
      rafRef.current = requestAnimationFrame(draw);
    } catch (e) {
      releaseResources();
      setRecording(false);
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const stop = () => {
    const recorder = recRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
  };
  const download = () => { if (outBlob) downloadBlob(outBlob, outName); };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className={"ws-act" + (recording ? '' : ' ws-act-primary')} type="button" disabled={converting} onClick={() => void (recording ? stop() : start())}>
          <Icon name={recording ? 'close' : 'play'} size={14} />{recording ? uiText(locale, '停止录音', 'Stop recording') : uiText(locale, '开始录音', 'Start recording')}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!outBlob || recording || converting} onClick={download}>
          <Icon name="download" size={14} />{c.download}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : recording ? 'warn' : outBlob ? 'ok' : undefined}>
        {error ? error : converting ? uiText(locale, '正在转换为 WAV', 'Converting to WAV') + '…' : recording ? `${uiText(locale, '录音中', 'Recording')} · ${fmtTime(elapsed)}` : outBlob ? `${outName} · ${outDuration.toFixed(1)}s · ${formatBytes(outBlob.size)}` : uiText(locale, '点击“开始录音”授权麦克风。', 'Press Start recording and allow microphone access.')}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={uiText(locale, '麦克风', 'Microphone')}
            meta={recording ? `● ${fmtTime(elapsed)}` : undefined}
          >
            <div className="ws-drop-body">
              <canvas ref={canvasRef} aria-hidden style={{ display: 'block', width: '100%', height: 150, borderRadius: 10, background: 'var(--field)' }} />
              <div className="tk-time" style={{ fontSize: 38, padding: '6px 0' }}>{fmtTime(elapsed)}</div>
              <div className="tk-actions-row" style={{ justifyContent: 'center' }}>
                <button className="btn btn-primary" type="button" disabled={converting} onClick={() => void (recording ? stop() : start())}>
                  <Icon name={recording ? 'close' : 'play'} size={14} />{recording ? uiText(locale, '停止录音', 'Stop recording') : uiText(locale, '开始录音', 'Start recording')}
                </button>
              </div>
              <p className="tk-note tk-center-text">{recording ? uiText(locale, '正在通过麦克风录制，实时波形显示在下方。', 'Recording from the microphone with a live waveform above.') : uiText(locale, '支持导出 WebM、M4A（视浏览器支持）或 WAV。', 'Exports WebM, M4A (when supported) or WAV.')}</p>
            </div>
          </WsPanel>
          <WsPanel title={uiText(locale, '录音结果', 'Recording')} meta={outBlob ? formatBytes(outBlob.size) : converting ? c.running : undefined}>
            <div className="ws-drop-body">
              {outBlob && outUrl ? (
                <>
                  <div className="tk-preview" style={{ minHeight: 0 }}><audio controls src={outUrl} style={{ width: '100%', display: 'block' }} /></div>
                  <Waveform source={outBlob} />
                  <div className="tk-result-grid">
                    <div className="tk-result-tile"><span>{uiText(locale, '时长', 'Duration')}</span><strong>{outDuration.toFixed(2)}s</strong></div>
                    <div className="tk-result-tile"><span>{uiText(locale, '文件大小', 'File size')}</span><strong>{formatBytes(outBlob.size)}</strong></div>
                    <div className="tk-result-tile tk-result-tile--wide"><span>{uiText(locale, '文件', 'File')}</span><strong style={{ fontSize: 14 }}>{outName}</strong></div>
                  </div>
                </>
              ) : (
                <WsEmpty icon="play" title={recording ? `${uiText(locale, '正在录音', 'Recording')} ${fmtTime(elapsed)}` : c.emptyResultTitle} body={recording ? uiText(locale, '停止后会在这里出现回放与下载。', 'Stop recording to preview and download here.') : uiText(locale, '录下的声音会在这里播放和下载。', 'Your recording appears here for playback and download.')} />
              )}
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '录音设置', 'Recording settings')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '输出格式', 'Output format')}</span>
              <select className="ws-select" value={format} disabled={recording} onChange={(e) => setFormat(e.target.value as Format)}>
                <option value="webm">WebM{supported.webm ? ' ✓' : ' ✕'}</option>
                <option value="mp4">M4A{supported.mp4 ? ' ✓' : ' ✕'}</option>
                <option value="wav">WAV</option>
              </select>
            </label>
          </div>
          <p className="ws-aside-hint">{uiText(locale, '录音使用 getUserMedia + MediaRecorder，全部在本地处理；选择 WAV 时会在停止后实时转码。', 'Uses getUserMedia + MediaRecorder locally; choosing WAV transcodes after you stop.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={converting} onClick={() => void (recording ? stop() : start())}>
            <Icon name={recording ? 'close' : 'play'} size={14} />{recording ? uiText(locale, '停止录音', 'Stop recording') : uiText(locale, '开始录音', 'Start recording')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!outBlob || recording || converting} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
