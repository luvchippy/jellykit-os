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

type Format = 'webm' | 'mp4';
const MIME_PREFS: Record<Format, string[]> = {
  webm: ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'],
  mp4: ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4'],
};

/** Video Converter: re-encode a clip to WebM or MP4 using whichever codecs this browser supports. */
export default function VideoConverterPage({ locale }: PageProps) {
  const tool = useTool('video-converter', { auto: false });
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [format, setFormat] = useState<Format>('webm');
  const [supported, setSupported] = useState<{ webm: boolean; mp4: boolean }>({ webm: true, mp4: false });
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [outUrl, setOutUrl] = useState('');
  const file = tool.files[0];
  const meta = useVideoMeta(file);

  useEffect(() => {
    if (typeof MediaRecorder === 'undefined') { setSupported({ webm: false, mp4: false }); return; }
    setSupported({
      webm: MIME_PREFS.webm.some((mime) => MediaRecorder.isTypeSupported(mime)),
      mp4: MIME_PREFS.mp4.some((mime) => MediaRecorder.isTypeSupported(mime)),
    });
  }, []);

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
    setError('');
    setProgress(0);
  }, [file, format]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('video-converter')!, locale);
  const hasFile = Boolean(file);
  const formatOk = supported[format];
  const ext = outBlob?.type.includes('mp4') ? 'mp4' : 'webm';
  const outName = file ? file.name.replace(/\.[^.]+$/, '') + '.' + ext : 'converted.' + ext;

  const start = async () => {
    if (!file || !meta || !meta.width || busy) return;
    const mime = pickMime(MIME_PREFS[format]);
    if (!mime) {
      setError(uiText(locale, '当前浏览器不支持所选输出格式，请换一种格式。', 'This browser does not support the selected output format — try the other one.'));
      return;
    }
    setBusy(true);
    setProgress(0);
    setError('');
    setOutBlob(null);
    try {
      const blob = await processVideo(file, {
        width: even(meta.width),
        height: even(meta.height),
        mime,
        bitrate: 3_000_000,
        fps: 30,
        onProgress: (ratio) => setProgress(Math.round(ratio * 100)),
        draw: (ctx, video, cw, ch) => { ctx.drawImage(video, 0, 0, cw, ch); },
      });
      setOutBlob(blob);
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
        <button className="ws-act" type="button" disabled={!hasFile || !meta?.width || busy || !formatOk} onClick={() => void start()}>
          <Icon name="zap" size={14} />{busy ? c.running : c.apply}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!outBlob || busy} onClick={download}>
          <Icon name="download" size={14} />{c.download}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : busy ? undefined : outBlob ? 'ok' : undefined}>
        {error ? error : busy ? `${uiText(locale, '正在转换', 'Converting')}… ${progress}%` : outBlob ? `${outName} · ${formatBytes(outBlob.size)}` : hasFile ? (formatOk ? uiText(locale, '点击“应用”开始转换。', 'Press Apply to start converting.') : uiText(locale, '当前浏览器不支持该输出格式。', 'This output format is not supported in this browser.')) : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={hasFile ? uiText(locale, '原始视频', 'Original video') : title}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.clear(); setOutBlob(null); setError(''); setProgress(0); }}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone accept={tool.spec.accept ?? 'video/*'} label={c.dropLabel} hint={c.dropHint} onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }} />
              {file && srcUrl ? (
                <>
                  <div className="tk-preview"><video controls playsInline src={srcUrl} style={VIDEO_STYLE} /></div>
                  {meta && meta.width ? <div className="tk-file-card"><Icon name="play" size={16} /><span>{file.name}</span><small>{meta.width}×{meta.height}</small></div> : null}
                </>
              ) : null}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel title={uiText(locale, '转换结果', 'Converted video')} meta={outBlob ? formatBytes(outBlob.size) : busy ? `${progress}%` : undefined}>
              <div className="ws-drop-body">
                {outBlob && outUrl ? (
                  <>
                    <div className="tk-preview"><video controls playsInline src={outUrl} style={VIDEO_STYLE} /></div>
                    <div className="tk-result-grid">
                      <div className="tk-result-tile"><span>{specText(locale, 'Format')}</span><strong>{ext.toUpperCase()}</strong></div>
                      <div className="tk-result-tile"><span>{uiText(locale, '原始大小', 'Original size')}</span><strong>{formatBytes(file!.size)}</strong></div>
                      <div className="tk-result-tile"><span>{uiText(locale, '输出大小', 'Output size')}</span><strong>{formatBytes(outBlob.size)}</strong></div>
                      <div className="tk-result-tile"><span>{uiText(locale, '尺寸', 'Dimensions')}</span><strong>{meta ? `${even(meta.width)}×${even(meta.height)}` : '—'}</strong></div>
                    </div>
                  </>
                ) : busy ? (
                  <div className="tk-empty-hint">
                    <div style={{ height: 8, borderRadius: 999, background: 'var(--surface-2)', overflow: 'hidden', marginBottom: 10 }}>
                      <div style={{ width: `${progress}%`, height: '100%', background: 'var(--accent)', transition: 'width .2s' }} />
                    </div>
                    {uiText(locale, '正在用 canvas 重编码', 'Re-encoding with canvas')}… {progress}%
                  </div>
                ) : (
                  <WsEmpty icon="play" title={c.emptyResultTitle} body={uiText(locale, '选择输出格式后点击“应用”，按原分辨率重新编码。', 'Pick an output format and press Apply to re-encode at the original resolution.')} />
                )}
              </div>
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Format')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '输出格式', 'Output format')}</span>
              <select className="ws-select" value={format} onChange={(e) => setFormat(e.target.value as Format)}>
                <option value="webm">WebM{supported.webm ? '' : ' ✕'}</option>
                <option value="mp4">MP4{supported.mp4 ? '' : ' ✕'}</option>
              </select>
              <small>{supported.webm ? 'WebM ✓' : 'WebM ✕'} · {supported.mp4 ? 'MP4 ✓' : 'MP4 ✕'}</small>
            </label>
          </div>
          <p className="ws-aside-hint">{uiText(locale, '转换会在浏览器里用 canvas + MediaRecorder 实时重编码，时长与片段相同。', 'Conversion re-encodes in real time with canvas + MediaRecorder, so it takes about as long as the clip.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!hasFile || !meta?.width || busy || !formatOk} onClick={() => void start()}>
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
