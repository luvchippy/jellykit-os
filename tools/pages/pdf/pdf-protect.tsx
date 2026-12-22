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

/** Protect PDF: real browser-side AES-256-GCM encryption (PBKDF2 210k) into a .jellypdf container. */
export default function PdfProtectPage({ locale }: PageProps) {
  const tool = useTool('pdf-protect', { auto: false });
  const c = wsCopy(locale);
  const file = tool.files[0];
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [out, setOut] = useState<LocalOut | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { setOut(null); setError(''); }, [file]);

  const apply = async () => {
    if (!file) return;
    if (!password) { setError(uiText(locale, '请输入密码', 'Enter a password')); return; }
    if (password.length < 4) { setError(uiText(locale, '密码至少需要 4 个字符', 'Use at least 4 characters')); return; }
    if (confirm && confirm !== password) { setError(uiText(locale, '两次输入的密码不一致', 'Passwords do not match')); return; }
    setBusy(true);
    setError('');
    try {
      const data = new Uint8Array(await file.arrayBuffer());
      const enc = new TextEncoder();
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const material = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
      const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 210000, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
      const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data));
      const magic = enc.encode('JKPDF1');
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

  const score = (() => {
    let s = 0;
    if (password.length >= 8) s += 1;
    if (password.length >= 12) s += 1;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) s += 1;
    if (/[0-9]/.test(password)) s += 1;
    if (/[^A-Za-z0-9]/.test(password)) s += 1;
    return Math.min(4, s);
  })();
  const strength = ['', uiText(locale, '弱', 'Weak'), uiText(locale, '一般', 'Fair'), uiText(locale, '良好', 'Good'), uiText(locale, '强', 'Strong')][score];
  const strengthColor = ['var(--edge)', '#dc2626', '#d97706', '#2563eb', '#16a34a'][score];

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-protect')!, locale);
  const download = () => { if (out) downloadBlob(out.blob, out.name); };
  const err = error || tool.error;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!out} onClick={download}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={err ? 'error' : out ? 'ok' : undefined}>
        {err ? err : busy ? c.running : out ? `AES-256-GCM · ${out.name} · ${formatBytes(out.blob.size)}` : c.dropHint}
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
                hint={uiText(locale, '文件只在浏览器内加密，不会上传', 'Encrypted inside this browser; nothing is uploaded')}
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
                  <Icon name="lock" size={15} />
                </button>
              ) : undefined}
            >
              {out ? (
                <div className="ws-drop-body">
                  <div className="ws-success-card">
                    <span className="ws-success-icon"><Icon name="lock" size={18} /></span>
                    <div><strong>{uiText(locale, 'PDF 已加密', 'PDF encrypted')}</strong><p>AES-256-GCM · PBKDF2 · 210,000 次迭代</p></div>
                  </div>
                  <div style={{ display: 'grid', gap: 4 }}>
                    <ResultRow label={uiText(locale, '加密算法', 'Cipher')} value="AES-256-GCM" />
                    <ResultRow label={uiText(locale, '密钥派生', 'KDF')} value="PBKDF2-SHA256 · 210k" />
                    <ResultRow label={uiText(locale, '输出文件', 'Output file')} value={out.name} />
                    <ResultRow label={uiText(locale, '输出大小', 'Output size')} value={formatBytes(out.blob.size)} />
                  </div>
                  <button className="btn btn-primary ws-btn-full" type="button" onClick={download}><Icon name="download" size={14} />{c.download}</button>
                  <p className="ws-aside-hint">{uiText(locale, '输出为 .jellypdf 加密容器（文件头 JKPDF1 + 盐 + IV + 密文），不是可直接用阅读器打开的 PDF。要恢复原 PDF 需要用相同密码解密。', 'Output is a .jellypdf container (JKPDF1 header + salt + IV + ciphertext), not a PDF a reader can open directly. Decrypt with the same password to restore the original PDF.')}</p>
                </div>
              ) : (
                <WsEmpty icon="lock" title={busy ? c.running : uiText(locale, '等待设置密码', 'Set a password')} body={uiText(locale, '在右侧输入密码并点击“加密 PDF”。文件会在本地用 Web Crypto 的 AES-256-GCM 加密。', 'Type a password in the rail and press Encrypt PDF. The file is encrypted locally with Web Crypto AES-256-GCM.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '加密密码', 'Encryption password')}>
          <label className="ws-field">
            <span className="ws-field-label">{uiText(locale, '密码', 'Password')}</span>
            <input className="ws-input" type={show ? 'text' : 'password'} autoComplete="new-password" value={password} onChange={(e) => { setPassword(e.target.value); setOut(null); }} />
          </label>
          <label className="ws-field">
            <span className="ws-field-label">{uiText(locale, '确认密码', 'Confirm password')}</span>
            <input className="ws-input" type={show ? 'text' : 'password'} autoComplete="new-password" value={confirm} onChange={(e) => { setConfirm(e.target.value); setOut(null); }} />
          </label>
          <WsSwitch checked={show} onChange={setShow} label={uiText(locale, '显示密码', 'Show password')} />
          {password && (
            <div style={{ display: 'grid', gap: 4 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
                {[1, 2, 3, 4].map((n) => (
                  <span key={n} style={{ height: 5, borderRadius: 999, background: score >= n ? strengthColor : 'var(--edge)' }} />
                ))}
              </div>
              <span className="hint">{uiText(locale, '强度', 'Strength')}: {strength}</span>
            </div>
          )}
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!file || busy} onClick={() => void apply()}>
            <Icon name="lock" size={14} />{busy ? c.running : uiText(locale, '加密 PDF', 'Encrypt PDF')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!out} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={uiText(locale, '能力说明', 'Engine note')}>
          <p className="ws-aside-hint">{uiText(locale, '当前构建的 pdf-lib 不支持标准 PDF 打开密码加密，因此这里用浏览器 Web Crypto 对整份 PDF 做真正的 AES-256-GCM 加密并打包为 .jellypdf 容器；它不是能直接双击打开的普通 PDF。', 'The bundled pdf-lib cannot write a standard PDF open password, so this page really encrypts the whole PDF with Web Crypto AES-256-GCM into a .jellypdf container. It is not a plain PDF that opens on double-click.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}