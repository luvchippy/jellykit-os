'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { unzipFile } from '@/lib/ops/archive';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface ZipEntry { size: number | null; path: string; dir: boolean; }
type Preview = { kind: 'text'; text: string } | { kind: 'image'; url: string } | { kind: 'binary' } | { kind: 'error'; message: string } | null;

function parseTree(text: string): ZipEntry[] {
  const entries: ZipEntry[] = [];
  text.split('\n').forEach((line) => {
    const m = line.match(/^\s*(<dir>|\d+)\s+(.+)$/);
    if (!m) return;
    if (m[1] === '<dir>') entries.push({ size: null, path: m[2], dir: true });
    else entries.push({ size: Number(m[1]), path: m[2], dir: false });
  });
  return entries;
}

function guessMime(path: string): string {
  const ext = (path.match(/\.([^.]+)$/)?.[1] ?? '').toLowerCase();
  const map: Record<string, string> = {
    png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', svg: 'image/svg+xml', ico: 'image/x-icon',
    txt: 'text/plain', md: 'text/markdown', json: 'application/json', csv: 'text/csv', xml: 'application/xml', html: 'text/html', htm: 'text/html',
    css: 'text/css', js: 'application/javascript', ts: 'text/plain', yaml: 'text/yaml', yml: 'text/yaml', log: 'text/plain', ini: 'text/plain',
  };
  return map[ext] ?? '';
}

/** Archive Browser: lists ZIP entries without extracting them and previews the selected entry in the browser. */
export default function ZipBrowserPage({ locale }: PageProps) {
  const tool = useTool('zip-browser');
  const c = wsCopy(locale);
  const t = (zh: string, en: string) => uiText(locale, zh, en);
  const file = tool.files[0];
  const [query, setQuery] = useState('');
  const [activePath, setActivePath] = useState('');
  const [preview, setPreview] = useState<Preview>(null);

  useEffect(() => { setActivePath(''); setQuery(''); setPreview(null); }, [file]);

  useEffect(() => {
    if (!file || !activePath) { setPreview(null); return; }
    let alive = true;
    let objectUrl = '';
    setPreview(null);
    (async () => {
      try {
        const tree = await unzipFile(file);
        const bytes = tree[activePath];
        if (!alive || !bytes) return;
        const mime = guessMime(activePath);
        if (mime.startsWith('image/')) {
          objectUrl = URL.createObjectURL(new Blob([bytes as unknown as BlobPart], { type: mime }));
          setPreview({ kind: 'image', url: objectUrl });
        } else if (mime.startsWith('text/') || mime === 'application/json' || mime === 'application/xml' || mime === 'application/javascript') {
          const text = new TextDecoder().decode(bytes.slice(0, 8000));
          setPreview({ kind: 'text', text: text + (bytes.length > 8000 ? '\n…' : '') });
        } else {
          setPreview({ kind: 'binary' });
        }
      } catch (e) {
        if (alive) setPreview({ kind: 'error', message: e instanceof Error ? e.message : String(e) });
      }
    })();
    return () => { alive = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [file, activePath]);

  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const entries = parseTree(out);
  const fileEntries = entries.filter((e) => !e.dir);
  const dirEntries = entries.filter((e) => e.dir);
  const totalBytes = fileEntries.reduce((sum, e) => sum + (e.size ?? 0), 0);
  const largest = fileEntries.reduce<ZipEntry | null>((best, e) => (!best || (e.size ?? 0) > (best.size ?? 0) ? e : best), null);
  const q = query.trim().toLowerCase();
  const visible = entries.filter((e) => !q || e.path.toLowerCase().includes(q));
  const hasFile = Boolean(file);
  const title = toolTitle(TOOL_MAP.get('zip-browser')!, locale);
  const status = tool.error ? tool.error : hasFile ? (out ? file!.name + ' · ' + fileEntries.length + ' ' + t('个文件', 'files') + ' · ' + formatBytes(totalBytes) : c.running) : c.dropHint;

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : hasFile && out ? 'ok' : undefined}>{status}</ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!hasFile ? 'ws-panel--upload' : ''}
            title={hasFile ? t('压缩包内容', 'Archive contents') : title}
            meta={hasFile ? entries.length + ' ' + t('个条目', 'entries') : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone accept=".zip,application/zip" label={hasFile ? t('更换 ZIP 文件', 'Replace the ZIP') : t('拖入 ZIP 文件，或点击选择', 'Drop a ZIP file, or click to choose')} hint={c.dropHint} onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }} />
              {hasFile && (
                <>
                  <input className="ws-input" type="search" value={query} placeholder={t('筛选压缩包内的文件…', 'Filter files in the archive…')} onChange={(e) => setQuery(e.target.value)} />
                  {visible.length === 0 ? (
                    <p className="tk-note">{t('没有匹配的条目', 'No entries match the filter')}</p>
                  ) : (
                    <div className="ws-filelist">
                      {visible.map((entry) => (entry.dir ? (
                        <div className="ws-file-row" key={'d:' + entry.path}>
                          <span className="ws-file-name"><Icon name="folder" size={14} />{entry.path}</span>
                          <span className="hint">dir</span>
                        </div>
                      ) : (
                        <button
                          key={'f:' + entry.path}
                          type="button"
                          className="ws-file-row"
                          onClick={() => setActivePath(entry.path)}
                          style={{
                            width: '100%',
                            cursor: 'pointer',
                            textAlign: 'start',
                            font: 'inherit',
                            color: 'inherit',
                            borderColor: entry.path === activePath ? 'var(--accent)' : undefined,
                            background: entry.path === activePath ? 'color-mix(in srgb, var(--accent) 12%, var(--surface))' : undefined,
                          }}
                        >
                          <span className="ws-file-name"><Icon name="file-text" size={14} />{entry.path}</span>
                          <span className="hint">{formatBytes(entry.size ?? 0)}</span>
                        </button>
                      )))}
                    </div>
                  )}
                </>
              )}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel title={t('预览与统计', 'Preview & stats')} meta={fileEntries.length + ' ' + t('个文件', 'files')}>
              <div className="ws-result-pad ws-result-stack">
                {!out ? (
                  <p className="tk-note">{tool.busy ? c.running : c.emptyResultTitle}</p>
                ) : entries.length === 0 ? (
                  <div style={{ border: '1px solid var(--edge)', borderRadius: 'var(--r)', overflow: 'hidden', background: 'var(--field)' }}>
                    <pre className="tk-pre">{out}</pre>
                  </div>
                ) : (
                  <>
                    <div className="tk-result-grid">
                      <div className="tk-result-tile"><span>{t('文件', 'Files')}</span><strong>{fileEntries.length}</strong></div>
                      <div className="tk-result-tile"><span>{t('文件夹', 'Folders')}</span><strong>{dirEntries.length}</strong></div>
                      <div className="tk-result-tile"><span>{t('解压后大小', 'Total uncompressed')}</span><strong>{formatBytes(totalBytes)}</strong></div>
                      <div className="tk-result-tile"><span>{t('最大文件', 'Largest file')}</span><strong>{largest ? formatBytes(largest.size ?? 0) : '—'}</strong><small>{largest?.path ?? ''}</small></div>
                    </div>
                    {!activePath ? (
                      <p className="tk-note">{t('点击左侧文件查看内容预览。', 'Select a file on the left to preview it.')}</p>
                    ) : preview === null ? (
                      <p className="tk-note">{c.running}</p>
                    ) : preview.kind === 'text' ? (
                      <div>
                        <p className="tk-note" style={{ marginBottom: 6 }}>{activePath}</p>
                        <div style={{ border: '1px solid var(--edge)', borderRadius: 'var(--r)', overflow: 'hidden', background: 'var(--field)' }}>
                          <pre className="tk-pre">{preview.text}</pre>
                        </div>
                      </div>
                    ) : preview.kind === 'image' ? (
                      <div className="ws-preview-fill"><img src={preview.url} alt={activePath} /></div>
                    ) : preview.kind === 'binary' ? (
                      <p className="tk-note">{t('二进制文件，暂不提供内容预览。', 'Binary file — no content preview available.')}</p>
                    ) : (
                      <div className="notice" data-tone="error">{preview.message}</div>
                    )}
                  </>
                )}
              </div>
            </WsPanel>
          )}
        </div>
      </div>
    </>
  );
}