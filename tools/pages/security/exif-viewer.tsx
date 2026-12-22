'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface ExifEntry { group: string; name: string; value: string; }
interface Gps { lat: number; lon: number; alt: number | null; latRef: string; lonRef: string; }
interface ExifInfo { format: string; width: number | null; height: number | null; entries: ExifEntry[]; gps: Gps | null; }

const TAG_NAMES: Record<string, Record<number, string>> = {
  IFD0: {
    0x0100: 'ImageWidth', 0x0101: 'ImageLength', 0x0102: 'BitsPerSample', 0x0103: 'Compression', 0x0106: 'PhotometricInterpretation',
    0x010e: 'ImageDescription', 0x010f: 'Make', 0x0110: 'Model', 0x0112: 'Orientation', 0x011a: 'XResolution', 0x011b: 'YResolution',
    0x0128: 'ResolutionUnit', 0x0131: 'Software', 0x0132: 'DateTime', 0x013b: 'Artist', 0x0213: 'YCbCrPositioning',
    0x8298: 'Copyright', 0x8769: 'ExifIFDPointer', 0x8825: 'GPSInfoIFDPointer',
  },
  ExifIFD: {
    0x829a: 'ExposureTime', 0x829d: 'FNumber', 0x8822: 'ExposureProgram', 0x8827: 'ISO', 0x8830: 'SensitivityType',
    0x9000: 'ExifVersion', 0x9003: 'DateTimeOriginal', 0x9004: 'DateTimeDigitized', 0x9010: 'OffsetTime',
    0x9011: 'OffsetTimeOriginal', 0x9012: 'OffsetTimeDigitized', 0x9201: 'ShutterSpeedValue', 0x9202: 'ApertureValue',
    0x9203: 'BrightnessValue', 0x9204: 'ExposureBiasValue', 0x9205: 'MaxApertureValue', 0x9207: 'MeteringMode',
    0x9208: 'LightSource', 0x9209: 'Flash', 0x920a: 'FocalLength', 0x9214: 'SubjectArea',
    0x9290: 'SubSecTime', 0x9291: 'SubSecTimeOriginal', 0x9292: 'SubSecTimeDigitized',
    0xa000: 'FlashpixVersion', 0xa001: 'ColorSpace', 0xa002: 'PixelXDimension', 0xa003: 'PixelYDimension',
    0xa402: 'ExposureMode', 0xa403: 'WhiteBalance', 0xa404: 'DigitalZoomRatio', 0xa405: 'FocalLengthIn35mmFilm',
    0xa406: 'SceneCaptureType', 0xa408: 'Contrast', 0xa409: 'Saturation', 0xa40a: 'Sharpness',
    0xa420: 'ImageUniqueID', 0xa430: 'CameraOwnerName', 0xa431: 'BodySerialNumber', 0xa432: 'LensSpecification',
    0xa433: 'LensMake', 0xa434: 'LensModel', 0xa435: 'LensSerialNumber',
  },
  GPS: {
    0x0000: 'GPSVersionID', 0x0001: 'GPSLatitudeRef', 0x0002: 'GPSLatitude', 0x0003: 'GPSLongitudeRef', 0x0004: 'GPSLongitude',
    0x0005: 'GPSAltitudeRef', 0x0006: 'GPSAltitude', 0x0007: 'GPSTimeStamp', 0x0008: 'GPSSatellites', 0x0009: 'GPSStatus',
    0x000a: 'GPSMeasureMode', 0x000b: 'GPSDOP', 0x000c: 'GPSSpeedRef', 0x000d: 'GPSSpeed', 0x000e: 'GPSTrackRef',
    0x000f: 'GPSTrack', 0x0010: 'GPSImgDirectionRef', 0x0011: 'GPSImgDirection', 0x0012: 'GPSMapDatum',
    0x001d: 'GPSDateStamp', 0x001e: 'GPSDifferential',
  },
};

const ORIENTATIONS: Record<number, string> = {
  1: 'Normal',
  2: 'Mirrored horizontally',
  3: 'Rotated 180°',
  4: 'Mirrored vertically',
  5: 'Mirrored + rotated 90° CW',
  6: 'Rotated 90° CW',
  7: 'Mirrored + rotated 90° CCW',
  8: 'Rotated 90° CCW',
};

function fmtNum(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (Number.isInteger(value)) return String(value);
  return String(Number(value.toFixed(6)));
}

function formatValue(group: string, tag: number, raw: unknown): string {
  if (raw === '' || raw === undefined || raw === null) return '—';
  if (Array.isArray(raw)) {
    if (group === 'GPS' && tag === 0x0000) return raw.map((v) => (typeof v === 'number' ? String(Math.round(v)) : '0')).join('.');
    return raw.map((v) => (typeof v === 'number' ? fmtNum(v) : String(v))).join(', ');
  }
  if (typeof raw === 'number') {
    if (tag === 0x829a) return raw >= 1 ? `${fmtNum(raw)} s` : `1/${Math.round(1 / raw)} s`;
    if (tag === 0x829d) return `f/${fmtNum(raw)}`;
    if (tag === 0x920a) return `${fmtNum(raw)} mm`;
    if (tag === 0x0112) return ORIENTATIONS[raw] ?? String(raw);
    if (group === 'GPS' && tag === 0x0005) return raw === 1 ? 'Below sea level' : 'Above sea level';
    if (group === 'GPS' && tag === 0x0006) return `${fmtNum(raw)} m`;
    if (tag === 0xa002 || tag === 0xa003 || tag === 0x0100 || tag === 0x0101) return `${raw} px`;
    if (tag === 0x0128) return raw === 2 ? 'inches' : 'cm';
    if (tag === 0x8822) return ['Not defined', 'Manual', 'Normal', 'Aperture priority', 'Shutter priority', 'Creative', 'Action', 'Portrait', 'Landscape'][raw] ?? String(raw);
    if (tag === 0xa001) return raw === 1 ? 'sRGB' : raw === 0xffff ? 'Uncalibrated' : String(raw);
    return fmtNum(raw);
  }
  return String(raw);
}

function readValue(view: DataView, base: number, entryOff: number, type: number, count: number, le: boolean): unknown {
  const sizes: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8 };
  const unit = sizes[type];
  if (!unit || count <= 0) return '';
  const size = unit * count;
  const dataOff = size > 4 ? base + view.getUint32(entryOff + 8, le) : entryOff + 8;
  if (dataOff < 0 || dataOff + size > view.byteLength) return '';
  if (type === 2) {
    let text = '';
    for (let i = 0; i < count; i++) {
      const code = view.getUint8(dataOff + i);
      if (code === 0) break;
      text += String.fromCharCode(code);
    }
    return text.trim();
  }
  if (type === 7) {
    let hex = '';
    const limit = Math.min(count, 32);
    for (let i = 0; i < limit; i++) hex += view.getUint8(dataOff + i).toString(16).padStart(2, '0');
    return count > limit ? hex + '…' : hex;
  }
  const values: number[] = [];
  if (type === 5 || type === 10) {
    for (let i = 0; i < count; i++) {
      const o = dataOff + i * 8;
      const num = type === 5 ? view.getUint32(o, le) : view.getInt32(o, le);
      const den = type === 5 ? view.getUint32(o + 4, le) : view.getInt32(o + 4, le);
      values.push(den === 0 ? 0 : num / den);
    }
  } else {
    for (let i = 0; i < count; i++) {
      const o = dataOff + i * unit;
      switch (type) {
        case 1: values.push(view.getUint8(o)); break;
        case 3: values.push(view.getUint16(o, le)); break;
        case 4: values.push(view.getUint32(o, le)); break;
        case 6: values.push(view.getInt8(o)); break;
        case 8: values.push(view.getInt16(o, le)); break;
        case 9: values.push(view.getInt32(o, le)); break;
        case 11: values.push(view.getFloat32(o, le)); break;
        case 12: values.push(view.getFloat64(o, le)); break;
        default: values.push(view.getUint8(o)); break;
      }
    }
  }
  return count === 1 ? values[0] : values;
}

function parseTiff(view: DataView, base: number): { entries: ExifEntry[]; gps: Gps | null } {
  const entries: ExifEntry[] = [];
  let gps: Gps | null = null;
  if (base + 8 > view.byteLength) return { entries, gps };
  const order = view.getUint16(base, false);
  if (order !== 0x4949 && order !== 0x4d4d) return { entries, gps };
  const le = order === 0x4949;
  if (view.getUint16(base + 2, le) !== 42) return { entries, gps };
  const rawGps: Record<number, unknown> = {};

  const visit = (offset: number, group: string, depth: number) => {
    if (depth > 2 || offset <= 0) return;
    const start = base + offset;
    if (start + 2 > view.byteLength) return;
    const count = view.getUint16(start, le);
    const max = Math.min(count, 512);
    let exifPtr = 0;
    let gpsPtr = 0;
    for (let i = 0; i < max; i++) {
      const e = start + 2 + i * 12;
      if (e + 12 > view.byteLength) break;
      const tag = view.getUint16(e, le);
      const type = view.getUint16(e + 2, le);
      const n = view.getUint32(e + 4, le);
      if (group === 'IFD0' && tag === 0x8769) { exifPtr = view.getUint32(e + 8, le); continue; }
      if (group === 'IFD0' && tag === 0x8825) { gpsPtr = view.getUint32(e + 8, le); continue; }
      if (group === 'ExifIFD' && tag === 0x927c) continue;
      const raw = readValue(view, base, e, type, n, le);
      const name = TAG_NAMES[group]?.[tag] ?? `Tag 0x${tag.toString(16).padStart(4, '0')}`;
      if (group === 'GPS') rawGps[tag] = raw;
      entries.push({ group, name, value: formatValue(group, tag, raw) });
    }
    if (group === 'IFD0') {
      if (exifPtr) visit(exifPtr, 'ExifIFD', depth + 1);
      if (gpsPtr) visit(gpsPtr, 'GPS', depth + 1);
    }
  };

  const first = view.getUint32(base + 4, le);
  visit(first, 'IFD0', 0);

  const dms = (value: unknown): number | null => {
    if (!Array.isArray(value) || value.length !== 3) return null;
    if (!value.every((v) => typeof v === 'number')) return null;
    const [a, b, c] = value as number[];
    return Math.abs(a) + Math.abs(b) / 60 + Math.abs(c) / 3600;
  };
  const latBase = dms(rawGps[0x0002]);
  const lonBase = dms(rawGps[0x0004]);
  if (latBase !== null && lonBase !== null) {
    const latRef = typeof rawGps[0x0001] === 'string' ? rawGps[0x0001] : '';
    const lonRef = typeof rawGps[0x0003] === 'string' ? rawGps[0x0003] : '';
    const altRaw = rawGps[0x0006];
    const lat = latRef.toUpperCase() === 'S' ? -latBase : latBase;
    const lon = lonRef.toUpperCase() === 'W' ? -lonBase : lonBase;
    const alt = typeof altRaw === 'number' ? (rawGps[0x0005] === 1 ? -altRaw : altRaw) : null;
    gps = { lat, lon, alt, latRef, lonRef };
    const latEntry = entries.find((entry) => entry.group === 'GPS' && entry.name === 'GPSLatitude');
    const lonEntry = entries.find((entry) => entry.group === 'GPS' && entry.name === 'GPSLongitude');
    const latArr = Array.isArray(rawGps[0x0002]) ? (rawGps[0x0002] as number[]) : null;
    const lonArr = Array.isArray(rawGps[0x0004]) ? (rawGps[0x0004] as number[]) : null;
    if (latEntry && latArr) latEntry.value = `${fmtNum(latArr[0])}° ${fmtNum(latArr[1])}' ${fmtNum(latArr[2])}" ${latRef} (${lat.toFixed(6)})`;
    if (lonEntry && lonArr) lonEntry.value = `${fmtNum(lonArr[0])}° ${fmtNum(lonArr[1])}' ${fmtNum(lonArr[2])}" ${lonRef} (${lon.toFixed(6)})`;
  }

  return { entries, gps };
}

function parseExif(buffer: ArrayBuffer): ExifInfo {
  const view = new DataView(buffer);
  const len = view.byteLength;
  const info: ExifInfo = { format: '—', width: null, height: null, entries: [], gps: null };

  if (len >= 2 && view.getUint8(0) === 0xff && view.getUint8(1) === 0xd8) {
    info.format = 'JPEG';
    let off = 2;
    while (off + 4 <= len) {
      if (view.getUint8(off) !== 0xff) { off++; continue; }
      let marker = view.getUint8(off + 1);
      while (marker === 0xff && off + 2 < len) { off++; marker = view.getUint8(off + 1); }
      off += 2;
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (marker === 0xd9 || marker === 0xda) break;
      if (off + 2 > len) break;
      const segLen = view.getUint16(off, false);
      if (segLen < 2 || off + segLen > len) break;
      if (marker === 0xe1 && segLen >= 8) {
        const p = off + 2;
        if (
          view.getUint8(p) === 0x45 && view.getUint8(p + 1) === 0x78 && view.getUint8(p + 2) === 0x69
          && view.getUint8(p + 3) === 0x66 && view.getUint8(p + 4) === 0 && view.getUint8(p + 5) === 0
        ) {
          const tiff = parseTiff(view, p + 6);
          info.entries.push(...tiff.entries);
          info.gps = tiff.gps;
        }
      }
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc && segLen >= 7) {
        info.height = view.getUint16(off + 3, false);
        info.width = view.getUint16(off + 5, false);
      }
      off += segLen;
    }
    return info;
  }

  if (len >= 8 && view.getUint32(0, false) === 0x89504e47 && view.getUint32(4, false) === 0x0d0a1a0a) {
    info.format = 'PNG';
    let off = 8;
    while (off + 12 <= len) {
      const chunkLen = view.getUint32(off, false);
      const type = String.fromCharCode(view.getUint8(off + 4), view.getUint8(off + 5), view.getUint8(off + 6), view.getUint8(off + 7));
      const dataOff = off + 8;
      if (dataOff + chunkLen > len) break;
      if (type === 'IHDR' && chunkLen >= 8) {
        info.width = view.getUint32(dataOff, false);
        info.height = view.getUint32(dataOff + 4, false);
      }
      if (type === 'eXIf') {
        const tiff = parseTiff(view, dataOff);
        info.entries.push(...tiff.entries);
        info.gps = tiff.gps;
      }
      if (type === 'IEND') break;
      off = dataOff + chunkLen + 4;
    }
    return info;
  }

  if (len >= 12 && view.getUint32(0, false) === 0x52494646 && view.getUint32(8, false) === 0x57454250) {
    info.format = 'WebP';
    let off = 12;
    while (off + 8 <= len) {
      const fourcc = String.fromCharCode(view.getUint8(off), view.getUint8(off + 1), view.getUint8(off + 2), view.getUint8(off + 3));
      const size = view.getUint32(off + 4, true);
      const dataOff = off + 8;
      if (dataOff + size > len) break;
      if (fourcc === 'EXIF') {
        let start = dataOff;
        if (size >= 6 && view.getUint8(start) === 0x45 && view.getUint8(start + 1) === 0x78 && view.getUint8(start + 2) === 0x69 && view.getUint8(start + 3) === 0x66) start += 6;
        const tiff = parseTiff(view, start);
        info.entries.push(...tiff.entries);
        info.gps = tiff.gps;
      }
      off = dataOff + size + (size % 2);
    }
    return info;
  }

  info.format = 'Unknown';
  return info;
}

/** EXIF Viewer: file drop with a real in-browser JPEG / PNG / WebP EXIF + GPS parser (the declarative spec only returns a placeholder). */
export default function ExifViewerPage({ locale }: PageProps) {
  const tool = useTool('exif-viewer');
  const c = wsCopy(locale);
  const [info, setInfo] = useState<ExifInfo | null>(null);
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const file = tool.files[0];

  useEffect(() => {
    if (!file) { setPreviewUrl(''); return; }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    let alive = true;
    if (!file) { setInfo(null); setParsing(false); setParseError(''); return; }
    setParsing(true);
    setParseError('');
    (async () => {
      try {
        const buffer = await file.arrayBuffer();
        const parsed = parseExif(buffer);
        if (alive) setInfo(parsed);
      } catch (e) {
        if (alive) { setParseError(e instanceof Error ? e.message : String(e)); setInfo(null); }
      } finally {
        if (alive) setParsing(false);
      }
    })();
    return () => { alive = false; };
  }, [file]);

  if (!tool.spec) return <ToolLoading />;
  const hasFile = Boolean(file);
  const groups = [
    { key: 'IFD0', label: uiText(locale, '图像', 'Image') },
    { key: 'ExifIFD', label: uiText(locale, '拍摄参数', 'Capture') },
    { key: 'GPS', label: uiText(locale, '位置', 'Location') },
  ];
  const summary = info && file
    ? JSON.stringify({ file: file.name, size: file.size, type: file.type, format: info.format, width: info.width, height: info.height, gps: info.gps, entries: info.entries }, null, 2)
    : '';
  const copySummary = async () => {
    if (!summary) return;
    if (await copyText(summary)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };
  const tone = !hasFile ? undefined : parseError ? 'error' : info?.gps ? 'warn' : info ? 'ok' : undefined;
  const statusText = !hasFile
    ? c.dropHint
    : parsing
      ? c.running
      : parseError
        ? parseError
        : info
          ? info.gps
            ? `${info.entries.length} ${uiText(locale, '个标签', 'tags')} · ${uiText(locale, '包含 GPS 位置', 'GPS location found')}`
            : info.entries.length
              ? `${info.entries.length} ${uiText(locale, '个标签', 'tags')} · ${uiText(locale, '未发现 GPS', 'No GPS data')}`
              : uiText(locale, '未发现 EXIF 元数据', 'No EXIF metadata found')
          : c.emptyResultTitle;

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" onClick={() => void copySummary()} disabled={!summary}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : uiText(locale, '复制 JSON', 'Copy JSON')}
        </button>
      </ToolActions>
      <ToolStatus tone={tone}>{statusText}</ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            className={!hasFile ? 'ws-panel--upload' : ''}
            title={uiText(locale, '照片', 'Photo')}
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
                label={hasFile ? uiText(locale, '换一张照片', 'Choose another photo') : c.dropLabel}
                hint={hasFile ? undefined : uiText(locale, '支持 JPEG / PNG / WebP（含 EXIF 的照片）', 'JPEG, PNG and WebP photos with EXIF')}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {previewUrl ? <div className="ws-preview-fill"><img src={previewUrl} alt={file?.name ?? ''} /></div> : null}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel
              title={c.result}
              meta={info ? `${info.width ?? '—'} × ${info.height ?? '—'}` : parsing ? c.running : undefined}
            >
              {parsing ? (
                <WsEmpty icon="search" title={c.running} />
              ) : parseError ? (
                <div className="ws-result-pad"><div className="notice" data-tone="error">{parseError}</div></div>
              ) : info ? (
                <div className="ws-result-pad ws-result-stack">
                  {info.gps ? (
                    <div className="notice" data-tone="warn">
                      {uiText(locale, '这张照片包含 GPS 位置：', 'This photo contains GPS location:')}{' '}
                      {info.gps.lat.toFixed(6)}, {info.gps.lon.toFixed(6)}
                      {info.gps.alt !== null ? ` · ${info.gps.alt.toFixed(1)} m` : ''}
                    </div>
                  ) : null}
                  {info.entries.length === 0 ? (
                    <WsEmpty
                      icon="check"
                      title={uiText(locale, '未发现 EXIF 元数据', 'No EXIF metadata found')}
                      body={uiText(locale, '这张图片没有可读取的 EXIF / GPS 信息。', 'This image has no readable EXIF or GPS data.')}
                    />
                  ) : (
                    groups.map((group) => {
                      const rows = info.entries.filter((entry) => entry.group === group.key);
                      if (!rows.length) return null;
                      return (
                        <div className="tk-result-tile tk-result-tile--wide" key={group.key}>
                          <span>{group.label} · {rows.length}</span>
                          <div>
                            {rows.map((entry, index) => (
                              <ResultRow key={entry.name + index} label={entry.name} value={entry.value} mono={false} />
                            ))}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              ) : null}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '文件信息', 'File info')}>
          <dl className="ws-about">
            <div><dt>{c.input}</dt><dd>{file ? file.name : '—'}</dd></div>
            <div><dt>{specText(locale, 'Format')}</dt><dd>{info?.format ?? '—'}</dd></div>
            <div><dt>{specText(locale, 'Size')}</dt><dd>{info && info.width !== null && info.height !== null ? `${info.width} × ${info.height}` : file ? formatBytes(file.size) : '—'}</dd></div>
            <div><dt>EXIF</dt><dd>{info ? info.entries.length : '—'}</dd></div>
          </dl>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, 'EXIF 由浏览器在本机解析；文件不会上传。', 'EXIF is parsed locally in your browser; the file is never uploaded.')}</p>
          {info?.gps ? <p className="ws-aside-hint">{uiText(locale, '发布照片前建议先用“EXIF 清除”移除元数据。', 'Before sharing this photo, remove its metadata with EXIF Remover.')}</p> : null}
        </WsSection>
      </WsAside>
    </>
  );
}
