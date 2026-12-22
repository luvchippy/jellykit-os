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
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** PDF to Images: format + scale in the rail, rendered pages in a thumbnail gallery. */
export default function PdfToImagesPage({ locale }: PageProps) {
  const tool = useTool('pdf-to-images');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const resultFiles = tool.result?.files;
  const [urls, setUrls] = useState<string[]>([]);

  useEffect(() => {
    if (!resultFiles?.length) { setUrls([]); return; }
    const next = resultFiles.map((f) => URL.createObjectURL(f.blob));
    setUrls(next);
    return () => next.forEach((u) => URL.revokeObjectURL(u));
  }, [resultFiles]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-to-images')!, locale);
  const total = (resultFiles ?? []).reduce((sum, f) => sum + f.blob.size, 0);
  const scale = Number(tool.opts.scale ?? 20);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : resultFiles?.length ? 'ok' : undefined}>
        {tool.error ? tool.error : resultFiles?.length ? `${resultFiles.length} ${specText(locale, 'Pages')} · ${formatBytes(total)}` : c.dropHint}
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
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {file && <div className="ws-pdf-preview"><PdfPreview file={file} /></div>}
            </div>
          </WsPanel>
          {file && (
            <WsPanel
              title={title}
              meta={resultFiles?.length ? `${resultFiles.length} ${specText(locale, 'Pages')}` : tool.busy ? c.running : undefined}
              tools={resultFiles?.length ? (
                <button className="ws-icon-btn" type="button" title={c.downloadAll} aria-label={c.downloadAll} onClick={tool.downloadResult}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {resultFiles?.length ? (
                <div className="ws-result-pad">
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10 }}>
                    {resultFiles.map((f, i) => (
                      <div key={f.name + i} style={{ border: '1px solid var(--edge)', borderRadius: 'var(--r)', overflow: 'hidden', background: 'var(--surface)' }}>
                        {urls[i] && (
                          <a href={urls[i]} target="_blank" rel="noreferrer" style={{ display: 'block', background: 'var(--field)' }}>
                            <img src={urls[i]} alt={f.name} style={{ display: 'block', width: '100%', height: 170, objectFit: 'contain' }} />
                          </a>
                        )}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, padding: '6px 8px', fontSize: 11.5 }}>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
                          <button className="ws-mini-btn" type="button" onClick={() => downloadBlob(f.blob, f.name)}>{c.download}</button>
                        </div>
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
          <FieldControl tool={tool} locale={locale} name="format" />
        </WsSection>
        <WsSection title={specText(locale, 'Scale ×10')}>
          <FieldControl tool={tool} locale={locale} name="scale" />
          <div className="ws-seg" role="group" aria-label={specText(locale, 'Scale ×10')} style={{ marginTop: 8 }}>
            {([[10, '1×'], [20, '2×'], [30, '3×']] as [number, string][]).map(([value, label]) => (
              <button key={value} type="button" className="ws-seg-btn" data-on={scale === value} onClick={() => tool.setOpt('scale', value)}>{label}</button>
            ))}
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!resultFiles?.length} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.downloadAll}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
