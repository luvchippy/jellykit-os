'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const VIDEO_STYLE = { width: '100%', maxHeight: '50vh', display: 'block', borderRadius: 10, background: '#000' } as const;

const even = (value: number) => Math.max(2, Math.round(value / 2) * 2);

const seekTo = (video: HTMLVideoElement, time: number) => new Promise<void>((resolve) => {
  const target = Math.max(0, Math.min(time, Math.max(0, (video.duration || 0) - 0.03)));
  if (Math.abs(video.currentTime - target) < 0.005 && video.readyState >= 2) { resolve(); return; }
  let settled = false;
  const done = () => { if (settled) return; settled = true; video.removeEventListener('seeked', done); window.clearTimeout(timer); resolve(); };
  const timer = window.setTimeout(done, 1500);
  video.addEventListener('seeked', done);
  video.currentTime = target;
});

const pickMime = (preferred: string[]): string => {
  if (typeof MediaRecorder === 'undefined') return '';
  for (const mime of preferred) if (MediaRecorder.isTypeSupported(mime)) return mime;
  return '';
};

interface VideoMeta { duration: number; width: number; height: number; }

function useVideoMeta(file: File | undefined): VideoMeta | null {
  const [meta, setMeta] = useState<VideoMeta | null>(null);
  useEffect(() => {
    if (!file) { setMeta(null); return; }
    let alive = true;
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.src = url;
    const done = () => {
      if (!alive) return;
      setMeta({ duration: Number.isFinite(video.duration) ? video.duration : 0, width: video.videoWidth, height: video.videoHeight });
      URL.revokeObjectURL(url);
    };
    video.onloadedmetadata = done;
    video.onerror = () => { if (alive) setMeta({ duration: 0, width: 0, height: 0 }); URL.revokeObjectURL(url); };
    return () => { alive = false; URL.revokeObjectURL(url); };
  }, [file]);
  return meta;
}

interface ProcessOptions {
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, video: HTMLVideoElement, cw: number, ch: number) => void;
  mime: string;
  bitrate?: number;
  fps?: number;
  start?: number;
  end?: number;
  rate?: number;
  onProgress?: (ratio: number) => void;
}

async function processVideo(file: File, opts: ProcessOptions): Promise<Blob> {
  if (typeof MediaRecorder === 'undefined') throw new Error('MediaRecorder is not supported in this browser');
  if (!opts.mime) throw new Error('No supported recording format');
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.src = url;
  video.preload = 'auto';
  video.playsInline = true;
  video.style.cssText = 'position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
  document.body.appendChild(video);
  let audioCtx: AudioContext | null = null;
  let stream: MediaStream | null = null;
  let audioTracks: MediaStreamTrack[] = [];
  let raf = 0;
  let watchdog = 0;
  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('Cannot read this video'));
    });
    if (video.readyState < 2) {
      await new Promise<void>((resolve) => {
        const done = () => { video.removeEventListener('loadeddata', done); resolve(); };
        video.addEventListener('loadeddata', done);
      });
    }
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(2, Math.round(opts.width));
    canvas.height = Math.max(2, Math.round(opts.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available');
    audioCtx = new AudioContext();
    try {
      const source = audioCtx.createMediaElementSource(video);
      const dest = audioCtx.createMediaStreamDestination();
      source.connect(dest);
      audioTracks = dest.stream.getAudioTracks();
    } catch {
      audioTracks = [];
    }
    void audioCtx.resume().catch(() => {});
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    const start = Math.max(0, opts.start ?? 0);
    const end = Math.min(duration || Infinity, opts.end ?? (duration || Infinity));
    if (start > 0.001) await seekTo(video, start);
    stream = canvas.captureStream(opts.fps ?? 30);
    audioTracks.forEach((track) => stream!.addTrack(track));
    const chunks: BlobPart[] = [];
    const recorder = new MediaRecorder(stream, {
      mimeType: opts.mime,
      videoBitsPerSecond: opts.bitrate ?? 2_500_000,
      audioBitsPerSecond: 128_000,
    });
    recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
    const stopped = new Promise<void>((resolve) => { recorder.onstop = () => resolve(); });
    const stopRecorder = () => { if (recorder.state !== 'inactive') recorder.stop(); };
    video.onended = stopRecorder;
    ctx.save();
    opts.draw(ctx, video, canvas.width, canvas.height);
    ctx.restore();
    if (opts.rate && opts.rate > 0) video.playbackRate = opts.rate;
    recorder.start(250);
    await video.play();
    const loop = () => {
      if (video.readyState >= 2) {
        ctx.save();
        opts.draw(ctx, video, canvas.width, canvas.height);
        ctx.restore();
      }
      const span = Math.max(0.001, end - start);
      opts.onProgress?.(Math.max(0, Math.min(1, (video.currentTime - start) / span)));
      if (!video.ended && video.currentTime < end - 0.01) raf = requestAnimationFrame(loop);
      else stopRecorder();
    };
    raf = requestAnimationFrame(loop);
    watchdog = window.setInterval(() => {
      if (video.ended || (Number.isFinite(end) && video.currentTime >= end - 0.01)) {
        window.clearInterval(watchdog);
        stopRecorder();
      }
    }, 100);
    await stopped;
    return new Blob(chunks, { type: recorder.mimeType || opts.mime });
  } finally {
    window.clearInterval(watchdog);
    cancelAnimationFrame(raf);
    if (stream) stream.getTracks().forEach((track) => track.stop());
    audioTracks.forEach((track) => track.stop());
    if (audioCtx) void audioCtx.close().catch(() => {});
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.remove();
    URL.revokeObjectURL(url);
  }
}

/** Trim Video: mark a start and end on the timeline and re-encode just that section. */
export default function VideoTrimPage({ locale }: PageProps) {
  const tool = useTool('video-trim', { auto: false });
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [outUrl, setOutUrl] = useState('');
  const [outLen, setOutLen] = useState<number | null>(null);
  const file = tool.files[0];
  const meta = useVideoMeta(file);
  const duration = meta && meta.duration ? meta.duration : 0;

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
    setOutBlob(null);
    setOutLen(null);
    setError('');
    setProgress(0);
    if (meta && meta.duration) {
      setStart(0);
      setEnd(Number(meta.duration.toFixed(2)));
    }
  }, [meta]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('video-trim')!, locale);
  const hasFile = Boolean(file);
  const span = Math.max(0, end - start);
  const leftPct = duration ? Math.max(0, Math.min(100, (start / duration) * 100)) : 0;
  const widthPct = duration ? Math.max(0, Math.min(100 - leftPct, (span / duration) * 100)) : 0;
  const outName = file ? file.name.replace(/\.[^.]+$/, '') + '-trim-' + start.toFixed(1) + '-' + end.toFixed(1) + '.' + (outBlob?.type.includes('mp4') ? 'mp4' : 'webm') : 'trimmed.webm';

  const changeStart = (value: number) => {
    const next = Math.max(0, Math.min(value, Math.max(0, (duration || value) - 0.05)));
    setStart(Math.min(next, Math.max(0, end - 0.05)));
  };
  const changeEnd = (value: number) => {
    const next = Math.min(duration || value || 0, Math.max(0, value));
    setEnd(Math.max(next, start + 0.05));
  };

  const run = async () => {
    if (!file || !meta || !meta.width || busy) return;
    if (end - start < 0.05) { setError(uiText(locale, '片段至少要 0.05 秒。', 'The clip must be at least 0.05 seconds long.')); return; }
    setBusy(true);
    setProgress(0);
    setError('');
    setOutBlob(null);
    try {
      const mime = pickMime(['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']);
      if (!mime) throw new Error(uiText(locale, '当前浏览器不支持视频录制。', 'Video recording is not supported in this browser.'));
      const from = start;
      const to = end;
      const blob = await processVideo(file, {
        width: even(meta.width),
        height: even(meta.height),
        mime,
        bitrate: 2_800_000,
        fps: 30,
        start: from,
        end: to,
        onProgress: (p) => setProgress(Math.round(p * 100)),
        draw: (ctx, video, cw, ch) => { ctx.drawImage(video, 0, 0, cw, ch); },
      });
      setOutBlob(blob);
      setOutLen(to - from);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const download = () => { if (outBlob) downloadBlob(outBlob, outName); };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act" type="button" disabled={!hasFile || !meta?.width || busy} onClick={() => void run()}>
          <Icon name="zap" size={14} />{busy ? c.running : c.apply}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!outBlob || busy} onClick={download}>
          <Icon name="download" size={14} />{c.download}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : busy ? undefined : outBlob ? 'ok' : undefined}>
        {error ? error : busy ? `${uiText(locale, '正在裁剪片段', 'Trimming the clip')}… ${progress}%` : outBlob ? `${outName} · ${outLen?.toFixed(2)}s · ${formatBytes(outBlob.size)}` : hasFile ? (duration ? `${start.toFixed(2)}s → ${end.toFixed(2)}s (${span.toFixed(2)}s)` : c.running) : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={hasFile ? uiText(locale, '原始视频与时间线', 'Original video & timeline') : title}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.clear(); setOutBlob(null); setOutLen(null); setError(''); setProgress(0); }}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone accept={tool.spec.accept ?? 'video/*'} label={c.dropLabel} hint={c.dropHint} onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }} />
              {file && srcUrl ? (
                <>
                  <div className="tk-preview"><video controls playsInline src={srcUrl} style={VIDEO_STYLE} /></div>
                  {duration > 0 ? (
                    <>
                      <div style={{ position: 'relative', height: 30, borderRadius: 8, background: 'var(--surface-2)', overflow: 'hidden', border: '1px solid var(--edge)' }}>
                        <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${leftPct}%`, width: `${widthPct}%`, background: 'color-mix(in srgb, var(--accent) 28%, transparent)', borderLeft: '2px solid var(--accent)', borderRight: '2px solid var(--accent)' }} />
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        <label className="ws-field">
                          <span className="ws-field-label">{specText(locale, 'Start (s)')}<b>{start.toFixed(2)}</b></span>
                          <input className="ws-range" type="range" min={0} max={Math.max(0.01, duration)} step={0.05} value={start} onChange={(e) => changeStart(Number(e.target.value))} />
                        </label>
                        <label className="ws-field">
                          <span className="ws-field-label">{specText(locale, 'End (s)')}<b>{end.toFixed(2)}</b></span>
                          <input className="ws-range" type="range" min={0} max={Math.max(0.05, duration)} step={0.05} value={end} onChange={(e) => changeEnd(Number(e.target.value))} />
                        </label>
                      </div>
                    </>
                  ) : null}
                </>
              ) : null}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel title={uiText(locale, '剪出的片段', 'Trimmed clip')} meta={outBlob ? formatBytes(outBlob.size) : busy ? `${progress}%` : undefined}>
              <div className="ws-drop-body">
                {outBlob && outUrl ? (
                  <>
                    <div className="tk-preview"><video controls playsInline src={outUrl} style={VIDEO_STYLE} /></div>
                    <div className="tk-result-grid">
                      <div className="tk-result-tile"><span>{uiText(locale, '片段时长', 'Clip length')}</span><strong>{(outLen ?? span).toFixed(2)}s</strong></div>
                      <div className="tk-result-tile"><span>{uiText(locale, '起点', 'Start')}</span><strong>{start.toFixed(2)}s</strong></div>
                      <div className="tk-result-tile"><span>{uiText(locale, '终点', 'End')}</span><strong>{end.toFixed(2)}s</strong></div>
                      <div className="tk-result-tile"><span>{uiText(locale, '输出大小', 'Output size')}</span><strong>{formatBytes(outBlob.size)}</strong></div>
                    </div>
                  </>
                ) : busy ? (
                  <div className="tk-empty-hint">
                    <div style={{ height: 8, borderRadius: 999, background: 'var(--surface-2)', overflow: 'hidden', marginBottom: 10 }}>
                      <div style={{ width: `${progress}%`, height: '100%', background: 'var(--accent)', transition: 'width .2s' }} />
                    </div>
                    {uiText(locale, '正在实时重编码所选片段', 'Re-encoding the selected section')}… {progress}%
                  </div>
                ) : (
                  <WsEmpty icon="play" title={c.emptyResultTitle} body={uiText(locale, '在左侧拖动起止时间，点击“应用”剪出并保存（实时重新编码）。', 'Drag the start and end handles on the left, then press Apply to cut and save (re-encoded in real time).')} />
                )}
              </div>
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '剪辑范围', 'Trim range')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Start (s)')}</span>
              <input className="ws-input" type="number" min={0} max={duration || undefined} step={0.05} value={start} onChange={(e) => changeStart(Number(e.target.value) || 0)} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'End (s)')}</span>
              <input className="ws-input" type="number" min={0} max={duration || undefined} step={0.05} value={end} onChange={(e) => changeEnd(Number(e.target.value) || 0)} />
            </label>
          </div>
          <p className="ws-aside-hint">{duration ? `${uiText(locale, '视频总长', 'Total length')}: ${duration.toFixed(2)}s · ` : ''}{uiText(locale, '剪辑会实时重编码，耗时分片段长度。', 'Trimming re-encodes in real time and takes about as long as the clip.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!hasFile || !meta?.width || busy} onClick={() => void run()}>
            <Icon name="zap" size={14} />{busy ? c.running : c.apply}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!outBlob || busy} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
