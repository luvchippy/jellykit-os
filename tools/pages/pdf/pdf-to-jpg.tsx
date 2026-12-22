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

/** PDF to JPG: one large selected-page preview plus a compact JPG page list. */
export default function PdfToJpgPage({ locale }: PageProps) {
  const tool = useTool('pdf-to-jpg');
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
  const title = toolTitle(TOOL_MAP.get('pdf-to-jpg')!, locale);
  const total = (resultFiles ?? []).reduce((sum, f) => sum + f.blob.size, 0);
  const current = resultFiles?.[picked];
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : resultFiles?.length ? 'ok' : undefined}>
        {tool.error ? tool.error : resultFiles?.length ? `${picked + 1} / ${resultFiles.length} · ${formatBytes(total)} · JPEG` : c.dropHint}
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
                <div className="ws-drop-body">
                  <div style={{ flex: 1, minHeight: 180, display: 'grid', placeItems: 'center', overflow: 'auto', padding: 10, borderRadius: 'var(--r)', border: '1px solid var(--edge)', background: 'var(--field)' }}>
                    <img src={urls[picked]} alt={current?.name ?? ''} style={{ maxWidth: '100%', maxHeight: 360, objectFit: 'contain', boxShadow: 'var(--sh)', borderRadius: 6 }} />
                  </div>
                  <div className="ws-filelist">
                    {resultFiles.map((f, i) => (
                      <div className="ws-file-row" key={f.name + i} style={i === picked ? { borderColor: 'var(--accent)' } : undefined}>
                        {urls[i] && <img src={urls[i]} alt="" style={{ width: 30, height: 40, objectFit: 'cover', borderRadius: 3, border: '1px solid var(--edge)', background: '#fff', flex: 'none' }} />}
                        <span className="ws-file-name" style={{ cursor: 'pointer' }} onClick={() => setPicked(i)}><b className="ws-file-index">{i + 1}</b>{f.name}</span>
                        <span className="ws-file-actions">
                          <span className="hint">{formatBytes(f.blob.size)}</span>
                          <button className="ws-mini-btn" type="button" onClick={() => setPicked(i)}>{uiText(locale, '查看', 'View')}</button>
                          <button className="ws-mini-btn" type="button" onClick={() => downloadBlob(f.blob, f.name)}>{c.download}</button>
                        </span>
                      </div>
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
        <WsSection title={specText(locale, 'Format')}>
          <div className="ws-fields">
            <div className="ws-result-row" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span className="tk-quiet">{specText(locale, 'Format')}</span><strong className="mono">JPEG</strong></div>
            <div className="ws-result-row" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span className="tk-quiet">{specText(locale, 'Pages')}</span><strong className="mono">{resultFiles?.length ?? 0}</strong></div>
            <div className="ws-result-row" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span className="tk-quiet">{specText(locale, 'Size')}</span><strong className="mono">{formatBytes(total)}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!resultFiles?.length} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.downloadAll}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '每一页渲染为一个 JPEG，列表按页序排列，点击可切换大图预览。', 'Each page is rendered as a JPEG in page order; click a row to switch the large preview.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
