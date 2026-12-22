'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsPanel } from '@/components/Workspace';
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function asciiAt(h: Uint8Array, off: number, text: string): boolean {
  if (h.length < off + text.length) return false;
  for (let i = 0; i < text.length; i++) if (h[off + i] !== text.charCodeAt(i)) return false;
  return true;
}

function detectSignature(h: Uint8Array): string {
  const at = (bytes: number[], off = 0) => bytes.every((v, i) => h[off + i] === v);
  if (at([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'PNG image';
  if (at([0xff, 0xd8, 0xff])) return 'JPEG image';
  if (asciiAt(h, 0, 'GIF87a') || asciiAt(h, 0, 'GIF89a')) return 'GIF image';
  if (asciiAt(h, 0, '%PDF-')) return 'PDF document';
  if (asciiAt(h, 0, 'PK\u0003\u0004') || asciiAt(h, 0, 'PK\u0005\u0006') || asciiAt(h, 0, 'PK\u0007\u0008')) return 'ZIP archive';
  if (at([0x1f, 0x8b])) return 'GZIP';
  if (asciiAt(h, 0, 'RIFF') && asciiAt(h, 8, 'WEBP')) return 'WebP image';
  if (asciiAt(h, 0, 'RIFF') && asciiAt(h, 8, 'WAVE')) return 'WAV audio';
  if (asciiAt(h, 0, 'RIFF') && asciiAt(h, 8, 'AVI ')) return 'AVI video';
  if (at([0x42, 0x4d])) return 'BMP image';
  if (asciiAt(h, 0, 'II*\u0000') || asciiAt(h, 0, 'MM\u0000*')) return 'TIFF image';
  if (at([0x00, 0x00, 0x01, 0x00])) return 'ICO icon';
  if (asciiAt(h, 0, 'Rar!\u001a\u0007')) return 'RAR archive';
  if (at([0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c])) return '7-Zip archive';
  if (asciiAt(h, 0, 'SQLite format 3\u0000')) return 'SQLite database';
  if (asciiAt(h, 0, 'ID3')) return 'MP3 audio';
  if (asciiAt(h, 4, 'ftyp')) return 'MP4 / ISO media';
  if (asciiAt(h, 0, 'OggS')) return 'OGG audio';
  if (asciiAt(h, 0, 'fLaC')) return 'FLAC audio';
  if (at([0x7f, 0x45, 0x4c, 0x46])) return 'ELF executable';
  if (asciiAt(h, 0, 'MZ')) return 'Windows PE';
  if (at([0x00, 0x61, 0x73, 0x6d])) return 'WebAssembly';
  let text = '';
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(h); } catch { text = ''; }
  if (text) {
    const trimmed = text.replace(/^\uFEFF/, '').trimStart();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try { JSON.parse(text); return 'JSON'; } catch { /* not JSON */ }
    }
    if (/<svg[\s>]/i.test(trimmed.slice(0, 1024))) return 'SVG image';
    if (/^<!doctype html/i.test(trimmed) || /^<html[\s>]/i.test(trimmed)) return 'HTML document';
    if (/^<\?xml/i.test(trimmed)) return 'XML document';
    if (trimmed.startsWith('-----BEGIN ')) return 'PEM text';
    return 'Plain text';
  }
  return 'Unknown';
}

function hexDump(bytes: Uint8Array): string {
  const lines: string[] = [];
  for (let i = 0; i < bytes.length; i += 16) {
    const row = bytes.slice(i, i + 16);
    const hex = Array.from(row).map((b) => b.toString(16).padStart(2, '0')).join(' ').padEnd(47);
    const ascii = Array.from(row).map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '.')).join('');
    lines.push(i.toString(16).padStart(4, '0') + '  ' + hex + '  |' + ascii + '|');
  }
  return lines.join('\n');
}

/** File Inspector: metadata, a content signature check and the first 256 bytes in hex. */
export default function FileInspectorPage({ locale }: PageProps) {
  const tool = useTool('file-inspector');
  const c = wsCopy(locale);
  const t = (zh: string, en: string) => uiText(locale, zh, en);
  const file = tool.files[0];
  const [hex, setHex] = useState('');
  const [signature, setSignature] = useState('');
  const [hash, setHash] = useState('');
  const [readError, setReadError] = useState('');
  const [srcUrl, setSrcUrl] = useState('');

  useEffect(() => {
    if (!file || !file.type.startsWith('image/')) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!file) { setHex(''); setSignature(''); setHash(''); setReadError(''); return; }
    let alive = true;
    setHex('');
    setSignature('');
    setHash('');
    setReadError('');
    (async () => {
      try {
        const head = new Uint8Array(await file.slice(0, 256).arrayBuffer());
        if (!alive) return;
        setHex(hexDump(head));
        setSignature(detectSignature(new Uint8Array(await file.slice(0, 4096).arrayBuffer())));
      } catch (e) {
        if (alive) setReadError(e instanceof Error ? e.message : String(e));
        return;
      }
      if (file.size <= 32 * 1024 * 1024) {
        try {
          const buf = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
          if (alive) setHash(Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join(''));
        } catch {
          if (alive) setHash('—');
        }
      }
    })();
    return () => { alive = false; };
  }, [file]);

  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const engine: Record<string, string> = {};
  out.split('\n').forEach((line) => { const idx = line.indexOf(': '); if (idx > 0) engine[line.slice(0, idx)] = line.slice(idx + 2); });
  const extMatch = file?.name.match(/\.([^.]+)$/);
  const title = toolTitle(TOOL_MAP.get('file-inspector')!, locale);
  const sigLabel = signature === 'Unknown' ? t('未知', 'Unknown') : signature === 'Plain text' ? t('纯文本', 'Plain text') : signature;
  const hasFile = Boolean(file);
  const status = tool.error || readError ? (tool.error || readError) : hasFile ? (sigLabel || c.running) + ' · ' + formatBytes(file!.size) : c.dropHint;

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error || readError ? 'error' : hasFile && out ? 'ok' : undefined}>{status}</ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!hasFile ? 'ws-panel--upload' : ''}
            title={hasFile ? t('文件信息', 'File info') : title}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone accept="*/*" label={c.dropLabel} hint={c.dropHint} onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }} />
              {hasFile && srcUrl ? <div className="ws-preview-fill"><img src={srcUrl} alt={file!.name} /></div> : null}
              {hasFile && (
                <div style={{ border: '1px solid var(--edge)', borderRadius: 'var(--r)', overflow: 'hidden', background: 'var(--surface)' }}>
                  <ResultRow label={t('文件名', 'File name')} value={engine.name ?? file!.name} mono={false} />
                  <ResultRow label={specText(locale, 'Type')} value={engine.type || file!.type || '—'} />
                  <ResultRow label={specText(locale, 'Size')} value={engine.size ?? file!.size + ' bytes'} />
                  <ResultRow label={t('修改时间', 'Last modified')} value={engine['last modified'] ? new Date(engine['last modified']).toLocaleString(locale) : new Date(file!.lastModified).toLocaleString(locale)} />
                  <ResultRow label={t('扩展名', 'Extension')} value={extMatch ? extMatch[1] : '—'} />
                  <ResultRow label={t('文件签名', 'Signature')} value={sigLabel || c.running} />
                  <ResultRow label="SHA-256" value={hash || (file!.size > 32 * 1024 * 1024 ? t('文件超过 32 MB，已跳过', 'Skipped for files over 32 MB') : c.running)} />
                </div>
              )}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel title={t('签名与十六进制', 'Signature & hex')} meta={t('前 256 字节', 'First 256 bytes')}>
              {readError ? (
                <div className="ws-result-pad"><div className="notice" data-tone="error">{readError}</div></div>
              ) : (
                <div className="ws-result-pad ws-result-stack">
                  <div className="tk-result-tile">
                    <span>{t('文件签名', 'Signature')}</span>
                    <strong>{sigLabel || c.running}</strong>
                    <small>{t('根据文件头字节识别，与扩展名无关', 'Detected from the header bytes, independent of the file extension')}</small>
                  </div>
                  <div style={{ border: '1px solid var(--edge)', borderRadius: 'var(--r)', overflow: 'hidden', background: 'var(--field)' }}>
                    <pre className="tk-pre">{hex || '…'}</pre>
                  </div>
                </div>
              )}
            </WsPanel>
          )}
        </div>
      </div>
    </>
  );
}