'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** PDF to PNG: large selected-page canvas with a filmstrip of lossless page thumbnails. */
export default function PdfToPngPage({ locale }: PageProps) {
  const tool = useTool('pdf-to-png');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const resultFiles = tool.result?.files;
  const [urls, setUrls] = useState<string[]>([]);
  const [picked, setPicked] = useState(0);

  useEffect(() => { setPicked(0); }, [resultFiles]);
  useEffect(() => {
    if (!resultFiles?.length) { setUrls([]); return; }
    const next = resultFiles.map((f) => URL.createObjectURL(f.blob));
    setUrls(next);
    return () => next.forEach((u) => URL.revokeObjectURL(u));
  }, [resultFiles]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-to-png')!, locale);
  const total = (resultFiles ?? []).reduce((sum, f) => sum + f.blob.size, 0);
  const current = resultFiles?.[picked];
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : resultFiles?.length ? 'ok' : undefined}>
        {tool.error ? tool.error : resultFiles?.length ? `${picked + 1} / ${resultFiles.length} ${specText(locale, 'Pages')} · ${formatBytes(current?.blob.size ?? 0)} · PNG` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!file ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!file ? 'ws-panel--upload' : ''}
            title={uiText(locale, 'PDF 文件', 'PDF file')}
            meta={file ? formatBytes(file.size) : undefined}
            tools={file ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!file ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'application/pdf'}
                label={uiText(locale, '拖入 PDF 文件，或点击选择', 'Drop PDF files, or click to choose')}
                hint={c.dropHint}
                onFiles={(pickedFiles) => { if (pickedFiles[0]) tool.setFiles([pickedFiles[0]]); }}
              />
              {file && <div className="ws-pdf-preview"><PdfPreview file={file} /></div>}
            </div>
          </WsPanel>
          {file && (
            <WsPanel
              title={title}
              meta={resultFiles?.length ? `${resultFiles.length} ${specText(locale, 'Pages')}` : tool.busy ? c.running : undefined}
              tools={current ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(current.blob, current.name)}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {resultFiles?.length && urls[picked] ? (
                <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
                  <div style={{ flex: 1, minHeight: 0, overflow: 'auto', display: 'grid', placeItems: 'center', padding: 12, background: 'var(--field)' }}>
                    <img src={urls[picked]} alt={current?.name ?? ''} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', background: '#fff', boxShadow: 'var(--sh)', borderRadius: 4 }} />
                  </div>
                  <div style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '8px 10px', borderTop: '1px solid var(--edge)', flex: 'none' }}>
                    {resultFiles.map((f, i) => (
                      <button key={f.name + i} type="button" onClick={() => setPicked(i)} aria-label={f.name} title={f.name} style={{ flex: 'none', padding: 3, borderRadius: 6, border: i === picked ? '2px solid var(--accent)' : '1px solid var(--edge)', background: '#fff', cursor: 'pointer' }}>
                        {urls[i] && <img src={urls[i]} alt="" style={{ display: 'block', width: 46, height: 60, objectFit: 'contain' }} />}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <WsEmpty icon="image" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Pages')}>
          {resultFiles?.length ? (
            <div className="ws-fields">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span className="tk-quiet">{specText(locale, 'Pages')}</span><strong className="mono">{picked + 1} / {resultFiles.length}</strong></div>
              <input className="ws-range" type="range" min={1} max={resultFiles.length} value={picked + 1} aria-label={specText(locale, 'Pages')} onChange={(e) => setPicked(Number(e.target.value) - 1)} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span className="tk-quiet">{specText(locale, 'Size')}</span><strong className="mono">{formatBytes(total)}</strong></div>
            </div>
          ) : (
            <p className="ws-aside-hint">{c.emptyResultBody}</p>
          )}
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!resultFiles?.length} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.downloadAll}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '无损 PNG，底部胶片条可快速切换页面。', 'Lossless PNG pages; use the filmstrip below to switch pages quickly.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
