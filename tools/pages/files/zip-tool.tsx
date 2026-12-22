'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type Preview = { kind: 'text'; text: string } | { kind: 'image'; url: string } | { kind: 'binary' } | null;

function guessMime(path: string): string {
  const ext = (path.match(/\.([^.]+)$/)?.[1] ?? '').toLowerCase();
  const map: Record<string, string> = {
    png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', svg: 'image/svg+xml', ico: 'image/x-icon',
    txt: 'text/plain', md: 'text/markdown', json: 'application/json', csv: 'text/csv', xml: 'application/xml', html: 'text/html', htm: 'text/html',
    css: 'text/css', js: 'application/javascript', ts: 'text/plain', yaml: 'text/yaml', yml: 'text/yaml', log: 'text/plain', ini: 'text/plain',
  };
  return map[ext] ?? '';
}

/** ZIP Extractor: lists archive entries with checkboxes, extracts the selection and previews the active file. */
export default function ZipToolPage({ locale }: PageProps) {
  const tool = useTool('zip-tool');
  const c = wsCopy(locale);
  const t = (zh: string, en: string) => uiText(locale, zh, en);
  const file = tool.files[0];
  const entries = tool.result?.files ?? [];
  const [checked, setChecked] = useState<boolean[]>([]);
  const [active, setActive] = useState(0);
  const [preview, setPreview] = useState<Preview>(null);

  useEffect(() => {
    setChecked(entries.map(() => true));
    setActive(0);
  }, [tool.result]);

  const activeEntry = entries[active] ?? entries[0];
  const activeBlob = activeEntry?.blob;
  const activeName = activeEntry?.name ?? '';
  useEffect(() => {
    if (!activeBlob) { setPreview(null); return; }
    let alive = true;
    let objectUrl = '';
    const mime = guessMime(activeName);
    if (mime.startsWith('image/')) {
      objectUrl = URL.createObjectURL(activeBlob);
      setPreview({ kind: 'image', url: objectUrl });
    } else if (mime.startsWith('text/') || mime === 'application/json' || mime === 'application/xml' || mime === 'application/javascript') {
      setPreview(null);
      activeBlob.text()
        .then((text) => { if (alive) setPreview({ kind: 'text', text: text.slice(0, 8000) }); })
        .catch(() => { if (alive) setPreview({ kind: 'binary' }); });
    } else {
      setPreview({ kind: 'binary' });
    }
    return () => { alive = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [activeBlob, activeName]);

  if (!tool.spec) return <ToolLoading />;
  const hasFile = Boolean(file);
  const totalUncompressed = entries.reduce((sum, entry) => sum + entry.blob.size, 0);
  const selectedCount = checked.filter(Boolean).length;
  const allChecked = entries.length > 0 && selectedCount === entries.length;
  const title = toolTitle(TOOL_MAP.get('zip-tool')!, locale);
  const status = tool.error ? tool.error : !hasFile ? c.dropHint : tool.busy ? c.running : entries.length ? entries.length + ' ' + t('个文件', 'files') + ' · ' + t('已选', 'selected') + ' ' + selectedCount : c.running;

  const toggle = (index: number, value: boolean) => {
    setChecked((prev) => {
      const next = prev.slice();
      next[index] = value;
      return next;
    });
  };
  const toggleAll = () => {
    setChecked(entries.map(() => !allChecked));
  };
  const downloadSelected = () => {
    entries.forEach((entry, i) => { if (checked[i]) downloadBlob(entry.blob, entry.name); });
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : hasFile && entries.length ? 'ok' : undefined}>{status}</ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!hasFile ? 'ws-panel--upload' : ''}
            title={hasFile ? t('压缩包内容', 'Archive contents') : title}
            meta={hasFile ? entries.length + ' ' + t('个条目', 'entries') : undefined}
            tools={hasFile ? (
              <div className="tk-actions-row">
                <button className="ws-mini-btn" type="button" disabled={!entries.length} onClick={toggleAll}>{allChecked ? t('取消全选', 'Select none') : t('全选', 'Select all')}</button>
                <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                  <Icon name="trash" size={15} />
                </button>
              </div>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone accept=".zip,application/zip" label={hasFile ? t('更换 ZIP 文件', 'Replace the ZIP') : t('拖入 ZIP 文件，或点击选择', 'Drop a ZIP file, or click to choose')} hint={c.dropHint} onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }} />
              {hasFile && entries.length > 0 && (
                <div className="ws-filelist">
                  {entries.map((entry, i) => (
                    <div className="ws-file-row" key={entry.name + i} style={{ borderColor: active === i ? 'var(--accent)' : undefined }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1, cursor: 'pointer' }}>
                        <input type="checkbox" checked={Boolean(checked[i])} onChange={(e) => toggle(i, e.target.checked)} />
                        <span className="ws-file-name" onClick={() => setActive(i)}><Icon name="file-text" size={14} />{entry.name}</span>
                      </label>
                      <span className="ws-file-actions">
                        <span className="hint">{formatBytes(entry.blob.size)}</span>
                        <button className="ws-mini-btn" type="button" onClick={() => downloadBlob(entry.blob, entry.name)}>{c.download}</button>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel title={t('提取', 'Extraction')} meta={file ? formatBytes(file.size) : undefined}>
              {!entries.length ? (
                <div className="ws-result-pad"><p className="tk-note">{tool.busy ? c.running : c.emptyResultTitle}</p></div>
              ) : (
                <div className="ws-result-pad ws-result-stack">
                  <div className="tk-result-grid">
                    <div className="tk-result-tile"><span>{t('条目', 'Entries')}</span><strong>{entries.length}</strong></div>
                    <div className="tk-result-tile"><span>{t('已选', 'Selected')}</span><strong>{selectedCount}</strong></div>
                    <div className="tk-result-tile"><span>{t('解压后大小', 'Total uncompressed')}</span><strong>{formatBytes(totalUncompressed)}</strong></div>
                    <div className="tk-result-tile"><span>{t('压缩包大小', 'Archive size')}</span><strong>{file ? formatBytes(file.size) : '—'}</strong></div>
                  </div>
                  <div className="tk-actions-row">
                    <button className="btn btn-primary" type="button" disabled={!selectedCount} onClick={downloadSelected}><Icon name="download" size={14} />{t('下载选中', 'Download selected')} ({selectedCount})</button>
                    <button className="btn" type="button" disabled={!entries.length} onClick={tool.downloadResult}><Icon name="download" size={14} />{c.downloadAll}</button>
                  </div>
                  {activeEntry && (
                    <div>
                      <p className="tk-note" style={{ marginBottom: 6 }}>{t('预览', 'Preview')} · {activeEntry.name}</p>
                      {preview === null ? (
                        <p className="tk-note">{c.running}</p>
                      ) : preview.kind === 'text' ? (
                        <div style={{ border: '1px solid var(--edge)', borderRadius: 'var(--r)', overflow: 'hidden', background: 'var(--field)' }}>
                          <pre className="tk-pre">{preview.text}</pre>
                        </div>
                      ) : preview.kind === 'image' ? (
                        <div className="ws-preview-fill"><img src={preview.url} alt={activeEntry.name} /></div>
                      ) : (
                        <p className="tk-note">{t('二进制文件，暂不提供内容预览。', 'Binary file — no content preview available.')}</p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </WsPanel>
          )}
        </div>
      </div>
    </>
  );
}