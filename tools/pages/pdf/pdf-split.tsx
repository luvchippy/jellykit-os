'use client';

import { useEffect, useMemo, useState } from 'react';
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

/** Split PDF: preview the source, list every part with its own preview and download. */
export default function PdfSplitPage({ locale }: PageProps) {
  const tool = useTool('pdf-split');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const resultFiles = tool.result?.files;
  const [picked, setPicked] = useState(0);
  useEffect(() => { setPicked(0); }, [resultFiles]);
  const pickedFile = useMemo(() => {
    const part = resultFiles?.[picked];
    return part ? new File([part.blob], part.name, { type: 'application/pdf' }) : null;
  }, [resultFiles, picked]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-split')!, locale);
  const totalBytes = (resultFiles ?? []).reduce((sum, f) => sum + f.blob.size, 0);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : resultFiles?.length ? 'ok' : undefined}>
        {tool.error ? tool.error : resultFiles?.length ? `${resultFiles.length} ${uiText(locale, '个文件', 'files')} · ${formatBytes(totalBytes)}` : c.dropHint}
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
              meta={resultFiles?.length ? `${resultFiles.length} ${uiText(locale, '个文件', 'files')}` : tool.busy ? c.running : undefined}
              tools={resultFiles?.length ? (
                <button className="ws-icon-btn" type="button" title={c.downloadAll} aria-label={c.downloadAll} onClick={tool.downloadResult}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {resultFiles?.length ? (
                <div className="ws-drop-body">
                  <div className="ws-filelist">
                    {resultFiles.map((part, i) => (
                      <div className="ws-file-row" key={part.name + i} style={i === picked ? { borderColor: 'var(--accent)' } : undefined}>
                        <span className="ws-file-name"><b className="ws-file-index">{i + 1}</b><Icon name="file-text" size={14} />{part.name}</span>
                        <span className="ws-file-actions">
                          <span className="hint">{formatBytes(part.blob.size)}</span>
                          <button className="ws-mini-btn" type="button" onClick={() => setPicked(i)}>{uiText(locale, '预览', 'Preview')}</button>
                          <button className="ws-mini-btn" type="button" onClick={() => downloadBlob(part.blob, part.name)}>{c.download}</button>
                        </span>
                      </div>
                    ))}
                  </div>
                  {pickedFile && <div className="ws-pdf-preview"><PdfPreview file={pickedFile} /></div>}
                </div>
              ) : (
                <WsEmpty icon="file-text" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Ranges (1-3;4-6, leave empty for every page)')}>
          <FieldControl tool={tool} locale={locale} name="ranges" hint={uiText(locale, '用分号分隔多份，如 1-3;4-6；留空则按每一页拆成一个文件。', 'Separate parts with a semicolon, e.g. 1-3;4-6. Leave empty to split every page into its own file.')} />
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!resultFiles?.length} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.downloadAll}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '每一份结果都可以单独预览和下载，点击列表中的“预览”切换。', 'Every part can be previewed and downloaded on its own; click Preview to switch.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
