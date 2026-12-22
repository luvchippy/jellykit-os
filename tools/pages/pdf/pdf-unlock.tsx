'use client';

import { useEffect, useMemo, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type EncState = 'checking' | 'open' | 'encrypted' | 'invalid';

/** Unlock PDF: verifies whether the file is encrypted before presenting the re-saved copy. */
export default function PdfUnlockPage({ locale }: PageProps) {
  const tool = useTool('pdf-unlock');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const out = tool.result?.files?.[0];
  const outFile = useMemo(() => (out ? new File([out.blob], out.name, { type: 'application/pdf' }) : null), [out]);
  const [encState, setEncState] = useState<EncState>('checking');

  useEffect(() => {
    if (!file) { setEncState('checking'); return; }
    let alive = true;
    setEncState('checking');
    file.arrayBuffer().then(async (buf) => {
      try {
        await PDFDocument.load(new Uint8Array(buf));
        if (alive) setEncState('open');
      } catch (e) {
        if (!alive) return;
        const message = e instanceof Error ? e.message : String(e);
        setEncState(/encrypt|password/i.test(message) ? 'encrypted' : 'invalid');
      }
    }).catch(() => { if (alive) setEncState('invalid'); });
    return () => { alive = false; };
  }, [file]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-unlock')!, locale);
  const encrypted = encState === 'encrypted';
  const engineNote = specText(locale, 'Note: pdf-lib cannot decrypt, this re-saves the file');
  const tone = tool.error ? 'error' : encrypted ? 'warn' : encState === 'open' && outFile ? 'ok' : undefined;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tone}>
        {tool.error
          ? tool.error
          : encrypted
            ? uiText(locale, '这个 PDF 已加密：内置引擎无法解密，请先在带密码的环境里移除密码。', 'This PDF is encrypted: the built-in engine cannot decrypt it. Remove the password in a PDF app first.')
            : encState === 'open' && outFile
              ? uiText(locale, '文件未加密，已重新保存一份无限制副本。', 'The file is not encrypted; a re-saved copy is ready.') + ` · ${formatBytes(outFile.size)}`
              : c.dropHint}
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
              meta={outFile ? formatBytes(outFile.size) : tool.busy || encState === 'checking' ? c.running : undefined}
              tools={!encrypted && outFile ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={tool.downloadResult}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {encrypted ? (
                <div className="ws-drop-body ws-result-pad">
                  <div className="ws-success-card" style={{ borderColor: 'color-mix(in srgb, var(--warning, #d97706) 40%, var(--edge))' }}>
                    <span className="ws-success-icon" style={{ color: 'var(--warning, #d97706)' }}><Icon name="lock" size={18} /></span>
                    <div>
                      <strong>{uiText(locale, '无法解密此 PDF', 'This PDF cannot be decrypted here')}</strong>
                      <p>{uiText(locale, '文件带有密码或加密标记。浏览器里的 pdf-lib 没有解密能力，继续导出可能仍需密码才能打开。', 'The file carries a password or encryption flag. pdf-lib in the browser cannot decrypt, so any exported copy may still ask for the password.')}</p>
                    </div>
                  </div>
                  {outFile && (
                    <div className="ws-file-row">
                      <span className="ws-file-name"><Icon name="file-text" size={14} />{outFile.name}</span>
                      <span className="ws-file-actions">
                        <span className="hint">{formatBytes(outFile.size)}</span>
                        <button className="ws-mini-btn" type="button" onClick={tool.downloadResult}>{c.download}</button>
                      </span>
                    </div>
                  )}
                </div>
              ) : encState === 'open' && outFile ? (
                <div className="ws-drop-body">
                  <div className="ws-success-card">
                    <span className="ws-success-icon"><Icon name="check" size={18} /></span>
                    <div><strong>{uiText(locale, '重新保存完成', 'Re-saved successfully')}</strong><p>{outFile.name} · {formatBytes(outFile.size)}</p></div>
                  </div>
                  <div className="ws-pdf-preview"><PdfPreview file={outFile} /></div>
                </div>
              ) : (
                <WsEmpty icon="shield" title={tool.busy || encState === 'checking' ? c.running : encState === 'invalid' ? uiText(locale, '无法读取这个 PDF', 'This PDF cannot be read') : c.emptyResultTitle} body={encState === 'invalid' ? uiText(locale, '文件可能已损坏，或不是有效的 PDF。', 'The file may be damaged or not a valid PDF.') : c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '加密检查', 'Encryption check')}>
          <div className="ws-fields">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span className="tk-quiet">{uiText(locale, '检测结果', 'Detection')}</span>
              <strong>
                {encState === 'checking' ? c.running : encState === 'encrypted' ? uiText(locale, '已加密', 'Encrypted') : encState === 'open' ? uiText(locale, '未加密', 'Not encrypted') : encState === 'invalid' ? uiText(locale, '无效文件', 'Invalid file') : '—'}
              </strong>
            </div>
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 8 }}>{engineNote}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile || encState === 'checking'} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{uiText(locale, '下载重存副本', 'Download re-saved copy')}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '仅能去除未加密 PDF 的编辑限制并重新保存；带打开密码的文件需要先解密。', 'Only unencrypted PDFs can be re-saved without restrictions; files with an open password must be decrypted first.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
