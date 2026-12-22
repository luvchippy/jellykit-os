'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { copyText, downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const ID = 'image-metadata';

interface ExifEntry { tag: number; type: number; count: number; value: number[] | string; }
interface ExifField { label: string; value: string; }
interface ExifResult { fields: ExifField[]; gps: ExifField[]; }

const TAGS: Record<number, string> = {
  0x010e: 'Description',
  0x010f: 'Make',
  0x0110: 'Model',
  0x0112: 'Orientation',
  0x011a: 'XResolution',
  0x011b: 'YResolution',
  0x0128: 'ResolutionUnit',
  0x0131: 'Software',
  0x0132: 'DateTime',
  0x013b: 'Artist',
  0x8298: 'Copyright',
  0x829a: 'ExposureTime',
  0x829d: 'FNumber',
  0x8822: 'ExposureProgram',
  0x8827: 'ISO',
  0x9000: 'ExifVersion',
  0x9003: 'DateTimeOriginal',
  0x9004: 'DateTimeDigitized',
  0x9204: 'ExposureBias',
  0x9207: 'MeteringMode',
  0x9209: 'Flash',
  0x920a: 'FocalLength',
  0x9286: 'UserComment',
  0xa002: 'PixelXDimension',
  0xa003: 'PixelYDimension',
  0xa405: 'FocalLength35mm',
  0xa434: 'LensModel',
};

function readIFD(view: DataView, tiffStart: number, ifdRel: number, le: boolean): ExifEntry[] {
  const out: ExifEntry[] = [];
  if (tiffStart + ifdRel + 2 > view.byteLength) return out;
  const count = view.getUint16(tiffStart + ifdRel, le);
  const max = Math.min(count, 256);
  const sizes: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8 };
  for (let i = 0; i < max; i++) {
    const off = tiffStart + ifdRel + 2 + i * 12;
    if (off + 12 > view.byteLength) break;
    const tag = view.getUint16(off, le);
    const type = view.getUint16(off + 2, le);
    const n = view.getUint32(off + 4, le);
    const size = (sizes[type] ?? 1) * n;
    const dataOff = size <= 4 ? off + 8 : tiffStart + view.getUint32(off + 8, le);
    if (dataOff < 0 || dataOff + size > view.byteLength) continue;
    let value: number[] | string = '';
    if (type === 2) {
      let s = '';
      for (let k = 0; k < n && dataOff + k < view.byteLength; k++) {
        const ch = view.getUint8(dataOff + k);
        if (ch === 0) break;
        s += String.fromCharCode(ch);
      }
      value = s;
    } else if (type === 1 || type === 7) {
      const bytes: number[] = [];
      for (let k = 0; k < Math.min(n, 64); k++) bytes.push(view.getUint8(dataOff + k));
      if (tag === 0x9000 && bytes.length >= 4) value = String.fromCharCode(...bytes.slice(0, 4));
      else if (tag === 0x9286) value = bytes.slice(8).filter((b) => b >= 32 && b < 127).map((b) => String.fromCharCode(b)).join('');
      else value = bytes.map((b) => b.toString(16).padStart(2, '0')).join(' ');
    } else if (type === 3 || type === 8) {
      const arr: number[] = [];
      for (let k = 0; k < Math.min(n, 16); k++) arr.push(view.getUint16(dataOff + k * 2, le));
      value = arr;
    } else if (type === 4) {
      const arr: number[] = [];
      for (let k = 0; k < Math.min(n, 16); k++) arr.push(view.getUint32(dataOff + k * 4, le));
      value = arr;
    } else if (type === 9) {
      const arr: number[] = [];
      for (let k = 0; k < Math.min(n, 16); k++) arr.push(view.getInt32(dataOff + k * 4, le));
      value = arr;
    } else if (type === 5 || type === 10) {
      const arr: number[] = [];
      for (let k = 0; k < Math.min(n, 16); k++) {
        const num = type === 5 ? view.getUint32(dataOff + k * 8, le) : view.getInt32(dataOff + k * 8, le);
        const den = type === 5 ? view.getUint32(dataOff + k * 8 + 4, le) : view.getInt32(dataOff + k * 8 + 4, le);
        arr.push(den === 0 ? 0 : num / den);
      }
      value = arr;
    }
    out.push({ tag, type, count: n, value });
  }
  return out;
}

function formatValue(e: ExifEntry): string {
  const v = e.value;
  if (typeof v === 'string') return v.trim();
  if (!Array.isArray(v) || !v.length) return '';
  if (e.tag === 0x829a) return v[0] > 0 && v[0] < 1 ? '1/' + Math.round(1 / v[0]) + ' s' : v[0] + ' s';
  if (e.tag === 0x829d) return 'f/' + v[0].toFixed(1);
  if (e.tag === 0x920a) return v[0].toFixed(1) + ' mm';
  if (e.tag === 0x9204) return (v[0] > 0 ? '+' : '') + v[0].toFixed(2) + ' EV';
  if (e.tag === 0x011a || e.tag === 0x011b) return v[0].toFixed(1);
  if (e.tag === 0xa405) return Math.round(v[0]) + ' mm';
  if (e.tag === 0x8827) return String(Math.round(v[0]));
  return v.map((n) => (Number.isInteger(n) ? String(n) : n.toFixed(3))).join(', ');
}

function parseTiff(view: DataView, start: number): ExifResult {
  const empty: ExifResult = { fields: [], gps: [] };
  if (start + 8 > view.byteLength) return empty;
  const order = view.getUint16(start, false);
  if (order !== 0x4949 && order !== 0x4d4d) return empty;
  const le = order === 0x4949;
  if (view.getUint16(start + 2, le) !== 42) return empty;
  const ifd0 = view.getUint32(start + 4, le);
  const fields: ExifField[] = [];
  const gps: ExifField[] = [];
  let exifIfd = 0;
  let gpsIfd = 0;
  const collect = (entries: ExifEntry[]) => {
    for (const e of entries) {
      if (e.tag === 0x8769) { if (Array.isArray(e.value) && e.value.length) exifIfd = e.value[0]; continue; }
      if (e.tag === 0x8825) { if (Array.isArray(e.value) && e.value.length) gpsIfd = e.value[0]; continue; }
      const label = TAGS[e.tag];
      if (!label) continue;
      const text = formatValue(e);
      if (text) fields.push({ label, value: text });
    }
  };
  collect(readIFD(view, start, ifd0, le));
  if (exifIfd) collect(readIFD(view, start, exifIfd, le));
  if (gpsIfd) {
    const entries = readIFD(view, start, gpsIfd, le);
    const map = new Map<number, ExifEntry>();
    entries.forEach((e) => map.set(e.tag, e));
    const dms = (e?: ExifEntry): number | null => {
      if (!e || !Array.isArray(e.value) || e.value.length < 3) return null;
      return e.value[0] + e.value[1] / 60 + e.value[2] / 3600;
    };
    const ref = (tag: number): string => {
      const e = map.get(tag);
      return typeof e?.value === 'string' ? e.value.trim() : '';
    };
    const lat = dms(map.get(2));
    const lon = dms(map.get(4));
    if (lat !== null && lon !== null) {
      const latRef = ref(1).toUpperCase();
      const lonRef = ref(3).toUpperCase();
      const signedLat = lat * (latRef === 'S' ? -1 : 1);
      const signedLon = lon * (lonRef === 'W' ? -1 : 1);
      gps.push({ label: 'GPS', value: signedLat.toFixed(6) + ', ' + signedLon.toFixed(6) });
    }
    const alt = map.get(6);
    if (alt && Array.isArray(alt.value) && alt.value.length) gps.push({ label: 'Altitude', value: alt.value[0].toFixed(1) + ' m' });
    const date = map.get(0x001d);
    if (date && typeof date.value === 'string' && date.value.trim()) gps.push({ label: 'GPSDate', value: date.value.trim() });
  }
  return { fields, gps };
}

function parseExif(buffer: ArrayBuffer): ExifResult | null {
  const view = new DataView(buffer);
  if (view.byteLength < 4) return null;
  if (view.getUint16(0, false) !== 0xffd8) return null;
  let off = 2;
  while (off + 4 <= view.byteLength) {
    if (view.getUint8(off) !== 0xff) { off++; continue; }
    const marker = view.getUint8(off + 1);
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { off += 2; continue; }
    if (marker === 0xda || marker === 0xd9) break;
    const len = view.getUint16(off + 2, false);
    if (len < 2) break;
    if (marker === 0xe1 && len >= 8 && view.getUint32(off + 4, false) === 0x45786966 && view.getUint16(off + 8, false) === 0) {
      try {
        return parseTiff(view, off + 10);
      } catch {
        return null;
      }
    }
    off += 2 + len;
  }
  return null;
}

const basicLabel = (key: string, locale: PageProps['locale']): string => {
  if (key === 'file') return uiText(locale, '文件', 'File');
  if (key === 'type') return specText(locale, 'Type');
  if (key === 'size') return specText(locale, 'Size');
  if (key === 'dimensions') return uiText(locale, '尺寸', 'Dimensions');
  if (key === 'megapixels') return uiText(locale, '像素数', 'Megapixels');
  if (key === 'aspect') return uiText(locale, '宽高比', 'Aspect ratio');
  return key;
};

/** Image Metadata: file basics plus a real in-browser JPEG EXIF/GPS parser. */
export default function ImageMetadataPage({ locale }: PageProps) {
  const tool = useTool(ID);
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [exif, setExif] = useState<ExifResult | null>(null);
  const [parsing, setParsing] = useState(false);
  const [copied, setCopied] = useState(false);
  const file = tool.files[0];

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!file) { setExif(null); setParsing(false); return; }
    let alive = true;
    setParsing(true);
    setExif(null);
    file.arrayBuffer()
      .then((buffer) => {
        if (!alive) return;
        let parsed: ExifResult | null = null;
        try { parsed = parseExif(buffer); } catch { parsed = null; }
        setExif(parsed ?? { fields: [], gps: [] });
        setParsing(false);
      })
      .catch(() => {
        if (!alive) return;
        setExif({ fields: [], gps: [] });
        setParsing(false);
      });
    return () => { alive = false; };
  }, [file]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get(ID)!, locale);
  const hasFile = Boolean(file);
  const basicLines = (tool.result?.text ?? '')
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      const i = line.indexOf(':');
      return i < 0 ? { key: '', value: line } : { key: line.slice(0, i).trim(), value: line.slice(i + 1).trim() };
    });
  const exifFields = exif?.fields ?? [];
  const gpsFields = exif?.gps ?? [];
  const summary = [
    ...basicLines.map((l) => `${basicLabel(l.key, locale)}: ${l.value}`),
    ...exifFields.map((f) => `${f.label}: ${f.value}`),
    ...gpsFields.map((f) => `${f.label}: ${f.value}`),
  ].join('\n');
  const customResult = summary ? { text: summary } : null;
  const actionsTool = {
    ...tool,
    result: customResult,
    hasResult: Boolean(summary),
    copied,
    copyResult: async () => {
      if (!summary) return false;
      const ok = await copyText(summary);
      if (ok) {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1400);
      }
      return ok;
    },
    downloadResult: () => {
      if (!summary || !file) return;
      downloadBlob(new Blob([summary], { type: 'text/plain;charset=utf-8' }), file.name.replace(/\.[^.]+$/, '') + '-metadata.txt');
    },
  };
  const exportJson = () => {
    if (!file) return;
    const payload = {
      file: file.name,
      type: file.type,
      size: file.size,
      basic: Object.fromEntries(basicLines.filter((l) => l.key).map((l) => [l.key, l.value])),
      exif: Object.fromEntries(exifFields.map((f) => [f.label, f.value])),
      gps: Object.fromEntries(gpsFields.map((f) => [f.label, f.value])),
    };
    downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), file.name.replace(/\.[^.]+$/, '') + '-metadata.json');
  };

  const exifCount = exifFields.length + gpsFields.length;
  const status = tool.error
    ? tool.error
    : !hasFile
      ? c.dropHint
      : parsing || tool.busy
        ? c.running
        : exifCount > 0
          ? `EXIF: ${exifFields.length} ${uiText(locale, '个字段', 'fields')}${gpsFields.length ? ` · GPS ${uiText(locale, '已找到', 'found')}` : ''}`
          : uiText(locale, '未发现可识别的 EXIF 元数据', 'No readable EXIF metadata found');

  return (
    <>
      <ToolActions tool={actionsTool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : hasFile && !parsing && !tool.busy ? (exifCount > 0 ? 'ok' : 'warn') : undefined}>
        {status}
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
                label={c.dropLabel}
                hint={c.dropHint}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {srcUrl ? <div className="ws-preview-fill"><img src={srcUrl} alt={file?.name ?? ''} /></div> : null}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel
              title={uiText(locale, '元数据', 'Metadata')}
              meta={exifCount > 0 ? `EXIF ${exifCount}` : parsing ? c.running : undefined}
              tools={hasFile ? (
                <button className="ws-icon-btn" type="button" title={uiText(locale, '导出 JSON', 'Export JSON')} aria-label={uiText(locale, '导出 JSON', 'Export JSON')} onClick={exportJson}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {basicLines.length || exifCount ? (
                <div className="ws-drop-body">
                  <div style={{ border: '1px solid var(--edge)', borderRadius: 12, background: 'var(--surface)', overflow: 'hidden' }}>
                    {basicLines.map((line, idx) => (
                      <ResultRow key={line.key + ':' + idx} label={basicLabel(line.key, locale)} value={line.value} />
                    ))}
                  </div>
                  {exifCount > 0 ? (
                    <div style={{ border: '1px solid var(--edge)', borderRadius: 12, background: 'var(--surface)', overflow: 'hidden' }}>
                      {exifFields.map((f) => <ResultRow key={f.label} label={f.label} value={f.value} />)}
                      {gpsFields.map((f) => <ResultRow key={f.label} label={f.label} value={f.value} />)}
                    </div>
                  ) : !parsing && !tool.busy ? (
                    <div className="notice" data-tone="warn" style={{ fontSize: 12 }}>
                      {uiText(locale, '这张图片没有可识别的 JPEG EXIF 数据（PNG/WebP/AVIF 通常不含，或相机写入时已清除）。', 'This image has no readable JPEG EXIF block (PNG/WebP/AVIF usually omit it, or the camera cleared it).')}
                    </div>
                  ) : null}
                </div>
              ) : (
                <WsEmpty icon="image" title={tool.busy || parsing ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, 'EXIF 摘要', 'EXIF summary')}>
          <div className="tk-metrics" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
            <div className="tk-metric">
              <span>{uiText(locale, 'EXIF 字段', 'EXIF fields')}</span>
              <strong style={{ fontSize: 18 }}>{parsing ? '…' : exifFields.length}</strong>
            </div>
            <div className="tk-metric">
              <span>GPS</span>
              <strong style={{ fontSize: 18 }}>{parsing ? '…' : gpsFields.length ? uiText(locale, '已找到', 'found') : uiText(locale, '无', 'none')}</strong>
            </div>
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>
            {uiText(locale, '页面在浏览器中直接解析 JPEG 的 APP1/TIFF 结构（机身、镜头、曝光、时间、GPS 等）；不读取也不上传到服务器。', 'The page parses the JPEG APP1/TIFF structure in your browser (camera, lens, exposure, dates, GPS, and more). Nothing is read by or uploaded to a server.')}
          </p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!summary} onClick={exportJson}>
            <Icon name="download" size={14} />{uiText(locale, '导出 JSON', 'Export JSON')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!summary} onClick={() => void actionsTool.copyResult()}>
            <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
