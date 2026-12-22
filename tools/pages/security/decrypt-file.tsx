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

const IMAGE_NAME = /\.(png|jpe?g|gif|webp|bmp|svg|avif)$/i;

/** Decrypt File: drop a .jk1 file, enter the passphrase, preview the restored file. */
export default function DecryptFilePage({ locale }: PageProps) {
  const tool = useTool('decrypt-file');
  const c = wsCopy(locale);
  const [outUrl, setOutUrl] = useState('');
  const file = tool.files[0];
  const outFile = tool.result?.files?.[0];

  useEffect(() => {
    if (!outFile) { setOutUrl(''); return; }
    const url = URL.createObjectURL(outFile.blob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [outFile]);

  if (!tool.spec) return <ToolLoading />;
  const hasFile = Boolean(file);
  const error = tool.error || (tool.result?.tone === 'error' ? tool.result.text ?? '' : '');
  const isImage = Boolean(outFile && (outFile.blob.type.startsWith('image/') || IMAGE_NAME.test(outFile.name)));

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
            title={uiText(locale, '加密文件', 'Encrypted file')}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? '.jk1,text/plain'}
                label={hasFile ? uiText(locale, '换一个文件', 'Choose another file') : c.dropLabel}
                hint={hasFile ? undefined : uiText(locale, '选择用“文件加密”生成的 .jk1 文件', 'Choose a .jk1 file created by Encrypt File')}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {hasFile && (
                <div className="tk-file-card">
                  <Icon name="lock" size={16} />
                  <span>{file!.name}</span>
                  <small>{formatBytes(file!.size)}</small>
                </div>
              )}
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
                      <strong>{uiText(locale, '解密完成', 'Decrypted')}</strong>
                      <p>{outFile.name} · {formatBytes(outFile.blob.size)}</p>
                    </div>
                  </div>
                  {isImage && outUrl ? (
                    <div className="ws-preview-fill"><img src={outUrl} alt={outFile.name} /></div>
                  ) : (
                    <div className="tk-file-card">
                      <Icon name="file-text" size={16} />
                      <span>{outFile.name}</span>
                      <small>{formatBytes(outFile.blob.size)}</small>
                    </div>
                  )}
                  <button className="btn btn-primary ws-btn-full" type="button" onClick={tool.downloadResult}>
                    <Icon name="download" size={14} />{c.download}
                  </button>
                </div>
              ) : (
                <WsEmpty
                  icon="lock"
                  title={tool.busy ? c.running : c.emptyResultTitle}
                  body={uiText(locale, '输入加密时使用的口令，文件会自动还原。', 'Enter the passphrase used to encrypt it and the file is restored automatically.')}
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
          <p className="ws-aside-hint">{uiText(locale, '口令错误或文件损坏时不会输出任何内容。', 'A wrong passphrase or corrupt file produces no output.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
