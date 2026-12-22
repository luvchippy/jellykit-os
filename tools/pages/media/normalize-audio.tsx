'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function Waveform({ source }: { source: Blob | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let alive = true;
    if (!source) return;
    (async () => {
      try {
        const ctx = new AudioContext();
        const buffer = await ctx.decodeAudioData((await source.arrayBuffer()).slice(0));
        void ctx.close().catch(() => {});
        if (!alive) return;
        const canvas = ref.current;
        if (!canvas) return;
        const width = Math.max(1, Math.floor(canvas.clientWidth || 640));
        const height = 110;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        const c = canvas.getContext('2d');
        if (!c) return;
        c.scale(dpr, dpr);
        c.clearRect(0, 0, width, height);
        const data = buffer.getChannelData(0);
        const step = Math.max(1, Math.floor(data.length / width));
        c.fillStyle = '#4f6bff';
        for (let x = 0; x < width; x++) {
          let min = 1;
          let max = -1;
          const base = x * step;
          for (let i = 0; i < step && base + i < data.length; i++) {
            const v = data[base + i];
            if (v < min) min = v;
            if (v > max) max = v;
          }
          const y1 = ((1 + min) / 2) * height;
          const y2 = ((1 + max) / 2) * height;
          c.fillRect(x, y1, 1, Math.max(1, y2 - y1));
        }
      } catch {
        /* ignore decode errors */
      }
    })();
    return () => { alive = false; };
  }, [source]);
  return <canvas ref={ref} aria-hidden style={{ display: 'block', width: '100%', height: 110, borderRadius: 10, background: 'var(--field)' }} />;
}

const AUDIO_STYLE = { width: '100%', display: 'block' } as const;

/** Normalize Audio: drop an audio file and compare original vs normalized waveform. */
export default function NormalizeAudioPage({ locale }: PageProps) {
  const tool = useTool('normalize-audio');
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [outUrl, setOutUrl] = useState('');
  const file = tool.files[0];
  const outFile = tool.result?.files?.[0];

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!outFile) { setOutUrl(''); return; }
    const url = URL.createObjectURL(outFile.blob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [outFile]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('normalize-audio')!, locale);
  const hasFile = Boolean(file);

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : outFile ? 'ok' : undefined}>
        {tool.error ? tool.error : outFile ? `${outFile.name} · ${formatBytes(outFile.blob.size)}` : tool.busy ? c.running : hasFile ? c.running : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '原始音频', 'Original audio')}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone accept={tool.spec.accept ?? 'audio/*'} label={c.dropLabel} hint={c.dropHint} onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }} />
              {file && srcUrl ? (
                <>
                  <div className="tk-preview" style={{ minHeight: 0 }}><audio controls src={srcUrl} style={AUDIO_STYLE} /></div>
                  <Waveform source={file} />
                </>
              ) : null}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel
              title={title}
              meta={outFile ? formatBytes(outFile.blob.size) : tool.busy ? c.running : undefined}
              tools={outFile ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={tool.downloadResult}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              <div className="ws-drop-body">
                {outFile && outUrl ? (
                  <>
                    <div className="tk-preview" style={{ minHeight: 0 }}><audio controls src={outUrl} style={AUDIO_STYLE} /></div>
                    <Waveform source={outFile.blob} />
                    <div className="tk-file-card">
                      <Icon name="file-text" size={16} />
                      <span>{outFile.name}</span>
                      <small>{formatBytes(outFile.blob.size)}</small>
                    </div>
                  </>
                ) : (
                  <WsEmpty icon="play" title={tool.busy ? c.running : c.emptyResultTitle} body={uiText(locale, '处理后最响的峰值会被提升到接近满刻度。', 'The loudest peak is lifted close to full scale.')} />
                )}
              </div>
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '标准化', 'Normalize')}>
          <p className="ws-aside-hint">{uiText(locale, '把最响的峰值标准化到约 -0.2 dBFS，不改变时长与声道数。', 'Scales the loudest peak to about -0.2 dBFS without changing duration or channel count.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
