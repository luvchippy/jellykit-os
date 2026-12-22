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
import { WsAside, WsEmpty, WsPanel, WsSection, WsSwitch } from '@/components/Workspace';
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

const GIF_PALETTE: number[] = (() => {
  const palette: number[] = [];
  for (let r = 0; r < 6; r++) for (let g = 0; g < 6; g++) for (let b = 0; b < 6; b++) palette.push(r * 51, g * 51, b * 51);
  return palette;
})();

function lzwEncode(pixels: Uint8Array, minCodeSize: number): number[] {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  let dict = new Map<number, number>();
  const bytes: number[] = [];
  let bitBuf = 0;
  let bitCount = 0;
  const emit = (code: number) => {
    bitBuf |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) { bytes.push(bitBuf & 0xff); bitBuf >>>= 8; bitCount -= 8; }
  };
  const reset = () => { dict = new Map<number, number>(); codeSize = minCodeSize + 1; nextCode = eoiCode + 1; };
  emit(clearCode);
  if (pixels.length > 0) {
    let prefix = pixels[0];
    for (let i = 1; i < pixels.length; i++) {
      const k = pixels[i];
      const key = prefix * 256 + k;
      const hit = dict.get(key);
      if (hit !== undefined) { prefix = hit; continue; }
      emit(prefix);
      if (nextCode === 4096) {
        emit(clearCode);
        reset();
      } else {
        if (nextCode >= (1 << codeSize) && codeSize < 12) codeSize++;
        dict.set(key, nextCode++);
      }
      prefix = k;
    }
    emit(prefix);
  }
  emit(eoiCode);
  if (bitCount > 0) bytes.push(bitBuf & 0xff);
  const blocks: number[] = [];
  for (let i = 0; i < bytes.length; i += 255) {
    const chunk = bytes.slice(i, i + 255);
    blocks.push(chunk.length, ...chunk);
  }
  blocks.push(0);
  return blocks;
}

function buildGif(width: number, height: number, frames: Uint8Array[], delayCs: number, loop: boolean): Uint8Array {
  const out: number[] = [];
  const pushStr = (s: string) => { for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i)); };
  const u16 = (v: number) => { out.push(v & 0xff, (v >> 8) & 0xff); };
  pushStr('GIF89a');
  u16(width); u16(height);
  out.push(0xf7, 0, 0);
  for (const c of GIF_PALETTE) out.push(c);
  for (let i = GIF_PALETTE.length; i < 768; i++) out.push(0);
  if (loop) {
    out.push(0x21, 0xff, 0x0b);
    pushStr('NETSCAPE2.0');
    out.push(0x03, 0x01);
    u16(0);
    out.push(0);
  }
  for (const frame of frames) {
    out.push(0x21, 0xf9, 0x04, 0x04);
    u16(Math.max(2, delayCs));
    out.push(0, 0);
    out.push(0x2c);
    u16(0); u16(0); u16(width); u16(height);
    out.push(0);
    out.push(8);
    const data = lzwEncode(frame, 8);
    for (const byte of data) out.push(byte);
  }
  out.push(0x3b);
  return new Uint8Array(out);
}

interface GifOptions { start: number; duration: number; fps: number; width: number; loop: boolean; }
interface GifResult { blob: Blob; frames: number; width: number; height: number; duration: number; }

async function buildGifFromVideo(file: File, opts: GifOptions, onProgress?: (ratio: number) => void): Promise<GifResult> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.src = url;
  video.preload = 'auto';
  video.muted = true;
  video.playsInline = true;
  video.style.cssText = 'position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
  document.body.appendChild(video);
  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('VIDEO_UNREADABLE'));
    });
    if (video.readyState < 2) {
      await new Promise<void>((resolve) => {
        const done = () => { video.removeEventListener('loadeddata', done); resolve(); };
        video.addEventListener('loadeddata', done);
      });
    }
    const srcDuration = Number.isFinite(video.duration) ? video.duration : 0;
    if (!video.videoWidth || !video.videoHeight || !srcDuration) throw new Error('VIDEO_UNREADABLE');
    const start = Math.max(0, Math.min(opts.start, Math.max(0, srcDuration - 0.05)));
    const length = Math.max(0.1, Math.min(opts.duration, srcDuration - start));
    const fps = Math.max(1, Math.min(30, opts.fps));
    const total = Math.max(1, Math.min(120, Math.round(length * fps)));
    const width = Math.max(16, Math.min(800, even(opts.width)));
    const height = Math.max(2, even(width * (video.videoHeight / video.videoWidth)));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('CANVAS_UNAVAILABLE');
    const frames: Uint8Array[] = [];
    for (let i = 0; i < total; i++) {
      const time = Math.min(srcDuration - 0.02, start + i / fps);
      await seekTo(video, time);
      ctx.drawImage(video, 0, 0, width, height);
      const rgba = ctx.getImageData(0, 0, width, height).data;
      const indices = new Uint8Array(width * height);
      for (let p = 0, q = 0; p < rgba.length; p += 4, q++) {
        indices[q] = Math.round(rgba[p] / 51) * 36 + Math.round(rgba[p + 1] / 51) * 6 + Math.round(rgba[p + 2] / 51);
      }
      frames.push(indices);
      onProgress?.((i + 1) / total);
    }
    const bytes = buildGif(width, height, frames, Math.max(2, Math.round(100 / fps)), opts.loop);
    return { blob: new Blob([bytes.buffer as ArrayBuffer], { type: 'image/gif' }), frames: total, width, height, duration: length };
  } finally {
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.remove();
    URL.revokeObjectURL(url);
  }
}

/** Video to GIF: capture frames on a canvas and encode a real looping GIF89a in the browser. */
export default function VideoToGifPage({ locale }: PageProps) {
  const tool = useTool('video-to-gif', { auto: false });
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [start, setStart] = useState(0);
  const [length, setLength] = useState(3);
  const [fps, setFps] = useState(10);
  const [width, setWidth] = useState(320);
  const [loop, setLoop] = useState(true);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [gifBlob, setGifBlob] = useState<Blob | null>(null);
  const [gifUrl, setGifUrl] = useState('');
  const [info, setInfo] = useState<{ frames: number; width: number; height: number; duration: number } | null>(null);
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
    if (!gifBlob) { setGifUrl(''); return; }
    const url = URL.createObjectURL(gifBlob);
    setGifUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [gifBlob]);

  useEffect(() => {
    setGifBlob(null);
    setInfo(null);
    setError('');
    setProgress(0);
    if (meta && meta.duration) {
      setStart(0);
      setLength(Number(Math.min(3, Math.max(0.2, meta.duration)).toFixed(2)));
    }
    if (meta && meta.width) setWidth(Math.min(320, Math.max(64, even(meta.width))));
  }, [meta]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('video-to-gif')!, locale);
  const hasFile = Boolean(file);
  const safeStart = Math.max(0, Math.min(start, Math.max(0, duration - 0.1)));
  const maxLen = duration ? Math.max(0.1, duration - safeStart) : 10;
  const safeLen = Math.max(0.1, Math.min(length, maxLen));
  const leftPct = duration ? Math.min(100, (safeStart / duration) * 100) : 0;
  const widthPct = duration ? Math.max(0, Math.min(100 - leftPct, (safeLen / duration) * 100)) : 0;
  const estFrames = Math.max(1, Math.min(120, Math.round(safeLen * Math.max(1, Math.min(30, fps)))));
  const outName = file ? file.name.replace(/\.[^.]+$/, '') + '.gif' : 'animation.gif';

  const run = async () => {
    if (!file || !meta || !meta.width || busy) return;
    if (safeStart >= duration - 0.05) { setError(uiText(locale, '起点超出了视频时长。', 'The start time is past the end of the video.')); return; }
    setBusy(true);
    setProgress(0);
    setError('');
    setGifBlob(null);
    setInfo(null);
    try {
      const result = await buildGifFromVideo(file, { start: safeStart, duration: safeLen, fps, width, loop }, (ratio) => setProgress(Math.round(ratio * 100)));
      setGifBlob(result.blob);
      setInfo({ frames: result.frames, width: result.width, height: result.height, duration: result.duration });
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      setError(message === 'VIDEO_UNREADABLE' ? uiText(locale, '无法读取这个视频文件。', 'This video file cannot be read.') : message === 'CANVAS_UNAVAILABLE' ? uiText(locale, '当前浏览器无法创建画布。', 'Canvas is not available in this browser.') : message);
    } finally {
      setBusy(false);
    }
  };

  const download = () => { if (gifBlob) downloadBlob(gifBlob, outName); };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act" type="button" disabled={!hasFile || !meta?.width || busy} onClick={() => void run()}>
          <Icon name="sparkles" size={14} />{busy ? c.running : uiText(locale, '生成 GIF', 'Make GIF')}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!gifBlob || busy} onClick={download}>
          <Icon name="download" size={14} />{c.download}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : busy ? undefined : gifBlob ? 'ok' : undefined}>
        {error ? error : busy ? `${uiText(locale, '正在抓取帧并编码 GIF', 'Capturing frames and encoding the GIF')}… ${progress}%` : gifBlob && info ? `${outName} · ${info.frames} ${uiText(locale, '帧', 'frames')} · ${formatBytes(gifBlob.size)}` : hasFile ? `${estFrames} ${uiText(locale, '帧', 'frames')} · ${safeLen.toFixed(2)}s` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={hasFile ? uiText(locale, '原始视频与片段', 'Original video & section') : title}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.clear(); setGifBlob(null); setInfo(null); setError(''); setProgress(0); }}>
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
                      <div style={{ position: 'relative', height: 26, borderRadius: 8, background: 'var(--surface-2)', overflow: 'hidden', border: '1px solid var(--edge)' }}>
                        <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${leftPct}%`, width: `${widthPct}%`, background: 'color-mix(in srgb, var(--accent) 28%, transparent)', borderLeft: '2px solid var(--accent)', borderRight: '2px solid var(--accent)' }} />
                      </div>
                      <div className="tk-file-card"><Icon name="clock" size={16} /><span>{file.name}</span><small>{safeStart.toFixed(2)}s → {(safeStart + safeLen).toFixed(2)}s / {duration.toFixed(2)}s</small></div>
                    </>
                  ) : null}
                </>
              ) : null}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel title={uiText(locale, 'GIF 预览', 'GIF preview')} meta={gifBlob ? formatBytes(gifBlob.size) : busy ? `${progress}%` : undefined}>
              <div className="ws-drop-body">
                {gifBlob && gifUrl && info ? (
                  <>
                    <div className="tk-preview" style={{ minHeight: 0 }}>
                      <img src={gifUrl} alt={outName} style={{ maxWidth: '100%', maxHeight: '44vh', borderRadius: 10, display: 'block' }} />
                    </div>
                    <div className="tk-result-grid">
                      <div className="tk-result-tile"><span>{uiText(locale, '帧数', 'Frames')}</span><strong>{info.frames}</strong></div>
                      <div className="tk-result-tile"><span>{uiText(locale, '尺寸', 'Dimensions')}</span><strong>{info.width}×{info.height}</strong></div>
                      <div className="tk-result-tile"><span>{uiText(locale, '片段时长', 'Clip length')}</span><strong>{info.duration.toFixed(2)}s</strong></div>
                      <div className="tk-result-tile"><span>{uiText(locale, '文件大小', 'File size')}</span><strong>{formatBytes(gifBlob.size)}</strong></div>
                    </div>
                  </>
                ) : busy ? (
                  <div className="tk-empty-hint">
                    <div style={{ height: 8, borderRadius: 999, background: 'var(--surface-2)', overflow: 'hidden', marginBottom: 10 }}>
                      <div style={{ width: `${progress}%`, height: '100%', background: 'var(--accent)', transition: 'width .2s' }} />
                    </div>
                    {uiText(locale, '正在逐帧抓取并量化颜色', 'Capturing frames and quantizing colours')}… {progress}%
                  </div>
                ) : (
                  <WsEmpty icon="image" title={c.emptyResultTitle} body={uiText(locale, '选择起点、时长、帧率和宽度后点击“生成 GIF”，浏览器会直接在本地编码 GIF89a。', 'Choose start, length, frame rate and width, then press Make GIF — the browser encodes a real GIF89a locally.')} />
                )}
              </div>
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, 'GIF 设置', 'GIF settings')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Start (s)')}</span>
              <input className="ws-input" type="number" min={0} max={Math.max(0, duration - 0.1) || undefined} step={0.05} value={start} onChange={(e) => setStart(Math.max(0, Math.min(Number(e.target.value) || 0, Math.max(0, duration - 0.1))))} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '片段时长 (秒)', 'Clip length (s)')}</span>
              <input className="ws-input" type="number" min={0.1} max={30} step={0.1} value={length} onChange={(e) => setLength(Math.max(0.1, Math.min(30, Number(e.target.value) || 0.1)))} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '帧率 (fps)', 'Frame rate (fps)')}</span>
              <input className="ws-input" type="number" min={1} max={30} step={1} value={fps} onChange={(e) => setFps(Math.max(1, Math.min(30, Math.round(Number(e.target.value) || 10))))} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Width')} (px)</span>
              <input className="ws-input" type="number" min={16} max={800} step={2} value={width} onChange={(e) => setWidth(Math.max(16, Math.min(800, even(Number(e.target.value) || 320))))} />
            </label>
            <WsSwitch checked={loop} onChange={setLoop} label={uiText(locale, '循环播放', 'Loop forever')} />
          </div>
          <p className="ws-aside-hint">{uiText(locale, '最多 120 帧；宽度越大、帧率越高，生成越慢、文件越大。', 'Up to 120 frames; larger width and higher fps mean slower encoding and a bigger file.')} · {estFrames} {uiText(locale, '帧', 'frames')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!hasFile || !meta?.width || busy} onClick={() => void run()}>
            <Icon name="sparkles" size={14} />{busy ? c.running : uiText(locale, '生成 GIF', 'Make GIF')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!gifBlob || busy} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
