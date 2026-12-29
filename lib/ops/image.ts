import type { OutFile } from '@/lib/runner/types';

const canvasOf = (w: number, h: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  return canvas;
};

const toBlob = (canvas: HTMLCanvasElement, type = 'image/png', quality = 0.92): Promise<Blob> =>
  new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), type, quality));

const MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', bmp: 'image/bmp', ico: 'image/png' };

export function pixelPass(canvas: HTMLCanvasElement, fn: (r: number, g: number, b: number, a: number, x: number, y: number) => [number, number, number, number]) {
  const ctx = canvas.getContext('2d')!;
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const [r, g, b, a] = fn(d[i], d[i + 1], d[i + 2], d[i + 3], (i / 4) % canvas.width, Math.floor(i / 4 / canvas.width));
    d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = a;
  }
  ctx.putImageData(img, 0, 0);
}

export async function drawToCanvas(source: Blob | HTMLImageElement | HTMLVideoElement, w?: number, h?: number): Promise<HTMLCanvasElement> {
  let bitmap: ImageBitmap | null = null;
  if (source instanceof Blob) bitmap = await createImageBitmap(source);
  const width = w ?? (bitmap ? bitmap.width : (source as HTMLImageElement).width);
  const height = h ?? (bitmap ? bitmap.height : (source as HTMLImageElement).height);
  const canvas = canvasOf(width, height);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  if (bitmap) { ctx.drawImage(bitmap, 0, 0, width, height); bitmap.close(); }
  else ctx.drawImage(source as CanvasImageSource, 0, 0, width, height);
  return canvas;
}

export function parseColor(value: string): [number, number, number] {
  const hex = value.replace('#', '');
  if (hex.length === 3) return [parseInt(hex[0] + hex[0], 16), parseInt(hex[1] + hex[1], 16), parseInt(hex[2] + hex[2], 16)];
  return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
}

export async function applyOp(file: File, op: string, opts: Record<string, string | number | boolean>): Promise<OutFile[]> {
  const str = (k: string, d = '') => (typeof opts[k] === 'string' ? (opts[k] as string) : d);
  const int = (k: string, d = 0) => (Number.isFinite(Number(opts[k])) ? Number(opts[k]) : d);
  const baseName = file.name.replace(/\.[^.]+$/, '');
  const bitmap = await createImageBitmap(file);
  let canvas = canvasOf(bitmap.width, bitmap.height);
  let ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();

  const rebuild = (w: number, h: number) => {
    const next = canvasOf(w, h);
    const c = next.getContext('2d')!;
    c.imageSmoothingQuality = 'high';
    c.drawImage(canvas, 0, 0, w, h);
    canvas = next;
    ctx = c;
  };

  switch (op) {
    case 'convert': {
      const format = str('format', 'png');
      const quality = int('quality', 90) / 100;
      const blob = await toBlob(canvas, MIME[format] ?? 'image/png', quality);
      return [{ name: baseName + '.' + format, blob }];
    }
    case 'resize': {
      const maxW = int('width', 0);
      const maxH = int('height', 0);
      if (maxW || maxH) {
        const ratio = Math.min(maxW ? maxW / canvas.width : Infinity, maxH ? maxH / canvas.height : Infinity);
        rebuild(canvas.width * Math.min(1, ratio), canvas.height * Math.min(1, ratio));
      }
      return [{ name: baseName + '-resized.png', blob: await toBlob(canvas) }];
    }
    case 'crop': {
      const w = Math.max(1, Math.min(canvas.width, Math.round(int('width', canvas.width))));
      const h = Math.max(1, Math.min(canvas.height, Math.round(int('height', canvas.height))));
      const x = Math.max(0, Math.min(canvas.width - w, Math.round(int('x', (canvas.width - w) / 2))));
      const y = Math.max(0, Math.min(canvas.height - h, Math.round(int('y', (canvas.height - h) / 2))));
      const format = str('format', 'png').toLowerCase();
      const mime = MIME[format] ?? 'image/png';
      const quality = Math.min(1, Math.max(0.1, int('quality', 92) / 100));
      const next = canvasOf(w, h);
      const ctx2 = next.getContext('2d')!;
      // JPEG has no alpha channel; flatten transparent pixels onto white instead of black.
      if (mime === 'image/jpeg') { ctx2.fillStyle = '#ffffff'; ctx2.fillRect(0, 0, w, h); }
      ctx2.drawImage(canvas, x, y, w, h, 0, 0, w, h);
      const blob = await toBlob(next, mime, quality);
      // Some browsers cannot encode AVIF/WebP and silently fall back to PNG; keep the
      // file extension in sync with what was actually produced.
      const actual = blob.type || mime;
      const ext = actual === 'image/jpeg' ? 'jpg' : actual === 'image/png' ? 'png' : actual === 'image/webp' ? 'webp' : actual === 'image/avif' ? 'avif' : (format || 'png');
      return [{ name: baseName + '-cropped.' + ext, blob }];
    }
    case 'rotate': {
      const deg = int('angle', 90);
      const rad = (deg * Math.PI) / 180;
      const w = Math.abs(canvas.width * Math.cos(rad)) + Math.abs(canvas.height * Math.sin(rad));
      const h = Math.abs(canvas.width * Math.sin(rad)) + Math.abs(canvas.height * Math.cos(rad));
      const next = canvasOf(w, h);
      const c = next.getContext('2d')!;
      c.translate(w / 2, h / 2);
      c.rotate(rad);
      c.drawImage(canvas, -canvas.width / 2, -canvas.height / 2);
      return [{ name: baseName + '-rotated.png', blob: await toBlob(next) }];
    }
    case 'flip': {
      const next = canvasOf(canvas.width, canvas.height);
      const c = next.getContext('2d')!;
      if (str('axis', 'horizontal') === 'vertical') { c.translate(0, canvas.height); c.scale(1, -1); }
      else { c.translate(canvas.width, 0); c.scale(-1, 1); }
      c.drawImage(canvas, 0, 0);
      return [{ name: baseName + '-flipped.png', blob: await toBlob(next) }];
    }
    case 'grayscale': {
      pixelPass(canvas, (r, g, b, a) => { const v = 0.299 * r + 0.587 * g + 0.114 * b; return [v, v, v, a]; });
      return [{ name: baseName + '-gray.png', blob: await toBlob(canvas) }];
    }
    case 'sepia': {
      pixelPass(canvas, (r, g, b, a) => [Math.min(255, 0.393 * r + 0.769 * g + 0.189 * b), Math.min(255, 0.349 * r + 0.686 * g + 0.168 * b), Math.min(255, 0.272 * r + 0.534 * g + 0.131 * b), a]);
      return [{ name: baseName + '-sepia.png', blob: await toBlob(canvas) }];
    }
    case 'invert': {
      pixelPass(canvas, (r, g, b, a) => [255 - r, 255 - g, 255 - b, a]);
      return [{ name: baseName + '-inverted.png', blob: await toBlob(canvas) }];
    }
    case 'blur': {
      const next = canvasOf(canvas.width, canvas.height);
      const c = next.getContext('2d')!;
      c.filter = 'blur(' + int('radius', 4) + 'px)';
      c.drawImage(canvas, 0, 0);
      return [{ name: baseName + '-blurred.png', blob: await toBlob(next) }];
    }
    case 'sharpen': {
      const w = canvas.width;
      const h = canvas.height;
      const src = ctx.getImageData(0, 0, w, h);
      const out = ctx.createImageData(w, h);
      const kernel = [0, -1, 0, -1, 5, -1, 0, -1, 0];
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          for (let ch = 0; ch < 3; ch++) {
            let sum = 0;
            for (let ky = -1; ky <= 1; ky++) for (let kx = -1; kx <= 1; kx++) {
              const px = Math.min(w - 1, Math.max(0, x + kx));
              const py = Math.min(h - 1, Math.max(0, y + ky));
              sum += src.data[(py * w + px) * 4 + ch] * kernel[(ky + 1) * 3 + (kx + 1)];
            }
            out.data[(y * w + x) * 4 + ch] = Math.min(255, Math.max(0, sum));
          }
          out.data[(y * w + x) * 4 + 3] = src.data[(y * w + x) * 4 + 3];
        }
      }
      ctx.putImageData(out, 0, 0);
      return [{ name: baseName + '-sharpened.png', blob: await toBlob(canvas) }];
    }
    case 'posterize': {
      const levels = Math.max(2, int('levels', 4));
      const step = 255 / (levels - 1);
      pixelPass(canvas, (r, g, b, a) => [Math.round(r / step) * step, Math.round(g / step) * step, Math.round(b / step) * step, a]);
      return [{ name: baseName + '-posterized.png', blob: await toBlob(canvas) }];
    }
    case 'threshold': {
      const cutoff = int('threshold', 128);
      pixelPass(canvas, (r, g, b, a) => { const v = 0.299 * r + 0.587 * g + 0.114 * b >= cutoff ? 255 : 0; return [v, v, v, a]; });
      return [{ name: baseName + '-threshold.png', blob: await toBlob(canvas) }];
    }
    case 'solarize': {
      pixelPass(canvas, (r, g, b, a) => [r > 128 ? 255 - r : r, g > 128 ? 255 - g : g, b > 128 ? 255 - b : b, a]);
      return [{ name: baseName + '-solarized.png', blob: await toBlob(canvas) }];
    }
    case 'pixelate': {
      const size = Math.max(2, int('size', 10));
      const small = canvasOf(canvas.width / size, canvas.height / size);
      small.getContext('2d')!.drawImage(canvas, 0, 0, small.width, small.height);
      const next = canvasOf(canvas.width, canvas.height);
      const c = next.getContext('2d')!;
      c.imageSmoothingEnabled = false;
      c.drawImage(small, 0, 0, next.width, next.height);
      return [{ name: baseName + '-pixelated.png', blob: await toBlob(next) }];
    }
    case 'hue': {
      const next = canvasOf(canvas.width, canvas.height);
      const c = next.getContext('2d')!;
      c.filter = 'hue-rotate(' + int('degrees', 90) + 'deg)';
      c.drawImage(canvas, 0, 0);
      return [{ name: baseName + '-hue.png', blob: await toBlob(next) }];
    }
    case 'vignette': {
      const g = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) * 0.3, canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) * 0.75);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,' + int('strength', 60) / 100 + ')');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      return [{ name: baseName + '-vignette.png', blob: await toBlob(canvas) }];
    }
    case 'round': {
      const radius = (int('radius', 20) / 100) * Math.min(canvas.width, canvas.height);
      const next = canvasOf(canvas.width, canvas.height);
      const c = next.getContext('2d')!;
      c.beginPath();
      c.roundRect(0, 0, next.width, next.height, radius);
      c.clip();
      c.drawImage(canvas, 0, 0);
      return [{ name: baseName + '-rounded.png', blob: await toBlob(next) }];
    }
    case 'border': {
      const width = int('width', 20);
      const [r, g, b] = parseColor(str('color', '#3554f5'));
      const next = canvasOf(canvas.width + width * 2, canvas.height + width * 2);
      const c = next.getContext('2d')!;
      c.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')';
      c.fillRect(0, 0, next.width, next.height);
      c.drawImage(canvas, width, width);
      return [{ name: baseName + '-border.png', blob: await toBlob(next) }];
    }
    case 'text': {
      const fontSize = Math.max(10, (int('size', 6) / 100) * Math.min(canvas.width, canvas.height));
      ctx.font = '700 ' + fontSize + 'px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = str('color', '#ffffff');
      ctx.strokeStyle = 'rgba(0,0,0,.35)';
      ctx.lineWidth = Math.max(1, fontSize / 20);
      const pos = str('position', 'bottom');
      ctx.textAlign = 'center';
      const y = pos === 'top' ? fontSize * 1.4 : pos === 'center' ? canvas.height / 2 : canvas.height - fontSize * 0.6;
      const label = str('content', 'jellykit-os');
      ctx.fillText(label, canvas.width / 2, y);
      ctx.strokeText(label, canvas.width / 2, y);
      return [{ name: baseName + '-text.png', blob: await toBlob(canvas) }];
    }
    case 'caption': {
      const bar = Math.round(canvas.height * 0.14);
      const next = canvasOf(canvas.width, canvas.height + bar);
      const c = next.getContext('2d')!;
      c.fillStyle = str('background', '#ffffff');
      c.fillRect(0, 0, next.width, next.height);
      c.drawImage(canvas, 0, str('position', 'below') === 'above' ? bar : 0);
      c.fillStyle = str('color', '#111111');
      c.font = '700 ' + Math.round(bar * 0.45) + 'px ui-sans-serif, system-ui, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(str('content', 'Caption'), next.width / 2, str('position', 'below') === 'above' ? bar / 2 : canvas.height + bar / 2);
      return [{ name: baseName + '-caption.png', blob: await toBlob(next) }];
    }
    case 'removebg': {
      const [tr, tg, tb] = parseColor(str('color', '#ffffff'));
      const tolerance = int('tolerance', 32);
      pixelPass(canvas, (r, g, b, a) => {
        const dist = Math.sqrt((r - tr) ** 2 + (g - tg) ** 2 + (b - tb) ** 2);
        return [r, g, b, dist < tolerance ? 0 : a];
      });
      return [{ name: baseName + '-transparent.png', blob: await toBlob(canvas) }];
    }
    case 'replacecolor': {
      const [fr, fg, fb] = parseColor(str('from', '#ffffff'));
      const [tr, tg, tb] = parseColor(str('to', '#3554f5'));
      const tolerance = int('tolerance', 40);
      pixelPass(canvas, (r, g, b, a) => {
        const dist = Math.sqrt((r - fr) ** 2 + (g - fg) ** 2 + (b - fb) ** 2);
        return dist < tolerance ? [tr, tg, tb, a] : [r, g, b, a];
      });
      return [{ name: baseName + '-recolored.png', blob: await toBlob(canvas) }];
    }
    case 'duotone': {
      const [r1, g1, b1] = parseColor(str('dark', '#1b2a6b'));
      const [r2, g2, b2] = parseColor(str('light', '#8ea2ff'));
      pixelPass(canvas, (r, g, b, a) => {
        const l = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        return [r1 + (r2 - r1) * l, g1 + (g2 - g1) * l, b1 + (b2 - b1) * l, a];
      });
      return [{ name: baseName + '-duotone.png', blob: await toBlob(canvas) }];
    }
    case 'sketch': {
      pixelPass(canvas, (r, g, b, a) => { const v = 255 - (0.299 * r + 0.587 * g + 0.114 * b); const k = Math.min(255, v * 1.6); return [k, k, k, a]; });
      return [{ name: baseName + '-sketch.png', blob: await toBlob(canvas) }];
    }
    case 'halftone': {
      const size = Math.max(3, int('size', 6));
      const next = canvasOf(canvas.width, canvas.height);
      const c = next.getContext('2d')!;
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, next.width, next.height);
      const src = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      c.fillStyle = '#111111';
      for (let y = 0; y < canvas.height; y += size) {
        for (let x = 0; x < canvas.width; x += size) {
          const i = (y * canvas.width + x) * 4;
          const lum = (0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2]) / 255;
          const radius = (1 - lum) * size * 0.55;
          if (radius > 0.4) { c.beginPath(); c.arc(x + size / 2, y + size / 2, radius, 0, Math.PI * 2); c.fill(); }
        }
      }
      return [{ name: baseName + '-halftone.png', blob: await toBlob(next) }];
    }
    case 'palette': {
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const buckets: Record<string, { n: number; r: number; g: number; b: number }> = {};
      for (let i = 0; i < data.length; i += 4 * 7) {
        const key = [data[i] >> 4, data[i + 1] >> 4, data[i + 2] >> 4].join(',');
        const bucket = (buckets[key] = buckets[key] ?? { n: 0, r: 0, g: 0, b: 0 });
        bucket.n++; bucket.r += data[i]; bucket.g += data[i + 1]; bucket.b += data[i + 2];
      }
      const top = Object.values(buckets).sort((a, b) => b.n - a.n).slice(0, 8).map((b) => '#' + [b.r / b.n, b.g / b.n, b.b / b.n].map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''));
      return [{ name: baseName + '-palette.txt', blob: new Blob([top.join('\n')], { type: 'text/plain' }) }];
    }
    case 'favicon': {
      const files: OutFile[] = [];
      for (const size of [16, 32, 48, 64, 180, 192, 512]) {
        const next = canvasOf(size, size);
        next.getContext('2d')!.drawImage(canvas, 0, 0, size, size);
        files.push({ name: 'icon-' + size + '.png', blob: await toBlob(next) });
      }
      return files;
    }
    case 'combine': {
      const extra = (opts.__files as unknown as File[]) ?? [];
      const direction = str('direction', 'horizontal');
      const images = [file, ...extra];
      const canvases = [];
      for (const item of images) {
        const bitmap = await createImageBitmap(item);
        const c = canvasOf(bitmap.width, bitmap.height);
        c.getContext('2d')!.drawImage(bitmap, 0, 0);
        bitmap.close();
        canvases.push(c);
      }
      const gap = int('gap', 12);
      const totalW = direction === 'horizontal' ? canvases.reduce((s, c) => s + c.width, 0) + gap * (canvases.length - 1) : Math.max(...canvases.map((c) => c.width));
      const totalH = direction === 'horizontal' ? Math.max(...canvases.map((c) => c.height)) : canvases.reduce((s, c) => s + c.height, 0) + gap * (canvases.length - 1);
      const next = canvasOf(totalW, totalH);
      const c = next.getContext('2d')!;
      c.fillStyle = str('background', '#ffffff');
      c.fillRect(0, 0, totalW, totalH);
      let offset = 0;
      for (const item of canvases) {
        c.drawImage(item, direction === 'horizontal' ? offset : 0, direction === 'horizontal' ? 0 : offset);
        offset += (direction === 'horizontal' ? item.width : item.height) + gap;
      }
      return [{ name: 'combined.png', blob: await toBlob(next) }];
    }
    case 'spritesheet': {
      const cols = Math.max(1, int('columns', 4));
      const cell = Math.max(16, int('cell', 128));
      const bitmap2 = await createImageBitmap(file);
      const ratio = Math.min(cell / bitmap2.width, cell / bitmap2.height);
      const next = canvasOf(cols * cell, cell);
      const c = next.getContext('2d')!;
      c.drawImage(bitmap2, 0, 0, bitmap2.width * ratio, bitmap2.height * ratio);
      bitmap2.close();
      return [{ name: 'sprite.png', blob: await toBlob(next) }];
    }
    case 'placeholder': {
      const w = Math.max(16, int('width', 1200));
      const h = Math.max(16, int('height', 630));
      const next = canvasOf(w, h);
      const c = next.getContext('2d')!;
      const [r, g, b] = parseColor(str('background', '#dfe7ff'));
      c.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')';
      c.fillRect(0, 0, w, h);
      c.fillStyle = str('color', '#1b2a6b');
      c.font = '700 ' + Math.round(Math.min(w, h) * 0.09) + 'px ui-sans-serif, system-ui, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(str('content', w + ' × ' + h), w / 2, h / 2);
      return [{ name: 'placeholder-' + w + 'x' + h + '.png', blob: await toBlob(next) }];
    }
    case 'meme': {
      const top = str('top', 'TOP TEXT');
      const bottom = str('bottom', 'BOTTOM TEXT');
      ctx.font = '900 ' + Math.round(canvas.height * 0.09) + 'px Impact, Anton, ui-sans-serif, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = Math.max(2, canvas.height * 0.006);
      ctx.fillText(top.toUpperCase(), canvas.width / 2, canvas.height * 0.12);
      ctx.strokeText(top.toUpperCase(), canvas.width / 2, canvas.height * 0.12);
      ctx.textBaseline = 'bottom';
      ctx.fillText(bottom.toUpperCase(), canvas.width / 2, canvas.height * 0.96);
      ctx.strokeText(bottom.toUpperCase(), canvas.width / 2, canvas.height * 0.96);
      return [{ name: baseName + '-meme.png', blob: await toBlob(canvas) }];
    }
    case 'ascii': {
      const width = Math.max(20, Math.min(400, int('width', 100)));
      const height = Math.max(1, Math.round((canvas.height / canvas.width) * width * 0.5));
      const small = canvasOf(width, height);
      small.getContext('2d')!.drawImage(canvas, 0, 0, width, height);
      const data = small.getContext('2d')!.getImageData(0, 0, width, height).data;
      const chars = str('chars', '@%#*+=-:. ');
      let out = '';
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const i = (y * width + x) * 4;
          const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
          out += chars[Math.min(chars.length - 1, Math.floor(lum * chars.length))];
        }
        out += '\n';
      }
      return [{ name: baseName + '-ascii.txt', blob: new Blob([out], { type: 'text/plain' }) }];
    }
    case 'toBase64': {
      const blob = await toBlob(canvas, 'image/png');
      const b64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.readAsDataURL(blob);
      });
      return [{ name: baseName + '-base64.txt', blob: new Blob([b64], { type: 'text/plain' }) }];
    }
    default: {
      const blob = await toBlob(canvas);
      return [{ name: baseName + '-out.png', blob }];
    }
  }
}

export function imageInfo(file: File): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(['file: ' + file.name, 'type: ' + file.type, 'size: ' + file.size + ' bytes', 'dimensions: ' + img.naturalWidth + ' × ' + img.naturalHeight, 'megapixels: ' + ((img.naturalWidth * img.naturalHeight) / 1e6).toFixed(2), 'aspect: ' + (img.naturalWidth / img.naturalHeight).toFixed(3)].join('\n'));
    img.onerror = () => resolve('Not a readable image');
    img.src = URL.createObjectURL(file);
  });
}
