'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { formatBytes, downloadBlob } from '@/lib/format';
import { zipFiles } from '@/lib/ops/archive';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Batch Rename: live naming preview, a reorderable file list and a renamed ZIP export. */
export default function BatchRenamePage({ locale }: PageProps) {
  const tool = useTool('batch-rename');
  const c = wsCopy(locale);
  const t = (zh: string, en: string) => uiText(locale, zh, en);
  const [packing, setPacking] = useState(false);
  const [packed, setPacked] = useState('');
  const [zipError, setZipError] = useState('');
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const pattern = String(tool.opts.pattern ?? 'file-{n}');
  const ext = String(tool.opts.ext ?? '');
  const mapped = tool.files.map((file, i) => {
    const stem0 = file.name.replace(/\.[^.]+$/, '');
    const origExt = file.name.match(/\.[^.]+$/)?.[0] ?? '';
    const stem = pattern.replace('{n}', String(i + 1).padStart(2, '0')).replace('{name}', stem0);
    return { file, name: stem + (ext ? '.' + ext : origExt) };
  });
  const total = tool.files.reduce((sum, f) => sum + f.size, 0);
  const hasFiles = tool.files.length > 0;
  const zipLabel = t('下载 ZIP', 'Download ZIP');

  const makeZip = async () => {
    if (!mapped.length || packing) return;
    setPacking(true);
    setZipError('');
    setPacked('');
    try {
      const renamed = mapped.map(({ file, name }) => new File([file], name, { type: file.type, lastModified: file.lastModified }));
      const result = await zipFiles(renamed, 'renamed.zip');
      if (result[0]) {
        downloadBlob(result[0].blob, result[0].name);
        setPacked(result[0].name);
      }
    } catch (e) {
      setZipError(e instanceof Error ? e.message : String(e));
    } finally {
      setPacking(false);
    }
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!hasFiles || packing} onClick={() => void makeZip()}>
          <Icon name="download" size={14} />{packing ? c.running : zipLabel}
        </button>
      </ToolActions>
      <ToolStatus tone={tool.error || zipError ? 'error' : hasFiles && out ? 'ok' : undefined}>
        {tool.error || zipError ? (tool.error || zipError) : packing ? c.running : packed ? t('已打包', 'Packed') + ': ' + packed : hasFiles ? tool.files.length + ' ' + t('个文件', 'files') + ' · ' + formatBytes(total) : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFiles ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!hasFiles ? 'ws-panel--upload' : ''}
            title={t('文件', 'Files')}
            meta={hasFiles ? tool.files.length + ' · ' + formatBytes(total) : undefined}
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
                  {mapped.map(({ file, name }, i) => (
                    <div className="ws-file-row" key={file.name + i}>
                      <span className="ws-file-name"><b className="ws-file-index">{i + 1}</b><Icon name="file-text" size={14} />{file.name}</span>
                      <span className="ws-file-actions">
                        <span className="hint">→ {name} · {formatBytes(file.size)}</span>
                        <button className="ws-mini-btn" type="button" onClick={() => tool.setFiles(tool.files.filter((_, idx) => idx !== i))}>{c.remove}</button>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </WsPanel>
          {hasFiles && (
            <WsPanel title={t('命名预览', 'Rename preview')} meta={out ? tool.files.length + ' ' + t('个文件', 'files') : undefined}>
              {out ? (
                <div className="ws-result-pad ws-result-stack">
                  {packed && (
                    <div className="ws-success-card">
                      <span className="ws-success-icon"><Icon name="check" size={18} /></span>
                      <div><strong>{t('已打包', 'Packed')}</strong><p>{packed}</p></div>
                    </div>
                  )}
                  <div style={{ border: '1px solid var(--edge)', borderRadius: 'var(--r)', overflow: 'hidden' }}>
                    <pre className="tk-pre">{out}</pre>
                  </div>
                </div>
              ) : (
                <WsEmpty icon="wand" title={tool.busy ? c.running : c.emptyResultTitle} body={t('选择文件并设置命名规则后，预览会显示在这里。', 'Pick files and set a naming pattern to see the preview.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={t('命名规则', 'Naming rule')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="pattern" hint={t('{n} 为序号，{name} 为原文件名', '{n} is the index, {name} is the original name')} />
            <FieldControl tool={tool} locale={locale} name="ext" />
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!hasFiles || packing} onClick={() => void makeZip()}>
            <Icon name="download" size={14} />{packing ? c.running : zipLabel}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!out} onClick={() => void tool.copyResult()}>
            <Icon name={tool.copied ? 'check' : 'copy'} size={14} />{tool.copied ? c.copied : c.copy}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{t('文件名只在本地重命名并打包，原文件不会被修改。', 'Renaming and zipping happen locally; your original files are untouched.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}