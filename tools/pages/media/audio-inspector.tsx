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
import { PageProps, ResultPre, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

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

function paintWave(canvas: HTMLCanvasElement | null, buffer: AudioBuffer) {
  if (!canvas) return;
  const w = canvas.width;
  const h = canvas.height;
  const g = canvas.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, w, h);
  const accent = getComputedStyle(canvas).getPropertyValue('--accent').trim() || '#3554f5';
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

/** Audio Inspector: decoding stats presented as tiles beside the player and waveform. */
export default function AudioInspectorPage({ locale }: PageProps) {
  const tool = useTool('audio-inspector');
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const srcCanvas = useRef<HTMLCanvasElement | null>(null);
  const file = tool.files[0];
  const out = tool.result?.text ?? '';

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    let alive = true;
    if (!file) return;
    decodeAudioFile(file).then((buf) => { if (alive) paintWave(srcCanvas.current, buf); }).catch(() => {});
    return () => { alive = false; };
  }, [file]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('audio-inspector')!, locale);
  const hasFile = Boolean(file);
  const map: Record<string, string> = {};
  for (const line of out.split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) map[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  const channels = map.channels ?? '—';
  const rate = map['sample rate'] ?? '—';
  const duration = map.duration ?? '—';

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy export />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `${duration} · ${rate} · ${channels} ${uiText(locale, '声道', 'channels')}` : tool.busy ? c.running : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '音频文件', 'Audio file')}
            meta={hasFile ? formatBytes(file!.size) : undefined}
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
                hint={uiText(locale, '检查格式、时长、采样率、声道和波形', 'Inspect format, duration, sample rate, channels and waveform')}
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
            <WsPanel title={title} meta={tool.busy ? c.running : out ? uiText(locale, '已解析', 'Decoded') : undefined}>
              {out ? (
                <div className="ws-drop-body">
                  <div className="tk-result-grid">
                    <div className="tk-result-tile"><span>{uiText(locale, '时长', 'Duration')}</span><strong className="mono">{duration}</strong></div>
                    <div className="tk-result-tile"><span>{uiText(locale, '采样率', 'Sample rate')}</span><strong className="mono">{rate}</strong></div>
                    <div className="tk-result-tile"><span>{uiText(locale, '声道数', 'Channels')}</span><strong className="mono">{channels}</strong></div>
                    <div className="tk-result-tile"><span>{uiText(locale, '采样帧数', 'Frames')}</span><strong className="mono">{map.frames ?? '—'}</strong></div>
                    <div className="tk-result-tile tk-result-tile--wide"><span>{uiText(locale, '文件大小', 'File size')}</span><strong className="mono">{formatBytes(file!.size)} · {file!.type || uiText(locale, '未知类型', 'unknown type')}</strong></div>
                  </div>
                  <div className="tk-card">
                    <ResultPre>{out}</ResultPre>
                  </div>
                </div>
              ) : (
                <WsEmpty icon="search" title={tool.busy ? c.running : c.emptyResultTitle} body={uiText(locale, '音频信息会显示在这里。', 'Audio details appear here.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '文件信息', 'File details')}>
          <dl className="ws-about">
            <div><dt>{uiText(locale, '文件名', 'File name')}</dt><dd>{file?.name ?? '—'}</dd></div>
            <div><dt>{uiText(locale, '大小', 'Size')}</dt><dd>{file ? formatBytes(file.size) : '—'}</dd></div>
            <div><dt>{uiText(locale, '类型', 'Type')}</dt><dd>{file?.type || '—'}</dd></div>
          </dl>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn ws-btn-full" type="button" disabled={!out} onClick={() => void tool.copyResult()}>
            <Icon name={tool.copied ? 'check' : 'copy'} size={14} />{tool.copied ? c.copied : c.copy}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!out} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{uiText(locale, '导出文本', 'Export text')}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '解码在浏览器本地完成，用来读取格式、时长、采样率、声道数、帧数与波形。', 'Decoding runs locally in your browser to read format, duration, sample rate, channels, frame count and waveform.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
