/**
 * Screenshot Studio — pure canvas rendering engine (no React, no DOM state).
 *
 * `drawStudio(ctx, src, opts, imgW, imgH)` is the single source of truth: the live
 * preview and the full-resolution export call the same routine, so what you see
 * is what you get. Annotation coordinates are stored in screenshot pixels.
 */

export type BgMode = 'gradient' | 'solid' | 'blur' | 'none';
export type FrameKind = 'none' | 'macos' | 'windows' | 'browser' | 'phone' | 'laptop';
export type AspectKind = 'auto' | '16:9' | '4:3' | '1:1' | '4:5' | '9:16';
export type FontKey = 'sans' | 'serif' | 'mono' | 'rounded' | 'condensed' | 'handwritten';
export type WeightKind = 'regular' | 'semibold' | 'bold' | 'heavy';
export type AlignKind = 'left' | 'center' | 'right';

export interface DesignState {
  bgMode: BgMode;
  preset: string;
  start: string;
  end: string;
  solid: string;
  angle: number;
  frame: FrameKind;
  frameTheme: 'dark' | 'light';
  radius: number;
  padding: number;
  shadow: number;
  aspect: AspectKind;
  rotate: number;
  tiltV: number;
  tiltH: number;
}

export interface ArrowAnno { id: string; type: 'arrow'; x: number; y: number; x2: number; y2: number; color: string; width: number; }
export interface BoxAnno { id: string; type: 'box'; x: number; y: number; w: number; h: number; fill: boolean; stroke: boolean; color: string; width: number; radius: number; }
export interface HighlightAnno { id: string; type: 'highlight'; x: number; y: number; w: number; h: number; color: string; }
export interface RedactAnno { id: string; type: 'redact'; x: number; y: number; w: number; h: number; color: string; }
export interface PixelateAnno { id: string; type: 'pixelate'; x: number; y: number; w: number; h: number; block: number; }
export interface TextAnno {
  id: string;
  type: 'text';
  x: number;
  y: number;
  text: string;
  font: FontKey;
  weight: WeightKind;
  color: string;
  align: AlignKind;
  italic: boolean;
  shadow: boolean;
  bg: boolean;
  outline: boolean;
  size: number;
  width: number;
}
export type Annotation = ArrowAnno | BoxAnno | HighlightAnno | RedactAnno | PixelateAnno | TextAnno;
export type AnnoKind = Annotation['type'];

export interface RenderOpts extends DesignState {
  annotations: Annotation[];
}

export interface PresetDef { id: string; start: string; end: string; }

export const GRADIENT_PRESETS: PresetDef[] = [
  { id: 'Dusk', start: '#7c3aed', end: '#06b6d4' },
  { id: 'Ocean', start: '#0ea5e9', end: '#1e3a8a' },
  { id: 'Ember', start: '#f97316', end: '#dc2626' },
  { id: 'Mint', start: '#34d399', end: '#0d9488' },
  { id: 'Slate', start: '#475569', end: '#0f172a' },
  { id: 'Aurora', start: '#22d3ee', end: '#a855f7' },
];

export const DEFAULT_DESIGN: DesignState = {
  bgMode: 'gradient',
  preset: 'Dusk',
  start: '#7c3aed',
  end: '#06b6d4',
  solid: '#f1f5f9',
  angle: 135,
  frame: 'none',
  frameTheme: 'dark',
  radius: 14,
  padding: 9,
  shadow: 55,
  aspect: 'auto',
  rotate: 0,
  tiltV: 0,
  tiltH: 0,
};

export const ASPECTS: { id: AspectKind; ratio: number | null }[] = [
  { id: 'auto', ratio: null },
  { id: '16:9', ratio: 16 / 9 },
  { id: '4:3', ratio: 4 / 3 },
  { id: '1:1', ratio: 1 },
  { id: '4:5', ratio: 4 / 5 },
  { id: '9:16', ratio: 9 / 16 },
];

export const MAX_CANVAS = 4096;

/** Parse #rgb/#rrggbb into [r,g,b]; falls back to `fallback`. */
export function parseColor(input: string, fallback = '#000000'): [number, number, number] {
  let h = (input || '').trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) h = fallback.replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  if (Number.isNaN(n)) return [0, 0, 0];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgba(c: [number, number, number], a = 1): string {
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;
}

export function normalizeHex(v: string, fallback: string): string {
  const s = (v || '').trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(s)) return '#' + s.split('').map((c) => c + c).join('').toLowerCase();
  if (/^[0-9a-f]{6}$/i.test(s)) return '#' + s.toLowerCase();
  return fallback;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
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

export interface StageLayout {
  width: number;
  height: number;
  /** Screenshot rectangle in output pixels (annotation origin). */
  img: { x: number; y: number; w: number; h: number };
  /** Frame chrome rectangle in output pixels (screenshot + title bar + bezels). */
  frameBox: { x: number; y: number; w: number; h: number };
  radius: number;
  padding: number;
  shadow: number;
  frame: FrameKind;
  frameTheme: 'dark' | 'light';
  aspect: AspectKind;
  rotate: number;
  tiltV: number;
  tiltH: number;
}

const BAR_H = 34;    // design units: macOS / windows / browser title bar
const BEZEL = 14;    // phone side bezel
const CHIN = 26;     // phone bottom bezel
const LAPTOP = 26;   // laptop base

/** Compute the output canvas size and where the screenshot sits inside it. */
export function computeLayout(imgW: number, imgH: number, d: DesignState): StageLayout {
  const padPct = Math.max(0, Math.min(30, d.padding)) / 100;
  const pad = Math.round(imgW * padPct);
  const shadow = Math.max(0, Math.min(100, d.shadow));
  const shadowPad = Math.round((shadow / 100) * imgW * 0.06);
  const inset = pad + shadowPad;
  const radius = Math.max(0, Math.min(40, d.radius));
  const aspectDef = ASPECTS.find((a) => a.id === d.aspect) ?? ASPECTS[0];

  let top = 0, bottom = 0, sides = 0;
  if (d.frame === 'macos' || d.frame === 'windows' || d.frame === 'browser') top = BAR_H;
  if (d.frame === 'phone') { sides = BEZEL; bottom = CHIN; }
  if (d.frame === 'laptop') bottom = LAPTOP;

  let outW = imgW + inset * 2 + sides * 2;
  let outH = imgH + inset * 2 + top + bottom;
  if (aspectDef.ratio) {
    const r = aspectDef.ratio;
    if (outW / outH > r) outH = Math.round(outW / r);
    else outW = Math.round(outH * r);
  }
  if (outW > MAX_CANVAS || outH > MAX_CANVAS) {
    const k = Math.min(MAX_CANVAS / outW, MAX_CANVAS / outH);
    outW = Math.floor(outW * k);
    outH = Math.floor(outH * k);
  }
  const blockW = imgW + sides * 2;
  const blockH = imgH + top + bottom;
  const fx = Math.round((outW - blockW) / 2);
  const fy = Math.round((outH - blockH) / 2);
  return {
    width: outW,
    height: outH,
    img: { x: fx + sides, y: fy + top, w: imgW, h: imgH },
    frameBox: { x: fx, y: fy, w: blockW, h: blockH },
    radius, padding: pad, shadow,
    frame: d.frame,
    frameTheme: d.frameTheme,
    aspect: d.aspect,
    rotate: d.rotate,
    tiltV: d.tiltV,
    tiltH: d.tiltH,
  };
}

function drawBackground(ctx: CanvasRenderingContext2D, src: CanvasImageSource, layout: StageLayout, d: DesignState) {
  const { width: W, height: H } = layout;
  ctx.clearRect(0, 0, W, H);
  if (d.bgMode === 'none') return;
  if (d.bgMode === 'solid') {
    ctx.fillStyle = rgba(parseColor(d.solid, '#f1f5f9'));
    ctx.fillRect(0, 0, W, H);
    return;
  }
  if (d.bgMode === 'blur') {
    const scale = Math.max(W / layout.img.w, H / layout.img.h);
    const sw = layout.img.w * scale;
    const sh = layout.img.h * scale;
    ctx.save();
    ctx.filter = `blur(${Math.max(8, Math.round(layout.img.w * 0.04))}px)`;
    ctx.drawImage(src, (W - sw) / 2, (H - sh) / 2, sw, sh);
    ctx.restore();
    const gh = ctx.createLinearGradient(0, 0, W, H);
    gh.addColorStop(0, 'rgba(255,255,255,0.10)');
    gh.addColorStop(1, 'rgba(0,0,0,0.20)');
    ctx.fillStyle = gh;
    ctx.fillRect(0, 0, W, H);
    return;
  }
  // CSS-style angle: 0deg points up, 90deg points right
  const a = (d.angle * Math.PI) / 180;
  const dx = Math.sin(a);
  const dy = -Math.cos(a);
  const half = Math.hypot(W, H) / 2;
  const g = ctx.createLinearGradient(W / 2 - dx * half, H / 2 - dy * half, W / 2 + dx * half, H / 2 + dy * half);
  g.addColorStop(0, rgba(parseColor(d.start, '#7c3aed')));
  g.addColorStop(1, rgba(parseColor(d.end, '#06b6d4')));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawShadow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, strength: number) {
  if (strength <= 0) return;
  const k = strength / 100;
  ctx.save();
  ctx.shadowColor = `rgba(0,0,0,${(0.6 * k).toFixed(3)})`;
  ctx.shadowBlur = Math.round(16 + 90 * k);
  ctx.shadowOffsetY = Math.round(8 + 30 * k);
  ctx.fillStyle = 'rgba(0,0,0,0.9)';
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.restore();
}

function drawFrameAndScreenshot(ctx: CanvasRenderingContext2D, src: CanvasImageSource, layout: StageLayout, d: DesignState) {
  const { x, y, w, h } = layout.img;
  const { frameBox } = layout;
  const dark = d.frameTheme === 'dark';
  const chrome = dark ? '#1f1f23' : '#f4f4f5';
  const ink = dark ? '#f1f1f4' : '#2a2a2e';
  const edge = dark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.12)';
  const radius = layout.radius;
  const s = Math.max(0.5, Math.min(2.5, w / 900));
  const hasBar = d.frame === 'macos' || d.frame === 'windows' || d.frame === 'browser';
  const barH = hasBar ? y - frameBox.y : 0;

  // 1) Frame plate behind everything.
  ctx.save();
  roundRect(ctx, frameBox.x, frameBox.y, frameBox.w, frameBox.h, radius + (hasBar || d.frame === 'phone' || d.frame === 'laptop' ? 3 : 0));
  if (hasBar || d.frame === 'phone') ctx.fillStyle = d.frame === 'phone' ? (dark ? '#141417' : '#e6e6e9') : chrome;
  else if (d.frame === 'laptop') ctx.fillStyle = dark ? '#2a2a2f' : '#d4d4d8';
  else ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fill();
  ctx.restore();

  // 2) Laptop base (wider than the screen, sits under it).
  if (d.frame === 'laptop') {
    const baseH = frameBox.h - (y - frameBox.y) - h;
    const bx = frameBox.x - 18 * s;
    const bw = frameBox.w + 36 * s;
    const by = y + h;
    ctx.save();
    ctx.fillStyle = dark ? '#2a2a2f' : '#d4d4d8';
    roundRect(ctx, bx, by - 1, bw, baseH + 1, Math.max(3, 10 * s));
    ctx.fill();
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.18)';
    ctx.fillRect(bx + bw * 0.38, by + baseH * 0.42, bw * 0.24, Math.max(2, 3 * s));
    ctx.restore();
  }

  // 3) Screenshot.
  ctx.save();
  roundRect(ctx, x, y, w, h, radius);
  ctx.clip();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, x, y, w, h);
  ctx.restore();

  // 4) Title-bar controls (over the chrome plate above the screenshot).
  if (hasBar && barH > 0) {
    ctx.save();
    roundRect(ctx, frameBox.x, frameBox.y, frameBox.w, frameBox.h, radius + 3);
    ctx.clip();
    ctx.fillStyle = chrome;
    ctx.fillRect(frameBox.x, frameBox.y, frameBox.w, barH);
    ctx.fillStyle = edge;
    ctx.fillRect(frameBox.x, frameBox.y + barH - 1, frameBox.w, 1);
    const cy = frameBox.y + barH / 2;
    if (d.frame === 'macos' || d.frame === 'browser') {
      const r = Math.max(3, 6.5 * s);
      const colors = ['#ff5f57', '#febc2e', '#28c840'];
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(frameBox.x + 20 * s + i * 20 * s, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = colors[i];
        ctx.fill();
      }
    }
    if (d.frame === 'browser') {
      const px = frameBox.x + 86 * s;
      const pw = Math.max(40, frameBox.w - 110 * s);
      const ph = Math.max(10, barH * 0.5);
      roundRect(ctx, px, cy - ph / 2, pw, ph, ph / 2);
      ctx.fillStyle = dark ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.06)';
      ctx.fill();
      ctx.fillStyle = dark ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.22)';
      const dot = Math.max(2, 2.5 * s);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(px + 14 * s + i * 9 * s, cy, dot, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (d.frame === 'windows') {
      const cw = 8 * s, ch = 8 * s, gap = 16 * s;
      const baseX = frameBox.x + frameBox.w - 24 * s;
      ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1, 1.5 * s); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(baseX - gap * 2 - cw / 2, cy); ctx.lineTo(baseX - gap * 2 + cw / 2, cy); ctx.stroke();
      ctx.beginPath(); ctx.rect(baseX - gap - cw / 2, cy - ch / 2, cw, ch); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(baseX - cw / 2, cy - ch / 2); ctx.lineTo(baseX + cw / 2, cy + ch / 2);
      ctx.moveTo(baseX + cw / 2, cy - ch / 2); ctx.lineTo(baseX - cw / 2, cy + ch / 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 5) Phone: inner bezel stroke + home indicator on the chin.
  if (d.frame === 'phone') {
    ctx.save();
    const bw = Math.max(6, 10 * s);
    ctx.strokeStyle = dark ? '#0c0c0e' : '#d4d4d8';
    ctx.lineWidth = bw;
    roundRect(ctx, x - bw / 2, y - bw / 2, w + bw, h + bw, radius + bw / 2);
    ctx.stroke();
    const chinH = frameBox.y + frameBox.h - (y + h);
    if (chinH > 6) {
      const hw = Math.max(60, w * 0.26);
      const hh = Math.max(4, 5 * s);
      roundRect(ctx, x + (w - hw) / 2, y + h + (chinH - hh) / 2, hw, hh, hh / 2);
      ctx.fillStyle = dark ? 'rgba(255,255,255,0.72)' : 'rgba(0,0,0,0.35)';
      ctx.fill();
    }
    ctx.restore();
  }
}

function withTransform(ctx: CanvasRenderingContext2D, layout: StageLayout, draw: () => void) {
  const { rotate, tiltV, tiltH } = layout;
  if (!rotate && !tiltV && !tiltH) { draw(); return; }
  const cx = layout.width / 2;
  const cy = layout.height / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((rotate * Math.PI) / 180);
  const sx = Math.cos((tiltH * Math.PI) / 180);
  const sy = Math.cos((tiltV * Math.PI) / 180);
  ctx.transform(sx, Math.sin((tiltH * Math.PI) / 180) * 0.35, Math.sin((tiltV * Math.PI) / 180) * 0.35, sy, 0, 0);
  ctx.translate(-cx, -cy);
  draw();
  ctx.restore();
}

function withAlpha(hex: string, alpha: number): string {
  return rgba(parseColor(hex, '#000000'), alpha);
}

export function fontWeightNumber(weight: WeightKind): number {
  switch (weight) {
    case 'regular': return 400;
    case 'semibold': return 600;
    case 'heavy': return 900;
    default: return 700;
  }
}

export function fontFamilyOf(font: FontKey): string {
  switch (font) {
    case 'serif': return 'Georgia, "Times New Roman", "Noto Serif", serif';
    case 'mono': return 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    case 'rounded': return '"Nunito", "Segoe UI Rounded", ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
    case 'condensed': return '"Arial Narrow", "Roboto Condensed", "Helvetica Neue", sans-serif';
    case 'handwritten': return '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';
    default: return 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  }
}

/** Draw a single annotation; coordinates are transformed from screenshot space by (ox, oy, scale). */
export function drawAnnotation(ctx: CanvasRenderingContext2D, a: Annotation, ox: number, oy: number, scale: number) {
  ctx.save();
  if (a.type === 'arrow') {
    const x0 = ox + a.x * scale, y0 = oy + a.y * scale;
    const x1 = ox + a.x2 * scale, y1 = oy + a.y2 * scale;
    const head = Math.max(10 * scale, a.width * 3.2 * scale);
    const ang = Math.atan2(y1 - y0, x1 - x0);
    ctx.strokeStyle = a.color; ctx.fillStyle = a.color;
    ctx.lineWidth = Math.max(1, a.width * scale); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - Math.cos(ang) * head * 0.8, y1 - Math.sin(ang) * head * 0.8); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - Math.cos(ang - 0.42) * head, y1 - Math.sin(ang - 0.42) * head);
    ctx.lineTo(x1 - Math.cos(ang + 0.42) * head, y1 - Math.sin(ang + 0.42) * head);
    ctx.closePath(); ctx.fill();
  } else if (a.type === 'text') {
    const x = ox + a.x * scale, y = oy + a.y * scale;
    const size = a.size * scale;
    ctx.font = `${a.italic ? 'italic ' : ''}${fontWeightNumber(a.weight)} ${size}px ${fontFamilyOf(a.font)}`;
    ctx.textBaseline = 'top';
    ctx.textAlign = a.align === 'left' ? 'left' : a.align === 'right' ? 'right' : 'center';
    const lines = a.text.split('\n');
    const lineH = size * 1.22;
    const blockW = a.width * scale;
    const blockH = lines.length * lineH;
    const bx = a.align === 'left' ? x : a.align === 'right' ? x - blockW : x - blockW / 2;
    if (a.bg) {
      ctx.fillStyle = 'rgba(255,255,255,0.94)';
      roundRect(ctx, bx - size * 0.35, y - size * 0.18, blockW + size * 0.7, blockH + size * 0.36, size * 0.3);
      ctx.fill();
    }
    if (a.shadow) {
      ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = size * 0.35; ctx.shadowOffsetY = size * 0.12;
    }
    if (a.outline) {
      ctx.lineJoin = 'round'; ctx.strokeStyle = a.color; ctx.lineWidth = Math.max(1, size * 0.12);
      lines.forEach((ln, i) => ctx.strokeText(ln, x, y + i * lineH));
    }
    ctx.fillStyle = a.color;
    lines.forEach((ln, i) => ctx.fillText(ln, x, y + i * lineH));
  } else {
    const px = ox + a.x * scale, py = oy + a.y * scale;
    const pw = a.w * scale, ph = a.h * scale;
    const x = Math.min(px, px + pw), y = Math.min(py, py + ph);
    const ww = Math.abs(pw), hh = Math.abs(ph);
    if (a.type === 'box') {
      roundRect(ctx, x, y, ww, hh, a.radius * scale);
      if (a.fill) { ctx.fillStyle = withAlpha(a.color, 0.16); ctx.fill(); }
      if (a.stroke) { ctx.strokeStyle = a.color; ctx.lineWidth = Math.max(1, a.width * scale); ctx.stroke(); }
    } else if (a.type === 'highlight') {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.45;
      roundRect(ctx, x, y, ww, hh, Math.max(2, 8 * scale));
      ctx.fillStyle = a.color; ctx.fill();
      ctx.restore();
    } else if (a.type === 'redact') {
      ctx.fillStyle = a.color; ctx.fillRect(x, y, ww, hh);
    } else if (a.type === 'pixelate') {
      ctx.imageSmoothingEnabled = false;
      const block = Math.max(4, a.block * scale);
      const sx = Math.max(0, Math.round(x)), sy = Math.max(0, Math.round(y));
      const sw = Math.max(1, Math.round(ww)), sh = Math.max(1, Math.round(hh));
      const cols = Math.max(1, Math.ceil(sw / block));
      const rows = Math.max(1, Math.ceil(sh / block));
      const tmp = document.createElement('canvas');
      tmp.width = cols; tmp.height = rows;
      const tctx = tmp.getContext('2d');
      if (tctx) {
        tctx.imageSmoothingEnabled = true;
        tctx.drawImage(ctx.canvas, sx, sy, sw, sh, 0, 0, cols, rows);
        ctx.drawImage(tmp, 0, 0, cols, rows, sx, sy, sw, sh);
      }
      ctx.imageSmoothingEnabled = true;
    }
  }
  ctx.restore();
}

/** Render the whole studio composition onto ctx (canvas sized to layout.width × layout.height). */
export function drawStudio(
  ctx: CanvasRenderingContext2D,
  src: CanvasImageSource,
  opts: RenderOpts,
  imgW: number,
  imgH: number,
  draft: Annotation | null = null,
): StageLayout {
  const layout = computeLayout(imgW, imgH, opts);
  const { frameBox, img: rect } = layout;
  drawBackground(ctx, src, layout, opts);
  withTransform(ctx, layout, () => {
    drawShadow(ctx, frameBox.x, frameBox.y, frameBox.w, frameBox.h, layout.radius + 4, layout.shadow);
    drawFrameAndScreenshot(ctx, src, layout, opts);
    for (const a of opts.annotations) drawAnnotation(ctx, a, rect.x, rect.y, 1);
    if (draft) drawAnnotation(ctx, draft, rect.x, rect.y, 1);
  });
  return layout;
}

export interface ExportResult {
  blob: Blob;
  width: number;
  height: number;
  type: string;
}

/** Render at full resolution and encode. */
export async function exportStudio(
  src: CanvasImageSource,
  imgW: number,
  imgH: number,
  opts: RenderOpts,
  mime = 'image/png',
  quality = 0.92,
): Promise<ExportResult> {
  const layout = computeLayout(imgW, imgH, opts);
  const canvas = document.createElement('canvas');
  canvas.width = layout.width;
  canvas.height = layout.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');
  drawStudio(ctx, src, opts, imgW, imgH);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), mime, quality);
  });
  return { blob, width: layout.width, height: layout.height, type: mime };
}
