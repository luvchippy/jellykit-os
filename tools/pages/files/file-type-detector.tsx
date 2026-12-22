'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsPanel } from '@/components/Workspace';
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface Detection { label: string; ext: string; mime: string; }

function asciiAt(h: Uint8Array, off: number, text: string): boolean {
  if (h.length < off + text.length) return false;
  for (let i = 0; i < text.length; i++) if (h[off + i] !== text.charCodeAt(i)) return false;
  return true;
}

function detectBytes(h: Uint8Array): Detection {
  const at = (bytes: number[], off = 0) => bytes.every((v, i) => h[off + i] === v);
  if (at([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { label: 'PNG image', ext: 'png', mime: 'image/png' };
  if (at([0xff, 0xd8, 0xff])) return { label: 'JPEG image', ext: 'jpg', mime: 'image/jpeg' };
  if (asciiAt(h, 0, 'GIF87a') || asciiAt(h, 0, 'GIF89a')) return { label: 'GIF image', ext: 'gif', mime: 'image/gif' };
  if (asciiAt(h, 0, '%PDF-')) return { label: 'PDF document', ext: 'pdf', mime: 'application/pdf' };
  if (asciiAt(h, 0, 'PK\u0003\u0004') || asciiAt(h, 0, 'PK\u0005\u0006') || asciiAt(h, 0, 'PK\u0007\u0008')) return { label: 'ZIP archive', ext: 'zip', mime: 'application/zip' };
  if (at([0x1f, 0x8b])) return { label: 'GZIP', ext: 'gz', mime: 'application/gzip' };
  if (asciiAt(h, 0, 'RIFF') && asciiAt(h, 8, 'WEBP')) return { label: 'WebP image', ext: 'webp', mime: 'image/webp' };
  if (asciiAt(h, 0, 'RIFF') && asciiAt(h, 8, 'WAVE')) return { label: 'WAV audio', ext: 'wav', mime: 'audio/wav' };
  if (asciiAt(h, 0, 'RIFF') && asciiAt(h, 8, 'AVI ')) return { label: 'AVI video', ext: 'avi', mime: 'video/x-msvideo' };
  if (at([0x42, 0x4d])) return { label: 'BMP image', ext: 'bmp', mime: 'image/bmp' };
  if (asciiAt(h, 0, 'II*\u0000') || asciiAt(h, 0, 'MM\u0000*')) return { label: 'TIFF image', ext: 'tiff', mime: 'image/tiff' };
  if (at([0x00, 0x00, 0x01, 0x00])) return { label: 'ICO icon', ext: 'ico', mime: 'image/x-icon' };
  if (asciiAt(h, 0, 'Rar!\u001a\u0007')) return { label: 'RAR archive', ext: 'rar', mime: 'application/vnd.rar' };
  if (at([0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c])) return { label: '7-Zip archive', ext: '7z', mime: 'application/x-7z-compressed' };
  if (asciiAt(h, 0, 'SQLite format 3\u0000')) return { label: 'SQLite database', ext: 'sqlite', mime: 'application/vnd.sqlite3' };
  if (asciiAt(h, 0, 'ID3')) return { label: 'MP3 audio', ext: 'mp3', mime: 'audio/mpeg' };
  if (asciiAt(h, 4, 'ftyp')) return { label: 'MP4 / ISO media', ext: 'mp4', mime: 'video/mp4' };
  if (asciiAt(h, 0, 'OggS')) return { label: 'OGG audio', ext: 'ogg', mime: 'audio/ogg' };
  if (asciiAt(h, 0, 'fLaC')) return { label: 'FLAC audio', ext: 'flac', mime: 'audio/flac' };
  if (at([0x7f, 0x45, 0x4c, 0x46])) return { label: 'ELF executable', ext: '', mime: 'application/x-executable' };
  if (asciiAt(h, 0, 'MZ')) return { label: 'Windows PE', ext: 'exe', mime: 'application/vnd.microsoft.portable-executable' };
  if (at([0x00, 0x61, 0x73, 0x6d])) return { label: 'WebAssembly', ext: 'wasm', mime: 'application/wasm' };
  let text = '';
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(h); } catch { text = ''; }
  if (text) {
    const trimmed = text.replace(/^\uFEFF/, '').trimStart();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try { JSON.parse(text); return { label: 'JSON', ext: 'json', mime: 'application/json' }; } catch { /* not JSON */ }
    }
    if (/<svg[\s>]/i.test(trimmed.slice(0, 1024))) return { label: 'SVG image', ext: 'svg', mime: 'image/svg+xml' };
    if (/^<!doctype html/i.test(trimmed) || /^<html[\s>]/i.test(trimmed)) return { label: 'HTML document', ext: 'html', mime: 'text/html' };
    if (/^<\?xml/i.test(trimmed)) return { label: 'XML document', ext: 'xml', mime: 'application/xml' };
    if (trimmed.startsWith('-----BEGIN ')) return { label: 'PEM text', ext: 'pem', mime: 'text/plain' };
    return { label: 'Plain text', ext: 'txt', mime: 'text/plain' };
  }
  return { label: 'Unknown', ext: 'bin', mime: 'application/octet-stream' };
}

/** File Type Detector: identifies a file from its magic bytes and text shape rather than its name. */
export default function FileTypeDetectorPage({ locale }: PageProps) {
  const tool = useTool('file-type-detector');
  const c = wsCopy(locale);
  const t = (zh: string, en: string) => uiText(locale, zh, en);
  const file = tool.files[0];
  const [det, setDet] = useState<Detection | null>(null);
  const [srcUrl, setSrcUrl] = useState('');

  useEffect(() => {
    if (!file || !file.type.startsWith('image/')) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!file) { setDet(null); return; }
    let alive = true;
    setDet(null);
    file.slice(0, 4096).arrayBuffer()
      .then((buf) => { if (alive) setDet(detectBytes(new Uint8Array(buf))); })
      .catch(() => { if (alive) setDet({ label: 'Unknown', ext: 'bin', mime: 'application/octet-stream' }); });
    return () => { alive = false; };
  }, [file]);

  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const engine: Record<string, string> = {};
  out.split('\n').forEach((line) => { const idx = line.indexOf(': '); if (idx > 0) engine[line.slice(0, idx)] = line.slice(idx + 2); });
  const hasFile = Boolean(file);
  const title = toolTitle(TOOL_MAP.get('file-type-detector')!, locale);
  const detLabel = det ? (det.label === 'Unknown' ? t('未知', 'Unknown') : det.label === 'Plain text' ? t('纯文本', 'Plain text') : det.label) : '';
  const actualExt = (file?.name.match(/\.([^.]+)$/)?.[1] ?? '').toLowerCase();
  const sameExt = !det || !actualExt || actualExt === det.ext || (actualExt === 'jpeg' && det.ext === 'jpg') || (actualExt === 'jpg' && det.ext === 'jpg') || (actualExt === 'htm' && det.ext === 'html');
  const mismatch = Boolean(det && det.label !== 'Plain text' && actualExt && !sameExt);
  const status = tool.error ? tool.error : hasFile ? (det ? detLabel + ' · ' + formatBytes(file!.size) : c.running) : c.dropHint;

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : hasFile && det ? 'ok' : undefined}>{status}</ToolStatus>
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
                <div className="ws-filelist">
                  <div className="ws-file-row">
                    <span className="ws-file-name"><Icon name="file-text" size={14} />{engine.name ?? file!.name}</span>
                    <span className="hint">{engine.size ?? file!.size + ' bytes'}</span>
                  </div>
                  <div className="ws-file-row">
                    <span className="ws-file-name"><Icon name="database" size={14} />{t('声明类型', 'Declared type')}</span>
                    <span className="hint">{engine.type || file!.type || '—'}</span>
                  </div>
                </div>
              )}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel title={t('内容识别结果', 'Content detection')} meta={det ? det.mime : c.running}>
              <div className="ws-result-pad ws-result-stack">
                <div className="tk-result-tile">
                  <span>{t('检测到的格式', 'Detected format')}</span>
                  <strong>{detLabel || c.running}</strong>
                  <small>{det ? det.mime + (det.ext ? ' · .' + det.ext : '') : '…'}</small>
                </div>
                {mismatch && <div className="notice" data-tone="warn">{t('扩展名与实际内容不一致', 'Extension does not match the detected content')}</div>}
                <div style={{ border: '1px solid var(--edge)', borderRadius: 'var(--r)', overflow: 'hidden', background: 'var(--surface)' }}>
                  <ResultRow label={t('扩展名', 'Extension')} value={actualExt ? '.' + actualExt : '—'} />
                  <ResultRow label={t('预期扩展名', 'Expected extension')} value={det?.ext ? '.' + det.ext : '—'} />
                  <ResultRow label={t('声明 MIME', 'Declared MIME')} value={engine.type || file!.type || '—'} />
                  <ResultRow label={t('检测 MIME', 'Detected MIME')} value={det?.mime ?? '—'} />
                  <ResultRow label={t('魔数', 'Magic')} value={engine.magic ?? '—'} />
                  <ResultRow label={t('文件头', 'Header')} value={engine.header ?? '—'} />
                </div>
              </div>
            </WsPanel>
          )}
        </div>
      </div>
    </>
  );
}