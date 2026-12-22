'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsEmpty, WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Duplicate File Finder: hash-grouped duplicates with reclaimable space, alongside the full file list. */
export default function DuplicateFilesPage({ locale }: PageProps) {
  const tool = useTool('duplicate-files');
  const c = wsCopy(locale);
  const t = (zh: string, en: string) => uiText(locale, zh, en);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const groups = out && out !== 'No duplicates' ? out.split('\n').filter(Boolean).map((line) => line.split(' == ')) : [];
  const dupNames: Record<string, boolean> = {};
  groups.forEach((names) => names.forEach((name) => { dupNames[name] = true; }));
  const sizeOf = (name: string) => tool.files.find((f) => f.name === name)?.size ?? 0;
  const reclaim = groups.reduce((sum, names) => sum + names.slice(1).reduce((s, name) => s + sizeOf(name), 0), 0);
  const hasFiles = tool.files.length > 0;
  const noDup = out === 'No duplicates';
  const status = tool.error ? tool.error : !hasFiles ? c.dropHint : tool.busy ? c.running : noDup ? t('没有重复文件', 'No duplicates found') : groups.length ? groups.length + ' ' + t('组重复', 'groups') + ' · ' + formatBytes(reclaim) + ' ' + t('可释放', 'reclaimable') : c.running;

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : hasFiles && out ? 'ok' : undefined}>{status}</ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFiles ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!hasFiles ? 'ws-panel--upload' : ''}
            title={t('文件', 'Files')}
            meta={hasFiles ? tool.files.length + ' ' + t('个文件', 'files') : undefined}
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
                  {tool.files.map((file, i) => (
                    <div className="ws-file-row" key={file.name + i}>
                      <span className="ws-file-name"><Icon name="file-text" size={14} />{file.name}</span>
                      <span className="ws-file-actions">
                        {out && dupNames[file.name] && <span className="ws-mini-btn" style={{ cursor: 'default' }}>{t('重复', 'Duplicate')}</span>}
                        <span className="hint">{formatBytes(file.size)}</span>
                        <button className="ws-mini-btn" type="button" onClick={() => tool.setFiles(tool.files.filter((_, idx) => idx !== i))}>{c.remove}</button>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </WsPanel>
          {hasFiles && (
            <WsPanel title={t('重复文件', 'Duplicates')} meta={groups.length ? groups.length + ' ' + t('组', 'groups') : undefined}>
              {!out ? (
                <WsEmpty icon="layers" title={tool.busy ? c.running : c.emptyResultTitle} body={t('按内容哈希比较，重复的文件分组会显示在这里。', 'Files are compared by content hash; duplicate groups appear here.')} />
              ) : noDup ? (
                <div className="ws-result-pad">
                  <div className="ws-success-card">
                    <span className="ws-success-icon"><Icon name="check" size={18} /></span>
                    <div><strong>{t('没有重复文件', 'No duplicates found')}</strong><p>{tool.files.length} {t('个文件的内容都不相同', 'files all have different content')}</p></div>
                  </div>
                </div>
              ) : (
                <div className="ws-result-pad ws-result-stack">
                  <div className="tk-result-grid">
                    <div className="tk-result-tile"><span>{t('重复组', 'Groups')}</span><strong>{groups.length}</strong></div>
                    <div className="tk-result-tile"><span>{t('可释放空间', 'Reclaimable')}</span><strong>{formatBytes(reclaim)}</strong></div>
                  </div>
                  {groups.map((names, gi) => (
                    <div key={gi} style={{ display: 'grid', gap: 6, padding: '10px', border: '1px solid var(--edge)', borderRadius: 'var(--r)', background: 'var(--surface)' }}>
                      <span className="hint">{t('重复组', 'Group')} {gi + 1} · {names.length} {t('个文件', 'files')} · {formatBytes(sizeOf(names[0]))}</span>
                      <div className="ws-filelist">
                        {names.map((name, ni) => (
                          <div className="ws-file-row" key={name + ni}>
                            <span className="ws-file-name"><Icon name="copy" size={14} />{name}</span>
                            <span className="hint">{formatBytes(sizeOf(name))}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </WsPanel>
          )}
        </div>
      </div>
    </>
  );
}