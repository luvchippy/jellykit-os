'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** LZW encoder for 8-bit GIF indices, returned as GIF sub-blocks ending in a zero byte. */
function lzwEncode(indices: Uint8Array): Uint8Array {
  const clear = 256;
  const eoi = 257;
  let codeSize = 9;
  let next = 258;
  let dict = new Map<number, number>();
  const bytes: number[] = [];
  let bitBuf = 0;
  let bitCount = 0;
  const emit = (code: number) => {
    bitBuf |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) { bytes.push(bitBuf & 255); bitBuf >>>= 8; bitCount -= 8; }
  };
  emit(clear);
  if (indices.length) {
    let prefix = indices[0];
    for (let i = 1; i < indices.length; i++) {
      const k = indices[i];
      const key = prefix * 256 + k;
      const found = dict.get(key);
      if (found !== undefined) { prefix = found; continue; }
      emit(prefix);
      if (next < 4096) {
        dict.set(key, next++);
        if (next > (1 << codeSize) && codeSize < 12) codeSize++;
      } else {
        emit(clear);
        dict = new Map();
        next = 258;
        codeSize = 9;
      }
      prefix = k;
    }
    emit(prefix);
  }
  emit(eoi);
  if (bitCount > 0) bytes.push(bitBuf & 255);
  const out: number[] = [];
  for (let i = 0; i < bytes.length; i += 255) {
    const chunk = bytes.slice(i, i + 255);
    out.push(chunk.length, ...chunk);
  }
  out.push(0);
  return Uint8Array.from(out);
}

/** 3-3-2 palette GIF89a writer with infinite looping and disposal-to-background frames. */
function buildGif(images: ImageData[], w: number, h: number, delayMs: number): Uint8Array {
  const bytes: number[] = [];
  const push16 = (v: number) => { bytes.push(v & 255, (v >> 8) & 255); };
  bytes.push(0x47, 0x49, 0x46, 0x38, 0x39, 0x61); // GIF89a
  push16(w);
  push16(h);
  bytes.push(0xf7, 0, 0); // global colour table, 256 colours
  for (let i = 0; i < 256; i++) {
    bytes.push(Math.round(((i >> 5) & 7) * 255 / 7), Math.round(((i >> 2) & 7) * 255 / 7), Math.round((i & 3) * 255 / 3));
  }
  bytes.push(0x21, 0xff, 0x0b);
  for (const ch of 'NETSCAPE2.0') bytes.push(ch.charCodeAt(0));
  bytes.push(0x03, 0x01, 0x00, 0x00, 0x00);
  const delayCs = Math.max(2, Math.round(delayMs / 10));
  for (const img of images) {
    bytes.push(0x21, 0xf9, 0x04, 2 << 2, delayCs & 255, (delayCs >> 8) & 255, 0, 0);
    bytes.push(0x2c);
    push16(0); push16(0); push16(w); push16(h);
    bytes.push(0x00);
    const src = img.data;
    const indices = new Uint8Array(w * h);
    for (let i = 0, j = 0; i < indices.length; i++, j += 4) {
      indices[i] = ((src[j] >> 5) << 5) | ((src[j + 1] >> 5) << 2) | (src[j + 2] >> 6);
    }
    bytes.push(8);
    const lzw = lzwEncode(indices);
    for (let i = 0; i < lzw.length; i++) bytes.push(lzw[i]);
  }
  bytes.push(0x3b);
  return Uint8Array.from(bytes);
}

async function renderGif(files: File[], delayMs: number, maxWidth: number): Promise<{ blob: Blob; w: number; h: number; frames: number }> {
  const bitmaps: ImageBitmap[] = [];
  for (const file of files) bitmaps.push(await createImageBitmap(file));
  try {
    const first = bitmaps[0];
    const scale = first.width > maxWidth ? maxWidth / first.width : 1;
    const w = Math.max(1, Math.round(first.width * scale));
    const h = Math.max(1, Math.round(first.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available');
    const images: ImageData[] = [];
    for (const bmp of bitmaps) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      const s = Math.min(w / bmp.width, h / bmp.height);
      const dw = Math.round(bmp.width * s);
      const dh = Math.round(bmp.height * s);
      ctx.drawImage(bmp, Math.round((w - dw) / 2), Math.round((h - dh) / 2), dw, dh);
      images.push(ctx.getImageData(0, 0, w, h));
    }
    const gif = buildGif(images, w, h, delayMs);
    return { blob: new Blob([gif as BlobPart], { type: 'image/gif' }), w, h, frames: images.length };
  } finally {
    bitmaps.forEach((b) => b.close());
  }
}

/** Images to GIF: real browser GIF89a encoder with LZW compression (the spec only printed a placeholder note). */
export default function GifMakerMediaPage({ locale }: PageProps) {
  const tool = useTool('gif-maker-media', { auto: false });
  const c = wsCopy(locale);
  const [delayMs, setDelayMs] = useState(200);
  const [maxWidth, setMaxWidth] = useState(480);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [out, setOut] = useState<{ blob: Blob; w: number; h: number; frames: number } | null>(null);
  const [outUrl, setOutUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const files = tool.files;

  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setThumbs(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  useEffect(() => {
    if (!out) { setOutUrl(''); return; }
    const url = URL.createObjectURL(out.blob);
    setOutUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [out]);

  const generate = async () => {
    if (!files.length || busy) return;
    setBusy(true);
    setErr('');
    try {
      const result = await renderGif(files, Math.max(20, Math.min(5000, delayMs)), Math.max(32, Math.min(1920, maxWidth)));
      setOut(result);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      setOut(null);
    } finally {
      setBusy(false);
    }
  };

  const move = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= files.length) return;
    const next = [...files];
    [next[index], next[target]] = [next[target], next[index]];
    tool.setFiles(next);
    setOut(null);
  };
  const removeAt = (index: number) => {
    tool.setFiles(files.filter((_, i) => i !== index));
    setOut(null);
  };

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('gif-maker-media')!, locale);
  const hasFiles = files.length > 0;

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act" type="button" disabled={!hasFiles || busy} onClick={() => void generate()}>
          {busy ? c.running : uiText(locale, '生成 GIF', 'Make GIF')}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!out} onClick={() => { if (out) downloadBlob(out.blob, 'animation.gif'); }}>
          <Icon name="download" size={14} />{c.export} GIF
        </button>
      </ToolActions>
      <ToolStatus tone={err ? 'error' : out ? 'ok' : undefined}>
        {err ? err : busy ? c.running : out ? `${out.frames} ${uiText(locale, '帧', 'frames')} · ${out.w}×${out.h} · ${formatBytes(out.blob.size)}` : hasFiles ? `${files.length} ${uiText(locale, '张图片', 'images')} · ${uiText(locale, '点击“生成 GIF”', 'Press “Make GIF”')}` : c.dropHint}
      </ToolStatus>
      <div className="ws-main">
        <div className={'ws-panes' + (!hasFiles ? ' ws-panes--single' : '')}>
          <WsPanel
            title={uiText(locale, '图片序列', 'Image sequence')}
            meta={hasFiles ? `${files.length}` : undefined}
            tools={hasFiles ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.clear(); setOut(null); setErr(''); }}>
                <Icon name="trash" size={15} />
              </button>
            ) : undefined}
          >
            <div className={'ws-drop-body' + (!hasFiles ? ' ws-drop-body--hero' : '')}>
              <DropZone
                accept={tool.spec.accept ?? 'image/*'}
                multiple
                label={hasFiles ? uiText(locale, '继续添加图片', 'Add more images') : uiText(locale, '拖入多张图片，或点击选择', 'Drop several images, or click to choose')}
                hint={uiText(locale, '按列表顺序播放；第一张决定画布比例', 'Played in list order; the first image sets the aspect ratio')}
                onFiles={(picked) => { tool.addFiles(picked); setOut(null); }}
              />
              {hasFiles && (
                <div className="ws-filelist">
                  {files.map((f, i) => (
                    <div className="ws-file-row" key={f.name + i}>
                      <span className="ws-file-name">
                        <b className="ws-file-index">{i + 1}</b>
                        {thumbs[i] ? <img src={thumbs[i]} alt="" style={{ width: 32, height: 32, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--edge)' }} /> : null}
                        {f.name}
                      </span>
                      <span className="ws-file-actions">
                        <span className="hint">{formatBytes(f.size)}</span>
                        <button className="ws-mini-btn" type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={uiText(locale, '上移', 'Move up')}>↑</button>
                        <button className="ws-mini-btn" type="button" disabled={i === files.length - 1} onClick={() => move(i, 1)} aria-label={uiText(locale, '下移', 'Move down')}>↓</button>
                        <button className="ws-mini-btn" type="button" onClick={() => removeAt(i)}>{c.remove}</button>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </WsPanel>
          {hasFiles && (
            <WsPanel
              title={title}
              meta={out ? formatBytes(out.blob.size) : busy ? c.running : undefined}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(out.blob, 'animation.gif')}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {outUrl && out ? (
                <div className="ws-drop-body">
                  <div className="ws-preview-fill" style={{ minHeight: 200 }}>
                    <img src={outUrl} alt="animation.gif" />
                  </div>
                  <div className="tk-file-card">
                    <Icon name="image" size={16} />
                    <span>animation.gif</span>
                    <small>{out.w}×{out.h} · {formatBytes(out.blob.size)}</small>
                  </div>
                  <button className="btn btn-primary ws-btn-full" type="button" onClick={() => downloadBlob(out.blob, 'animation.gif')}>
                    <Icon name="download" size={14} />{uiText(locale, '下载 GIF', 'Download GIF')}
                  </button>
                  <p className="tk-note">{uiText(locale, '使用 256 色（3-3-2）调色板与 LZW 压缩，GIF 无限循环播放。调整帧间隔或尺寸后重新点击生成。', 'Encoded with a 256-colour (3-3-2) palette and LZW compression; the GIF loops forever. Change delay or size and press Make GIF again.')}</p>
                </div>
              ) : (
                <WsEmpty icon="image" title={busy ? c.running : err || c.emptyResultTitle} body={err ? undefined : uiText(locale, '生成的 GIF 预览会显示在这里。', 'The generated GIF preview appears here.')} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, 'GIF 设置', 'GIF settings')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '帧间隔 (ms)', 'Frame delay (ms)')}</span>
              <input className="ws-input" type="number" min={20} max={2000} step={10} value={delayMs} onChange={(e) => setDelayMs(Number(e.target.value))} />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '最大宽度 (px)', 'Max width (px)')}</span>
              <input className="ws-input" type="number" min={32} max={1280} step={16} value={maxWidth} onChange={(e) => setMaxWidth(Number(e.target.value))} />
            </label>
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{uiText(locale, '每帧可单独设置延迟；这里统一设置所有帧的播放间隔。', 'Frame delays are set uniformly for all frames here.')}</p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!hasFiles || busy} onClick={() => void generate()}>
            <Icon name="sparkles" size={14} />{busy ? c.running : uiText(locale, '生成 GIF', 'Make GIF')}
          </button>
          <button className="btn ws-btn-full" type="button" disabled={!out} onClick={() => { if (out) downloadBlob(out.blob, 'animation.gif'); }}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, 'GIF 编码、LZW 压缩与调色板映射全部在浏览器本地完成，图片不会上传。', 'GIF encoding, LZW compression and palette mapping all run locally in your browser; images are never uploaded.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
