'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Re-record the video stream without its audio track (video-only captureStream + MediaRecorder). */
async function makeSilentVideo(file: File, onProgress: (pct: number) => void): Promise<{ blob: Blob; name: string }> {
  const video = document.createElement('video');
  const url = URL.createObjectURL(file);
  video.src = url;
  video.preload = 'auto';
  video.playsInline = true;
  video.muted = true;
  video.style.position = 'fixed';
  video.style.left = '-9999px';
  video.style.top = '0';
  video.style.width = '2px';
  video.style.height = '2px';
  video.style.opacity = '0';
  document.body.appendChild(video);
  let stream: MediaStream | null = null;
  let silentStream: MediaStream | null = null;
  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('Cannot read this video'));
    });
    const capture = video as HTMLVideoElement & { captureStream?: () => MediaStream; mozCaptureStream?: () => MediaStream };
    stream = capture.captureStream ? capture.captureStream() : capture.mozCaptureStream ? capture.mozCaptureStream() : null;
    if (!stream) throw new Error('This browser cannot capture a video element stream');
    silentStream = new MediaStream(stream.getVideoTracks());
    if (!silentStream.getVideoTracks().length) throw new Error('No video track was found');
    const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) || '';
    if (!mime) throw new Error('Video recording is not supported in this browser');
    const rec = new MediaRecorder(silentStream, { mimeType: mime, videoBitsPerSecond: 2_500_000 });
    const chunks: BlobPart[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const stopped = new Promise<Blob>((resolve, reject) => {
      rec.onstop = () => resolve(new Blob(chunks, { type: mime.split(';')[0] }));
      rec.onerror = () => reject(new Error('Recording failed'));
    });
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    video.ontimeupdate = () => { if (duration > 0) onProgress(Math.min(100, (video.currentTime / duration) * 100)); };
    const ended = new Promise<void>((resolve, reject) => {
      video.onended = () => resolve();
      video.onerror = () => reject(new Error('Playback failed while removing audio'));
    });
    video.currentTime = 0;
    rec.start(250);
    await video.play();
    await ended;
    onProgress(100);
    rec.stop();
    const blob = await stopped;
    if (!blob.size) throw new Error('No video was recorded');
    return { blob, name: file.name.replace(/\.[^.]+$/, '') + (mime.includes('mp4') ? '.mp4' : '.webm') };
  } finally {
    try { video.pause(); } catch {}
    video.removeAttribute('src');
    try { video.load(); } catch {}
    video.remove();
    URL.revokeObjectURL(url);
    stream?.getTracks().forEach((t) => t.stop());
    silentStream?.getTracks().forEach((t) => t.stop());
  }
}

/** Remove Audio from Video: re-encodes the picture only, in real time, producing a silent WebM/MP4 copy. */
export default function MuteVideoPage({ locale }: PageProps) {
  const tool = useTool('mute-video', { auto: false });
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [out, setOut] = useState<{ blob: Blob; name: string } | null>(null);
  const [outUrl, setOutUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [err, setErr] = useState('');
  const file = tool.files[0];

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!out) { setOutUrl(''); return; }
    const url = URL.createObjectURL(out.blob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [out]);

  const start = async () => {
    if (!file || busy) return;
    setBusy(true);
    setErr('');
    setProgress(0);
    setOut(null);
    try {
      const result = await makeSilentVideo(file, (p) => setProgress(p));
      setOut(result);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('mute-video')!, locale);
  const hasFile = Boolean(file);

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act" type="button" disabled={!file || busy} onClick={() => void start()}>
          {busy ? `${c.running} ${Math.round(progress)}%` : c.apply}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!out} onClick={() => { if (out) downloadBlob(out.blob, out.name); }}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={err ? 'error' : out ? 'ok' : undefined}>
        {err ? err : busy ? `${uiText(locale, '正在实时移除音轨', 'Removing audio in real time')} · ${Math.round(progress)}%` : out ? `${out.name} · ${formatBytes(out.blob.size)} · ${uiText(locale, '无音轨', 'no audio track')}` : hasFile ? uiText(locale, '点击“应用”生成无声副本', 'Press Apply to create the silent copy') : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '原视频', 'Original video')}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.clear(); setOut(null); setErr(''); setProgress(0); }}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'video/*'}
                label={uiText(locale, '拖入视频，或点击选择', 'Drop a video file, or click to choose')}
                hint={uiText(locale, 'MP4 / WebM / MOV 等，输出为无声的 WebM 副本', 'MP4 / WebM / MOV and more; outputs a silent WebM copy')}
                onFiles={(picked) => { if (picked[0]) { tool.setFiles([picked[0]]); setOut(null); setErr(''); setProgress(0); } }}
              />
              {srcUrl && <video controls src={srcUrl} playsInline style={{ width: '100%', maxHeight: 240, borderRadius: 10, background: '#000' }} />}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel
              title={title}
              meta={out ? formatBytes(out.blob.size) : busy ? `${Math.round(progress)}%` : undefined}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(out.blob, out.name)}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outUrl && out ? (
                <div className="ws-drop-body">
                  <video controls muted playsInline src={outUrl} style={{ width: '100%', maxHeight: 240, borderRadius: 10, background: '#000' }} />
                  <div className="tk-file-card">
                    <Icon name="file-text" size={16} />
                    <span>{out.name}</span>
                    <small>{formatBytes(out.blob.size)}</small>
                  </div>
                  <p className="tk-note">{uiText(locale, '输出视频只包含画面轨道，没有声音；重编码按原视频时长实时进行，全程在浏览器本地完成。', 'The output video contains only the picture track and no sound. Re-encoding runs in real time for the video’s duration, entirely in your browser.')}</p>
                  <button className="btn btn-primary ws-btn-full" type="button" onClick={() => downloadBlob(out.blob, out.name)}>
                    <Icon name="download" size={14} />{uiText(locale, '下载无声视频', 'Download silent video')}
                  </button>
                </div>
              ) : (
                <WsEmpty
                  icon="play"
                  title={busy ? `${c.running} ${Math.round(progress)}%` : err || c.emptyResultTitle}
                  body={err ? undefined : uiText(locale, '点击右侧“移除声音”，无声副本会在这里出现。', 'Press “Remove audio” in the rail; the silent copy appears here.')}
                />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!file || busy} onClick={() => void start()}>
            <Icon name="play" size={14} />{busy ? `${c.running} ${Math.round(progress)}%` : uiText(locale, '移除声音', 'Remove audio')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!out} onClick={() => { if (out) downloadBlob(out.blob, out.name); }}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '浏览器里移除音轨需要重新封装视频：页面用 captureStream 只取画面轨道，再通过 MediaRecorder 按原速录成无声副本。', 'Removing audio in the browser requires re-muxing: the page captures only the video track with captureStream and records a silent copy at normal speed with MediaRecorder.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
