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

/** Circle Crop: rounded-corner crop with a checkerboard preview so the transparent corners are visible. */
export default function CircleCropPage({ locale }: PageProps) {
  const tool = useTool('circle-crop');
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [outUrl, setOutUrl] = useState('');
  const file = tool.files[0];
  const outFile = tool.result?.files?.[0];
  const radius = Number(tool.opts.radius ?? 50);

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

  return (
    <>
      <ToolActions tool={tool} locale={locale} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : outFile ? 'ok' : undefined}>
        {tool.error ? tool.error : outFile ? outFile.name + ' · ' + formatBytes(outFile.blob.size) : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (file ? '' : ' ws-panes--single')}>
          <WsPanel
            title={uiText(locale, '原图', 'Original')}
            meta={file ? formatBytes(file.size) : undefined}
            tools={file ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (file ? '' : ' ws-drop-body--hero')}>
              <DropZone
                accept={tool.spec.accept ?? 'image/*'}
                label={file ? uiText(locale, '更换图片', 'Replace image') : uiText(locale, '拖入图片，或点击选择', 'Drop images, or click to choose')}
                hint={uiText(locale, '文件不会离开这台设备', 'Files stay on this device')}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {srcUrl ? <div className="ws-preview-fill"><img src={srcUrl} alt={file?.name ?? ''} /></div> : null}
            </div>
          </WsPanel>
          {file && (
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
                <div className="ws-drop-body"><div className="ws-preview-fill"><img src={outUrl} alt={outFile?.name ?? ''} /></div></div>
              ) : (
                <WsEmpty icon="image" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Radius %')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="radius" />
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '圆角按短边百分比计算，拉到 50% 就是正圆；棋盘格表示透明区域。', 'The radius is a share of the short side — 50% makes a full circle. The checkerboard shows transparency.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '输出为带透明通道的 PNG，可直接用作头像。', 'The result is a PNG with alpha, ready to use as an avatar.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
