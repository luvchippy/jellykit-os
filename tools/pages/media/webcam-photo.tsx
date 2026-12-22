'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { formatBytes, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsAside, WsEmpty, WsPanel, WsSection, WsSwitch } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Webcam Photo: live getUserMedia preview, optional countdown and a canvas snapshot. */
export default function WebcamPhotoPage({ locale }: PageProps) {
  const tool = useTool('webcam-photo', { auto: false });
  const c = wsCopy(locale);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [timer, setTimer] = useState(0);
  const [count, setCount] = useState(0);
  const [shooting, setShooting] = useState(false);
  const [facing, setFacing] = useState<'user' | 'environment'>('user');
  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [mirror, setMirror] = useState(true);
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoName, setPhotoName] = useState('webcam-photo.png');
  const [photoInfo, setPhotoInfo] = useState<{ width: number; height: number } | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const previewRunRef = useRef(0);
  const countRef = useRef(0);
  const aliveRef = useRef(true);

  useEffect(() => {
    if (!photoBlob) { setPhotoUrl(''); return; }
    const url = URL.createObjectURL(photoBlob);
    setPhotoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [photoBlob]);

  useEffect(() => {
    aliveRef.current = true;
    void startCamera();
    return () => {
      aliveRef.current = false;
      previewRunRef.current += 1;
      if (countRef.current) { window.clearInterval(countRef.current); countRef.current = 0; }
      stopTracks();
    };
  }, [facing]);

  function stopTracks() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }

  function clearCount() {
    if (countRef.current) { window.clearInterval(countRef.current); countRef.current = 0; }
  }

  async function startCamera() {
    const token = ++previewRunRef.current;
    stopTracks();
    setReady(false);
    setError('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error(uiText(locale, '当前浏览器不支持摄像头。', 'Camera access is not supported in this browser.'));
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      if (token !== previewRunRef.current || !aliveRef.current) { stream.getTracks().forEach((track) => track.stop()); return; }
      streamRef.current = stream;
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

  async function capturePhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    if (mirror && facing === 'user') { ctx.translate(canvas.width, 0); ctx.scale(-1, 1); }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    ctx.restore();
    const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, 0.92));
    if (!blob) return;
    setPhotoBlob(blob);
    setPhotoName('webcam-photo.' + (format === 'jpeg' ? 'jpg' : 'png'));
    setPhotoInfo({ width: canvas.width, height: canvas.height });
  }

  function shoot() {
    if (!ready || shooting) return;
    setShooting(true);
    setPhotoBlob(null);
    setPhotoInfo(null);
    if (timer <= 0) {
      void capturePhoto().finally(() => { if (aliveRef.current) setShooting(false); });
      return;
    }
    let left = timer;
    setCount(left);
    clearCount();
    countRef.current = window.setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearCount();
        setCount(0);
        void capturePhoto().finally(() => { if (aliveRef.current) setShooting(false); });
      } else {
        setCount(left);
      }
    }, 1000);
  }

  function cancelShoot() {
    clearCount();
    setCount(0);
    setShooting(false);
  }

  if (!tool.spec) return <ToolLoading />;
  const download = () => { if (photoBlob) downloadBlob(photoBlob, photoName); };
  const mirrored = mirror && facing === 'user';

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!photoBlob} onClick={download}>
          <Icon name="download" size={14} />{c.download}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : photoBlob ? 'ok' : undefined}>
        {error ? error : count > 0 ? `${uiText(locale, '倒计时', 'Countdown')} ${count}s` : photoBlob && photoInfo ? `${photoName} · ${photoInfo.width}×${photoInfo.height} · ${formatBytes(photoBlob.size)}` : ready ? uiText(locale, '摄像头就绪，点击拍照。', 'Camera ready — press Take photo.') : uiText(locale, '正在打开摄像头', 'Starting camera') + '…'}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={uiText(locale, '摄像头', 'Camera')}
            meta={ready ? '● LIVE' : undefined}
            tools={(
              <button className="ws-icon-btn" type="button" title={uiText(locale, '重启摄像头', 'Restart camera')} aria-label={uiText(locale, '重启摄像头', 'Restart camera')} onClick={() => void startCamera()}>
                <Icon name="play" size={15} />
              </button>
            )}
          >
            <div className="ws-drop-body">
              <div className="tk-preview" style={{ position: 'relative', minHeight: 260 }}>
                <video ref={videoRef} autoPlay muted playsInline style={{ width: '100%', maxHeight: '48vh', display: 'block', borderRadius: 10, background: '#000', transform: mirrored ? 'scaleX(-1)' : undefined }} />
                {!ready && !error ? (
                  <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: 'var(--ink-3)', fontSize: 13, background: 'color-mix(in srgb, var(--field) 82%, transparent)' }}>
                    {uiText(locale, '正在打开摄像头', 'Starting camera')}…
                  </div>
                ) : null}
                {error ? (
                  <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', padding: 20, textAlign: 'center', color: 'var(--ink-2)', fontSize: 13, background: 'color-mix(in srgb, var(--field) 88%, transparent)' }}>
                    <div>
                      <p style={{ margin: '0 0 10px' }}>{error}</p>
                      <button className="btn btn-primary" type="button" onClick={() => void startCamera()}>{uiText(locale, '重试', 'Retry')}</button>
                    </div>
                  </div>
                ) : null}
                {count > 0 ? (
                  <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', background: 'rgba(0,0,0,.35)' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'clamp(64px, 12vw, 140px)', fontWeight: 800, color: '#fff', lineHeight: 1 }}>{count}</span>
                  </div>
                ) : null}
              </div>
              <div className="tk-actions-row">
                <button className="btn btn-primary" type="button" disabled={!ready || shooting} onClick={shoot}>
                  <Icon name="imageup" size={14} />{shooting && count === 0 ? uiText(locale, '拍摄中', 'Capturing') + '…' : uiText(locale, '拍照', 'Take photo')}{timer > 0 && !shooting ? ` (${timer}s)` : ''}
                </button>
                {count > 0 ? (
                  <button className="btn" type="button" onClick={cancelShoot}><Icon name="close" size={14} />{uiText(locale, '取消', 'Cancel')}</button>
                ) : null}
              </div>
            </div>
          </WsPanel>
          <WsPanel title={uiText(locale, '照片', 'Photo')} meta={photoBlob ? formatBytes(photoBlob.size) : shooting ? uiText(locale, '拍摄中', 'Capturing') + '…' : undefined}>
            <div className="ws-drop-body">
              {photoBlob && photoUrl && photoInfo ? (
                <>
                  <div className="tk-preview"><img src={photoUrl} alt={photoName} style={{ maxWidth: '100%', maxHeight: '44vh', borderRadius: 10, display: 'block' }} /></div>
                  <div className="tk-result-grid">
                    <div className="tk-result-tile"><span>{uiText(locale, '分辨率', 'Resolution')}</span><strong>{photoInfo.width}×{photoInfo.height}</strong></div>
                    <div className="tk-result-tile"><span>{uiText(locale, '格式', 'Format')}</span><strong>{format === 'jpeg' ? 'JPEG' : 'PNG'}</strong></div>
                    <div className="tk-result-tile"><span>{uiText(locale, '文件大小', 'File size')}</span><strong>{formatBytes(photoBlob.size)}</strong></div>
                    <div className="tk-result-tile"><span>{uiText(locale, '文件', 'File')}</span><strong style={{ fontSize: 14 }}>{photoName}</strong></div>
                  </div>
                  <div className="tk-actions-row">
                    <button className="btn btn-primary" type="button" onClick={download}><Icon name="download" size={14} />{c.download}</button>
                    <button className="btn" type="button" onClick={() => { setPhotoBlob(null); setPhotoInfo(null); }}><Icon name="trash" size={14} />{uiText(locale, '清除照片', 'Clear photo')}</button>
                  </div>
                </>
              ) : (
                <WsEmpty icon="image" title={shooting ? uiText(locale, '拍摄中', 'Capturing') + '…' : c.emptyResultTitle} body={uiText(locale, '拍照后会在这里显示照片，可直接下载。', 'Your snapshot appears here and can be downloaded as PNG or JPEG.')} />
              )}
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '拍摄设置', 'Capture settings')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '倒计时', 'Countdown')}</span>
              <select className="ws-select" value={timer} disabled={shooting} onChange={(e) => setTimer(Number(e.target.value))}>
                <option value={0}>{uiText(locale, '无', 'Off')}</option>
                <option value={3}>3s</option>
                <option value={5}>5s</option>
                <option value={10}>10s</option>
              </select>
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '摄像头', 'Camera')}</span>
              <select className="ws-select" value={facing} disabled={shooting} onChange={(e) => setFacing(e.target.value as 'user' | 'environment')}>
                <option value="user">{uiText(locale, '前置', 'Front')}</option>
                <option value="environment">{uiText(locale, '后置', 'Back')}</option>
              </select>
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '格式', 'Format')}</span>
              <select className="ws-select" value={format} onChange={(e) => setFormat(e.target.value as 'png' | 'jpeg')}>
                <option value="png">PNG</option>
                <option value="jpeg">JPEG</option>
              </select>
            </label>
            <WsSwitch checked={mirror} onChange={setMirror} label={uiText(locale, '镜像前置画面', 'Mirror front camera')} />
          </div>
          <p className="ws-aside-hint">{uiText(locale, '使用 getUserMedia 打开摄像头，照片由 canvas 在本地生成，不会上传。', 'Opens the camera with getUserMedia and renders the snapshot on a local canvas — nothing is uploaded.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!ready || shooting} onClick={shoot}>
            <Icon name="imageup" size={14} />{uiText(locale, '拍照', 'Take photo')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!photoBlob} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
