'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const PRESETS = [6, 10, 16, 24, 40];

/** Pixelate Image: the whole picture becomes chunky pixel art; pick a block size or a preset. */
export default function PixelArtMakerPage({ locale }: PageProps) {
  const tool = useTool('pixel-art-maker');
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
  const title = toolTitle(TOOL_MAP.get('pixel-art-maker')!, locale);
  const hasFile = Boolean(file);
  const accept = tool.spec.accept ?? 'image/*';
  const size = Number(tool.opts.size) || 12;
  const pick = (picked: File[]) => { if (picked[0]) tool.setFiles([picked[0]]); };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : outFile ? 'ok' : undefined}>
        {tool.error ? tool.error : outFile ? `${outFile.name} · ${size}px blocks · ${formatBytes(outFile.blob.size)}` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '原图', 'Original')}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              {!hasFile && <DropZone accept={accept} label={c.dropLabel} hint={c.dropHint} onFiles={pick} />}
              {hasFile && srcUrl && (
                <>
                  <div className="ws-preview-fill"><img src={srcUrl} alt={file!.name} /></div>
                  <div className="ws-inline-drop">
                    <DropZone accept={accept} label={uiText(locale, '更换图片', 'Replace image')} hint={c.dropHint} onFiles={pick} />
                  </div>
                </>
              )}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel
              title={uiText(locale, '像素风', 'Pixel art')}
              meta={outFile ? formatBytes(outFile.blob.size) : tool.busy ? c.running : undefined}
              tools={outFile ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={tool.downloadResult}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outUrl ? (
                <div className="ws-drop-body">
                  <div className="ws-preview-fill"><img className="tk-canvas--pixelated" src={outUrl} alt={title} /></div>
                </div>
              ) : (
                <WsEmpty icon="palette" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Pixel size')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="size" />
            <div className="ws-seg ws-seg--wrap" role="radiogroup" aria-label={specText(locale, 'Pixel size')}>
              {PRESETS.map((n) => (
                <button key={n} type="button" role="radio" aria-checked={size === n} className="ws-seg-btn" data-on={size === n} onClick={() => tool.setOpt('size', n)}>{n}</button>
              ))}
            </div>
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '数值越大，方块越粗、像素感越强。', 'Higher values make chunkier blocks and a stronger pixel look.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
