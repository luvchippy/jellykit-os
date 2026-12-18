export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  let h = hex.replace('#', '').trim();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const int = parseInt(h, 16);
  return { r: (int >> 16) & 255, g: (int >> 8) & 255, b: int & 255 };
}

export const rgbToHex = (r: number, g: number, b: number): string =>
  '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  const seg = Math.floor(h / 60) % 6;
  const table: [number, number, number][] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]];
  const [r, g, b] = table[seg] ?? [0, 0, 0];
  return { r: Math.round((r + m) * 255), g: Math.round((g + m) * 255), b: Math.round((b + m) * 255) };
}

export function luminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export const contrast = (a: string, b: string): number => {
  const l1 = luminance(a);
  const l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};

export function colorInfo(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  const hsl = rgbToHsl(r, g, b);
  return ['HEX: ' + rgbToHex(r, g, b), 'RGB: rgb(' + r + ', ' + g + ', ' + b + ')', 'HSL: hsl(' + hsl.h + ', ' + hsl.s + '%, ' + hsl.l + '%)', 'Luminance: ' + luminance(hex).toFixed(4), 'On black: ' + contrast(hex, '#000000').toFixed(2) + ':1', 'On white: ' + contrast(hex, '#ffffff').toFixed(2) + ':1'].join('\n');
}

export function palette(base: string, count = 5): string[] {
  const { r, g, b } = hexToRgb(base);
  const hsl = rgbToHsl(r, g, b);
  return Array.from({ length: count }, (_, i) => {
    const light = 18 + ((i + 0.5) / count) * 68;
    const rgb = hslToRgb((hsl.h + i * 12) % 360, Math.max(18, hsl.s - 6), light);
    return rgbToHex(rgb.r, rgb.g, rgb.b);
  });
}

export const randomColor = (): string => rgbToHex(Math.random() * 255, Math.random() * 255, Math.random() * 255);

export function gradient(from: string, to: string, angle = 135, steps = 6): { css: string; stops: string[] } {
  const a = hexToRgb(from);
  const b = hexToRgb(to);
  const stops = Array.from({ length: steps }, (_, i) => {
    const t = i / (steps - 1);
    return rgbToHex(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t);
  });
  return { css: 'linear-gradient(' + angle + 'deg, ' + stops.join(', ') + ')', stops };
}
