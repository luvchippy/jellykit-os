'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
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

type RatioKey = '1:1' | '9:16' | '4:5' | '16:9';
const RATIOS: { key: RatioKey; w: number; h: number; zh: string; en: string }[] = [
  { key: '1:1', w: 1, h: 1, zh: '1:1 方形', en: '1:1 Square' },
  { key: '9:16', w: 9, h: 16, zh: '9:16 竖屏', en: '9:16 Portrait' },
  { key: '4:5', w: 4, h: 5, zh: '4:5 社交', en: '4:5 Feed' },
  { key: '16:9', w: 16, h: 9, zh: '16:9 横屏', en: '16:9 Landscape' },
];

function cropRect(vw: number, vh: number, rw: number, rh: number) {
  let sw = vw;
  let sh = (vw * rh) / rw;
  if (sh > vh) { sh = vh; sw = (vh * rw) / rh; }
  return { sx: (vw - sw) / 2, sy: (vh - sh) / 2, sw, sh };
}

/** Crop Video: pick a social aspect ratio and re-encode the centered crop to a new clip. */
export default function VideoCropPage({ locale }: PageProps) {
  const tool = useTool('video-crop', { auto: false });
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [ratioKey, setRatioKey] = useState<RatioKey>('1:1');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [outUrl, setOutUrl] = useState('');
  const [outDims, setOutDims] = useState<{ width: number; height: number } | null>(null);
  const file = tool.files[0];
  const meta = useVideoMeta(file);
  const ratio = RATIOS.find((r) => r.key === ratioKey) ?? RATIOS[0];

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
    setOutDims(null);
    setError('');
    setProgress(0);
  }, [file, ratioKey]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('video-crop')!, locale);
  const hasFile = Boolean(file);
  const rect = meta && meta.width ? cropRect(meta.width, meta.height, ratio.w, ratio.h) : null;
  const outName = file ? file.name.replace(/\.[^.]+$/, '') + '-crop-' + ratioKey.replace(':', 'x') + '.' + (outBlob?.type.includes('mp4') ? 'mp4' : 'webm') : 'cropped.webm';

  const start = async () => {
    if (!file || !meta || !meta.width || !rect || busy) return;
    const width = even(rect.sw);
    const height = even(rect.sh);
    setBusy(true);
    setProgress(0);
    setError('');
    setOutBlob(null);
    try {
      const mime = pickMime(['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']);
      if (!mime) throw new Error(uiText(locale, '当前浏览器不支持视频录制。', 'Video recording is not supported in this browser.'));
      const crop = rect;
      const blob = await processVideo(file, {
        width,
        height,
        mime,
        bitrate: 2_800_000,
        fps: 30,
        onProgress: (p) => setProgress(Math.round(p * 100)),
        draw: (ctx, video, cw, ch) => { ctx.drawImage(video, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, cw, ch); },
      });
      setOutBlob(blob);
      setOutDims({ width, height });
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
        <button className="ws-act" type="button" disabled={!hasFile || !rect || busy} onClick={() => void start()}>
          <Icon name="zap" size={14} />{busy ? c.running : c.apply}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!outBlob || busy} onClick={download}>
          <Icon name="download" size={14} />{c.download}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : busy ? undefined : outBlob ? 'ok' : undefined}>
        {error ? error : busy ? `${uiText(locale, '正在裁剪', 'Cropping')}… ${progress}%` : outBlob ? `${outName} · ${formatBytes(outBlob.size)}` : hasFile ? (rect ? `${uiText(locale, '裁剪区域', 'Crop area')}: ${Math.round(rect.sw)}×${Math.round(rect.sh)}` : c.running) : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={hasFile ? uiText(locale, '原始视频', 'Original video') : title}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.clear(); setOutBlob(null); setOutDims(null); setError(''); setProgress(0); }}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone accept={tool.spec.accept ?? 'video/*'} label={c.dropLabel} hint={c.dropHint} onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }} />
              {file && srcUrl ? (
                <>
                  <div className="tk-preview"><video controls playsInline src={srcUrl} style={VIDEO_STYLE} /></div>
                  {meta && meta.width ? <div className="tk-file-card"><Icon name="play" size={16} /><span>{file.name}</span><small>{meta.width}×{meta.height} → {Math.round(rect?.sw ?? 0)}×{Math.round(rect?.sh ?? 0)}</small></div> : null}
                </>
              ) : null}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel title={uiText(locale, '裁剪结果', 'Cropped video')} meta={outBlob ? formatBytes(outBlob.size) : busy ? `${progress}%` : undefined}>
              <div className="ws-drop-body">
                {outBlob && outUrl && outDims ? (
                  <>
                    <div className="tk-preview"><video controls playsInline src={outUrl} style={VIDEO_STYLE} /></div>
                    <div className="tk-result-grid">
                      <div className="tk-result-tile"><span>{uiText(locale, '比例', 'Ratio')}</span><strong>{ratioKey}</strong></div>
                      <div className="tk-result-tile"><span>{uiText(locale, '输出尺寸', 'Output size')}</span><strong>{outDims.width}×{outDims.height}</strong></div>
                      <div className="tk-result-tile"><span>{uiText(locale, '原始大小', 'Original size')}</span><strong>{formatBytes(file!.size)}</strong></div>
                      <div className="tk-result-tile"><span>{uiText(locale, '输出大小', 'Output size')}</span><strong>{formatBytes(outBlob.size)}</strong></div>
                    </div>
                  </>
                ) : busy ? (
                  <div className="tk-empty-hint">
                    <div style={{ height: 8, borderRadius: 999, background: 'var(--surface-2)', overflow: 'hidden', marginBottom: 10 }}>
                      <div style={{ width: `${progress}%`, height: '100%', background: 'var(--accent)', transition: 'width .2s' }} />
                    </div>
                    {uiText(locale, '正在重编码裁剪后的画面', 'Re-encoding the cropped frame')}… {progress}%
                  </div>
                ) : (
                  <WsEmpty icon="play" title={c.emptyResultTitle} body={uiText(locale, '选择比例后点击“应用”，按居中裁剪并实时重编码。', 'Pick a ratio and press Apply to center-crop and re-encode.')} />
                )}
              </div>
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '裁剪比例', 'Aspect ratio')}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
            {RATIOS.map((r) => (
              <button key={r.key} className={'btn' + (r.key === ratioKey ? ' btn-primary' : '')} type="button" onClick={() => setRatioKey(r.key)}>
                {uiText(locale, r.zh, r.en)}
              </button>
            ))}
          </div>
          <p className="ws-aside-hint">{uiText(locale, '裁剪以画面中心为基准，输出保持所选比例。', 'The crop is centered and keeps the chosen aspect ratio.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!hasFile || !rect || busy} onClick={() => void start()}>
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
