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

/** Audio Joiner: ordered multi-file list, per-file preview player, joined WAV player and waveform. */
export default function AudioJoinerPage({ locale }: PageProps) {
  const tool = useTool('audio-joiner');
  const c = wsCopy(locale);
  const [sel, setSel] = useState(0);
  const [srcUrl, setSrcUrl] = useState('');
  const [outUrl, setOutUrl] = useState('');
  const outCanvas = useRef<HTMLCanvasElement | null>(null);
  const files = tool.files;
  const outFile = tool.result?.files?.[0];
  const activeIndex = files.length ? Math.min(sel, files.length - 1) : -1;
  const activeFile = activeIndex >= 0 ? files[activeIndex] : undefined;

  useEffect(() => {
    if (!activeFile) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(activeFile);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [activeFile]);

  useEffect(() => {
    if (!outFile) { setOutUrl(''); return; }
    const url = URL.createObjectURL(outFile.blob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [outFile]);

  useEffect(() => {
    let alive = true;
    if (!outFile) return;
    decodeAudioFile(outFile.blob).then((buf) => { if (alive) paintWave(outCanvas.current, buf); }).catch(() => {});
    return () => { alive = false; };
  }, [outFile]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('audio-joiner')!, locale);
  const hasFiles = files.length > 0;
  const move = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= files.length) return;
    const next = [...files];
    [next[index], next[target]] = [next[target], next[index]];
    tool.setFiles(next);
    setSel(target);
  };
  const removeAt = (index: number) => {
    tool.setFiles(files.filter((_, i) => i !== index));
    setSel((v) => Math.max(0, v >= index ? v - 1 : v));
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : outFile ? 'ok' : undefined}>
        {tool.error ? tool.error : outFile ? `${outFile.name} · ${formatBytes(outFile.blob.size)}` : tool.busy ? c.running : `${files.length} ${uiText(locale, '个音频', 'audio files')} · ${c.dropHint}`}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFiles ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '音频列表', 'Audio files')}
            meta={hasFiles ? `${files.length}` : undefined}
            tools={hasFiles ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.clear(); setSel(0); }}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFiles ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'audio/*'}
                multiple
                label={hasFiles ? uiText(locale, '继续添加音频', 'Add more audio') : uiText(locale, '拖入多个音频，或点击选择', 'Drop several audio files, or click to choose')}
                hint={uiText(locale, '按列表顺序拼接为一个 WAV', 'Concatenated into one WAV in list order')}
                onFiles={(picked) => tool.addFiles(picked)}
              />
              {hasFiles && (
                <div className="ws-filelist">
                  {files.map((f, i) => (
                    <div className="ws-file-row" key={f.name + i} onClick={() => setSel(i)} style={{ cursor: 'pointer', outline: i === activeIndex ? '1.5px solid var(--accent)' : undefined }}>
                      <span className="ws-file-name"><b className="ws-file-index">{i + 1}</b><Icon name="play" size={13} />{f.name}</span>
                      <span className="ws-file-actions">
                        <span className="hint">{formatBytes(f.size)}</span>
                        <button className="ws-mini-btn" type="button" disabled={i === 0} onClick={(e) => { e.stopPropagation(); move(i, -1); }} aria-label={uiText(locale, '上移', 'Move up')}>↑</button>
                        <button className="ws-mini-btn" type="button" disabled={i === files.length - 1} onClick={(e) => { e.stopPropagation(); move(i, 1); }} aria-label={uiText(locale, '下移', 'Move down')}>↓</button>
                        <button className="ws-mini-btn" type="button" onClick={(e) => { e.stopPropagation(); removeAt(i); }}>{c.remove}</button>
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {srcUrl && activeFile && (
                <div>
                  <p className="ws-aside-hint" style={{ marginBottom: 6 }}>{uiText(locale, '试听', 'Preview')}: {activeFile.name}</p>
                  <audio controls src={srcUrl} style={{ width: '100%' }} />
                </div>
              )}
            </div>
          </WsPanel>
          {hasFiles && (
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
                  <canvas ref={outCanvas} width={900} height={140} style={{ width: '100%', height: 140, display: 'block', borderRadius: 10, background: 'var(--field)' }} />
                  <div className="tk-file-card">
                    <Icon name="file-text" size={16} />
                    <span>{outFile?.name}</span>
                    <small>{formatBytes(outFile?.blob.size ?? 0)}</small>
                  </div>
                  <button className="btn btn-primary ws-btn-full" type="button" onClick={tool.downloadResult}>
                    <Icon name="download" size={14} />{uiText(locale, '下载合并结果', 'Download joined audio')}
                  </button>
                </div>
              ) : (
                <WsEmpty icon="play" title={tool.busy ? c.running : c.emptyResultTitle} body={uiText(locale, '合并后的 WAV 会显示在这里。', 'The joined WAV appears here.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '顺序', 'Order')}>
          <p className="ws-aside-hint">{uiText(locale, '文件按列表顺序首尾相接；点击列表中的文件可以试听，使用 ↑ ↓ 调整顺序。', 'Files are joined end to end in list order. Click a row to preview it and use ↑ ↓ to reorder.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{uiText(locale, '下载 WAV', 'Download WAV')}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <dl className="ws-about"><div><dt>ID</dt><dd className="mono">audio-joiner</dd></div><div><dt>{c.inputType}</dt><dd>{uiText(locale, '多个音频', 'Multiple audio files')}</dd></div><div><dt>{c.outputType}</dt><dd>WAV</dd></div></dl>
        </WsSection>
      </WsAside>
    </>
  );
}
