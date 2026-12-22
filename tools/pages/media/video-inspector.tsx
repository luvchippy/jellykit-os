'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const VIDEO_STYLE = { width: '100%', maxHeight: '52vh', display: 'block', borderRadius: 10, background: '#000' } as const;

function parseInfo(text: string) {
  const get = (key: string) => {
    const match = text.match(new RegExp('^' + key + ': (.+)$', 'm'));
    return match ? match[1].trim() : '';
  };
  return { duration: get('duration'), resolution: get('size'), aspect: get('aspect') };
}

/** Video Metadata: drop a video, inspect its properties and grab a poster frame. */
export default function VideoInspectorPage({ locale }: PageProps) {
  const tool = useTool('video-inspector');
  const c = wsCopy(locale);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [srcUrl, setSrcUrl] = useState('');
  const [posterBlob, setPosterBlob] = useState<Blob | null>(null);
  const [posterUrl, setPosterUrl] = useState('');
  const file = tool.files[0];

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!posterBlob) { setPosterUrl(''); return; }
    const url = URL.createObjectURL(posterBlob);
    setPosterUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [posterBlob]);

  useEffect(() => {
    setPosterBlob(null);
    if (!file || !srcUrl) return;
    let alive = true;
    const video = videoRef.current;
    if (!video) return;
    const capture = async () => {
      try {
        if (video.readyState < 2) {
          await new Promise<void>((resolve) => {
            const done = () => { video.removeEventListener('loadeddata', done); resolve(); };
            video.addEventListener('loadeddata', done);
          });
        }
        if (!alive) return;
        const target = Math.min(0.2, Math.max(0, (video.duration || 1) / 2));
        if (video.readyState >= 2 && Math.abs(video.currentTime - target) > 0.01) {
          await new Promise<void>((resolve) => {
            const done = () => { video.removeEventListener('seeked', done); resolve(); };
            video.addEventListener('seeked', done);
            video.currentTime = target;
          });
        }
        if (!alive || !video.videoWidth) return;
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(video, 0, 0);
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
        if (blob && alive) setPosterBlob(blob);
      } catch {
        /* frame preview is optional */
      }
    };
    void capture();
    return () => { alive = false; };
  }, [file, srcUrl]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('video-inspector')!, locale);
  const hasFile = Boolean(file);
  const info = parseInfo(tool.result?.text ?? '');

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : info.duration ? 'ok' : undefined}>
        {tool.error ? tool.error : info.duration ? `${tool.result?.text?.split('\n')[0] ?? ''} · ${info.duration} · ${info.resolution}` : tool.busy ? c.running : hasFile ? c.running : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={hasFile ? uiText(locale, '视频预览', 'Video preview') : title}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone accept={tool.spec.accept ?? 'video/*'} label={c.dropLabel} hint={c.dropHint} onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }} />
              {file && srcUrl ? <div className="tk-preview"><video ref={videoRef} controls playsInline src={srcUrl} style={VIDEO_STYLE} /></div> : null}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel title={uiText(locale, '元数据', 'Metadata')} meta={tool.busy ? c.running : undefined}>
              <div className="ws-drop-body">
                {posterUrl ? (
                  <div className="tk-preview" style={{ minHeight: 0 }}>
                    <img src={posterUrl} alt={uiText(locale, '帧预览', 'Frame preview')} style={{ maxHeight: '26vh', borderRadius: 8 }} />
                  </div>
                ) : null}
                <div>
                  <ResultRow label={uiText(locale, '文件', 'File')} value={file!.name} />
                  <ResultRow label={uiText(locale, '类型', 'Type')} value={file!.type || '—'} />
                  <ResultRow label={uiText(locale, '大小', 'Size')} value={formatBytes(file!.size)} />
                  <ResultRow label={uiText(locale, '时长', 'Duration')} value={info.duration || '—'} />
                  <ResultRow label={uiText(locale, '分辨率', 'Resolution')} value={info.resolution || '—'} />
                  <ResultRow label={uiText(locale, '宽高比', 'Aspect ratio')} value={info.aspect || '—'} />
                </div>
                {tool.error ? <div className="tk-empty-hint" style={{ color: 'var(--ink-3)' }}>{tool.error}</div> : null}
                {!tool.result && !tool.error && !tool.busy ? <WsEmpty icon="play" title={c.emptyResultTitle} body={c.emptyResultBody} /> : null}
              </div>
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.actions}>
          <button className="btn ws-btn-full" type="button" disabled={!tool.result?.text} onClick={() => void tool.copyResult()}>
            <Icon name={tool.copied ? 'check' : 'copy'} size={14} />{tool.copied ? c.copied : c.copy}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!posterBlob} onClick={() => { if (posterBlob) downloadBlob(posterBlob, 'frame.jpg'); }}>
            <Icon name="download" size={14} />{uiText(locale, '下载帧预览', 'Download frame')}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '读取视频的时长、分辨率、宽高比，并自动截取一帧预览。所有处理都在本地完成。', 'Reads duration, resolution and aspect ratio, then captures a frame preview. Everything stays on this device.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
