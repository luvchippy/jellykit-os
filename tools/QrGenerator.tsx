'use client';

import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import type { Locale } from '@/lib/i18n';

export function QrGenerator({ locale }: { locale: Locale }) {
  const zh = locale === 'zh';
  const [text, setText] = useState('https://jellykit.site/');
  const [size, setSize] = useState(320);
  const [dark, setDark] = useState('#111111');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    QRCode.toCanvas(canvasRef.current, text || ' ', { width: size, margin: 2, color: { dark, light: '#ffffff' } }).catch(() => {});
  }, [text, size, dark]);

  return (
    <div className="grid-2">
      <div className="preview" style={{ background: '#fff' }}>
        <canvas ref={canvasRef} />
      </div>
      <div style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
        <div className="field">
          <span>{zh ? '内容' : 'Content'}</span>
          <textarea className="textarea" rows={4} value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        <div className="field">
          <span>{zh ? '尺寸' : 'Size'} · {size}px</span>
          <input type="range" min={160} max={640} step={20} value={size} onChange={(e) => setSize(Number(e.target.value))} />
        </div>
        <div className="row">
          <span className="hint">{zh ? '颜色' : 'Colour'}</span>
          <input type="color" value={dark} onChange={(e) => setDark(e.target.value)} />
        </div>
        <button className="btn btn-primary" type="button" onClick={() => {
          const url = canvasRef.current?.toDataURL('image/png');
          if (!url) return;
          const a = document.createElement('a');
          a.href = url; a.download = 'qr.png'; a.click();
        }}>{zh ? '下载 PNG' : 'Download PNG'}</button>
      </div>
    </div>
  );
}
