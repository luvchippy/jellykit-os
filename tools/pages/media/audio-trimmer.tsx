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
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

async function decodeAudioFile(file: File | Blob): Promise<AudioBuffer> {
  const AC: typeof AudioContext = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AC();
  try {
    const data = await file.arrayBuffer();
    return await ctx.decodeAudioData(data.slice(0));
  } finally {
    void ctx.close();
  }
}

function paintWave(canvas: HTMLCanvasElement | null, buffer: AudioBuffer, selection?: { start: number; end: number }) {
  if (!canvas) return;
  const w = canvas.width;
  const h = canvas.height;
  const g = canvas.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, w, h);
  const accent = getComputedStyle(canvas).getPropertyValue('--accent').trim() || '#3554f5';
  const dur = buffer.duration || 1;
  if (selection) {
    const x1 = Math.max(0, Math.min(w, (Math.max(0, selection.start) / dur) * w));
    const x2 = Math.max(0, Math.min(w, (Math.min(dur, selection.end) / dur) * w));
    if (x2 > x1) {
      g.fillStyle = 'rgba(53, 84, 245, 0.12)';
      g.fillRect(x1, 0, x2 - x1, h);
    }
    g.fillStyle = accent;
    g.fillRect(x1, 0, 1.5, h);
    g.fillRect(Math.max(0, x2 - 1.5), 0, 1.5, h);
  }
  g.fillStyle = 'rgba(128,128,128,0.25)';
  g.fillRect(0, h / 2, w, 1);
  const data = buffer.getChannelData(0);
  const step = Math.max(1, Math.floor(data.length / w));
  g.fillStyle = accent;
  for (let x = 0; x < w; x++) {
    let min = 1;
    let max = -1;
    for (let i = 0; i < step; i++) {
      const v = data[x * step + i] ?? 0;
      if (v < min) min = v;
      if (v > max) max = v;
    }
    const y1 = (1 + min) * (h / 2);
    const y2 = (1 + max) * (h / 2);
    g.fillRect(x, Math.min(y1, y2), 1, Math.max(1, Math.abs(y2 - y1)));
  }
}

/** Audio Trimmer: waveform with the selected time range highlighted, plus the trimmed WAV player. */
export default function AudioTrimmerPage({ locale }: PageProps) {
  const tool = useTool('audio-trimmer');
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [outUrl, setOutUrl] = useState('');
  const [inputBuf, setInputBuf] = useState<AudioBuffer | null>(null);
  const srcCanvas = useRef<HTMLCanvasElement | null>(null);
  const outCanvas = useRef<HTMLCanvasElement | null>(null);
  const file = tool.files[0];
  const outFile = tool.result?.files?.[0];
  const start = Number(tool.opts.start ?? 0);
  const end = Number(tool.opts.end ?? 30);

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

  useEffect(() => {
    let alive = true;
    if (!file) { setInputBuf(null); return; }
    decodeAudioFile(file).then((buf) => { if (alive) setInputBuf(buf); }).catch(() => { if (alive) setInputBuf(null); });
    return () => { alive = false; };
  }, [file]);

  useEffect(() => {
    if (inputBuf) paintWave(srcCanvas.current, inputBuf, { start, end });
  }, [inputBuf, start, end]);

  useEffect(() => {
    let alive = true;
    if (!outFile) return;
    decodeAudioFile(outFile.blob).then((buf) => { if (alive) paintWave(outCanvas.current, buf); }).catch(() => {});
    return () => { alive = false; };
  }, [outFile]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('audio-trimmer')!, locale);
  const hasFile = Boolean(file);
  const duration = inputBuf?.duration ?? 0;
  const selLen = Math.max(0, Math.min(duration || end, end) - Math.max(0, start));

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : outFile ? 'ok' : undefined}>
        {tool.error ? tool.error : outFile ? `${uiText(locale, '保留', 'Kept')} ${selLen.toFixed(2)}s · ${formatBytes(outFile.blob.size)}` : tool.busy ? c.running : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '原音频', 'Original audio')}
            meta={hasFile ? (duration ? `${duration.toFixed(2)}s` : formatBytes(file!.size)) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'audio/*'}
                label={uiText(locale, '拖入音频，或点击选择', 'Drop an audio file, or click to choose')}
                hint={uiText(locale, '在右侧设置起止时间，蓝色区域为保留片段', 'Set start and end in the rail; the highlighted region is kept')}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {srcUrl && (
                <>
                  <audio controls src={srcUrl} style={{ width: '100%' }} />
                  <canvas ref={srcCanvas} width={900} height={140} style={{ width: '100%', height: 140, display: 'block', borderRadius: 10, background: 'var(--field)' }} />
                </>
              )}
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
              {outUrl ? (
                <div className="ws-drop-body">
                  <audio controls src={outUrl} style={{ width: '100%' }} />
                  <canvas ref={outCanvas} width={900} height={120} style={{ width: '100%', height: 120, display: 'block', borderRadius: 10, background: 'var(--field)' }} />
                  <div className="tk-file-card">
                    <Icon name="file-text" size={16} />
                    <span>{outFile?.name}</span>
                    <small>{formatBytes(outFile?.blob.size ?? 0)}</small>
                  </div>
                  <button className="btn btn-primary ws-btn-full" type="button" onClick={tool.downloadResult}>
                    <Icon name="download" size={14} />{uiText(locale, '下载剪辑结果', 'Download clip')}
                  </button>
                </div>
              ) : (
                <WsEmpty icon="play" title={tool.busy ? c.running : c.emptyResultTitle} body={uiText(locale, '剪辑后的 WAV 会显示在这里。', 'The trimmed WAV appears here.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '剪辑范围', 'Trim range')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="start" />
            <FieldControl tool={tool} locale={locale} name="end" />
          </div>
          {duration > 0 && <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '音频总时长', 'Source length')}: {duration.toFixed(2)}s</p>}
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{uiText(locale, '下载 WAV', 'Download WAV')}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '结束时间超过音频时长时会自动截到末尾，修改起止时间后自动重新剪辑。', 'An end time past the clip length is clamped to the end. The clip is regenerated when you change the range.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
