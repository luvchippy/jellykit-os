'use client';

import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { copyText, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** QR Code Scanner: decode a QR image locally, or scan with the camera (file + camera layout). */
export default function QrScannerPage({ locale }: PageProps) {
  const tool = useTool('qr-scanner');
  const c = wsCopy(locale);
  const [previewUrl, setPreviewUrl] = useState('');
  const [cameraOn, setCameraOn] = useState(false);
  const [camError, setCamError] = useState('');
  const [camResult, setCamResult] = useState('');
  const [copied, setCopied] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const file = tool.files[0];

  useEffect(() => {
    if (!file) { setPreviewUrl(''); return; }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    const video = videoRef.current;
    if (!cameraOn || !streamRef.current || !video) return;
    video.srcObject = streamRef.current;
    void video.play().catch(() => {});
  }, [cameraOn]);

  const stopCamera = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  };

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  const startCamera = async () => {
    setCamError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamError(uiText(locale, '此浏览器不支持摄像头，请改用上传图片', 'Camera is not available in this browser — upload an image instead'));
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      streamRef.current = stream;
      setCameraOn(true);
      timerRef.current = window.setInterval(() => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || video.readyState < 2 || !video.videoWidth) return;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const found = jsQR(image.data, image.width, image.height);
        if (found?.data) {
          setCamResult(found.data);
          stopCamera();
        }
      }, 250);
    } catch (error) {
      setCamError(error instanceof Error ? error.message : String(error));
      setCameraOn(false);
    }
  };

  if (!tool.spec) return <ToolLoading />;
  const fileOut = tool.result?.text ?? '';
  const display = camResult || fileOut;
  const found = display !== '' && display !== 'No QR code found';
  const copy = async () => {
    if (!display) return;
    const ok = await copyText(display);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };
  const reset = () => {
    stopCamera();
    setCamError('');
    setCamResult('');
    tool.clear();
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={!camResult}>
        <button className="ws-act ws-act-copy" type="button" onClick={() => void copy()} disabled={!found}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
        </button>
      </ToolActions>
      <ToolStatus tone={camError || tool.error ? 'error' : cameraOn || tool.busy ? 'warn' : display ? (found ? 'ok' : 'warn') : undefined}>
        {camError || tool.error ? (camError || tool.error) : cameraOn ? uiText(locale, '摄像头扫描中…', 'Scanning with the camera…') : tool.busy ? c.running : display ? (found ? display : uiText(locale, '未识别到二维码', 'No QR code found')) : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={uiText(locale, '图片', 'Image')}
            meta={file ? formatBytes(file.size) : undefined}
            tools={file || camResult ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={reset}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!file ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'image/*'}
                label={c.dropLabel}
                hint={c.dropHint}
                onFiles={(picked) => { const next = picked[0]; if (next) { setCamResult(''); tool.setFiles([next]); } }}
              />
              {previewUrl ? <div className="ws-preview-fill"><img src={previewUrl} alt={file?.name ?? ''} /></div> : null}
              {display ? (
                <div className="tk-result-tile tk-result-tile--wide" style={{ borderColor: found ? 'var(--accent)' : undefined }}>
                  <span>{found ? c.result : uiText(locale, '未识别到二维码', 'No QR code found')}</span>
                  <strong className="mono" style={{ fontSize: 13.5, lineHeight: 1.5, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{display}</strong>
                </div>
              ) : null}
            </div>
          </WsPanel>
          <WsPanel
            title={uiText(locale, '摄像头', 'Camera')}
            meta={cameraOn ? uiText(locale, '扫描中…', 'Scanning…') : undefined}
            tools={cameraOn ? (
              <button className="ws-icon-btn" type="button" title={uiText(locale, '停止摄像头', 'Stop camera')} aria-label={uiText(locale, '停止摄像头', 'Stop camera')} onClick={stopCamera}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <div className="ws-drop-body">
              <div className="tk-frame-canvas" style={{ minHeight: 200, borderRadius: 'var(--r)', overflow: 'hidden' }}>
                <video ref={videoRef} playsInline muted style={{ display: cameraOn ? 'block' : 'none', maxWidth: '100%', maxHeight: '52vh', borderRadius: 'var(--r-sm)' }} />
                {!cameraOn && (
                  <>
                    <span className="ws-empty-icon"><Icon name="image" size={22} /></span>
                    <p className="tk-note">{uiText(locale, '将二维码对准摄像头；需要允许浏览器访问摄像头', 'Point the camera at a QR code — the browser will ask for camera access')}</p>
                  </>
                )}
              </div>
              <canvas ref={canvasRef} style={{ display: 'none' }} aria-hidden />
              <div className="tk-actions-row">
                {cameraOn ? (
                  <button className="btn" type="button" onClick={stopCamera}><Icon name="close" size={14} />{uiText(locale, '停止摄像头', 'Stop camera')}</button>
                ) : (
                  <button className="btn btn-primary" type="button" onClick={() => void startCamera()}><Icon name="play" size={14} />{uiText(locale, '开启摄像头', 'Start camera')}</button>
                )}
              </div>
              {camError && <p className="tk-note" style={{ color: '#c0392b' }}>{camError}</p>}
            </div>
          </WsPanel>
        </div>
      </div>
    </>
  );
}
