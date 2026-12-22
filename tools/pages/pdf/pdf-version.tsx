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

interface VersionInfo {
  version: string;
  pages: number;
  encrypted: boolean;
  linearized: boolean;
  tagged: boolean;
  objStm: boolean;
  xrefStream: boolean;
  xmp: boolean;
}

/** PDF Version Checker: header-level checks for version, encryption, tagging and fast web view. */
export default function PdfVersionPage({ locale }: PageProps) {
  const tool = useTool('pdf-version');
  const c = wsCopy(locale);
  const file = tool.files[0];
  const [info, setInfo] = useState<VersionInfo | null>(null);
  const out = tool.result?.files?.[0];
  const outFile = useMemo(() => (out ? new File([out.blob], out.name, { type: 'application/pdf' }) : null), [out]);

  useEffect(() => {
    if (!file) { setInfo(null); return; }
    let alive = true;
    (async () => {
      const buf = await file.arrayBuffer();
      const text = new TextDecoder('latin1').decode(buf);
      let pages = 0;
      try {
        const doc = await PDFDocument.load(new Uint8Array(buf), { ignoreEncryption: true });
        pages = doc.getPageCount();
      } catch {
        pages = 0;
      }
      if (!alive) return;
      const header = /%PDF-(\d\.\d)/.exec(text.slice(0, 1024));
      setInfo({
        version: header?.[1] ?? '—',
        pages,
        encrypted: /\/Encrypt\b/.test(text),
        linearized: /\/Linearized\b/.test(text),
        tagged: /\/StructTreeRoot\b/.test(text),
        objStm: /\/ObjStm\b/.test(text),
        xrefStream: /\/Type\s*\/XRef\b/.test(text),
        xmp: /xmpmeta/.test(text),
      });
    })().catch(() => { if (alive) setInfo(null); });
    return () => { alive = false; };
  }, [file]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-version')!, locale);
  const yn = (value: boolean) => (value ? uiText(locale, '是', 'Yes') : uiText(locale, '否', 'No'));
  const checks: [string, boolean, 'good' | 'neutral' | 'warn'][] = info ? [
    [uiText(locale, '快速网页浏览', 'Fast web view'), info.linearized, info.linearized ? 'good' : 'neutral'],
    [uiText(locale, '带标签结构', 'Tagged structure'), info.tagged, info.tagged ? 'good' : 'neutral'],
    [uiText(locale, '加密', 'Encrypted'), info.encrypted, info.encrypted ? 'warn' : 'neutral'],
    [uiText(locale, '对象流', 'Object streams'), info.objStm, info.objStm ? 'good' : 'neutral'],
    [uiText(locale, '交叉引用流', 'XRef stream'), info.xrefStream, info.xrefStream ? 'good' : 'neutral'],
    [uiText(locale, 'XMP 元数据', 'XMP metadata'), info.xmp, info.xmp ? 'good' : 'neutral'],
  ] : [];
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={tool.error ? 'error' : info ? 'ok' : undefined}>
        {tool.error ? tool.error : info ? `PDF ${info.version} · ${info.pages} ${specText(locale, 'Pages')} · ${info.linearized ? uiText(locale, '可快速网页浏览', 'fast web view') : uiText(locale, '未线性化', 'not linearized')} · ${info.encrypted ? uiText(locale, '已加密', 'encrypted') : uiText(locale, '未加密', 'not encrypted')}` : c.dropHint}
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
              meta={info ? `PDF ${info.version}` : tool.busy ? c.running : undefined}
            >
              {info ? (
                <div className="ws-drop-body">
                  <div className="ws-stat-grid">
                    <div className="ws-stat"><span>{uiText(locale, '版本', 'Version')}</span><strong>PDF {info.version}</strong></div>
                    <div className="ws-stat"><span>{specText(locale, 'Pages')}</span><strong>{info.pages || '—'}</strong></div>
                    <div className="ws-stat"><span>{uiText(locale, '快速网页浏览', 'Fast web view')}</span><strong>{yn(info.linearized)}</strong></div>
                    <div className="ws-stat"><span>{uiText(locale, '标签', 'Tagged')}</span><strong>{yn(info.tagged)}</strong></div>
                  </div>
                  <div style={{ border: '1px solid var(--edge)', borderRadius: 'var(--r)', overflow: 'hidden' }}>
                    {checks.map(([label, value, tone]) => (
                      <div className="tk-result-row" key={label}>
                        <span>{label}</span>
                        <strong style={tone === 'good' ? { color: 'var(--success)' } : tone === 'warn' ? { color: 'var(--warning, #d97706)' } : { color: 'var(--ink-3)' }}>{yn(value)}</strong>
                      </div>
                    ))}
                  </div>
                  {outFile && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div className="ws-success-card">
                        <span className="ws-success-icon"><Icon name="check" size={18} /></span>
                        <div><strong>{uiText(locale, '已重新保存一份副本', 'Re-saved copy ready')}</strong><p>{outFile.name} · {formatBytes(outFile.size)}</p></div>
                      </div>
                      <div className="ws-file-row">
                        <span className="ws-file-name"><Icon name="file-text" size={14} />{outFile.name}</span>
                        <span className="ws-file-actions">
                          <span className="hint">{formatBytes(outFile.size)}</span>
                          <button className="ws-mini-btn" type="button" onClick={tool.downloadResult}>{c.download}</button>
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <WsEmpty icon="file-text" title={tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '检查结果', 'Check results')}>
          {checks.length ? (
            <div className="ws-fields">
              {checks.map(([label, value, tone]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13 }}>
                  <span className="tk-quiet">{label}</span>
                  <strong style={{ color: tone === 'good' ? 'var(--success)' : tone === 'warn' ? 'var(--warning, #d97706)' : 'var(--ink-3)' }}>{yn(value)}</strong>
                </div>
              ))}
            </div>
          ) : <p className="ws-aside-hint">{c.emptyResultBody}</p>}
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outFile} onClick={tool.downloadResult}>
            <Icon name="download" size={14} />{uiText(locale, '下载重存副本', 'Download re-saved copy')}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '版本与特性从文件头及字典标记读取；“可快速网页浏览”对应 PDF 的线性化（Linearized）标记。', 'Version and features come from the file header and dictionary markers; fast web view means the Linearized flag.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
