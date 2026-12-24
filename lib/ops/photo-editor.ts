/** Pure canvas rendering pipeline for the Photo Editor. */

export type AdjustKey =
  | 'exposure' | 'brightness' | 'contrast' | 'highlights' | 'shadows'
  | 'saturation' | 'vibrance' | 'temperature' | 'tint'
  | 'sharpness' | 'blur' | 'vignette' | 'grain';

export type Adjust = Record<AdjustKey, number>;

export const DEFAULT_ADJUST: Adjust = {
  exposure: 0, brightness: 0, contrast: 0, highlights: 0, shadows: 0,
  saturation: 0, vibrance: 0, temperature: 0, tint: 0,
  sharpness: 0, blur: 0, vignette: 0, grain: 0,
};

export const ADJUST_GROUPS: { title: string; keys: [AdjustKey, string, number, number][] }[] = [
  { title: 'Light', keys: [['exposure', 'Exposure', -100, 100], ['brightness', 'Brightness', -100, 100], ['contrast', 'Contrast', -100, 100], ['highlights', 'Highlights', -100, 100], ['shadows', 'Shadows', -100, 100]] },
  { title: 'Color', keys: [['saturation', 'Saturation', -100, 100], ['vibrance', 'Vibrance', -100, 100], ['temperature', 'Temperature', -100, 100], ['tint', 'Tint', -100, 100]] },
  { title: 'Detail', keys: [['sharpness', 'Sharpness', 0, 100], ['blur', 'Blur', 0, 100]] },
  { title: 'Effects', keys: [['vignette', 'Vignette', -100, 100], ['grain', 'Grain', 0, 100]] },
];

export interface FilterDef {
  name: string;
  adjust: Partial<Adjust>;
  sepia?: number;
  fade?: number;
  split?: { shadow: [number, number, number]; highlight: [number, number, number]; amount: number };
}

export const FILTERS: Record<string, FilterDef> = {
  original: { name: 'Original', adjust: {} },
  cinematic: { name: 'Cinematic', adjust: { contrast: 18, saturation: -12, highlights: -12, shadows: 8 }, split: { shadow: [0.05, 0.45, 0.5], highlight: [1, 0.62, 0.3], amount: 0.22 } },
  warm: { name: 'Warm', adjust: { temperature: 28, tint: 4, saturation: 6, highlights: -6 } },
  cool: { name: 'Cool', adjust: { temperature: -26, tint: -3, saturation: -4 } },
  vintage: { name: 'Vintage', adjust: { contrast: -12, saturation: -22, vignette: 28, grain: 18, temperature: 10 }, sepia: 0.35, fade: 0.12 },
  noir: { name: 'Noir', adjust: { saturation: -100, contrast: 42, shadows: -10, vignette: 32 } },
  fade: { name: 'Fade', adjust: { contrast: -18, saturation: -20, highlights: -8 }, fade: 0.16 },
  dramatic: { name: 'Dramatic', adjust: { contrast: 38, saturation: 12, highlights: -26, shadows: -8, vignette: 22, sharpness: 22 } },
  mono: { name: 'Mono', adjust: { saturation: -100 } },
  sepia: { name: 'Sepia', adjust: { contrast: 4 }, sepia: 1 },
  film: { name: 'Film', adjust: { contrast: 10, saturation: -8, grain: 24, temperature: 6, highlights: -10 }, fade: 0.08, split: { shadow: [0.15, 0.3, 0.45], highlight: [1, 0.9, 0.7], amount: 0.12 } },
  matte: { name: 'Matte', adjust: { contrast: -14, saturation: -10, shadows: 10 }, fade: 0.2 },
};

export const FONT_STACKS = [
  { label: 'Sans', value: 'ui-sans-serif, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' },
  { label: 'Serif', value: 'ui-serif, Georgia, "Times New Roman", serif' },
  { label: 'Mono', value: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace' },
  { label: 'Rounded', value: 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", sans-serif' },
  { label: 'Condensed', value: '"Arial Narrow", "Roboto Condensed", "Helvetica Neue", sans-serif' },
  { label: 'Handwritten', value: '"Bradley Hand", "Segoe Print", "Comic Sans MS", cursive' },
];

export interface Geometry {
  rotate: number; straighten: number; flipH: boolean; flipV: boolean;
  perspectiveX: number; perspectiveY: number; crop: { x: number; y: number; w: number; h: number } | null;
}
export const DEFAULT_GEOMETRY: Geometry = { rotate: 0, straighten: 0, flipH: false, flipV: false, perspectiveX: 0, perspectiveY: 0, crop: null };

export interface Frame { style: 'none' | 'border' | 'polaroid'; color: string; width: number; radius: number; }
export const DEFAULT_FRAME: Frame = { style: 'none', color: '#ffffff', width: 4, radius: 0 };

export type LayerType = 'text' | 'rect' | 'ellipse' | 'arrow' | 'line' | 'drawing' | 'image';
export interface BaseLayer { id: string; type: LayerType; name: string; visible: boolean; opacity: number; rotation: number; }
export interface TextLayer extends BaseLayer { type: 'text'; x: number; y: number; text: string; fontFamily: string; fontSize: number; fontWeight: number; color: string; align: 'left' | 'center' | 'right'; italic: boolean; shadow: boolean; background: string | null; stroke: string | null; }
export interface ShapeLayer extends BaseLayer { type: 'rect' | 'ellipse'; x: number; y: number; w: number; h: number; fill: string | null; stroke: string | null; strokeWidth: number; radius: number; }
export interface LineLayer extends BaseLayer { type: 'arrow' | 'line'; x1: number; y1: number; x2: number; y2: number; color: string; width: number; }
export interface DrawingLayer extends BaseLayer { type: 'drawing'; points: { x: number; y: number }[]; color: string; width: number; }
export interface ImageLayer extends BaseLayer { type: 'image'; x: number; y: number; w: number; h: number; assetId: string; }
export type PhotoLayer = TextLayer | ShapeLayer | LineLayer | DrawingLayer | ImageLayer;

export interface PhotoDoc {
  name: string; mime: string; size: number;
  source: { width: number; height: number };
  geometry: Geometry; adjust: Adjust; filter: string; filterAmount: number;
  layers: PhotoLayer[]; frame: Frame;
}

export const LAYER_TYPE_LABEL: Record<LayerType, string> = { text: 'Text', rect: 'Rectangle', ellipse: 'Ellipse', arrow: 'Arrow', line: 'Line', drawing: 'Drawing', image: 'Image' };

export function newId(prefix = 'layer'): string {
  return prefix + '-' + Math.random().toString(36).slice(2, 10);
}

export function transformedSize(w: number, h: number, g: Geometry): { w: number; h: number } {
  return g.rotate === 90 || g.rotate === 270 ? { w: h, h: w } : { w, h };
}

export function cropRect(sourceW: number, sourceH: number, g: Geometry): { x: number; y: number; w: number; h: number } {
  const t = transformedSize(sourceW, sourceH, g);
  if (!g.crop) return { x: 0, y: 0, w: t.w, h: t.h };
  return {
    x: Math.round(g.crop.x * t.w),
    y: Math.round(g.crop.y * t.h),
    w: Math.max(1, Math.round(g.crop.w * t.w)),
    h: Math.max(1, Math.round(g.crop.h * t.h)),
  };
}

export function frameInsets(frame: Frame, w: number, h: number) {
  if (frame.style === 'none') return { top: 0, right: 0, bottom: 0, left: 0 };
  const r = Math.round((Math.min(w, h) * frame.width) / 100);
  return frame.style === 'polaroid'
    ? { top: r, right: r, bottom: Math.round(3.6 * r), left: r }
    : { top: r, right: r, bottom: r, left: r };
}

export function outputSize(doc: PhotoDoc): { w: number; h: number } {
  const t = transformedSize(doc.source.width, doc.source.height, doc.geometry);
  const crop = cropRect(doc.source.width, doc.source.height, doc.geometry);
  const ins = frameInsets(doc.frame, crop.w, crop.h);
  return { w: crop.w + ins.left + ins.right, h: crop.h + ins.top + ins.bottom };
}

export function createLayer(type: LayerType, layerCount = 0): PhotoLayer {
  const base = { id: newId(), name: LAYER_TYPE_LABEL[type], visible: true, opacity: 1, rotation: 0 };
  switch (type) {
    case 'text': return { ...base, type: 'text', x: 40, y: 80, text: 'New text', fontFamily: FONT_STACKS[0].value, fontSize: 56, fontWeight: 700, color: '#ffffff', align: 'left', italic: false, shadow: true, background: null, stroke: null };
    case 'rect': case 'ellipse': return { ...base, type, x: 60, y: 60, w: 220, h: 140, fill: null, stroke: '#ff4d4f', strokeWidth: 8, radius: 12 };
    case 'arrow': case 'line': return { ...base, type, x1: 80, y1: 80, x2: 260, y2: 80, color: '#ff4d4f', width: 10 };
    case 'drawing': return { ...base, type: 'drawing', points: [], color: '#ffd43b', width: 16 };
    case 'image': return { ...base, type: 'image', x: 80, y: 80, w: 200, h: 200, assetId: '' };
  }
}

// ---------- pixel pipeline (ported from the live jellykit.site pipeline semantics) ----------

function boxBlurChannels(data: Uint8ClampedArray, width: number, height: number, radius: number): [Float32Array, Float32Array, Float32Array] {
  const length = width * height;
  const channels: [Float32Array, Float32Array, Float32Array] = [new Float32Array(length), new Float32Array(length), new Float32Array(length)];
  for (let i = 0; i < length; i++) {
    channels[0][i] = data[4 * i]; channels[1][i] = data[4 * i + 1]; channels[2][i] = data[4 * i + 2];
  }
  const temp = new Float32Array(length);
  for (const ch of channels) {
    for (let y = 0; y < height; y++) {
      const row = y * width;
      let sum = 0;
      const win = 2 * radius + 1;
      for (let k = -radius; k <= radius; k++) sum += ch[row + Math.min(width - 1, Math.max(0, k))];
      for (let x = 0; x < width; x++) {
        temp[row + x] = sum / win;
        sum += ch[row + Math.min(width - 1, x + radius + 1)] - ch[row + Math.max(0, x - radius)];
      }
    }
    for (let x = 0; x < width; x++) {
      let sum = 0;
      const win = 2 * radius + 1;
      for (let k = -radius; k <= radius; k++) sum += temp[Math.min(height - 1, Math.max(0, k)) * width + x];
      for (let y = 0; y < height; y++) {
        ch[y * width + x] = sum / win;
        sum += temp[Math.min(height - 1, y + radius + 1) * width + x] - temp[Math.max(0, y - radius) * width + x];
      }
    }
  }
  return channels;
}

function smooth(e0: number, e1: number, x: number) { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }

export function applyPipeline(data: Uint8ClampedArray, width: number, height: number, opts: { adjust: Adjust; filter: string; filterAmount: number; scale: number }): void {
  const def = FILTERS[opts.filter] ?? FILTERS.original;
  if ((opts.filter === 'original' || !(opts.filterAmount > 0)) && Object.values(opts.adjust).every((v) => v === 0)) return;
  const amount = opts.filterAmount / 100;
  const adj = { ...opts.adjust };
  for (const [key, val] of Object.entries(def.adjust) as [AdjustKey, number][]) {
    const min = key === 'sharpness' || key === 'blur' || key === 'grain' ? 0 : -100;
    adj[key] = Math.max(min, Math.min(100, adj[key] + val * amount));
  }
  const sepia = (def.sepia ?? 0) * amount;
  const fade = (def.fade ?? 0) * amount;
  const split = def.split ? { ...def.split, amount: def.split.amount * amount } : null;
  const maxSide = Math.max(width, height);

  if (adj.blur > 0) {
    const [r, g, b] = boxBlurChannels(data, width, height, Math.max(1, Math.round((adj.blur / 100) * (maxSide / opts.scale) * 0.012 * opts.scale)));
    for (let i = 0, p = 0; i < data.length; i += 4, p++) { data[i] = r[p]; data[i + 1] = g[p]; data[i + 2] = b[p]; }
  } else if (adj.sharpness > 0) {
    const [r, g, b] = boxBlurChannels(data, width, height, Math.max(1, Math.round(Math.max(1, (Math.max(width, height) / opts.scale) / 1500) * opts.scale)));
    const s = (adj.sharpness / 100) * 1.6;
    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      data[i] = data[i] + (data[i] - r[p]) * s;
      data[i + 1] = data[i + 1] + (data[i + 1] - g[p]) * s;
      data[i + 2] = data[i + 2] + (data[i + 2] - b[p]) * s;
    }
  }

  const exp = Math.pow(2, (adj.exposure / 100) * 2);
  const bright = (adj.brightness / 100) * 0.3;
  const contrast = 1 + adj.contrast / 100;
  const hi = (adj.highlights / 100) * 0.4;
  const sh = (adj.shadows / 100) * 0.4;
  const sat = 1 + adj.saturation / 100;
  const vib = adj.vibrance / 100;
  const temp = (adj.temperature / 100) * 0.12;
  const tint = (adj.tint / 100) * 0.1;
  const vig = adj.vignette / 100;
  const grain = (adj.grain / 100) * 0.22;
  const grainStep = Math.max(1, Math.round(Math.max(1, (Math.max(width, height) / opts.scale) / 2000) * opts.scale));
  const focus = { x: 0, y: 0, w: width, h: height };
  const fcx = focus.x + focus.w / 2, fcy = focus.y + focus.h / 2, frx = focus.w / 2, fry = focus.h / 2;

  for (let y = 0; y < height; y++) {
    const ny = (y - fcy) / fry;
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      let r = data[idx] / 255, g = data[idx + 1] / 255, b = data[idx + 2] / 255;
      if (exp !== 1) { r *= exp; g *= exp; b *= exp; }
      if (bright) { r += bright; g += bright; b += bright; }
      if (contrast !== 1) { r = (r - 0.5) * contrast + 0.5; g = (g - 0.5) * contrast + 0.5; b = (b - 0.5) * contrast + 0.5; }
      if (hi || sh) {
        const lum = Math.min(1, Math.max(0, 0.2126 * r + 0.7152 * g + 0.0722 * b));
        const d = sh * (1 - lum) * (1 - lum) + hi * lum * lum;
        r += d; g += d; b += d;
      }
      if (temp || tint) { r += temp; b -= temp; g -= tint; r += 0.5 * tint; b += 0.5 * tint; }
      if (sat !== 1 || vib) {
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        let k = sat;
        if (vib) k *= 1 + vib * (1 - Math.min(1, 1.5 * (Math.max(r, g, b) - Math.min(r, g, b))));
        r = lum + (r - lum) * k; g = lum + (g - lum) * k; b = lum + (b - lum) * k;
      }
      if (sepia) {
        const sr = 0.393 * r + 0.769 * g + 0.189 * b;
        const sg = 0.349 * r + 0.686 * g + 0.168 * b;
        const sb = 0.272 * r + 0.534 * g + 0.131 * b;
        r += (sr - r) * sepia; g += (sg - g) * sepia; b += (sb - b) * sepia;
      }
      if (split) {
        const lum = Math.min(1, Math.max(0, 0.2126 * r + 0.7152 * g + 0.0722 * b));
        const a = (1 - lum) * split.amount, b2 = lum * split.amount;
        r += (split.shadow[0] - 0.5) * a + (split.highlight[0] - 0.5) * b2;
        g += (split.shadow[1] - 0.5) * a + (split.highlight[1] - 0.5) * b2;
        b += (split.shadow[2] - 0.5) * a + (split.highlight[2] - 0.5) * b2;
      }
      if (fade) { r = fade + r * (1 - fade); g = fade + g * (1 - fade); b = fade + b * (1 - fade); }
      if (vig) {
        const nx = (x - fcx) / frx;
        const d = smooth(0.35, 1.05, Math.sqrt(nx * nx + ny * ny) / Math.SQRT2) * vig;
        if (d > 0) { r *= 1 - d; g *= 1 - d; b *= 1 - d; }
        else { r += -(1 - r) * d; g += -(1 - g) * d; b += -(1 - b) * d; }
      }
      if (grain) {
        let h = (0x165667b1 * (65536 * Math.floor(y / grainStep) + Math.floor(x / grainStep))) ^ 0x9e3779b9;
        h = Math.imul(h ^ (h >>> 13), 0x4bf19f61);
        h = (h ^ (h >>> 16)) >>> 0;
        const noise = (h / 0xffffffff - 0.5) * grain;
        r += noise; g += noise; b += noise;
      }
      data[idx] = 255 * r; data[idx + 1] = 255 * g; data[idx + 2] = 255 * b;
    }
  }
}

// ---------- geometry / perspective ----------

function solveHomography(src: [number, number][], dst: [number, number][]): number[] {
  const a: number[][] = [];
  const b: number[] = [];
  for (let k = 0; k < 4; k++) {
    const [x, y] = src[k]; const [u, v] = dst[k];
    a.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
    a.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  }
  for (let i = 0; i < 8; i++) {
    let pivot = i;
    for (let k = i + 1; k < 8; k++) if (Math.abs(a[k][i]) > Math.abs(a[pivot][i])) pivot = k;
    [a[i], a[pivot]] = [a[pivot], a[i]];
    [b[i], b[pivot]] = [b[pivot], b[i]];
    for (let k = i + 1; k < 8; k++) {
      const f = a[k][i] / a[i][i];
      for (let m = i; m < 8; m++) a[k][m] -= f * a[i][m];
      b[k] -= f * b[i];
    }
  }
  const h = new Array(8).fill(0);
  for (let i = 7; i >= 0; i--) { let v = b[i]; for (let k = i + 1; k < 8; k++) v -= a[i][k] * h[k]; h[i] = v / a[i][i]; }
  return [...h, 1];
}

export function warpPerspective(input: Uint8ClampedArray, w: number, h: number, px: number, py: number): Uint8ClampedArray {
  if (!px && !py) return input;
  let tl: [number, number] = [0, 0], tr: [number, number] = [w, 0], br: [number, number] = [w, h], bl: [number, number] = [0, h];
  const dx = (Math.abs(py) / 100) * 0.35 * w;
  const dy = (Math.abs(px) / 100) * 0.35 * h;
  if (py > 0) { tl = [tl[0] - dx, tl[1]]; tr = [tr[0] + dx, tr[1]]; }
  else if (py < 0) { bl = [bl[0] - dx, bl[1]]; br = [br[0] + dx, br[1]]; }
  if (px > 0) { tr = [tr[0], tr[1] - dy]; br = [br[0], br[1] + dy]; }
  else if (px < 0) { tl = [tl[0], tl[1] - dy]; bl = [bl[0], bl[1] + dy]; }
  const hom = solveHomography([tl, tr, br, bl], [[0, 0], [w, 0], [w, h], [0, h]]);
  const out = new Uint8ClampedArray(input.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ix = x + 0.5, iy = y + 0.5;
    const den = hom[6] * ix + hom[7] * iy + hom[8];
    const sx = (hom[0] * ix + hom[1] * iy + hom[2]) / den - 0.5;
    const sy = (hom[3] * ix + hom[4] * iy + hom[5]) / den - 0.5;
    if (sx < -0.5 || sy < -0.5 || sx > w - 0.5 || sy > h - 0.5) continue;
    const x0 = Math.max(0, Math.min(w - 1, Math.floor(sx))), y0 = Math.max(0, Math.min(h - 1, Math.floor(sy)));
    const x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1);
    const fx = Math.min(1, Math.max(0, sx - x0)), fy = Math.min(1, Math.max(0, sy - y0));
    const i00 = (y0 * w + x0) * 4, i10 = (y0 * w + x1) * 4, i01 = (y1 * w + x0) * 4, i11 = (y1 * w + x1) * 4;
    const oi = (y * w + x) * 4;
    for (let ch = 0; ch < 4; ch++) {
      const top = input[i00 + ch] + (input[i10 + ch] - input[i00 + ch]) * fx;
      const bot = input[i01 + ch] + (input[i11 + ch] - input[i01 + ch]) * fx;
      out[oi + ch] = top + (bot - top) * fy;
    }
  }
  return out;
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function drawLayers(ctx: CanvasRenderingContext2D, layers: PhotoLayer[], scale: number, offsetX: number, offsetY: number, assets: Map<string, HTMLImageElement>) {
  for (const layer of layers) {
    if (!layer.visible) continue;
    ctx.save();
    ctx.globalAlpha = layer.opacity;
    if (layer.type === 'text') {
      const l = layer;
      ctx.translate(offsetX + l.x * scale, offsetY + l.y * scale);
      ctx.rotate((l.rotation * Math.PI) / 180);
      ctx.font = `${l.italic ? 'italic ' : ''}${l.fontWeight} ${l.fontSize * scale}px ${l.fontFamily}`;
      ctx.textBaseline = 'top';
      ctx.textAlign = l.align;
      const lines = l.text.split('\n');
      const lineH = l.fontSize * scale * 1.25;
      const widths = lines.map((line) => ctx.measureText(line).width);
      const maxW = Math.max(1, ...widths);
      lines.forEach((line, i) => {
        const tx = l.align === 'center' ? -maxW / 2 : l.align === 'right' ? -maxW : 0;
        const ty = i * lineH;
        if (l.background) { ctx.fillStyle = l.background; ctx.fillRect(tx - 4 * scale, ty, widths[i] + 8 * scale, lineH); }
        if (l.stroke) { ctx.lineWidth = Math.max(1, 3 * scale); ctx.strokeStyle = l.stroke; ctx.lineJoin = 'round'; ctx.strokeText(line, tx, ty); }
        if (l.shadow) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillText(line, tx + 2 * scale, ty + 2 * scale); }
        ctx.fillStyle = l.color; ctx.fillText(line, tx, ty);
      });
    } else if (layer.type === 'rect' || layer.type === 'ellipse') {
      const l = layer;
      const cx = offsetX + (l.x + l.w / 2) * scale, cy = offsetY + (l.y + l.h / 2) * scale;
      ctx.translate(cx, cy);
      ctx.rotate((l.rotation * Math.PI) / 180);
      const w = l.w * scale, h = l.h * scale;
      roundRectPath(ctx, -w / 2, -h / 2, w, h, l.type === 'ellipse' ? Math.min(w, h) / 2 : l.radius * scale);
      if (l.fill) { ctx.fillStyle = l.fill; ctx.fill(); }
      if (l.stroke) { ctx.strokeStyle = l.stroke; ctx.lineWidth = Math.max(1, l.strokeWidth * scale); ctx.stroke(); }
    } else if (layer.type === 'arrow' || layer.type === 'line') {
      const l = layer;
      const x1 = offsetX + l.x1 * scale, y1 = offsetY + l.y1 * scale;
      const x2 = offsetX + l.x2 * scale, y2 = offsetY + l.y2 * scale;
      ctx.translate((x1 + x2) / 2, (y1 + y2) / 2);
      ctx.rotate((l.rotation * Math.PI) / 180);
      ctx.translate(-(x1 + x2) / 2, -(y1 + y2) / 2);
      ctx.strokeStyle = l.color; ctx.fillStyle = l.color; ctx.lineWidth = Math.max(1, l.width * scale); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      if (l.type === 'arrow') {
        const ang = Math.atan2(y2 - y1, x2 - x1);
        const head = Math.max(8 * scale, l.width * scale * 2.4);
        ctx.beginPath(); ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - head * Math.cos(ang - Math.PI / 7), y2 - head * Math.sin(ang - Math.PI / 7));
        ctx.lineTo(x2 - head * Math.cos(ang + Math.PI / 7), y2 - head * Math.sin(ang + Math.PI / 7));
        ctx.closePath(); ctx.fill();
      }
    } else if (layer.type === 'drawing') {
      const l = layer;
      ctx.strokeStyle = l.color; ctx.lineWidth = Math.max(1, l.width * scale); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      l.points.forEach((p, i) => { const x = offsetX + p.x * scale, y = offsetY + p.y * scale; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.stroke();
    } else if (layer.type === 'image') {
      const l = layer; const img = assets.get(l.assetId);
      if (img) {
        const cx = offsetX + (l.x + l.w / 2) * scale, cy = offsetY + (l.y + l.h / 2) * scale;
        ctx.translate(cx, cy); ctx.rotate((l.rotation * Math.PI) / 180);
        ctx.drawImage(img, (-l.w * scale) / 2, (-l.h * scale) / 2, l.w * scale, l.h * scale);
      }
    }
    ctx.restore();
  }
}

export function layerBounds(layer: PhotoLayer): { x: number; y: number; w: number; h: number } {
  switch (layer.type) {
    case 'text': return { x: layer.x, y: layer.y, w: Math.max(80, layer.text.length * layer.fontSize * 0.6), h: Math.max(layer.fontSize, layer.text.split('\n').length * layer.fontSize * 1.25) };
    case 'rect': case 'ellipse': case 'image': return { x: layer.x, y: layer.y, w: layer.w, h: layer.h };
    case 'arrow': case 'line': return { x: Math.min(layer.x1, layer.x2), y: Math.min(layer.y1, layer.y2), w: Math.max(8, Math.abs(layer.x2 - layer.x1)), h: Math.max(8, Math.abs(layer.y2 - layer.y1)) };
    case 'drawing': {
      if (!layer.points.length) return { x: 0, y: 0, w: 0, h: 0 };
      const xs = layer.points.map((p) => p.x), ys = layer.points.map((p) => p.y);
      return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(1, Math.max(...xs) - Math.min(...xs)), h: Math.max(1, Math.max(...ys) - Math.min(...ys)) };
    }
  }
}

export function renderPhotoDoc(
  image: HTMLImageElement,
  doc: PhotoDoc,
  options: { maxSide?: number; ignoreCrop?: boolean; assets?: Map<string, HTMLImageElement> } = {}
): HTMLCanvasElement {
  const g = doc.geometry;
  const srcW = image.naturalWidth || image.width;
  const srcH = image.naturalHeight || image.height;
  const ts = transformedSize(srcW, srcH, g);
  const geom = document.createElement('canvas');
  geom.width = ts.w; geom.height = ts.h;
  const gctx = geom.getContext('2d')!;
  gctx.save();
  gctx.translate(ts.w / 2, ts.h / 2);
  if (g.straighten) {
    gctx.rotate((g.straighten * Math.PI) / 180);
    const rad = Math.abs(g.straighten) * Math.PI / 180;
    const cos = Math.cos(rad), sin = Math.sin(rad);
    const cover = Math.max((ts.w * cos + ts.h * sin) / ts.w, (ts.w * sin + ts.h * cos) / ts.h);
    gctx.scale(cover, cover);
  }
  gctx.rotate((g.rotate * Math.PI) / 180);
  gctx.scale(g.flipH ? -1 : 1, g.flipV ? -1 : 1);
  gctx.imageSmoothingEnabled = true; gctx.imageSmoothingQuality = 'high';
  gctx.drawImage(image, -srcW / 2, -srcH / 2, srcW, srcH);
  gctx.restore();

  const crop = options.ignoreCrop ? { x: 0, y: 0, w: ts.w, h: ts.h } : cropRect(srcW, srcH, g);
  const insets = frameInsets(doc.frame, crop.w, crop.h);
  const outFullW = crop.w + insets.left + insets.right;
  const outFullH = crop.h + insets.top + insets.bottom;
  const maxSide = options.maxSide;
  const scale = maxSide ? Math.min(1, maxSide / Math.max(outFullW, outFullH)) : 1;
  const outW = Math.max(1, Math.round(outFullW * scale));
  const outH = Math.max(1, Math.round(outFullH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = outW; canvas.height = outH;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';

  // photo region rendered at scaled resolution first for pixel pipeline
  const photoW = Math.max(1, Math.round(crop.w * scale));
  const photoH = Math.max(1, Math.round(crop.h * scale));
  const photo = document.createElement('canvas');
  photo.width = photoW; photo.height = photoH;
  const pctx = photo.getContext('2d')!;
  pctx.imageSmoothingEnabled = true; pctx.imageSmoothingQuality = 'high';
  pctx.drawImage(geom, crop.x, crop.y, crop.w, crop.h, 0, 0, photoW, photoH);

  if (g.perspectiveX || g.perspectiveY) {
    const id = pctx.getImageData(0, 0, photoW, photoH);
    const warped = warpPerspective(id.data, photoW, photoH, g.perspectiveX, g.perspectiveY);
    id.data.set(warped); pctx.putImageData(id, 0, 0);
  }

  if ((doc.filter !== 'original' && doc.filterAmount > 0) || Object.values(doc.adjust).some((v) => v !== 0)) {
    const id = pctx.getImageData(0, 0, photoW, photoH);
    applyPipeline(id.data, photoW, photoH, { adjust: doc.adjust, filter: doc.filter, filterAmount: doc.filterAmount, scale });
    pctx.putImageData(id, 0, 0);
  }

  if (doc.frame.style === 'none') {
    // transparent frame area when only rounded corners are requested
    roundRectPath(ctx, insets.left * scale, insets.top * scale, photoW, photoH, (Math.min(photoW, photoH) * doc.frame.radius) / 100);
  } else {
    ctx.fillStyle = doc.frame.color;
    ctx.fillRect(0, 0, outW, outH);
    roundRectPath(ctx, insets.left * scale, insets.top * scale, photoW, photoH, (Math.min(photoW, photoH) * doc.frame.radius) / 100);
  }
  ctx.save();
  ctx.clip();
  ctx.drawImage(photo, insets.left * scale, insets.top * scale);
  ctx.restore();

  if (options.assets) drawLayers(ctx, doc.layers, scale, insets.left * scale, insets.top * scale, options.assets);
  else drawLayers(ctx, doc.layers, scale, insets.left * scale, insets.top * scale, new Map());
  return canvas;
}

