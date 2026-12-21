'use client';

import { useState } from 'react';
import { DropZone } from '@/components/DropZone';
import { downloadBlob, formatBytes } from '@/lib/format';
import type { Locale } from '@/lib/i18n';

type Fmt = 'image/jpeg' | 'image/webp' | 'image/png';

interface Item { id: string; name: string; src: number; out: number; blob: Blob; url: string; w: number; h: number; }

export function ImageCompress({ locale }: { locale: Locale }) {
  const zh = locale === 'zh';
  const [fmt, setFmt] = useState<Fmt>('image/jpeg');
  const [quality, setQuality] = useState(78);
  const [maxDim, setMaxDim] = useState(0);
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);

  const run = async (files: File[]) => {
    setBusy(true);
    const out: Item[] = [];
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      const bitmap = await createImageBitmap(file);
      let w = bitmap.width;
      let h = bitmap.height;
      if (maxDim > 0 && Math.max(w, h) > maxDim) {
        const scale = maxDim / Math.max(w, h);
        w = Math.round(w * scale);
        h = Math.round(h * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      if (fmt === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); }
      ctx.drawImage(bitmap, 0, 0, w, h);
      bitmap.close();
      const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), fmt, fmt === 'image/png' ? undefined : quality / 100));
      out.push({ id: file.name + Math.random(), name: file.name.replace(/\.[^.]+$/, '') + '.' + (fmt === 'image/png' ? 'png' : fmt === 'image/webp' ? 'webp' : 'jpg'), src: file.size, out: blob.size, blob, url: URL.createObjectURL(blob), w, h });
    }
    setItems(out);
    setBusy(false);
  };

  return (
    <div className="grid-2">
      <div className="row" style={{ alignItems: 'stretch' }}>
        {items.length === 0 ? (
          <DropZone accept="image/*" multiple onFiles={run} label={zh ? '拖入图片，或点击选择' : 'Drop images, or click to choose'} hint={zh ? 'PNG / JPEG / WebP / AVIF，可多选' : 'PNG / JPEG / WebP / AVIF — multi-select'} />
        ) : (
          <div style={{ flex: 1 }}>
            <div className="preview"><img src={items[0].url} alt={items[0].name} /></div>
            <div className="row" style={{ marginTop: 10 }}>
              <button className="btn btn-primary" type="button" onClick={() => items.forEach((it) => downloadBlob(it.blob, it.name))}>
                {zh ? '全部下载' : 'Download all'}
              </button>
              <span className="hint">{items.length} {zh ? '张' : 'files'} · {formatBytes(items.reduce((s, i) => s + i.out, 0))}</span>
              <button className="btn" type="button" onClick={() => setItems([])} style={{ marginInlineStart: 'auto' }}>{zh ? '清空' : 'Clear'}</button>
            </div>
            <div style={{ marginTop: 10, display: 'grid', gap: 4 }}>
              {items.map((it) => (
                <div className="row" key={it.id} style={{ justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.name}</span>
                  <span className="hint">{formatBytes(it.src)} → {formatBytes(it.out)} · {it.w}×{it.h}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="field">
          <span>{zh ? '输出格式' : 'Format'}</span>
          <div className="row">
            {(['image/jpeg', 'image/webp', 'image/png'] as Fmt[]).map((f) => (
              <button key={f} type="button" className={'btn' + (fmt === f ? ' btn-primary' : '')} onClick={() => setFmt(f)}>
                {f === 'image/jpeg' ? 'JPEG' : f === 'image/webp' ? 'WebP' : 'PNG'}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <span>{zh ? '质量' : 'Quality'} · {quality}%</span>
          <input type="range" min={20} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} />
        </div>
        <div className="field">
          <span>{zh ? '最长边（像素）' : 'Longest side (px)'}</span>
          <select className="select" value={maxDim} onChange={(e) => setMaxDim(Number(e.target.value))}>
            <option value={0}>{zh ? '原始尺寸' : 'Original'}</option>
            {[4096, 2560, 1920, 1280, 800].map((n) => <option key={n} value={n}>{n}px</option>)}
          </select>
        </div>
        <p className="hint">{zh ? '压缩后会丢掉照片里的拍摄地点等隐藏信息，等于顺手保护隐私。' : 'Compression also drops hidden photo data such as where it was taken — a free privacy win.'}</p>
        {busy && <p className="hint">{zh ? '处理中…' : 'Working…'}</p>}
      </div>
    </div>
  );
}
