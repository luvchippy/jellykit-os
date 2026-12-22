'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { downloadBlob, formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { DropZone } from '@/components/DropZone';
import { WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const ID = 'image-effects';
const MAX = 1600;

const EFFECTS: { key: string; zh: string; en: string }[] = [
  { key: 'duotone', zh: '双色调', en: 'Duotone' },
  { key: 'halftone', zh: '半调网点', en: 'Halftone' },
  { key: 'sketch', zh: '素描', en: 'Sketch' },
  { key: 'emboss', zh: '浮雕', en: 'Emboss' },
  { key: 'posterize', zh: '色调分离', en: 'Posterize' },
  { key: 'threshold', zh: '阈值', en: 'Threshold' },
  { key: 'solarize', zh: '曝光过度', en: 'Solarize' },
  { key: 'invert', zh: '反相', en: 'Invert' },
  { key: 'grayscale', zh: '黑白', en: 'Grayscale' },
  { key: 'sepia', zh: '棕褐', en: 'Sepia' },
  { key: 'blur', zh: '模糊', en: 'Blur' },
  { key: 'sharpen', zh: '锐化', en: 'Sharpen' },
  { key: 'pixelate', zh: '像素化', en: 'Pixelate' },
  { key: 'hue', zh: '色相旋转', en: 'Hue Rotate' },
  { key: 'vignette', zh: '暗角', en: 'Vignette' },
  { key: 'edge', zh: '边缘检测', en: 'Edge Detect' },
  { key: 'grain', zh: '胶片颗粒', en: 'Film Grain' },
  { key: 'contrast', zh: '对比度', en: 'Contrast' },
  { key: 'warm', zh: '暖色', en: 'Warm' },
  { key: 'cool', zh: '冷色', en: 'Cool' },
  { key: 'glow', zh: '柔光', en: 'Glow' },
];

async function sourceCanvas(file: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return canvas;
}

const cloneCanvas = (source: HTMLCanvasElement): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  canvas.getContext('2d')!.drawImage(source, 0, 0);
  return canvas;
};

function transformPixels(source: HTMLCanvasElement, fn: (r: number, g: number, b: number, a: number) => [number, number, number, number]): HTMLCanvasElement {
  const out = cloneCanvas(source);
  const ctx = out.getContext('2d')!;
  const image = ctx.getImageData(0, 0, out.width, out.height);
  const d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    const [r, g, b, a] = fn(d[i], d[i + 1], d[i + 2], d[i + 3]);
    d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = a;
  }
  ctx.putImageData(image, 0, 0);
  return out;
}

function convolve(source: HTMLCanvasElement, kernel: number[], bias = 0): HTMLCanvasElement {
  const w = source.width;
  const h = source.height;
  const src = source.getContext('2d')!.getImageData(0, 0, w, h).data;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const octx = out.getContext('2d')!;
  const image = octx.createImageData(w, h);
  const d = image.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      for (let ch = 0; ch < 3; ch++) {
        let sum = 0;
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const px = Math.min(w - 1, Math.max(0, x + kx));
            const py = Math.min(h - 1, Math.max(0, y + ky));
            sum += src[(py * w + px) * 4 + ch] * kernel[(ky + 1) * 3 + (kx + 1)];
          }
        }
        d[(y * w + x) * 4 + ch] = sum + bias;
      }
      d[(y * w + x) * 4 + 3] = src[(y * w + x) * 4 + 3];
    }
  }
  octx.putImageData(image, 0, 0);
  return out;
}

function halftone(source: HTMLCanvasElement, s: number): HTMLCanvasElement {
  const size = Math.max(3, Math.round(3 + s * 9));
  const w = source.width;
  const h = source.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  const src = source.getContext('2d')!.getImageData(0, 0, w, h).data;
  ctx.fillStyle = '#111111';
  for (let y = 0; y < h; y += size) {
    for (let x = 0; x < w; x += size) {
      const px = Math.min(w - 1, x + Math.floor(size / 2));
      const py = Math.min(h - 1, y + Math.floor(size / 2));
      const i = (py * w + px) * 4;
      const lum = (0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2]) / 255;
      const radius = (1 - lum) * size * 0.55;
      if (radius > 0.4) {
        ctx.beginPath();
        ctx.arc(x + size / 2, y + size / 2, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return out;
}

function blendOriginal(canvas: HTMLCanvasElement, source: HTMLCanvasElement, strength: number): void {
  if (strength >= 0.999) return;
  const ctx = canvas.getContext('2d')!;
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - strength);
  ctx.drawImage(source, 0, 0);
  ctx.restore();
}

function renderEffect(source: HTMLCanvasElement, effect: string, s: number): HTMLCanvasElement {
  let out: HTMLCanvasElement;
  switch (effect) {
    case 'duotone':
      out = transformPixels(source, (r, g, b, a) => {
        const l = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        return [11 + 131 * l, 31 + 131 * l, 102 + 153 * l, a];
      });
      break;
    case 'halftone':
      out = halftone(source, s);
      break;
    case 'sketch':
      out = transformPixels(source, (r, g, b, a) => {
        const v = 255 - (0.299 * r + 0.587 * g + 0.114 * b);
        const k = Math.min(255, v * 1.6);
        return [k, k, k, a];
      });
      break;
    case 'emboss':
      out = convolve(source, [-2, -1, 0, -1, 1, 1, 0, 1, 2], 128);
      break;
    case 'posterize': {
      const levels = Math.max(2, Math.round(12 - 10 * s));
      const step = 255 / (levels - 1);
      out = transformPixels(source, (r, g, b, a) => [Math.round(r / step) * step, Math.round(g / step) * step, Math.round(b / step) * step, a]);
      break;
    }
    case 'threshold':
      out = transformPixels(source, (r, g, b, a) => {
        const v = 0.299 * r + 0.587 * g + 0.114 * b >= 128 ? 255 : 0;
        return [v, v, v, a];
      });
      break;
    case 'solarize':
      out = transformPixels(source, (r, g, b, a) => [r > 128 ? 255 - r : r, g > 128 ? 255 - g : g, b > 128 ? 255 - b : b, a]);
      break;
    case 'invert':
      out = transformPixels(source, (r, g, b, a) => [255 - r, 255 - g, 255 - b, a]);
      break;
    case 'grayscale':
      out = transformPixels(source, (r, g, b, a) => {
        const v = 0.299 * r + 0.587 * g + 0.114 * b;
        return [v, v, v, a];
      });
      break;
    case 'sepia':
      out = transformPixels(source, (r, g, b, a) => [
        Math.min(255, 0.393 * r + 0.769 * g + 0.189 * b),
        Math.min(255, 0.349 * r + 0.686 * g + 0.168 * b),
        Math.min(255, 0.272 * r + 0.534 * g + 0.131 * b),
        a,
      ]);
      break;
    case 'blur': {
      out = cloneCanvas(source);
      const ctx = out.getContext('2d')!;
      ctx.clearRect(0, 0, out.width, out.height);
      ctx.filter = 'blur(' + (0.5 + s * 9).toFixed(1) + 'px)';
      ctx.drawImage(source, 0, 0);
      ctx.filter = 'none';
      break;
    }
    case 'sharpen':
      out = convolve(source, [0, -1, 0, -1, 5, -1, 0, -1, 0]);
      break;
    case 'pixelate': {
      const size = Math.max(2, Math.round(2 + s * 22));
      const small = document.createElement('canvas');
      small.width = Math.max(1, Math.ceil(source.width / size));
      small.height = Math.max(1, Math.ceil(source.height / size));
      small.getContext('2d')!.drawImage(source, 0, 0, small.width, small.height);
      out = document.createElement('canvas');
      out.width = source.width;
      out.height = source.height;
      const ctx = out.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(small, 0, 0, out.width, out.height);
      break;
    }
    case 'hue': {
      out = cloneCanvas(source);
      const ctx = out.getContext('2d')!;
      ctx.clearRect(0, 0, out.width, out.height);
      ctx.filter = 'hue-rotate(' + Math.round(s * 180) + 'deg)';
      ctx.drawImage(source, 0, 0);
      ctx.filter = 'none';
      break;
    }
    case 'vignette': {
      out = cloneCanvas(source);
      const ctx = out.getContext('2d')!;
      const grad = ctx.createRadialGradient(out.width / 2, out.height / 2, Math.min(out.width, out.height) * 0.32, out.width / 2, out.height / 2, Math.max(out.width, out.height) * 0.75);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,' + (0.8 * s).toFixed(3) + ')');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, out.width, out.height);
      break;
    }
    case 'edge':
      out = convolve(source, [-1, -1, -1, -1, 8, -1, -1, -1, -1]);
      break;
    case 'grain':
      out = transformPixels(source, (r, g, b, a) => {
        const n = (Math.random() + Math.random() - 1) * 85;
        return [r + n, g + n, b + n, a];
      });
      break;
    case 'contrast': {
      const factor = 1 + s * 1.4;
      out = transformPixels(source, (r, g, b, a) => [(r - 128) * factor + 128, (g - 128) * factor + 128, (b - 128) * factor + 128, a]);
      break;
    }
    case 'warm':
      out = transformPixels(source, (r, g, b, a) => [r + 24 * s, g + 6 * s, b - 24 * s, a]);
      break;
    case 'cool':
      out = transformPixels(source, (r, g, b, a) => [r - 24 * s, g + 2 * s, b + 24 * s, a]);
      break;
    case 'glow': {
      out = cloneCanvas(source);
      const ctx = out.getContext('2d')!;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.45 * s;
      ctx.filter = 'blur(' + (3 + s * 9).toFixed(1) + 'px)';
      ctx.drawImage(source, 0, 0);
      ctx.restore();
      break;
    }
    default:
      out = cloneCanvas(source);
  }
  blendOriginal(out, source, s);
  return out;
}

async function renderEffectBlob(file: File, effect: string, strength: number): Promise<Blob> {
  const source = await sourceCanvas(file);
  const canvas = renderEffect(source, effect, strength / 100);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/png'));
}

/** Image Effects: 21 real canvas effects (duotone, halftone, sketch, emboss, posterize and more). */
export default function ImageEffectsPage({ locale }: PageProps) {
  const tool = useTool(ID, { auto: false });
  const c = wsCopy(locale);
  const [srcUrl, setSrcUrl] = useState('');
  const [effect, setEffect] = useState('duotone');
  const [strength, setStrength] = useState(70);
  const [out, setOut] = useState<{ name: string; blob: Blob; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const urlsRef = useRef<string[]>([]);
  const file = tool.files[0];
  const active = EFFECTS.find((e) => e.key === effect) ?? EFFECTS[0];

  useEffect(() => {
    if (!file) { setSrcUrl(''); return; }
    const url = URL.createObjectURL(file);
    setSrcUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => () => { urlsRef.current.forEach((u) => URL.revokeObjectURL(u)); }, []);

  useEffect(() => {
    if (!file) {
      setBusy(false);
      setError('');
      setOut((prev) => { if (prev) URL.revokeObjectURL(prev.url); return null; });
      urlsRef.current = [];
      return;
    }
    let alive = true;
    setBusy(true);
    setError('');
    const timer = window.setTimeout(async () => {
      try {
        const blob = await renderEffectBlob(file, effect, strength);
        if (!alive) return;
        const url = URL.createObjectURL(blob);
        const next = { name: file.name.replace(/\.[^.]+$/, '') + '-' + effect + '.png', blob, url };
        setOut((prev) => { if (prev) URL.revokeObjectURL(prev.url); return next; });
        urlsRef.current = [url];
      } catch (e) {
        if (!alive) return;
        setError(e instanceof Error ? e.message : String(e));
        setOut((prev) => { if (prev) URL.revokeObjectURL(prev.url); return null; });
        urlsRef.current = [];
      } finally {
        if (alive) setBusy(false);
      }
    }, 140);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [file, effect, strength]);

  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get(ID)!, locale);
  const hasFile = Boolean(file);
  const customResult = out ? { files: [{ name: out.name, blob: out.blob }] } : null;
  const actionsTool = { ...tool, result: customResult, hasResult: Boolean(out), downloadResult: () => { if (out) downloadBlob(out.blob, out.name); } };

  return (
    <>
      <ToolActions tool={actionsTool} locale={locale} apply={false} copy={false} />
      <ToolStatus tone={error ? 'error' : out ? 'ok' : undefined}>
        {error ? error : out ? `${uiText(locale, active.zh, active.en)} · ${strength}% · ${formatBytes(out.blob.size)}` : c.dropHint}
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
              title={c.result}
              meta={out ? uiText(locale, active.zh, active.en) : busy ? c.running : undefined}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => downloadBlob(out.blob, out.name)}>
                  <Icon name="download" size={15} />
                </button>
              ) : undefined}
            >
              {out?.url ? (
                <div className="ws-drop-body"><div className="ws-preview-fill"><img src={out.url} alt={out.name} /></div></div>
              ) : (
                <WsEmpty icon="image" title={busy ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
              )}
            </WsPanel>
          )}
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '特效', 'Effect')}>
          <div className="ws-fields">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '选择特效', 'Choose an effect')}<b>{EFFECTS.length}</b></span>
              <select className="ws-select" value={effect} onChange={(e) => setEffect(e.target.value)}>
                {EFFECTS.map((e) => <option key={e.key} value={e.key}>{uiText(locale, e.zh, e.en)}</option>)}
              </select>
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '强度', 'Strength')}<b>{strength}%</b></span>
              <input className="ws-range" type="range" min={0} max={100} step={1} value={strength} onChange={(e) => setStrength(Number(e.target.value))} />
            </label>
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>
            {uiText(locale, '21 种特效全部在浏览器 canvas 上真实计算；强度会把特效结果与原图按比例混合。为保持实时预览，最长边限制在 1600px。', 'All 21 effects are computed for real on a browser canvas; strength blends the effect with the original. The longest side is capped at 1600px to keep the preview responsive.')}
          </p>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!out} onClick={() => { if (out) downloadBlob(out.blob, out.name); }}>
            <Icon name="download" size={14} />{c.download}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
