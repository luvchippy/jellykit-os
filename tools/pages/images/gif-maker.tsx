'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** GIF Maker: ordered image sequence → animated GIF, encoded locally with gifenc. */
export default function GifMakerPage({ locale }: PageProps) {
  const tool = useTool('gif-maker');
  const c = wsCopy(locale);
  const [outUrl, setOutUrl] = useState('');
  const outFile = tool.result?.files?.[0];

  useEffect(() => {
    if (!outFile) { setOutUrl(''); return; }
    const url = URL.createObjectURL(outFile.blob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [outFile]);

  if (!tool.spec) return <ToolLoading />;

  const move = (index: number, delta: number) => {
    const next = [...tool.files];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    tool.setFiles(next);
  };
  const hasFiles = tool.files.length > 0;

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply copy={false} />
      <ToolStatus tone={tool.error ? 'error' : outFile ? 'ok' : undefined}>
        {tool.error ? tool.error : outFile ? `${tool.files.length} ${uiText(locale, '帧', 'frames')} · ${formatBytes(outFile.blob.size)} · GIF` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFiles ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '图片帧', 'Frames')}
            meta={hasFiles ? `${tool.files.length}` : undefined}
            tools={hasFiles ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFiles ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'image/*'}
                multiple
                label={hasFiles ? uiText(locale, '继续添加图片', 'Add more images') : uiText(locale, '拖入图片帧，或点击选择', 'Drop image frames, or click to choose')}
                hint={uiText(locale, '按列表顺序播放，可多选', 'Played in list order — multi-select')}
                onFiles={(picked) => tool.addFiles(picked)}
              />
              {hasFiles && (
                <div className="ws-filelist">
                  {tool.files.map((file, index) => (
                    <div className="ws-file-row" key={file.name + index}>
                      <span className="ws-file-name"><Icon name="image" size={14} />{index + 1}. {file.name}</span>
                      <span className="hint">{formatBytes(file.size)}</span>
                      <button className="ws-mini-btn" type="button" title={uiText(locale, '上移', 'Move up')} aria-label={uiText(locale, '上移', 'Move up')} disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
                      <button className="ws-mini-btn" type="button" title={uiText(locale, '下移', 'Move down')} aria-label={uiText(locale, '下移', 'Move down')} disabled={index === tool.files.length - 1} onClick={() => move(index, 1)}>↓</button>
                      <button className="ws-mini-btn" type="button" title={c.remove} aria-label={c.remove} onClick={() => tool.setFiles(tool.files.filter((_, i) => i !== index))}><Icon name="close" size={13} /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </WsPanel>
          {hasFiles && (
            <WsPanel
              title={c.result}
              meta={outFile ? formatBytes(outFile.blob.size) : tool.busy ? c.running : undefined}
              tools={outFile ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={tool.downloadResult}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outUrl ? (
                <div className="ws-drop-body"><div className="ws-preview-fill"><img src={outUrl} alt={outFile?.name ?? 'GIF'} /></div></div>
              ) : (
                <WsEmpty icon="image" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '动画设置', 'Animation')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="delay" />
            <FieldControl tool={tool} locale={locale} name="width" />
            <FieldControl tool={tool} locale={locale} name="loop" />
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!hasFiles || tool.busy} onClick={() => void tool.run()}>
            <Icon name="check" size={14} />{tool.busy ? c.running : c.apply}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '帧会按列表顺序播放；每帧可单独设置延时，尺寸不同时会居中补白。', 'Frames play in list order; each frame uses the delay below and smaller frames are centred on a white canvas.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
