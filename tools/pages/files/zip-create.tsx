'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** ZIP Creator: collects a file list, names the archive and builds it on Apply. */
export default function ZipCreatePage({ locale }: PageProps) {
  const tool = useTool('zip-create', { auto: false });
  const c = wsCopy(locale);
  const t = (zh: string, en: string) => uiText(locale, zh, en);
  if (!tool.spec) return <ToolLoading />;
  const files = tool.files;
  const total = files.reduce((sum, f) => sum + f.size, 0);
  const outFile = tool.result?.files?.[0];
  const outText = tool.result?.text;
  const outNote = tool.result?.note;
  const ratio = outFile && total > 0 ? Math.max(0, Math.round((1 - outFile.blob.size / total) * 100)) : 0;
  const hasFiles = files.length > 0;
  const title = toolTitle(TOOL_MAP.get('zip-create')!, locale);
  const status = tool.error ? tool.error : tool.busy ? c.running : outFile ? outFile.name + ' · ' + formatBytes(outFile.blob.size) : hasFiles ? files.length + ' ' + t('个文件', 'files') + ' · ' + formatBytes(total) : c.dropHint;

  return (
    <>
      <ToolActions tool={tool} locale={locale} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : outFile ? 'ok' : undefined}>{status}</ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFiles ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!hasFiles ? 'ws-panel--upload' : ''}
            title={hasFiles ? t('文件', 'Files') : title}
            meta={hasFiles ? files.length + ' · ' + formatBytes(total) : undefined}
            tools={hasFiles ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFiles ? ' ws-drop-body--hero' : '')}>
              <DropZone accept="*/*" multiple label={c.dropLabel} hint={c.dropHint} onFiles={(picked) => tool.addFiles(picked)} />
              {hasFiles && (
                <div className="ws-filelist">
                  {files.map((file, i) => (
                    <div className="ws-file-row" key={file.name + i}>
                      <span className="ws-file-name"><b className="ws-file-index">{i + 1}</b><Icon name="file-text" size={14} />{file.name}</span>
                      <span className="ws-file-actions">
                        <span className="hint">{formatBytes(file.size)}</span>
                        <button className="ws-mini-btn" type="button" onClick={() => tool.setFiles(files.filter((_, idx) => idx !== i))}>{c.remove}</button>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </WsPanel>
          {hasFiles && (
            <WsPanel title={t('压缩包', 'Archive')} meta={outFile ? formatBytes(outFile.blob.size) : undefined}>
              {outFile ? (
                <div className="ws-result-pad ws-result-stack">
                  <div className="ws-success-card">
                    <span className="ws-success-icon"><Icon name="check" size={18} /></span>
                    <div><strong>{outFile.name}</strong><p>{formatBytes(outFile.blob.size)} · {files.length} {t('个文件', 'files')}</p></div>
                  </div>
                  <div className="tk-result-grid">
                    <div className="tk-result-tile"><span>{t('文件数', 'Files')}</span><strong>{files.length}</strong></div>
                    <div className="tk-result-tile"><span>{t('压缩率', 'Compression ratio')}</span><strong>{ratio}%</strong></div>
                    <div className="tk-result-tile"><span>{t('原始大小', 'Original size')}</span><strong>{formatBytes(total)}</strong></div>
                    <div className="tk-result-tile"><span>{t('压缩后', 'Compressed')}</span><strong>{formatBytes(outFile.blob.size)}</strong></div>
                  </div>
                  <button className="btn btn-primary ws-btn-full" type="button" onClick={tool.downloadResult}>
                    <Icon name="download" size={14} />{c.download} {outFile.name}
                  </button>
                  {outNote && <p className="tk-note">{outNote}</p>}
                  {outText && (
                    <div style={{ border: '1px solid var(--edge)', borderRadius: 'var(--r)', overflow: 'hidden', background: 'var(--field)' }}>
                      <pre className="tk-pre">{outText}</pre>
                    </div>
                  )}
                </div>
              ) : (
                <WsEmpty icon="folder" title={tool.busy ? c.running : c.emptyResultTitle} body={t('点击应用生成 ZIP', 'Press Apply to build the ZIP')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.options}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="name" hint={t('所有文件会以原文件名打包', 'All files are stored under their original names')} />
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!hasFiles || tool.busy} onClick={() => void tool.run()}>
            <Icon name="layers" size={14} />{tool.busy ? c.running : c.apply}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{t('ZIP 在本机浏览器内生成，文件不会上传。', 'The ZIP is built in this browser; files are never uploaded.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}