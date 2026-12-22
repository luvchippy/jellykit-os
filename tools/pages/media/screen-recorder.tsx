'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsEmpty, WsPanel, WsSection, WsSwitch } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type Format = 'webm' | 'mp4';
const MIME_PREFS: Record<Format, string[]> = {
  webm: ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'],
  mp4: ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4'],
};
const pickMime = (format: Format): string => {
  if (typeof MediaRecorder === 'undefined') return '';
  for (const mime of MIME_PREFS[format]) if (MediaRecorder.isTypeSupported(mime)) return mime;
  return '';
};
const fmtTime = (seconds: number) => {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
};

/** Screen Recorder: real getDisplayMedia capture, optional mic mixing and MediaRecorder output. */
export default function ScreenRecorderPage({ locale }: PageProps) {
  const tool = useTool('screen-recorder', { auto: false });
  const c = wsCopy(locale);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [systemAudio, setSystemAudio] = useState(true);
  const [mic, setMic] = useState(false);
  const [format, setFormat] = useState<Format>('webm');
  const [supported, setSupported] = useState<{ webm: boolean; mp4: boolean }>({ webm: true, mp4: false });
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [outUrl, setOutUrl] = useState('');
  const [error, setError] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const micRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const startedAtRef = useRef(0);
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
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    micRef.current?.getTracks().forEach((track) => track.stop());
    micRef.current = null;
    if (audioCtxRef.current) { void audioCtxRef.current.close().catch(() => {}); audioCtxRef.current = null; }
    if (videoRef.current) videoRef.current.srcObject = null;
  }

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('screen-recorder')!, locale);
  const formatOk = supported[format];
  const ext = outBlob?.type.includes('mp4') ? 'mp4' : 'webm';
  const outName = `screen-recording.${ext}`;

  const start = async () => {
    if (recording) return;
    setError('');
    setOutBlob(null);
    try {
      if (!navigator.mediaDevices?.getDisplayMedia) throw new Error(uiText(locale, '当前浏览器不支持屏幕共享。', 'Screen capture is not supported in this browser.'));
      const mime = pickMime(format);
      if (!mime) throw new Error(uiText(locale, '当前浏览器不支持所选录制格式。', 'The selected recording format is not supported in this browser.'));
      const display = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: systemAudio });
      let micStream: MediaStream | null = null;
      if (mic) {
        try { micStream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { micStream = null; }
      }
      const audioSources = [...display.getAudioTracks(), ...(micStream ? micStream.getAudioTracks() : [])];
      let mixedAudio: MediaStreamTrack[] = [];
      if (audioSources.length > 0) {
        const audioCtx = new AudioContext();
        const dest = audioCtx.createMediaStreamDestination();
        for (const track of audioSources) {
          const node = audioCtx.createMediaStreamSource(new MediaStream([track]));
          node.connect(dest);
        }
        void audioCtx.resume().catch(() => {});
        mixedAudio = dest.stream.getAudioTracks();
        audioCtxRef.current = audioCtx;
      }
      const recordStream = new MediaStream([...display.getVideoTracks(), ...mixedAudio]);
      streamRef.current = display;
      micRef.current = micStream;
      if (videoRef.current) {
        videoRef.current.srcObject = display;
        void videoRef.current.play().catch(() => {});
      }
      const recorder = new MediaRecorder(recordStream, { mimeType: mime, videoBitsPerSecond: 3_000_000, audioBitsPerSecond: 128_000 });
      chunksRef.current = [];
      recorder.ondataavailable = (event) => { if (event.data.size) chunksRef.current.push(event.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mime });
        releaseResources();
        recRef.current = null;
        if (aliveRef.current) {
          if (blob.size > 0) setOutBlob(blob);
          setRecording(false);
        }
      };
      recRef.current = recorder;
      const videoTrack = display.getVideoTracks()[0];
      if (videoTrack) videoTrack.onended = () => { if (recorder.state !== 'inactive') recorder.stop(); };
      startedAtRef.current = Date.now();
      setElapsed(0);
      recorder.start(250);
      setRecording(true);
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
        <button className={"ws-act" + (recording ? '' : ' ws-act-primary')} type="button" disabled={!formatOk} onClick={() => void (recording ? stop() : start())}>
          <Icon name={recording ? 'close' : 'play'} size={14} />{recording ? uiText(locale, '停止录制', 'Stop recording') : uiText(locale, '开始录制', 'Start recording')}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!outBlob || recording} onClick={download}>
          <Icon name="download" size={14} />{c.download}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : recording ? 'warn' : outBlob ? 'ok' : undefined}>
        {error ? error : recording ? `${uiText(locale, '录制中', 'Recording')} · ${fmtTime(elapsed)}` : outBlob ? `${outName} · ${formatBytes(outBlob.size)}` : uiText(locale, '点击“开始录制”选择要共享的屏幕、窗口或标签页。', 'Press Start recording and choose the screen, window or tab to share.')}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={uiText(locale, '屏幕预览', 'Screen preview')}
            meta={recording ? `● ${fmtTime(elapsed)}` : undefined}
          >
            <div className="ws-drop-body">
              <div className="tk-preview" style={{ position: 'relative', minHeight: 240 }}>
                <video ref={videoRef} autoPlay muted playsInline style={{ width: '100%', maxHeight: '48vh', display: 'block', borderRadius: 10, background: '#000' }} />
                {!recording ? (
                  <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', padding: 16, textAlign: 'center', color: 'var(--ink-3)', fontSize: 13, background: 'color-mix(in srgb, var(--field) 82%, transparent)' }}>
                    {uiText(locale, '共享屏幕后会在这里显示实时画面', 'Your shared screen appears here in real time')}
                  </div>
                ) : null}
              </div>
              <div className="tk-actions-row">
                <button className="btn btn-primary" type="button" disabled={!formatOk} onClick={() => void (recording ? stop() : start())}>
                  <Icon name={recording ? 'close' : 'play'} size={14} />{recording ? uiText(locale, '停止录制', 'Stop recording') : uiText(locale, '开始录制', 'Start recording')}
                </button>
                <span className="tk-quiet" style={{ fontSize: 12.5 }}>{uiText(locale, '首次使用需要授权屏幕共享', 'Screen sharing permission is requested on first use')}</span>
              </div>
            </div>
          </WsPanel>
          <WsPanel title={uiText(locale, '录制结果', 'Recording')} meta={outBlob ? formatBytes(outBlob.size) : recording ? fmtTime(elapsed) : undefined}>
            <div className="ws-drop-body">
              {outBlob && outUrl ? (
                <>
                  <div className="tk-preview"><video controls playsInline src={outUrl} style={{ width: '100%', maxHeight: '48vh', display: 'block', borderRadius: 10, background: '#000' }} /></div>
                  <div className="tk-file-card">
                    <Icon name={ext === 'mp4' ? 'play' : 'layers'} size={16} />
                    <span>{outName}</span>
                    <small>{formatBytes(outBlob.size)}</small>
                    <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={download}><Icon name="download" size={15} /></button>
                  </div>
                </>
              ) : (
                <WsEmpty icon="play" title={recording ? `${uiText(locale, '正在录制', 'Recording')} ${fmtTime(elapsed)}` : c.emptyResultTitle} body={recording ? uiText(locale, '停止后会在这里生成可播放的视频。', 'Stop recording and the playable video appears here.') : uiText(locale, '录制完成后可回放并下载 WebM/MP4 文件。', 'Once recorded you can play it back and download a WebM/MP4 file.')} />
              )}
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '录制设置', 'Capture settings')}>
          <div className="ws-fields">
            <WsSwitch checked={systemAudio} onChange={setSystemAudio} disabled={recording} label={uiText(locale, '系统声音', 'System audio')} hint={uiText(locale, '共享时勾选“分享音频”', 'Tick “Share audio” in the picker')} />
            <WsSwitch checked={mic} onChange={setMic} disabled={recording} label={uiText(locale, '麦克风', 'Microphone')} hint={uiText(locale, '混入麦克风声音', 'Mix in your microphone')} />
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '输出格式', 'Output format')}</span>
              <select className="ws-select" value={format} disabled={recording} onChange={(e) => setFormat(e.target.value as Format)}>
                <option value="webm">WebM{supported.webm ? ' ✓' : ' ✕'}</option>
                <option value="mp4">MP4{supported.mp4 ? ' ✓' : ' ✕'}</option>
              </select>
            </label>
          </div>
          <p className="ws-aside-hint">{uiText(locale, '录制使用浏览器的 getDisplayMedia + MediaRecorder，画面不会离开本机。共享时在浏览器弹窗里选择屏幕或标签页。', 'Recording uses getDisplayMedia + MediaRecorder and never leaves this device. Pick a screen or tab in the browser prompt.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!formatOk} onClick={() => void (recording ? stop() : start())}>
            <Icon name={recording ? 'close' : 'play'} size={14} />{recording ? uiText(locale, '停止录制', 'Stop recording') : uiText(locale, '开始录制', 'Start recording')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!outBlob || recording} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
