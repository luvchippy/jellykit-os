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
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface HexRow { offset: string; hex: string; ascii: string; }

function parseHex(text: string): HexRow[] {
  const rows: HexRow[] = [];
  text.split('\n').forEach((line) => {
    const m = line.match(/^([0-9a-f]{8})  (.*?)  \|(.*)\|$/);
    if (m) rows.push({ offset: m[1], hex: m[2], ascii: m[3] });
  });
  return rows;
}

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
  if (asciiAt(h, 0, 'PK\u0003\u0004') || asciiAt(h, 0, 'PK\u0005\u0006')) return 'ZIP archive';
  if (at([0x1f, 0x8b])) return 'GZIP';
  if (asciiAt(h, 0, 'RIFF') && asciiAt(h, 8, 'WEBP')) return 'WebP image';
  if (at([0x42, 0x4d])) return 'BMP image';
  if (asciiAt(h, 0, 'II*\u0000') || asciiAt(h, 0, 'MM\u0000*')) return 'TIFF image';
  if (asciiAt(h, 0, 'Rar!\u001a\u0007')) return 'RAR archive';
  if (at([0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c])) return '7-Zip archive';
  if (asciiAt(h, 0, 'SQLite format 3\u0000')) return 'SQLite database';
  if (asciiAt(h, 0, 'ID3')) return 'MP3 audio';
  if (asciiAt(h, 4, 'ftyp')) return 'MP4 / ISO media';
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
    return 'Plain text';
  }
  return 'Unknown';
}

/** Hex Viewer: parses the engine hex dump into a searchable table with row inspection. */
export default function HexViewerPage({ locale }: PageProps) {
  const tool = useTool('hex-viewer');
  const c = wsCopy(locale);
  const t = (zh: string, en: string) => uiText(locale, zh, en);
  const file = tool.files[0];
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const [signature, setSignature] = useState('');

  useEffect(() => {
    if (!file) { setSignature(''); return; }
    let alive = true;
    setSignature('');
    file.slice(0, 4096).arrayBuffer()
      .then((buf) => { if (alive) setSignature(detectSignature(new Uint8Array(buf))); })
      .catch(() => { if (alive) setSignature('Unknown'); });
    return () => { alive = false; };
  }, [file]);

  useEffect(() => { setSelected(null); setQuery(''); }, [file]);

  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const rows = parseHex(out);
  const hasFile = Boolean(file);
  const title = toolTitle(TOOL_MAP.get('hex-viewer')!, locale);
  const q = query.trim().toLowerCase();
  const hexQuery = q.replace(/\s+/g, '');
  const hexMode = q.length > 0 && /^[0-9a-f ]+$/.test(q) && hexQuery.length % 2 === 0;
  const matches = rows.map((row) => {
    if (!q) return false;
    if (hexMode) return row.hex.replace(/\s+/g, '').includes(hexQuery);
    return row.ascii.toLowerCase().includes(q);
  });
  const matchCount = matches.filter(Boolean).length;
  const selRow = selected !== null ? rows[selected] : undefined;
  const sigLabel = signature === 'Unknown' ? t('未知', 'Unknown') : signature === 'Plain text' ? t('纯文本', 'Plain text') : signature;
  const shownBytes = file ? Math.min(file.size, 1024) : 0;
  const status = tool.error ? tool.error : hasFile ? file!.name + ' · ' + formatBytes(file!.size) + ' · ' + t('前 1024 字节', 'First 1024 bytes') : c.dropHint;

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : hasFile && out ? 'ok' : undefined}>{status}</ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!hasFile ? 'ws-panel--upload' : ''}
            title={hasFile ? t('十六进制转储', 'Hex dump') : title}
            meta={rows.length ? rows.length + ' ' + c.lines : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone accept="*/*" label={c.dropLabel} hint={c.dropHint} onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }} />
              {hasFile && rows.length > 0 && (
                <div style={{ border: '1px solid var(--edge)', borderRadius: 'var(--r)', overflow: 'auto', background: 'var(--field)', fontFamily: 'var(--font-mono)', fontSize: 12.5, lineHeight: 1.65 }}>
                  {rows.map((row, i) => (
                    <button
                      key={row.offset}
                      type="button"
                      onClick={() => setSelected(i)}
                      style={{
                        display: 'flex',
                        gap: 12,
                        width: '100%',
                        padding: '0 12px',
                        border: 0,
                        textAlign: 'start',
                        cursor: 'pointer',
                        font: 'inherit',
                        color: 'inherit',
                        background: selected === i ? 'color-mix(in srgb, var(--accent) 22%, transparent)' : matches[i] ? 'color-mix(in srgb, var(--accent) 12%, transparent)' : 'transparent',
                      }}
                    >
                      <span style={{ color: 'var(--ink-3)' }}>{row.offset}</span>
                      <span style={{ whiteSpace: 'pre' }}>{row.hex}</span>
                      <span style={{ whiteSpace: 'pre' }}>|{row.ascii}|</span>
                    </button>
                  ))}
                </div>
              )}
              {hasFile && rows.length === 0 && (
                <pre className="tk-pre">{out || c.emptyResultTitle}</pre>
              )}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel title={t('检查', 'Inspector')} meta={rows.length ? t('前 1024 字节', 'First 1024 bytes') : undefined}>
              <div className="ws-result-pad ws-result-stack">
                <div style={{ border: '1px solid var(--edge)', borderRadius: 'var(--r)', overflow: 'hidden', background: 'var(--surface)' }}>
                  <ResultRow label={t('文件名', 'File name')} value={file!.name} mono={false} />
                  <ResultRow label={t('大小', 'Size')} value={formatBytes(file!.size)} />
                  <ResultRow label={specText(locale, 'Type')} value={file!.type || '—'} />
                  <ResultRow label={t('文件签名', 'Signature')} value={sigLabel || c.running} />
                  <ResultRow label={t('显示字节', 'Bytes shown')} value={shownBytes + ' / ' + file!.size} />
                  <ResultRow label={t('匹配行', 'Matches')} value={q ? String(matchCount) : '—'} />
                </div>
                {q && matchCount === 0 && <div className="notice" data-tone="warn">{t('没有匹配结果', 'No matches')}</div>}
                {selRow ? (
                  <div style={{ border: '1px solid var(--edge)', borderRadius: 'var(--r)', overflow: 'hidden', background: 'var(--surface)' }}>
                    <ResultRow label={t('选中行', 'Selected row')} value={t('偏移', 'Offset') + ' ' + parseInt(selRow.offset, 16)} />
                    <ResultRow label={t('十六进制', 'Hex')} value={selRow.hex.trim() || '—'} />
                    <ResultRow label="ASCII" value={selRow.ascii || '—'} />
                  </div>
                ) : (
                  <p className="tk-note">{t('点击左侧任意一行查看该行的偏移和字节。', 'Click any row on the left to inspect its offset and bytes.')}</p>
                )}
              </div>
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={t('搜索', 'Search')}>
          <label className="ws-field">
            <span className="ws-field-label">{t('字节或文本', 'Bytes or text')}</span>
            <input className="ws-input" type="search" value={query} placeholder={t('搜索十六进制或文本…', 'Search hex or text…')} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <p className="ws-aside-hint" style={{ marginTop: 8 }}>{t('十六进制搜索示例：89 50 4e 47；也可以直接搜索 ASCII 文本。', 'Hex example: 89 50 4e 47 — or search ASCII text directly.')}</p>
          {q && (
            <button className="btn ws-btn-full" type="button" onClick={() => setQuery('')}>{c.reset}</button>
          )}
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{t('十六进制转储只显示文件的前 1024 字节。', 'The hex dump shows the first 1024 bytes of the file.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}