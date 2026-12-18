export function boxShadow(x: number, y: number, blur: number, spread: number, color: string, inset: boolean, opacity: number): string {
  const alpha = (opacity / 100).toFixed(2);
  return (inset ? 'inset ' : '') + x + 'px ' + y + 'px ' + blur + 'px ' + spread + 'px ' + color + alpha + ';';
}

export const borderRadius = (tl: number, tr: number, br: number, bl: number): string => 'border-radius: ' + [tl, tr, br, bl].map((v) => v + 'px').join(' ') + ';';

export function gradientCss(colors: string[], angle: number, type: 'linear' | 'radial'): string {
  return type === 'linear'
    ? 'background: linear-gradient(' + angle + 'deg, ' + colors.join(', ') + ');'
    : 'background: radial-gradient(circle at 50% 50%, ' + colors.join(', ') + ');';
}

export const pxToRem = (px: number, root = 16): string => (px / root).toFixed(4).replace(/0+$/, '').replace(/\.$/, '') + 'rem';
export const remToPx = (rem: number, root = 16): string => rem * root + 'px';

export function typeScale(base: number, ratio: number, steps = 6): string {
  return Array.from({ length: steps * 2 + 1 }, (_, i) => {
    const level = i - steps;
    const size = base * Math.pow(ratio, level);
    return (level >= 0 ? '+' : '') + level + ': ' + size.toFixed(2) + 'px / ' + (size * 1.5).toFixed(2) + 'px';
  }).reverse().join('\n');
}

export const clamp = (min: number, preferred: number, max: number): string => 'clamp(' + min + 'px, ' + preferred + 'vw, ' + max + 'px)';

export function spacingScale(base: number, steps = 8): string {
  return Array.from({ length: steps }, (_, i) => '--space-' + (i + 1) + ': ' + (base * (i + 1)) + 'px;').join('\n');
}

export function gridCalc(cols: number, gap: number, width: number): string {
  const col = (width - gap * (cols - 1)) / cols;
  return 'grid-template-columns: repeat(' + cols + ', 1fr);\ngap: ' + gap + 'px;\ncolumn width: ' + col.toFixed(2) + 'px;';
}

export function aspectRatio(w: number, h: number, targetW: number): string {
  const ratio = w / h;
  return 'ratio: ' + w + ':' + h + '\ndecimal: ' + ratio.toFixed(4) + '\n' + targetW + ' × ' + Math.round(targetW / ratio) + 'px';
}

export function fluidType(minSize: number, maxSize: number, minVw = 320, maxVw = 1280): string {
  const slope = (maxSize - minSize) / (maxVw - minVw);
  const y = -minVw * slope + minSize;
  return 'font-size: clamp(' + minSize + 'px, ' + (slope * 100).toFixed(3) + 'vw + ' + y.toFixed(2) + 'px, ' + maxSize + 'px);';
}

export function cssBlob(seed = 1): string {
  const points = Array.from({ length: 8 }, (_, i) => {
    const r = 40 + ((Math.sin(seed * (i + 1)) + 1) / 2) * 20;
    const angle = (i / 8) * 360;
    const x = 50 + r * Math.cos((angle * Math.PI) / 180);
    const y = 50 + r * Math.sin((angle * Math.PI) / 180);
    return x.toFixed(1) + '% ' + y.toFixed(1) + '%';
  });
  return 'border-radius: ' + points.join(', ') + ';';
}

export function noiseSvg(frequency = 0.8, opacity = 0.35): string {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="' + frequency + '" numOctaves="4" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="200" height="200" filter="url(#n)" opacity="' + opacity + '"/></svg>';
}
