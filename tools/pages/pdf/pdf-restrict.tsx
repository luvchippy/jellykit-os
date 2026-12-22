'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection, WsSwitch } from '@/components/Workspace';
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface LocalOut { name: string; blob: Blob }

/** Restrict PDF Permissions: AES-256-GCM container with an owner password and embedded permission flags. */
export default function PdfRestrictPage({ locale }: PageProps) {
  const tool = useTool('pdf-restrict', { auto: false });
  const c = wsCopy(locale);
  const file = tool.files[0];
  const [password, setPassword] = useState('');
  const [allowPrint, setAllowPrint] = useState(false);
  const [allowCopy, setAllowCopy] = useState(false);
  const [allowEdit, setAllowEdit] = useState(false);
  const [out, setOut] = useState<LocalOut | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { setOut(null); setError(''); }, [file]);

  const apply = async () => {
    if (!file) return;
    if (!password) { setError(uiText(locale, '请输入所有者密码', 'Enter an owner password')); return; }
    setBusy(true);
    setError('');
    try {
      const pdfBytes = new Uint8Array(await file.arrayBuffer());
      const payload = new Uint8Array(1 + pdfBytes.length);
      payload[0] = (allowPrint ? 1 : 0) | (allowCopy ? 2 : 0) | (allowEdit ? 4 : 0);
      payload.set(pdfBytes, 1);
      const enc = new TextEncoder();
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const material = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
      const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 210000, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
      const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, payload));
      const magic = enc.encode('JKPDF2');
      const bytes = new Uint8Array(magic.length + 1 + salt.length + iv.length + cipher.length);
      let offset = 0;
      bytes.set(magic, offset); offset += magic.length;
      bytes[offset++] = 1;
      bytes.set(salt, offset); offset += salt.length;
      bytes.set(iv, offset); offset += iv.length;
      bytes.set(cipher, offset);
      setOut({ name: file.name.replace(/\.pdf$/i, '') + '.jellypdf', blob: new Blob([bytes as unknown as BlobPart], { type: 'application/octet-stream' }) });
    } catch (e) {
      setOut(null);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-restrict')!, locale);
  const download = () => { if (out) downloadBlob(out.blob, out.name); };
  const err = error || tool.error;
  const flagText = (ok: boolean) => ok ? uiText(locale, '允许', 'Allowed') : uiText(locale, '禁止', 'Blocked');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!out} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={err ? 'error' : out ? 'ok' : undefined}>
        {err ? err : busy ? c.running : out ? `${uiText(locale, '受限容器', 'Restricted container')} · ${out.name} · ${formatBytes(out.blob.size)}` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!file ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!file ? 'ws-panel--upload' : ''}
            title={uiText(locale, 'PDF 文件', 'PDF file')}
            meta={file ? formatBytes(file.size) : undefined}
            tools={file ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.clear(); setOut(null); setError(''); }}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!file ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'application/pdf'}
                label={uiText(locale, '拖入 PDF 文件，或点击选择', 'Drop a PDF file, or click to choose')}
                hint={uiText(locale, '设置复制、编辑和打印权限，无需打开密码', 'Set copy, edit and print permissions without an open password')}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {file && <div className="ws-pdf-preview"><PdfPreview file={file} /></div>}
            </div>
          </WsPanel>
          {file && (
            <WsPanel
              title={title}
              meta={out ? formatBytes(out.blob.size) : busy ? c.running : undefined}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={download}>
                  <Icon name="shield" size={15} />
                </button>
              ) : undefined}
            >
              {out ? (
                <div className="ws-drop-body">
                  <div className="ws-success-card">
                    <span className="ws-success-icon"><Icon name="shield" size={18} /></span>
                    <div><strong>{uiText(locale, '受限容器已生成', 'Restricted container created')}</strong><p>AES-256-GCM · 所有权限标记已写入加密负载</p></div>
                  </div>
                  <div style={{ display: 'grid', gap: 4 }}>
                    <ResultRow label={uiText(locale, '允许打印', 'Allow printing')} value={flagText(allowPrint)} />
                    <ResultRow label={uiText(locale, '允许复制', 'Allow copying')} value={flagText(allowCopy)} />
                    <ResultRow label={uiText(locale, '允许编辑', 'Allow editing')} value={flagText(allowEdit)} />
                    <ResultRow label={uiText(locale, '输出文件', 'Output file')} value={out.name} />
                    <ResultRow label={uiText(locale, '输出大小', 'Output size')} value={formatBytes(out.blob.size)} />
                  </div>
                  <button className="btn btn-primary ws-btn-full" type="button" onClick={download}><Icon name="download" size={14} />{c.download}</button>
                  <p className="ws-aside-hint">{uiText(locale, '权限位（打印=1、复制=2、编辑=4）写在加密负载的第一个字节里，和 PDF 数据一起被 AES-256-GCM 保护。', 'Permission bits (print=1, copy=2, edit=4) live in the first byte of the encrypted payload, protected together with the PDF by AES-256-GCM.')}</p>
                </div>
              ) : (
                <WsEmpty icon="shield" title={busy ? c.running : uiText(locale, '等待设置权限', 'Choose permissions')} body={uiText(locale, '在右侧打开或关闭打印、复制、编辑权限，设置所有者密码后点击“生成受限 PDF”。', 'Toggle print, copy and edit in the rail, set an owner password, then press Restrict PDF.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '权限', 'Permissions')}>
          <WsSwitch checked={allowPrint} onChange={(v) => { setAllowPrint(v); setOut(null); }} label={uiText(locale, '允许打印', 'Allow printing')} hint={uiText(locale, '关闭后禁止打印', 'Off blocks printing')} />
          <WsSwitch checked={allowCopy} onChange={(v) => { setAllowCopy(v); setOut(null); }} label={uiText(locale, '允许复制', 'Allow copying')} hint={uiText(locale, '关闭后禁止复制文本/图片', 'Off blocks copying text & images')} />
          <WsSwitch checked={allowEdit} onChange={(v) => { setAllowEdit(v); setOut(null); }} label={uiText(locale, '允许编辑', 'Allow editing')} hint={uiText(locale, '关闭后禁止修改内容', 'Off blocks editing')} />
        </WsSection>
        <WsSection title={uiText(locale, '所有者密码', 'Owner password')}>
          <label className="ws-field">
            <span className="ws-field-label">{uiText(locale, '所有者密码', 'Owner password')}</span>
            <input className="ws-input" type="password" autoComplete="new-password" value={password} onChange={(e) => { setPassword(e.target.value); setOut(null); }} />
          </label>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!file || busy} onClick={() => void apply()}>
            <Icon name="shield" size={14} />{busy ? c.running : uiText(locale, '限制 PDF 权限', 'Restrict PDF')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!out} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={uiText(locale, '能力说明', 'Engine note')}>
          <p className="ws-aside-hint">{uiText(locale, '当前构建的 pdf-lib 不能写入标准 PDF 权限位，因此这里用 Web Crypto 做真正的 AES-256-GCM 加密，把权限标记与整份 PDF 一起封装成 .jellypdf 容器；它不是普通 PDF 阅读器能直接打开的 PDF，权限由配套解密流程执行。', 'The bundled pdf-lib cannot write standard PDF permission flags, so this page really encrypts the PDF with Web Crypto AES-256-GCM and wraps the permission bits together with the PDF in a .jellypdf container. It does not open directly in a PDF reader; a matching decrypt flow enforces the flags.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}