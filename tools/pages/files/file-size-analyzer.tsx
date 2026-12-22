'use client';

import { useRef, type ChangeEvent } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { Card, Center, PageProps, ResultPre, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** File Size Analyzer: stat cards and a proportional bar list of the biggest files, plus a folder picker. */
export default function FileSizeAnalyzerPage({ locale }: PageProps) {
  const tool = useTool('file-size-analyzer');
  const c = wsCopy(locale);
  const t = (zh: string, en: string) => uiText(locale, zh, en);
  const fileRef = useRef<HTMLInputElement>(null);
  const dirRef = useRef<HTMLInputElement>(null);
  if (!tool.spec) return <ToolLoading />;
  const files = tool.files;
  const total = files.reduce((sum, f) => sum + f.size, 0);
  const sorted = [...files].sort((a, b) => b.size - a.size);
  const largest = sorted[0];
  const maxSize = largest?.size || 1;
  const avg = files.length ? total / files.length : 0;
  const out = tool.result?.text ?? '';
  const title = toolTitle(TOOL_MAP.get('file-size-analyzer')!, locale);
  const hasFiles = files.length > 0;
  const status = tool.error ? tool.error : hasFiles ? files.length + ' ' + t('个文件', 'files') + ' · ' + formatBytes(total) : c.dropHint;

  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    if (picked.length) tool.addFiles(picked);
    e.target.value = '';
  };

  const pickers = (
    <>
      <input ref={fileRef} type="file" multiple accept="*/*" className="sr-only" onChange={onPick} />
      <input
        ref={(el) => { dirRef.current = el; if (el) { el.setAttribute('webkitdirectory', ''); el.setAttribute('directory', ''); } }}
        type="file"
        multiple
        className="sr-only"
        onChange={onPick}
      />
    </>
  );

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : hasFiles && out ? 'ok' : undefined}>{status}</ToolStatus>
      <Center wide>
        {!hasFiles ? (
          <Card title={title}>
            <div className="ws-drop-body ws-drop-body--hero">
              <DropZone accept="*/*" multiple label={c.dropLabel} hint={t('拖入整个文件夹或任意多个文件', 'Drop a folder or any number of files')} onFiles={(picked) => tool.addFiles(picked)} />
            </div>
            <div className="tk-actions-row" style={{ padding: '0 16px 16px', justifyContent: 'center' }}>
              <button className="btn" type="button" onClick={() => dirRef.current?.click()}><Icon name="folder" size={14} />{t('选择文件夹', 'Choose folder')}</button>
            </div>
          </Card>
        ) : (
          <>
            <Card
              title={title}
              meta={files.length + ' ' + t('个文件', 'files') + ' · ' + formatBytes(total)}
              tools={(
                <div className="tk-actions-row">
                  <button className="ws-mini-btn" type="button" onClick={() => fileRef.current?.click()}><Icon name="plus" size={12} />{t('添加文件', 'Add files')}</button>
                  <button className="ws-mini-btn" type="button" onClick={() => dirRef.current?.click()}><Icon name="folder" size={12} />{t('选择文件夹', 'Choose folder')}</button>
                  <button className="ws-mini-btn" type="button" onClick={tool.clear}>{c.remove}</button>
                </div>
              )}
            >
              <div className="tk-metrics" style={{ padding: 16 }}>
                <div className="tk-metric"><span>{t('文件数', 'Files')}</span><strong>{files.length}</strong></div>
                <div className="tk-metric"><span>{t('总大小', 'Total size')}</span><strong>{formatBytes(total)}</strong></div>
                <div className="tk-metric"><span>{t('最大文件', 'Largest file')}</span><strong>{largest ? formatBytes(largest.size) : '—'}</strong><small>{largest?.name ?? ''}</small></div>
                <div className="tk-metric"><span>{t('平均大小', 'Average size')}</span><strong>{formatBytes(avg)}</strong></div>
              </div>
            </Card>
            <Card title={t('占用空间最大的文件', 'Largest files')} meta={sorted.length > 100 ? t('仅显示前 100 个文件', 'Showing the first 100 files') : undefined}>
              <div style={{ padding: '4px 14px 12px' }}>
                {sorted.slice(0, 100).map((file, i) => (
                  <div key={file.name + i} style={{ display: 'grid', gap: 5, padding: '8px 0', borderBottom: '1px solid var(--edge)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, fontSize: 12.5 }}>
                      <span className="ws-file-name"><b className="ws-file-index">{i + 1}</b><Icon name="file-text" size={14} />{file.name}</span>
                      <span className="mono" style={{ flex: 'none' }}>{formatBytes(file.size)} · {total ? ((file.size / total) * 100).toFixed(1) : '0'}%</span>
                    </div>
                    <div style={{ height: 6, borderRadius: 99, background: 'var(--surface-2)', overflow: 'hidden' }}>
                      <div style={{ width: Math.max(2, (file.size / maxSize) * 100) + '%', height: '100%', background: 'var(--accent)' }} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
            <Card title={t('引擎报告', 'Report')}>
              <ResultPre>{out}</ResultPre>
            </Card>
          </>
        )}
        {pickers}
      </Center>
    </>
  );
}