'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Waveform Viewer: audio player on the left, generated waveform PNG on the right. */
export default function AudioWaveformPage({ locale }: PageProps) {
  const tool = useTool('audio-waveform');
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
  const title = toolTitle(TOOL_MAP.get('audio-waveform')!, locale);
  const hasFile = Boolean(file);

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : outFile ? 'ok' : undefined}>
        {tool.error ? tool.error : outFile ? `${outFile.name} · ${formatBytes(outFile.blob.size)}` : tool.busy ? c.running : c.dropHint}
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
                hint={uiText(locale, '自动生成 1200×320 的波形 PNG', 'Generates a 1200×320 waveform PNG automatically')}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {srcUrl && (
                <audio controls src={srcUrl} style={{ width: '100%' }} />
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
                  <div className="ws-preview-fill" style={{ background: '#0b1f66', border: 0 }}>
                    <img src={outUrl} alt={outFile?.name ?? title} style={{ width: '100%', maxHeight: 'none', boxShadow: 'none' }} />
                  </div>
                  <div className="tk-file-card">
                    <Icon name="image" size={16} />
                    <span>{outFile?.name}</span>
                    <small>1200×320 PNG</small>
                  </div>
                  <button className="btn btn-primary ws-btn-full" type="button" onClick={tool.downloadResult}>
                    <Icon name="download" size={14} />{uiText(locale, '下载波形图', 'Download waveform')}
                  </button>
                </div>
              ) : (
                <WsEmpty icon="image" title={tool.busy ? c.running : c.emptyResultTitle} body={uiText(locale, '生成的波形图会显示在这里。', 'The generated waveform image appears here.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '波形图', 'Waveform')}>
          <p className="ws-aside-hint">{uiText(locale, '取每个像素列内的最小和最大振幅，画成 1200×320 的深蓝底 PNG。', 'Draws the min and max amplitude of each pixel column as a 1200×320 PNG on a dark blue background.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{uiText(locale, '下载 PNG', 'Download PNG')}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <dl className="ws-about"><div><dt>ID</dt><dd className="mono">audio-waveform</dd></div><div><dt>{c.inputType}</dt><dd>Audio</dd></div><div><dt>{c.outputType}</dt><dd>PNG</dd></div></dl>
        </WsSection>
      </WsAside>
    </>
  );
}
