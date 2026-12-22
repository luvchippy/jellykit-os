'use client';

import { useEffect, useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface DecodedFrame { blob: Blob; delay: number; }
interface GceState { disposal: number; transparent: number; delay: number; }

function lzwDecode(data: Uint8Array, minCodeSize: number, pixelCount: number): Uint8Array {
  const clear = 1 << minCodeSize;
  const eoi = clear + 1;
  const out = new Uint8Array(pixelCount);
  let outPos = 0;
  let bitPos = 0;
  let codeSize = minCodeSize + 1;
  let next = eoi + 1;
  let dict: number[][] = [];
  const reset = () => {
    dict = [];
    for (let i = 0; i < clear; i++) dict[i] = [i];
    dict[clear] = [];
    dict[eoi] = [];
    codeSize = minCodeSize + 1;
    next = eoi + 1;
  };
  reset();
  const readCode = (): number => {
    let code = 0;
    for (let i = 0; i < codeSize; i++) {
      const byte = data[bitPos >> 3] ?? 0;
      code |= ((byte >> (bitPos & 7)) & 1) << i;
      bitPos++;
    }
    return code;
  };
  let prev: number[] | null = null;
  while (outPos < pixelCount) {
    const code = readCode();
    if (code === clear) { reset(); prev = null; continue; }
    if (code === eoi) break;
    let entry: number[];
    if (code < dict.length && dict[code]) entry = dict[code];
    else if (code === next && prev) entry = [...prev, prev[0]];
    else break;
    for (const v of entry) { if (outPos < pixelCount) out[outPos++] = v; }
    if (prev) {
      if (next < 4096) {
        dict[next++] = [...prev, entry[0]];
        if (next === (1 << codeSize) && codeSize < 12) codeSize++;
      }
    }
    prev = entry;
  }
  return out;
}

/** Self-contained GIF89a parser: LZW decoding, interlacing, transparency and disposal methods to PNG frames. */
async function decodeGif(file: File): Promise<{ frames: DecodedFrame[]; width: number; height: number }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.length < 13) throw new Error('Not a GIF file');
  let p = 0;
  const readStr = (n: number) => { let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(bytes[p + i]); p += n; return s; };
  const u16 = () => { const v = bytes[p] | (bytes[p + 1] << 8); p += 2; return v; };
  const signature = readStr(6);
  if (signature !== 'GIF87a' && signature !== 'GIF89a') throw new Error('Not a GIF file');
  const width = u16();
  const height = u16();
  const packed = bytes[p++];
  p++; // background colour index
  p++; // pixel aspect ratio
  let globalTable = new Uint8Array(0);
  if (packed & 0x80) {
    const size = 3 * (1 << ((packed & 7) + 1));
    globalTable = bytes.slice(p, p + size);
    p += size;
  }
  const readBlocks = (): Uint8Array => {
    const parts: Uint8Array[] = [];
    let total = 0;
    while (p < bytes.length) {
      const n = bytes[p++];
      if (!n) break;
      parts.push(bytes.subarray(p, p + n));
      total += n;
      p += n;
    }
    const out = new Uint8Array(total);
    let off = 0;
    for (const part of parts) { out.set(part, off); off += part.length; }
    return out;
  };
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');
  let state = new Uint8ClampedArray(width * height * 4);
  let gce: GceState = { disposal: 0, transparent: -1, delay: 100 };
  const frames: DecodedFrame[] = [];
  const encodePng = (): Promise<Blob> => new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not encode frame'))), 'image/png');
  });
  while (p < bytes.length) {
    const block = bytes[p++];
    if (block === 0x3b) break;
    if (block === 0x21) {
      const label = bytes[p++];
      if (label === 0xf9) {
        const blockSize = bytes[p++];
        const flags = bytes[p];
        const delay = bytes[p + 1] | (bytes[p + 2] << 8);
        const transparent = bytes[p + 3];
        p += blockSize;
        while (p < bytes.length) { const n = bytes[p++]; if (!n) break; p += n; }
        gce = { disposal: (flags >> 2) & 7, transparent: flags & 1 ? transparent : -1, delay: Math.max(20, delay * 10) };
      } else {
        while (p < bytes.length) { const n = bytes[p++]; if (!n) break; p += n; }
      }
      continue;
    }
    if (block !== 0x2c) break;
    const left = u16();
    const top = u16();
    const fw = u16();
    const fh = u16();
    const ipacked = bytes[p++];
    let table = globalTable;
    if (ipacked & 0x80) {
      const size = 3 * (1 << ((ipacked & 7) + 1));
      table = bytes.slice(p, p + size);
      p += size;
    }
    const interlaced = (ipacked & 0x40) !== 0;
    const minCodeSize = bytes[p++];
    const lzw = readBlocks();
    const indices = lzwDecode(lzw, minCodeSize, fw * fh);
    const rowOrder: number[] = [];
    if (interlaced) {
      for (const [start, step] of [[0, 8], [4, 8], [2, 4], [1, 2]]) {
        for (let y = start; y < fh; y += step) rowOrder.push(y);
      }
    }
    const previous = gce.disposal === 3 ? state.slice() : null;
    for (let sy = 0; sy < fh; sy++) {
      const y = top + (interlaced ? (rowOrder[sy] ?? sy) : sy);
      if (y < 0 || y >= height) continue;
      for (let sx = 0; sx < fw; sx++) {
        const x = left + sx;
        if (x < 0 || x >= width) continue;
        const idx = indices[sy * fw + sx];
        if (idx === gce.transparent) continue;
        if (idx * 3 + 2 >= table.length) continue;
        const dst = (y * width + x) * 4;
        state[dst] = table[idx * 3];
        state[dst + 1] = table[idx * 3 + 1];
        state[dst + 2] = table[idx * 3 + 2];
        state[dst + 3] = 255;
      }
    }
    ctx.putImageData(new ImageData(new Uint8ClampedArray(state), width, height), 0, 0);
    frames.push({ blob: await encodePng(), delay: gce.delay });
    if (frames.length > 400) throw new Error('This GIF has too many frames');
    if (gce.disposal === 2) {
      for (let yy = Math.max(0, top); yy < Math.min(height, top + fh); yy++) {
        for (let xx = Math.max(0, left); xx < Math.min(width, left + fw); xx++) {
          const dst = (yy * width + xx) * 4;
          state[dst] = 0; state[dst + 1] = 0; state[dst + 2] = 0; state[dst + 3] = 0;
        }
      }
    } else if (gce.disposal === 3 && previous) {
      state = previous;
    }
    gce = { disposal: 0, transparent: -1, delay: 100 };
  }
  if (!frames.length) throw new Error('No frames were found in this GIF');
  return { frames, width, height };
}

/** GIF Frame Extractor: custom browser GIF parser (the spec's video-element frame grabber cannot read GIFs). */
export default function GifFramesPage({ locale }: PageProps) {
  const tool = useTool('gif-frames', { auto: false });
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [frames, setFrames] = useState<{ blob: Blob; url: string; delay: number; index: number }[]>([]);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [sel, setSel] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const file = tool.files[0];

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    let alive = true;
    let created: string[] = [];
    if (!file) {
      setFrames((prev) => { prev.forEach((f) => URL.revokeObjectURL(f.url)); return []; });
      setSize(null); setErr(''); setBusy(false);
      return;
    }
    setBusy(true);
    setErr('');
    setFrames((prev) => { prev.forEach((f) => URL.revokeObjectURL(f.url)); return []; });
    const timer = window.setTimeout(async () => {
      try {
        const parsed = await decodeGif(file);
        if (!alive) return;
        const next = parsed.frames.map((f, i) => ({ blob: f.blob, url: URL.createObjectURL(f.blob), delay: f.delay, index: i }));
        created = next.map((f) => f.url);
        setFrames(next);
        setSize({ w: parsed.width, h: parsed.height });
        setSel(0);
      } catch (e) {
        if (alive) setErr(e instanceof Error ? e.message : String(e));
      } finally {
        if (alive) setBusy(false);
      }
    }, 100);
    return () => { alive = false; window.clearTimeout(timer); created.forEach((u) => URL.revokeObjectURL(u)); };
  }, [file]);

  const totalMs = useMemo(() => frames.reduce((sum, f) => sum + f.delay, 0), [frames]);
  const selected = frames.length ? frames[Math.min(sel, frames.length - 1)] : null;

  const downloadAll = () => {
    frames.forEach((f) => downloadBlob(f.blob, 'frame-' + String(f.index + 1).padStart(3, '0') + '.png'));
  };

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('gif-frames')!, locale);
  const hasFile = Boolean(file);

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={!frames.length} onClick={downloadAll}>
          <Icon name="download" size={14} />{c.downloadAll}
        </button>
      </ToolActions>
      <ToolStatus tone={err ? 'error' : frames.length ? 'ok' : undefined}>
        {err ? err : busy ? c.running : frames.length && size ? `${frames.length} ${uiText(locale, '帧', 'frames')} · ${size.w}×${size.h} · ${(totalMs / 1000).toFixed(2)}s` : hasFile ? uiText(locale, '正在解析 GIF', 'Parsing GIF') : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFile ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, 'GIF 文件', 'GIF file')}
            meta={hasFile ? formatBytes(file!.size) : undefined}
            tools={hasFile ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFile ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'image/gif'}
                label={uiText(locale, '拖入 GIF 动图，或点击选择', 'Drop an animated GIF, or click to choose')}
                hint={uiText(locale, '逐帧解析并导出为 PNG', 'Decoded frame by frame and exported as PNG')}
                onFiles={(picked) => { if (picked[0]) tool.setFiles([picked[0]]); }}
              />
              {srcUrl && (
                <div className="ws-preview-fill">
                  <img src={srcUrl} alt={file?.name ?? ''} />
                </div>
              )}
            </div>
          </WsPanel>
          {hasFile && (
            <WsPanel
              title={title}
              meta={frames.length ? `${frames.length} ${uiText(locale, '帧', 'frames')}` : busy ? c.running : undefined}
              tools={frames.length ? (
                <button className="ws-icon-btn" type="button" title={c.downloadAll} aria-label={c.downloadAll} onClick={downloadAll}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {frames.length && selected ? (
                <div className="ws-drop-body">
                  <div className="ws-preview-fill" style={{ minHeight: 180 }}>
                    <img src={selected.url} alt={'frame ' + (selected.index + 1)} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(84px, 1fr))', gap: 8 }}>
                    {frames.map((f) => (
                      <button
                        key={f.index}
                        type="button"
                        onClick={() => setSel(f.index)}
                        title={`#${f.index + 1} · ${f.delay} ms`}
                        style={{ padding: 4, borderRadius: 10, border: '1.5px solid ' + (f.index === selected.index ? 'var(--accent)' : 'var(--edge)'), background: 'var(--surface)', cursor: 'pointer' }}
                      >
                        <img src={f.url} alt={'frame ' + (f.index + 1)} style={{ width: '100%', aspectRatio: '1 / 1', objectFit: 'contain', display: 'block', borderRadius: 6, background: 'var(--surface-2)' }} />
                        <span style={{ display: 'block', marginTop: 3, fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--ink-3)' }}>{f.index + 1} · {f.delay}ms</span>
                      </button>
                    ))}
                  </div>
                  <button className="btn btn-primary ws-btn-full" type="button" onClick={() => downloadBlob(selected.blob, 'frame-' + String(selected.index + 1).padStart(3, '0') + '.png')}>
                    <Icon name="download" size={14} />{uiText(locale, '下载当前帧 PNG', 'Download selected frame PNG')}
                  </button>
                </div>
              ) : (
                <WsEmpty icon="image" title={busy ? c.running : err || c.emptyResultTitle} body={err ? undefined : uiText(locale, '拆分出的帧缩略图会显示在这里。', 'Extracted frame thumbnails appear here.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '帧信息', 'Frame info')}>
          <dl className="ws-about">
            <div><dt>{uiText(locale, '帧数', 'Frames')}</dt><dd className="mono">{frames.length || '—'}</dd></div>
            <div><dt>{uiText(locale, '尺寸', 'Size')}</dt><dd className="mono">{size ? size.w + '×' + size.h : '—'}</dd></div>
            <div><dt>{uiText(locale, '总时长', 'Total duration')}</dt><dd className="mono">{frames.length ? (totalMs / 1000).toFixed(2) + 's' : '—'}</dd></div>
          </dl>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!frames.length} onClick={downloadAll}>
            <Icon name="download" size={14} />{c.downloadAll} PNG
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '页面在本地解析 GIF 的 LZW 压缩、隔行扫描、透明色与帧处置方式，逐帧合成后导出 PNG，GIF 不会上传。', 'The page parses GIF LZW compression, interlacing, transparency and frame disposal locally, composites each frame and exports PNGs. The GIF is never uploaded.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
