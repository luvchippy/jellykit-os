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

function encodeWavFromBuffer(buffer: AudioBuffer): Blob {
  const channels = buffer.numberOfChannels;
  const frames = buffer.length;
  const sampleRate = buffer.sampleRate;
  const blockAlign = channels * 2;
  const dataSize = frames * blockAlign;
  const out = new ArrayBuffer(44 + dataSize);
  const view = new DataView(out);
  const write = (offset: number, text: string) => { for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i)); };
  write(0, 'RIFF'); view.setUint32(4, 36 + dataSize, true); write(8, 'WAVE'); write(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true); view.setUint16(34, 16, true); write(36, 'data'); view.setUint32(40, dataSize, true);
  const data = Array.from({ length: channels }, (_, ch) => buffer.getChannelData(ch));
  let offset = 44;
  for (let i = 0; i < frames; i++) {
    for (let ch = 0; ch < channels; ch++) {
      const s = Math.max(-1, Math.min(1, data[ch][i] ?? 0));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([out], { type: 'audio/wav' });
}

async function decodeBlob(blob: Blob): Promise<AudioBuffer> {
  const AC: typeof AudioContext = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AC();
  try {
    return await ctx.decodeAudioData((await blob.arrayBuffer()).slice(0));
  } finally {
    void ctx.close();
  }
}

/** Capture the video's audio track in real time via MediaElementSource + MediaRecorder, then decode it to WAV. */
async function extractAudioFromVideo(file: File, onProgress: (pct: number) => void): Promise<{ blob: Blob; name: string }> {
  const video = document.createElement('video');
  const url = URL.createObjectURL(file);
  video.src = url;
  video.preload = 'auto';
  video.playsInline = true;
  video.style.position = 'fixed';
  video.style.left = '-9999px';
  video.style.top = '0';
  video.style.width = '2px';
  video.style.height = '2px';
  video.style.opacity = '0';
  document.body.appendChild(video);
  const AC: typeof AudioContext = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ac = new AC();
  let source: MediaElementAudioSourceNode | null = null;
  let dest: MediaStreamAudioDestinationNode | null = null;
  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('Cannot read this video'));
    });
    if ((video as HTMLVideoElement & { mozHasAudio?: boolean }).mozHasAudio === false) {
      throw new Error('This video has no audio track');
    }
    source = ac.createMediaElementSource(video);
    dest = ac.createMediaStreamDestination();
    source.connect(dest);
    const prefers = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
    const mime = prefers.find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) || '';
    if (!mime) throw new Error('Audio recording is not supported in this browser');
    const chunks: BlobPart[] = [];
    const rec = new MediaRecorder(dest.stream, { mimeType: mime });
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const stopped = new Promise<Blob>((resolve, reject) => {
      rec.onstop = () => resolve(new Blob(chunks, { type: mime.split(';')[0] }));
      rec.onerror = () => reject(new Error('Recording failed'));
    });
    await ac.resume();
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    video.ontimeupdate = () => { if (duration > 0) onProgress(Math.min(100, (video.currentTime / duration) * 100)); };
    const ended = new Promise<void>((resolve, reject) => {
      video.onended = () => resolve();
      video.onerror = () => reject(new Error('Playback failed while extracting audio'));
    });
    rec.start(250);
    await ac.resume();
    await video.play();
    await ended;
    onProgress(100);
    rec.stop();
    const raw = await stopped;
    if (!raw.size) throw new Error('No audio was captured from this video');
    try {
      const buffer = await decodeBlob(raw);
      return { blob: encodeWavFromBuffer(buffer), name: file.name.replace(/\.[^.]+$/, '') + '.wav' };
    } catch {
      return { blob: raw, name: file.name.replace(/\.[^.]+$/, '') + (mime.includes('ogg') ? '.ogg' : '.webm') };
    }
  } finally {
    try { video.pause(); } catch {}
    video.removeAttribute('src');
    try { video.load(); } catch {}
    video.remove();
    URL.revokeObjectURL(url);
    try { source?.disconnect(); } catch {}
    dest?.stream.getTracks().forEach((t) => t.stop());
    try { await ac.close(); } catch {}
  }
}

/** Extract Audio from Video: real browser capture in real time (the spec's decodeAudioData attempt fails on most video containers). */
export default function ExtractAudioPage({ locale }: PageProps) {
  const tool = useTool('extract-audio', { auto: false });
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
      const result = await extractAudioFromVideo(file, (p) => setProgress(p));
      setOut(result);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('extract-audio')!, locale);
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
        {err ? err : busy ? `${uiText(locale, '正在实时提取音频', 'Capturing audio in real time')} · ${Math.round(progress)}%` : out ? `${out.name} · ${formatBytes(out.blob.size)}` : hasFile ? uiText(locale, '点击“应用”开始实时提取音频', 'Press Apply to start capturing the audio in real time') : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '视频文件', 'Video file')}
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
                hint={uiText(locale, 'MP4 / WebM / MOV 等，音轨会实时录下并转为 WAV', 'MP4 / WebM / MOV and more; the audio track is captured live and converted to WAV')}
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
                  <audio controls src={outUrl} style={{ width: '100%' }} />
                  <div className="tk-file-card">
                    <Icon name="file-text" size={16} />
                    <span>{out.name}</span>
                    <small>{formatBytes(out.blob.size)}</small>
                  </div>
                  <p className="tk-note">{uiText(locale, '提取在浏览器中按视频原速实时完成（需要把视频播放一遍），不会上传文件。', 'Extraction runs in your browser at the video’s normal speed (the video is played once) and nothing is uploaded.')}</p>
                  <button className="btn btn-primary ws-btn-full" type="button" onClick={() => downloadBlob(out.blob, out.name)}>
                    <Icon name="download" size={14} />{uiText(locale, '下载提取结果', 'Download extracted audio')}
                  </button>
                </div>
              ) : (
                <WsEmpty
                  icon="play"
                  title={busy ? `${c.running} ${Math.round(progress)}%` : err || c.emptyResultTitle}
                  body={err ? undefined : uiText(locale, '点击右侧“开始提取”，音轨会在这里播放并可供下载。', 'Press “Start extraction” in the rail; the audio appears here for playback and download.')}
                />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!file || busy} onClick={() => void start()}>
            <Icon name="play" size={14} />{busy ? `${c.running} ${Math.round(progress)}%` : uiText(locale, '开始提取', 'Start extraction')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!out} onClick={() => { if (out) downloadBlob(out.blob, out.name); }}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '浏览器没有直接解复用视频音轨的接口，因此页面会把视频静音地实时播放一遍，用 Web Audio 抓取音轨并通过 MediaRecorder 录下，再解码成 WAV；若浏览器无法解码录下的音频，则直接给出 WebM/OGG。', 'Browsers cannot demux a video’s audio track directly, so the page plays the video once silently, captures its audio with Web Audio, records it with MediaRecorder and decodes it to WAV. If the browser cannot decode the recording, the WebM/OGG file is offered instead.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
