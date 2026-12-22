'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** EXIF Remover: re-encodes the photo on canvas without metadata; drop image, compare original and clean copy. */
export default function ExifRemoverPage({ locale }: PageProps) {
  const tool = useTool('exif-remover');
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
  const hasFile = Boolean(file);
  const error = tool.error || (tool.result?.tone === 'error' ? tool.result.text ?? '' : '');

  return (
    <>
      <ToolActions tool={tool} locale={locale} copy={false} />
      <ToolStatus tone={error ? 'error' : outFile ? 'ok' : undefined}>
        {error
          ? error
          : outFile
            ? `${outFile.name} · ${formatBytes(outFile.blob.size)} · ${uiText(locale, '已清除元数据', 'Metadata removed')}`
            : tool.busy
              ? c.running
              : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!hasFile ? 'ws-panel--upload' : ''}
            title={uiText(locale, '原始照片', 'Original photo')}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'image/*'}
                label={hasFile ? uiText(locale, '换一张照片', 'Choose another photo') : c.dropLabel}
                hint={hasFile ? undefined : uiText(locale, '支持 JPEG / PNG / WebP 等图片', 'JPEG, PNG, WebP and other images')}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {srcUrl ? <div className="ws-preview-fill"><img src={srcUrl} alt={file?.name ?? ''} /></div> : null}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel
              title={uiText(locale, '净化后的图片', 'Clean copy')}
              meta={outFile ? formatBytes(outFile.blob.size) : tool.busy ? c.running : undefined}
              tools={outFile ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={tool.downloadResult}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {error ? (
                <div className="ws-result-pad"><div className="notice" data-tone="error">{error}</div></div>
              ) : outFile ? (
                <div className="ws-drop-body">
                  <div className="ws-success-card">
                    <span className="ws-success-icon"><Icon name="check" size={18} /></span>
                    <div>
                      <strong>{uiText(locale, '已清除元数据', 'Metadata removed')}</strong>
                      <p>{outFile.name} · {formatBytes(outFile.blob.size)}</p>
                    </div>
                  </div>
                  {outUrl ? <div className="ws-preview-fill"><img src={outUrl} alt={outFile.name} /></div> : null}
                  <button className="btn btn-primary ws-btn-full" type="button" onClick={tool.downloadResult}>
                    <Icon name="download" size={14} />{c.download}
                  </button>
                </div>
              ) : (
                <WsEmpty
                  icon="image"
                  title={tool.busy ? c.running : c.emptyResultTitle}
                  body={uiText(locale, '图片会自动重新编码为不含 EXIF 的 PNG。', 'The photo is re-encoded as a PNG without EXIF data.')}
                />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">
            {uiText(locale, '像素会重新编码为 PNG，尺寸不变；原始文件不会被修改。', 'Pixels are re-encoded as PNG at the same dimensions; the original file is untouched.')}
          </p>
        </WsSection>
      </WsAside>
    </>
  );
}
