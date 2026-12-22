'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Encrypt File: file drop with a live passphrase and a .jk1 output card. */
export default function EncryptFilePage({ locale }: PageProps) {
  const tool = useTool('encrypt-file');
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const file = tool.files[0];
  const outFile = tool.result?.files?.[0];

  useEffect(() => {
    if (!file || !file.type.startsWith('image/')) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!tool.spec) return <ToolLoading />;
  const hasFile = Boolean(file);
  const error = tool.error || (tool.result?.tone === 'error' ? tool.result.text ?? '' : '');

  return (
    <>
      <ToolActions tool={tool} locale={locale} copy={false} />
      <ToolStatus tone={error ? 'error' : outFile ? 'ok' : undefined}>
        {error ? error : outFile ? `${outFile.name} · ${formatBytes(outFile.blob.size)}` : tool.busy ? c.running : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!hasFile ? 'ws-panel--upload' : ''}
            title={uiText(locale, '文件', 'File')}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? '*/*'}
                label={hasFile ? uiText(locale, '换一个文件', 'Choose another file') : c.dropLabel}
                hint={c.dropHint}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {hasFile && (
                <div className="tk-file-card">
                  <Icon name="file-text" size={16} />
                  <span>{file!.name}</span>
                  <small>{formatBytes(file!.size)}</small>
                </div>
              )}
              {srcUrl ? <div className="ws-preview-fill"><img src={srcUrl} alt={file?.name ?? ''} /></div> : null}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel
              title={c.result}
              meta={outFile ? formatBytes(outFile.blob.size) : tool.busy ? c.running : undefined}
              tools={outFile ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={tool.downloadResult}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {error ? (
                <div className="ws-result-pad"><div className="notice" data-tone="error">{error}</div></div>
              ) : outFile ? (
                <div className="ws-result-pad ws-result-stack">
                  <div className="ws-success-card">
                    <span className="ws-success-icon"><Icon name="check" size={18} /></span>
                    <div>
                      <strong>{uiText(locale, '加密完成', 'Encrypted')}</strong>
                      <p>{outFile.name} · {formatBytes(outFile.blob.size)}</p>
                    </div>
                  </div>
                  <div className="tk-file-card">
                    <Icon name="lock" size={16} />
                    <span>{outFile.name}</span>
                    <small>{formatBytes(outFile.blob.size)}</small>
                  </div>
                  <button className="btn btn-primary ws-btn-full" type="button" onClick={tool.downloadResult}>
                    <Icon name="download" size={14} />{c.download}
                  </button>
                </div>
              ) : (
                <WsEmpty
                  icon="lock"
                  title={tool.busy ? c.running : c.emptyResultTitle}
                  body={uiText(locale, '设置口令后会自动加密这个文件。', 'Set a passphrase and the file is encrypted automatically.')}
                />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Encryption')}>
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="password" />
          </div>
          <p className="ws-aside-hint">AES-256-GCM · PBKDF2-SHA-256 · 150,000</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '输出为 .jk1 文件，可用“文件解密”还原。', 'The output is a .jk1 file; restore it with Decrypt File.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
