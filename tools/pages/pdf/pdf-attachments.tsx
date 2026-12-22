'use client';

import { useEffect, useMemo, useState } from 'react';
import { inflateSync, unzlibSync } from 'fflate';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import type { OutFile } from '@/lib/runner/types';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { PdfPreview } from '@/components/PdfPreview';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface PdfObject { body: string; stream?: Uint8Array; }

function bytesToLatin1(bytes: Uint8Array): string {
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += 8192) {
    parts.push(String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + 8192))));
  }
  return parts.join('');
}

function decodeFlate(stream: Uint8Array): Uint8Array | null {
  try { return unzlibSync(stream); } catch { /* maybe raw deflate */ }
  try { return inflateSync(stream); } catch { return null; }
}

function parsePdfObjects(raw: string, bytes: Uint8Array): Map<number, PdfObject> {
  const map = new Map<number, PdfObject>();
  const re = /(\d+)\s+(\d+)\s+obj\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw))) {
    const num = Number(m[1]);
    const start = re.lastIndex;
    const endIdx = raw.indexOf('endobj', start);
    if (endIdx < 0) break;
    const body = raw.slice(start, endIdx);
    const streamMatch = /\bstream\r?\n/.exec(body);
    if (streamMatch) {
      const dataStart = start + streamMatch.index + streamMatch[0].length;
      let dataEnd = raw.indexOf('endstream', dataStart);
      if (dataEnd < 0) dataEnd = endIdx;
      let len = dataEnd - dataStart;
      while (len > 0 && (raw.charCodeAt(dataStart + len - 1) === 10 || raw.charCodeAt(dataStart + len - 1) === 13)) len -= 1;
      const dict = body.slice(0, streamMatch.index);
      const lenMatch = dict.match(/\/Length\s+(\d+)(?!\s+\d+\s+R)/);
      if (lenMatch) {
        const declared = Number(lenMatch[1]);
        if (declared > 0 && declared <= len) len = declared;
      }
      map.set(num, { body: dict, stream: bytes.subarray(dataStart, dataStart + len) });
    } else {
      map.set(num, { body });
    }
    re.lastIndex = endIdx + 6;
  }
  return map;
}

function decodedStream(obj: PdfObject): Uint8Array | null {
  if (!obj.stream) return null;
  const dict = obj.body;
  const filterMatch = /\/Filter\s*(\[[^\]]*\]|\/\w+)/.exec(dict);
  if (filterMatch) {
    const filter = filterMatch[1];
    if (!/FlateDecode/.test(filter)) return null;
    if (/ASCII85Decode|ASCIIHexDecode|LZWDecode|RunLengthDecode|DCTDecode|JPXDecode|CCITTFaxDecode/.test(filter)) return null;
    return decodeFlate(obj.stream);
  }
  return obj.stream;
}

function expandObjStm(map: Map<number, PdfObject>): void {
  const pending: [number, PdfObject][] = [];
  for (const [, obj] of map) {
    if (!/\/Type\s*\/ObjStm\b/.test(obj.body)) continue;
    const data = decodedStream(obj);
    if (!data) continue;
    const text = bytesToLatin1(data);
    const nMatch = obj.body.match(/\/N\s+(\d+)/);
    const firstMatch = obj.body.match(/\/First\s+(\d+)/);
    if (!nMatch || !firstMatch) continue;
    const n = Number(nMatch[1]);
    const first = Number(firstMatch[1]);
    const header = text.slice(0, first).trim().split(/\s+/).map(Number);
    for (let i = 0; i < n; i++) {
      const objNum = header[i * 2];
      const offset = header[i * 2 + 1];
      if (!Number.isFinite(objNum) || !Number.isFinite(offset)) continue;
      const start = first + offset;
      const next = i + 1 < n && Number.isFinite(header[(i + 1) * 2 + 1]) ? first + header[(i + 1) * 2 + 1] : text.length;
      pending.push([objNum, { body: text.slice(start, next) }]);
    }
  }
  for (const [num, obj] of pending) if (!map.has(num)) map.set(num, obj);
}

function decodePdfText(raw: string): string {
  if (raw.startsWith('<')) {
    const hex = raw.slice(1, -1).replace(/\s+/g, '');
    const out: number[] = [];
    for (let i = 0; i + 1 < hex.length; i += 2) out.push(parseInt(hex.slice(i, i + 2), 16));
    const bytes = new Uint8Array(out);
    if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
      let s = '';
      for (let i = 2; i + 1 < bytes.length; i += 2) s += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);
      return s;
    }
    if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) return new TextDecoder('utf-8').decode(bytes.subarray(3));
    return new TextDecoder('latin1').decode(bytes);
  }
  const body = raw.slice(1, -1);
  let out = '';
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch !== '\\') { out += ch; continue; }
    const next = body[++i] ?? '';
    if (next === 'n') out += '\n';
    else if (next === 'r') out += '\r';
    else if (next === 't') out += '\t';
    else if (next === 'b') out += '\b';
    else if (next === 'f') out += '\f';
    else if (next === '(' || next === ')' || next === '\\') out += next;
    else if (next === '\n') { /* line continuation */ }
    else if (next === '\r') { if (body[i + 1] === '\n') i += 1; }
    else if (next >= '0' && next <= '7') {
      let oct = next;
      for (let k = 0; k < 2 && body[i + 1] >= '0' && body[i + 1] <= '7'; k++) oct += body[++i];
      out += String.fromCharCode(parseInt(oct, 8));
    } else out += next;
  }
  return out;
}

function findFileName(body: string): string {
  const uf = body.match(/\/UF\s*(\((?:\\.|[^\\()])*\)|<[0-9A-Fa-f\s]+>)/);
  if (uf) { const n = decodePdfText(uf[1]); if (n) return n; }
  const f = body.match(/\/F\s*(\((?:\\.|[^\\()])*\)|<[0-9A-Fa-f\s]+>)/);
  if (f) { const n = decodePdfText(f[1]); if (n) return n; }
  return '';
}

async function extractAttachments(file: File): Promise<OutFile[]> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const raw = bytesToLatin1(bytes);
  const map = parsePdfObjects(raw, bytes);
  expandObjStm(map);
  const out: OutFile[] = [];
  const seen = new Set<number>();
  let index = 0;
  for (const [num, obj] of map) {
    const body = obj.body;
    const isFilespec = /\/Type\s*\/Filespec\b/.test(body) || (/\/EF\s*<</.test(body) && /\/F\s*(\(|<)/.test(body));
    if (!isFilespec) continue;
    const ef = /\/EF\s*<<([\s\S]*?)>>/.exec(body);
    if (!ef) continue;
    const ref = /\/(?:UF|F)\s+(\d+)\s+\d+\s+R/.exec(ef[1]);
    if (!ref) continue;
    const target = map.get(Number(ref[1]));
    if (!target) continue;
    const data = decodedStream(target);
    if (!data || !data.length) continue;
    if (seen.has(num)) continue;
    seen.add(num);
    index += 1;
    const clean = findFileName(body).replace(/[\\/:*?"<>|]/g, '_');
    const fallback = 'attachment-' + index + '.bin';
    out.push({ name: clean || fallback, blob: new Blob([data as unknown as BlobPart], { type: 'application/octet-stream' }) });
  }
  return out;
}

export default function PdfAttachmentsPage({ locale }: PageProps) {
  const tool = useTool('pdf-attachments', { auto: false });
  const c = wsCopy(locale);
  const file = tool.files[0];
  const [items, setItems] = useState<OutFile[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!file) { setItems([]); setBusy(false); setError(''); setDone(false); return; }
    let alive = true;
    setBusy(true);
    setError('');
    setDone(false);
    setItems([]);
    extractAttachments(file)
      .then((found) => { if (alive) { setItems(found); setDone(true); } })
      .catch((e) => { if (alive) setError(e instanceof Error ? e.message : String(e)); })
      .finally(() => { if (alive) setBusy(false); });
    return () => { alive = false; };
  }, [file]);

  const totalSize = useMemo(() => items.reduce((sum, it) => sum + it.blob.size, 0), [items]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('pdf-attachments')!, locale);
  const downloadAll = () => items.forEach((it) => downloadBlob(it.blob, it.name));

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!items.length} onClick={downloadAll}>
          <Icon name="download" size={14} />{c.downloadAll}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : items.length ? 'ok' : done ? 'warn' : undefined}>
        {error ? error : busy ? c.running : items.length ? items.length + ' ' + uiText(locale, '个附件', 'attachments') + ' · ' + formatBytes(totalSize) : done ? uiText(locale, '这个 PDF 里没有找到嵌入的附件', 'No embedded attachments found in this PDF') : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (file ? '' : ' ws-panes--single')}>
          <WsPanel
            title={uiText(locale, 'PDF 文件', 'PDF file')}
            meta={file ? formatBytes(file.size) : undefined}
            tools={file ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.clear(); setItems([]); setDone(false); }}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (file ? '' : ' ws-drop-body--hero')}>
              <DropZone accept="application/pdf" label={uiText(locale, '拖入 PDF，或点击选择', 'Drop a PDF here, or click to choose')} hint={c.dropHint} onFiles={(picked) => { if (picked[0]) { tool.clear(); tool.setFiles([picked[0]]); } }} />
              {file && <div className="ws-pdf-preview"><PdfPreview file={file} /></div>}
            </div>
          </WsPanel>
          {file && (
            <WsPanel title={uiText(locale, '嵌入的附件', 'Embedded files')} meta={items.length ? items.length + ' · ' + formatBytes(totalSize) : busy ? c.running : undefined} tools={items.length ? (
              <button className="ws-icon-btn" type="button" title={c.downloadAll} aria-label={c.downloadAll} onClick={downloadAll}>
                <Icon name="download" size={15} />
              </button>
            ) : undefined}>
              <div className="ws-drop-body">
                {items.length ? items.map((it, i) => (
                  <div className="tk-file-card" key={it.name + i}>
                    <Icon name="file-text" size={16} />
                    <span>{it.name}</span>
                    <small>{formatBytes(it.blob.size)}</small>
                    <button className="ws-mini-btn" type="button" onClick={() => downloadBlob(it.blob, it.name)}>{c.download}</button>
                  </div>
                )) : (
                  <WsEmpty
                    icon="folder"
                    title={busy ? c.running : done ? uiText(locale, '没有嵌入的附件', 'No embedded files') : c.emptyResultTitle}
                    body={error || (done ? uiText(locale, '这个 PDF 没有 /EmbeddedFiles 或文件附件对象。', 'This PDF has no /EmbeddedFiles or file attachment objects.') : uiText(locale, '提取后会在这里列出附件。', 'Attachments are listed here after extraction.'))}
                  />
                )}
              </div>
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Notes')}>
          <p className="ws-aside-hint">
            {uiText(locale, '直接解析 PDF 中的 Filespec 对象并解压 FlateDecode 数据流；文件名取自 /UF 或 /F。不支持 LZW、ASCII85 等少见的压缩方式。', 'Parses Filespec objects and inflates FlateDecode streams directly; file names come from /UF or /F. Rare filters such as LZW or ASCII85 are not supported.')}
          </p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!items.length} onClick={downloadAll}>
            <Icon name="download" size={14} />{c.downloadAll}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <dl className="ws-about">
            <div><dt>ID</dt><dd className="mono">pdf-attachments</dd></div>
            <div><dt>{c.inputType}</dt><dd>PDF</dd></div>
            <div><dt>{c.outputType}</dt><dd>{uiText(locale, '附件文件', 'Attached files')}</dd></div>
          </dl>
        </WsSection>
      </WsAside>
    </>
  );
}
