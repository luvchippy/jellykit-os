'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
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

/** Webcam Recorder: camera preview plus getUserMedia + MediaRecorder capture to a playable clip. */
export default function WebcamRecorderPage({ locale }: PageProps) {
  const tool = useTool('webcam-recorder', { auto: false });
  const c = wsCopy(locale);
  const [ready, setReady] = useState(false);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [includeMic, setIncludeMic] = useState(true);
  const [facing, setFacing] = useState<'user' | 'environment'>('user');
  const [format, setFormat] = useState<Format>('webm');
  const [supported, setSupported] = useState<{ webm: boolean; mp4: boolean }>({ webm: true, mp4: false });
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [outUrl, setOutUrl] = useState('');
  const [outName, setOutName] = useState('webcam-recording.webm');
  const [outDuration, setOutDuration] = useState(0);
  const [error, setError] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const previewRef = useRef<MediaStream | null>(null);
  const recordStreamRef = useRef<MediaStream | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const previewRunRef = useRef(0);
  const recRunRef = useRef(0);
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
    void startPreview();
    return () => {
      aliveRef.current = false;
      previewRunRef.current += 1;
      recRunRef.current += 1;
      const recorder = recRef.current;
      if (recorder && recorder.state !== 'inactive') { try { recorder.stop(); } catch { /* ignore */ } }
      releasePreview();
      releaseRecord();
      if (videoRef.current) videoRef.current.srcObject = null;
    };
  }, [facing]);

  function releasePreview() {
    previewRef.current?.getTracks().forEach((track) => track.stop());
    previewRef.current = null;
  }
  function releaseRecord() {
    recordStreamRef.current?.getTracks().forEach((track) => track.stop());
    recordStreamRef.current = null;
  }

  async function startPreview() {
    const token = ++previewRunRef.current;
    releasePreview();
    setReady(false);
    setError('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error(uiText(locale, '当前浏览器不支持摄像头。', 'Camera access is not supported in this browser.'));
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      if (token !== previewRunRef.current || !aliveRef.current || recording) { stream.getTracks().forEach((track) => track.stop()); return; }
      previewRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        void videoRef.current.play().catch(() => {});
      }
      setReady(true);
    } catch (e) {
      if (token === previewRunRef.current && aliveRef.current) {
        setError(e instanceof Error ? e.message : String(e));
        setReady(false);
      }
    }
  }

  async function startRecording() {
    if (recording) return;
    setError('');
    setOutBlob(null);
    setOutDuration(0);
    const token = ++recRunRef.current;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error(uiText(locale, '当前浏览器不支持摄像头或麦克风。', 'Camera or microphone access is not supported in this browser.'));
      if (typeof MediaRecorder === 'undefined') throw new Error(uiText(locale, '当前浏览器不支持 MediaRecorder。', 'MediaRecorder is not supported in this browser.'));
      const mime = pickMime(format);
      if (!mime) throw new Error(uiText(locale, '当前浏览器不支持所选录制格式。', 'The selected recording format is not supported in this browser.'));
      releasePreview();
      setReady(false);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: includeMic,
      });
      if (token !== recRunRef.current || !aliveRef.current) { stream.getTracks().forEach((track) => track.stop()); return; }
      recordStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.muted = true;
        void videoRef.current.play().catch(() => {});
      }
      setReady(true);
      const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2_500_000, audioBitsPerSecond: 128_000 });
      chunksRef.current = [];
      recorder.ondataavailable = (event) => { if (event.data.size) chunksRef.current.push(event.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mime });
        const duration = (Date.now() - startedAtRef.current) / 1000;
        releaseRecord();
        recRef.current = null;
        if (!aliveRef.current) return;
        setRecording(false);
        setElapsed(duration);
        if (blob.size > 0) {
          setOutBlob(blob);
          setOutDuration(duration);
          setOutName('webcam-recording.' + (mime.includes('mp4') ? 'mp4' : 'webm'));
        }
        void startPreview();
      };
      recRef.current = recorder;
      startedAtRef.current = Date.now();
      setElapsed(0);
      recorder.start(250);
      setRecording(true);
    } catch (e) {
      releaseRecord();
      if (aliveRef.current) {
        setRecording(false);
        setError(e instanceof Error ? e.message : String(e));
        void startPreview();
      }
    }
  }

  function stopRecording() {
    const recorder = recRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
  }

  if (!tool.spec) return <ToolLoading />;
  const formatOk = supported[format];
  const download = () => { if (outBlob) downloadBlob(outBlob, outName); };
  const ext = outName.split('.').pop() ?? 'webm';

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className={"ws-act" + (recording ? '' : ' ws-act-primary')} type="button" disabled={!formatOk} onClick={() => void (recording ? stopRecording() : startRecording())}>
          <Icon name={recording ? 'close' : 'play'} size={14} />{recording ? uiText(locale, '停止录制', 'Stop recording') : uiText(locale, '开始录制', 'Start recording')}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!outBlob || recording} onClick={download}>
          <Icon name="download" size={14} />{c.download}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : recording ? 'warn' : outBlob ? 'ok' : undefined}>
        {error ? error : recording ? `${uiText(locale, '录制中', 'Recording')} · ${fmtTime(elapsed)}` : outBlob ? `${outName} · ${outDuration.toFixed(1)}s · ${formatBytes(outBlob.size)}` : ready ? uiText(locale, '摄像头就绪，点击开始录制。', 'Camera ready — press Start recording.') : uiText(locale, '正在打开摄像头', 'Starting camera') + '…'}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={uiText(locale, '摄像头', 'Camera')}
            meta={recording ? `● ${fmtTime(elapsed)}` : ready ? '● LIVE' : undefined}
          >
            <div className="ws-drop-body">
              <div className="tk-preview" style={{ position: 'relative', minHeight: 260 }}>
                <video ref={videoRef} autoPlay muted playsInline style={{ width: '100%', maxHeight: '48vh', display: 'block', borderRadius: 10, background: '#000' }} />
                {!ready && !error ? (
                  <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: 'var(--ink-3)', fontSize: 13, background: 'color-mix(in srgb, var(--field) 82%, transparent)' }}>
                    {uiText(locale, '正在打开摄像头', 'Starting camera')}…
                  </div>
                ) : null}
                {error ? (
                  <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', padding: 20, textAlign: 'center', color: 'var(--ink-2)', fontSize: 13, background: 'color-mix(in srgb, var(--field) 88%, transparent)' }}>
                    <div>
                      <p style={{ margin: '0 0 10px' }}>{error}</p>
                      <button className="btn btn-primary" type="button" onClick={() => void startPreview()}>{uiText(locale, '重试', 'Retry')}</button>
                    </div>
                  </div>
                ) : null}
                {recording ? (
                  <div style={{ position: 'absolute', top: 10, left: 10, display: 'flex', alignItems: 'center', gap: 6, padding: '4px 9px', borderRadius: 999, background: 'rgba(0,0,0,.55)', color: '#fff', fontSize: 12, fontFamily: 'var(--font-mono)' }}>
                    <span style={{ width: 8, height: 8, borderRadius: 999, background: '#ff4d4f', display: 'inline-block' }} />{fmtTime(elapsed)}
                  </div>
                ) : null}
              </div>
              <div className="tk-actions-row">
                <button className="btn btn-primary" type="button" disabled={!formatOk} onClick={() => void (recording ? stopRecording() : startRecording())}>
                  <Icon name={recording ? 'close' : 'play'} size={14} />{recording ? uiText(locale, '停止录制', 'Stop recording') : uiText(locale, '开始录制', 'Start recording')}
                </button>
                <span className="tk-quiet" style={{ fontSize: 12.5 }}>{includeMic ? uiText(locale, '含麦克风声音', 'With microphone audio') : uiText(locale, '静音录制', 'Silent video')}</span>
              </div>
            </div>
          </WsPanel>
          <WsPanel title={uiText(locale, '录制结果', 'Recorded video')} meta={outBlob ? formatBytes(outBlob.size) : recording ? fmtTime(elapsed) : undefined}>
            <div className="ws-drop-body">
              {outBlob && outUrl ? (
                <>
                  <div className="tk-preview"><video controls playsInline src={outUrl} style={{ width: '100%', maxHeight: '48vh', display: 'block', borderRadius: 10, background: '#000' }} /></div>
                  <div className="tk-result-grid">
                    <div className="tk-result-tile"><span>{uiText(locale, '时长', 'Duration')}</span><strong>{outDuration.toFixed(2)}s</strong></div>
                    <div className="tk-result-tile"><span>{uiText(locale, '文件大小', 'File size')}</span><strong>{formatBytes(outBlob.size)}</strong></div>
                    <div className="tk-result-tile"><span>{uiText(locale, '格式', 'Format')}</span><strong>{ext.toUpperCase()}</strong></div>
                    <div className="tk-result-tile"><span>{uiText(locale, '文件', 'File')}</span><strong style={{ fontSize: 14 }}>{outName}</strong></div>
                  </div>
                </>
              ) : (
                <WsEmpty icon="play" title={recording ? `${uiText(locale, '正在录制', 'Recording')} ${fmtTime(elapsed)}` : c.emptyResultTitle} body={recording ? uiText(locale, '停止后视频会出现在这里并可下载。', 'Stop recording and the clip appears here for playback and download.') : uiText(locale, '录制的视频会在这里回放和下载。', 'Recorded clips appear here for playback and download.')} />
              )}
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '录制设置', 'Capture settings')}>
          <div className="ws-fields">
            <WsSwitch checked={includeMic} onChange={setIncludeMic} disabled={recording} label={uiText(locale, '录制麦克风', 'Record microphone')} />
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '摄像头', 'Camera')}</span>
              <select className="ws-select" value={facing} disabled={recording} onChange={(e) => setFacing(e.target.value as 'user' | 'environment')}>
                <option value="user">{uiText(locale, '前置', 'Front')}</option>
                <option value="environment">{uiText(locale, '后置', 'Back')}</option>
              </select>
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '输出格式', 'Output format')}</span>
              <select className="ws-select" value={format} disabled={recording} onChange={(e) => setFormat(e.target.value as Format)}>
                <option value="webm">WebM{supported.webm ? ' ✓' : ' ✕'}</option>
                <option value="mp4">MP4{supported.mp4 ? ' ✓' : ' ✕'}</option>
              </select>
            </label>
          </div>
          <p className="ws-aside-hint">{uiText(locale, '使用 getUserMedia + MediaRecorder 本地录制，录制期间摄像头选择会锁定。', 'Records locally with getUserMedia + MediaRecorder; the camera selector locks while recording.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!formatOk} onClick={() => void (recording ? stopRecording() : startRecording())}>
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
