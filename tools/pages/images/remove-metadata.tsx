'use client';

import { useEffect, useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { toolTitle } from '@/lib/tool-i18n';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type Kind = 'jpeg' | 'png' | 'webp' | 'other';
interface StripResult { blob: Blob; removed: string[]; }

function sniff(file: File): Kind {
  const type = (file.type || '').toLowerCase();
  const name = file.name.toLowerCase();
  if (type === 'image/jpeg' || type === 'image/jpg' || /\.jpe?g$/.test(name)) return 'jpeg';
  if (type === 'image/png' || /\.png$/.test(name)) return 'png';
  if (type === 'image/webp' || /\.webp$/.test(name)) return 'webp';
  return 'other';
}

/** Losslessly drop EXIF / GPS / comment markers from JPEG, PNG and WebP without re-encoding pixels. */
function stripJpeg(buf: ArrayBuffer): StripResult {
  const bytes = new Uint8Array(buf);
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return { blob: new Blob([buf], { type: 'image/jpeg' }), removed: [] };
  const out: Uint8Array[] = [bytes.subarray(0, 2)];
  const removed: string[] = [];
  let i = 2;
  while (i + 1 < bytes.length) {
    if (bytes[i] !== 0xff) { out.push(bytes.subarray(i)); i = bytes.length; break; }
    let j = i + 1;
    while (j < bytes.length && bytes[j] === 0xff) j += 1;
    if (j >= bytes.length) { out.push(bytes.subarray(i)); i = bytes.length; break; }
    const marker = bytes[j];
    const start = j - 1;
    if (marker === 0xd9) { out.push(bytes.subarray(start, j + 1)); i = j + 1; break; }
    if (marker === 0xda) { out.push(bytes.subarray(start)); i = bytes.length; break; }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { out.push(bytes.subarray(start, j + 1)); i = j + 1; continue; }
    if (j + 2 >= bytes.length) { out.push(bytes.subarray(start)); i = bytes.length; break; }
    const len = (bytes[j + 1] << 8) | bytes[j + 2];
    const end = j + 1 + len;
    if (len < 2 || end > bytes.length) { out.push(bytes.subarray(start)); i = bytes.length; break; }
    const seg = bytes.subarray(start, end);
    const drop = marker === 0xe1 || marker === 0xed || marker === 0xfe || (marker >= 0xe3 && marker <= 0xec);
    if (drop) {
      removed.push(marker === 0xe1 ? 'APP1 (EXIF/XMP)' : marker === 0xed ? 'APP13 (IPTC)' : marker === 0xfe ? 'COM' : 'APP' + (marker - 0xe0));
    } else {
      out.push(seg);
    }
    i = end;
  }
  if (i < bytes.length) out.push(bytes.subarray(i));
  return { blob: new Blob(out as BlobPart[], { type: 'image/jpeg' }), removed };
}

function stripPng(buf: ArrayBuffer): StripResult {
  const bytes = new Uint8Array(buf);
  const dv = new DataView(buf);
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  if (bytes.length < 8 || !sig.every((b, k) => bytes[k] === b)) return { blob: new Blob([buf], { type: 'image/png' }), removed: [] };
  const out: Uint8Array[] = [bytes.subarray(0, 8)];
  const removed: string[] = [];
  let i = 8;
  while (i + 8 <= bytes.length) {
    const len = dv.getUint32(i);
    const type = String.fromCharCode(bytes[i + 4], bytes[i + 5], bytes[i + 6], bytes[i + 7]);
    const end = i + 12 + len;
    if (end > bytes.length) { out.push(bytes.subarray(i)); i = bytes.length; break; }
    if (type === 'eXIf' || type === 'tEXt' || type === 'zTXt' || type === 'iTXt' || type === 'tIME') {
      removed.push(type);
    } else {
      out.push(bytes.subarray(i, end));
    }
    i = end;
    if (type === 'IEND') break;
  }
  if (i < bytes.length) out.push(bytes.subarray(i));
  return { blob: new Blob(out as BlobPart[], { type: 'image/png' }), removed };
}

function stripWebp(buf: ArrayBuffer): StripResult {
  const bytes = new Uint8Array(buf);
  const dv = new DataView(buf);
  const four = (at: number) => String.fromCharCode(bytes[at], bytes[at + 1], bytes[at + 2], bytes[at + 3]);
  if (bytes.length < 12 || four(0) !== 'RIFF' || four(8) !== 'WEBP') return { blob: new Blob([buf], { type: 'image/webp' }), removed: [] };
  const chunks: Uint8Array[] = [];
  const removed: string[] = [];
  let i = 12;
  while (i + 8 <= bytes.length) {
    const cc = four(i);
    const len = dv.getUint32(i + 4, true);
    const end = i + 8 + len + (len & 1);
    if (end > bytes.length) { chunks.push(bytes.subarray(i)); i = bytes.length; break; }
    if (cc === 'EXIF' || cc === 'XMP ') removed.push(cc.trim());
    else chunks.push(bytes.subarray(i, end));
    i = end;
  }
  if (i < bytes.length) chunks.push(bytes.subarray(i));
  const total = 4 + chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const head = new Uint8Array(12);
  head.set(bytes.subarray(0, 4), 0);
  new DataView(head.buffer).setUint32(4, total, true);
  head.set(bytes.subarray(8, 12), 8);
  return { blob: new Blob([head, ...chunks] as BlobPart[], { type: 'image/webp' }), removed };
}

/** Remove Metadata: lossless marker stripping for JPEG/PNG/WebP with a readable report; other formats fall back to the engine. */
export default function RemoveMetadataPage({ locale }: PageProps) {
  const tool = useTool('remove-metadata');
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [clean, setClean] = useState<{ blob: Blob; name: string; removed: string[] } | null>(null);
  const [outUrl, setOutUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const file = tool.files[0];
  const kind = useMemo<Kind>(() => (file ? sniff(file) : 'other'), [file]);
  const lossless = Boolean(file) && kind !== 'other';
  const fallback = tool.result?.files?.[0];
  const outBlob = lossless ? clean?.blob : fallback?.blob;
  const outName = lossless ? clean?.name : fallback?.name;

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!file || kind === 'other') { setClean(null); setBusy(false); setErr(''); return; }
    let alive = true;
    setBusy(true);
    setErr('');
    void (async () => {
      try {
        const buf = await file.arrayBuffer();
        const res = kind === 'jpeg' ? stripJpeg(buf) : kind === 'png' ? stripPng(buf) : stripWebp(buf);
        if (!alive) return;
        const ext = kind === 'jpeg' ? (/^jpe?g$/i.test(file.name.split('.').pop() ?? '') ? file.name.split('.').pop()!.toLowerCase() : 'jpg') : kind;
        const base = file.name.replace(/\.[^.]+$/, '');
        setClean({ blob: res.blob, name: base + '-clean.' + ext, removed: res.removed });
      } catch (e) {
        if (alive) { setClean(null); setErr(e instanceof Error ? e.message : String(e)); }
      } finally {
        if (alive) setBusy(false);
      }
    })();
    return () => { alive = false; };
  }, [file, kind]);

  useEffect(() => {
    if (!outBlob) { setOutUrl(''); return; }
    const url = URL.createObjectURL(outBlob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [outBlob]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('remove-metadata')!, locale);
  const hasFile = Boolean(file);
  const removed = clean?.removed ?? [];
  const saving = outBlob && file ? Math.max(0, file.size - outBlob.size) : 0;
  const download = () => { if (outBlob && outName) downloadBlob(outBlob, outName); };
  const tone = err || tool.error ? 'error' : outBlob ? 'ok' : hasFile && kind === 'other' && tool.busy ? undefined : undefined;

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" onClick={download} disabled={!outBlob}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={tone}>
        {err || tool.error ? (err || tool.error) : !hasFile ? c.dropHint : lossless
          ? busy ? c.running : clean ? `${clean.name} · ${formatBytes(file!.size)} → ${formatBytes(clean.blob.size)} · ${removed.length ? removed.length + ' ' + uiText(locale, '项已移除', 'removed') : uiText(locale, '未发现元数据', 'no metadata found')}` : c.running
          : tool.busy ? c.running : fallback ? `${fallback.name} · ${formatBytes(fallback.blob.size)}` : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '原图', 'Original')}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'image/*'}
                label={uiText(locale, '拖入 JPEG / PNG / WebP，或点击选择', 'Drop a JPEG / PNG / WebP, or click to choose')}
                hint={c.dropHint}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {srcUrl ? <div className="ws-preview-fill"><img src={srcUrl} alt={file?.name ?? ''} /></div> : null}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel
              title={title}
              meta={outBlob ? formatBytes(outBlob.size) : busy || tool.busy ? c.running : undefined}
              tools={outBlob ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={download}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outUrl ? (
                <div className="ws-drop-body">
                  <div className="ws-preview-fill"><img src={outUrl} alt={outName ?? title} /></div>
                  {lossless && clean ? (
                    <div className="ws-keyvals" style={{ padding: 0 }}>
                      <div className="ws-keyval">
                        <div className="ws-keyval-head"><span>{uiText(locale, '已移除的元数据段', 'Removed metadata')}</span><span>{removed.length}</span></div>
                        <code>{removed.length ? removed.join(', ') : uiText(locale, '没有发现 EXIF / GPS / 注释等元数据', 'No EXIF / GPS / comment metadata found')}</code>
                      </div>
                      <div className="ws-keyval">
                        <div className="ws-keyval-head"><span>{uiText(locale, '文件变化', 'File size')}</span></div>
                        <code>{formatBytes(file!.size)} → {formatBytes(clean.blob.size)} (−{formatBytes(saving)})</code>
                      </div>
                    </div>
                  ) : (
                    <p className="ws-aside-hint">{uiText(locale, '此格式不支持无损剥离，已用引擎重新编码为所选格式。', 'This format cannot be stripped losslessly, so it was re-encoded to the chosen format.')}</p>
                  )}
                </div>
              ) : (
                <WsEmpty icon="image" title={busy || tool.busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '处理方式', 'Method')}>
          <div className="tk-result-tile">
            <span>{uiText(locale, '模式', 'Mode')}</span>
            <strong>{lossless || !hasFile ? uiText(locale, '无损剥离', 'Lossless strip') : uiText(locale, '重新编码', 'Re-encode')}</strong>
            <small>{uiText(locale, '不重新编码，直接去掉 EXIF 和 GPS 数据', 'Removes EXIF and GPS data without re-encoding pixels')}</small>
          </div>
          {hasFile && kind === 'other' ? (
            <div className="ws-fields" style={{ marginTop: 12 }}>
              <FieldControl tool={tool} locale={locale} name="format" />
            </div>
          ) : null}
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '支持 JPEG / PNG / WebP 无损处理；其他格式会回退到重新编码。', 'JPEG / PNG / WebP are stripped losslessly; other formats fall back to re-encoding.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!outBlob} onClick={download}>
            <Icon name="download" size={14} />{c.download}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!hasFile} onClick={tool.clear}>
            <Icon name="trash" size={14} />{c.reset}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
