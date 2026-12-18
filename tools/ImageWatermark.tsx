'use client';

import { useEffect, useRef, useState } from 'react';
import { DropZone } from '@/components/DropZone';
import { downloadBlob, formatBytes } from '@/lib/format';
import type { Locale } from '@/lib/i18n';

type Anchor = 'tl' | 'tc' | 'tr' | 'ml' | 'mc' | 'mr' | 'bl' | 'bc' | 'br';
const ANCHORS: Anchor[] = ['tl', 'tc', 'tr', 'ml', 'mc', 'mr', 'bl', 'bc', 'br'];

async function render(file: File, opts: { text: string; anchor: Anchor; sizePct: number; opacity: number; color: string; angle: number; tile: boolean }) {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();

  const base = Math.min(canvas.width, canvas.height);
  const fontSize = Math.max(10, Math.round((base * opts.sizePct) / 100));
  const pad = Math.round(base * 0.04);

  ctx.globalAlpha = Math.max(0.05, Math.min(1, opts.opacity / 100));
  ctx.fillStyle = opts.color;
  ctx.strokeStyle = 'rgba(0,0,0,.28)';
  ctx.lineWidth = Math.max(1, fontSize / 22);
  ctx.font = '700 ' + fontSize + 'px ui-sans-serif, system-ui, sans-serif';
  ctx.textBaseline = 'alphabetic';

  if (opts.tile) {
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((opts.angle * Math.PI) / 180);
    const stepX = ctx.measureText(opts.text).width + fontSize * 2;
    const stepY = fontSize * 3.4;
    for (let y = -canvas.height; y <= canvas.height; y += stepY)
      for (let x = -canvas.width; x <= canvas.width; x += stepX) {
        ctx.fillText(opts.text, x, y);
        ctx.strokeText(opts.text, x, y);
      }
    ctx.restore();
  } else {
    const spots: Record<Anchor, { x: number; y: number; align: CanvasTextAlign }> = {
      tl: { x: pad, y: pad + fontSize, align: 'left' },
      tc: { x: canvas.width / 2, y: pad + fontSize, align: 'center' },
      tr: { x: canvas.width - pad, y: pad + fontSize, align: 'right' },
      ml: { x: pad, y: canvas.height / 2, align: 'left' },
      mc: { x: canvas.width / 2, y: canvas.height / 2, align: 'center' },
      mr: { x: canvas.width - pad, y: canvas.height / 2, align: 'right' },
      bl: { x: pad, y: canvas.height - pad, align: 'left' },
      bc: { x: canvas.width / 2, y: canvas.height - pad, align: 'center' },
      br: { x: canvas.width - pad, y: canvas.height - pad, align: 'right' },
    };
    const spot = spots[opts.anchor];
    ctx.textAlign = spot.align;
    ctx.save();
    ctx.translate(spot.x, spot.y);
    ctx.rotate((opts.angle * Math.PI) / 180);
    ctx.fillText(opts.text, 0, 0);
    ctx.strokeText(opts.text, 0, 0);
    ctx.restore();
  }

  return new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'));
}

export function ImageWatermark({ locale }: { locale: Locale }) {
  const zh = locale === 'zh';
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState('jellykit');
  const [anchor, setAnchor] = useState<Anchor>('br');
  const [sizePct, setSizePct] = useState(6);
  const [opacity, setOpacity] = useState(60);
  const [color, setColor] = useState('#ffffff');
  const [angle, setAngle] = useState(0);
  const [tile, setTile] = useState(false);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const urlRef = useRef('');

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const blob = await render(file, { text, anchor, sizePct, opacity, color, angle, tile });
      if (cancelled) return;
      const url = URL.createObjectURL(blob);
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      urlRef.current = url;
      setPreview(url);
    }, 160);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [file, text, anchor, sizePct, opacity, color, angle, tile]);

  return (
    <div className="grid-2">
      <div>
        {file ? (
          <div className="preview">{preview ? <img src={preview} alt="preview" /> : <span className="hint">{zh ? '处理中…' : 'Rendering…'}</span>}</div>
        ) : (
          <DropZone accept="image/*" label={zh ? '拖入图片加文字水印' : 'Drop an image to watermark'} onFiles={(files) => setFile(files[0] ?? null)} />
        )}
        <div className="row" style={{ marginTop: 10 }}>
          <button className="btn btn-primary" type="button" disabled={!file || busy} onClick={async () => {
            if (!file) return;
            setBusy(true);
            const blob = await render(file, { text, anchor, sizePct, opacity, color, angle, tile });
            downloadBlob(blob, file.name.replace(/\.[^.]+$/, '') + '-watermark.png');
            setBusy(false);
          }}>{zh ? '下载' : 'Download'}</button>
          <span className="hint">{file ? formatBytes(file.size) : ''}</span>
          {file && <button className="btn" type="button" style={{ marginInlineStart: 'auto' }} onClick={() => setFile(null)}>{zh ? '清空' : 'Clear'}</button>}
        </div>
      </div>

      <div style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
        <div className="field">
          <span>{zh ? '水印文字' : 'Watermark text'}</span>
          <input className="input" value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        <div className="field">
          <span>{zh ? '位置' : 'Position'}</span>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 40px)', gap: 4 }}>
            {ANCHORS.map((a) => (
              <button key={a} type="button" onClick={() => setAnchor(a)}
                className={'btn' + (anchor === a ? ' btn-primary' : '')} style={{ padding: 0, fontSize: 10 }}>
                {a.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <span>{zh ? '字号' : 'Size'} · {sizePct}%</span>
          <input type="range" min={2} max={20} value={sizePct} onChange={(e) => setSizePct(Number(e.target.value))} />
        </div>
        <div className="field">
          <span>{zh ? '不透明度' : 'Opacity'} · {opacity}%</span>
          <input type="range" min={5} max={100} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} />
        </div>
        <div className="field">
          <span>{zh ? '旋转' : 'Rotation'} · {angle}°</span>
          <input type="range" min={-90} max={90} value={angle} onChange={(e) => setAngle(Number(e.target.value))} />
        </div>
        <div className="row">
          <label className="row" style={{ gap: 6, fontSize: 12.5, fontWeight: 700 }}>
            <input type="checkbox" checked={tile} onChange={(e) => setTile(e.target.checked)} />
            {zh ? '平铺' : 'Tile'}
          </label>
          <label className="row" style={{ gap: 6, marginInlineStart: 'auto', fontSize: 12.5, fontWeight: 700 }}>
            {zh ? '颜色' : 'Colour'}
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
          </label>
        </div>
      </div>
    </div>
  );
}
