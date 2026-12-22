'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const VIDEO_STYLE = { width: '100%', maxHeight: '52vh', display: 'block', borderRadius: 10, background: '#000' } as const;

/** Video Thumbnails: build a contact-sheet style grid of JPEG stills from a clip. */
export default function VideoThumbnailsPage({ locale }: PageProps) {
  const tool = useTool('video-thumbnails');
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [thumbUrls, setThumbUrls] = useState<string[]>([]);
  const file = tool.files[0];
  const outFiles = tool.result?.files;

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!outFiles || !outFiles.length) { setThumbUrls([]); return; }
    const urls = outFiles.map((f) => URL.createObjectURL(f.blob));
    setThumbUrls(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [outFiles]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('video-thumbnails')!, locale);
  const hasFile = Boolean(file);
  const files = outFiles ?? [];
  const total = files.reduce((sum, f) => sum + f.blob.size, 0);

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : files.length ? 'ok' : undefined}>
        {tool.error ? tool.error : files.length ? `${files.length} ${uiText(locale, '张缩略图', 'thumbnails')} · ${formatBytes(total)}` : tool.busy ? c.running : hasFile ? c.running : c.dropHint}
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
              {file && srcUrl ? <div className="tk-preview"><video controls playsInline src={srcUrl} style={VIDEO_STYLE} /></div> : null}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel title={uiText(locale, '缩略图网格', 'Thumbnail grid')} meta={files.length ? `${files.length} ${uiText(locale, '张', 'items')}` : tool.busy ? c.running : undefined}>
              <div className="ws-drop-body">
                {files.length && thumbUrls.length ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 8 }}>
                    {files.map((f, i) => (
                      <figure key={f.name + i} style={{ margin: 0, border: '1px solid var(--edge)', borderRadius: 10, overflow: 'hidden', background: 'var(--surface)' }}>
                        <img src={thumbUrls[i]} alt={f.name} style={{ display: 'block', width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', background: 'var(--field)' }} />
                        <figcaption style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '6px 8px', fontSize: 11.5 }}>
                          <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
                          <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(f.blob, f.name)}>
                            <Icon name="download" size={13} />
                          </button>
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                ) : (
                  <WsEmpty icon="image" title={tool.busy ? c.running : c.emptyResultTitle} body={uiText(locale, '生成均匀分布的 JPEG 缩略图，可逐张下载或全部导出。', 'Generates evenly spaced JPEG stills you can download one by one or all at once.')} />
                )}
              </div>
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Thumbnails')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="count" />
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!hasFile || tool.busy} onClick={() => void tool.run()}>
            <Icon name="check" size={14} />{tool.busy ? c.running : c.apply}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!files.length} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.downloadAll}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
