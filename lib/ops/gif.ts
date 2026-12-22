import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import type { OutFile } from '@/lib/runner/types';

/** Encode an ordered image sequence into one animated GIF, entirely in the browser. */
export async function imagesToGif(files: File[], opts: { delay?: number; width?: number; loop?: boolean; colors?: number } = {}): Promise<OutFile[]> {
  if (!files.length) throw new Error('Choose at least one image');
  const delay = Math.max(20, Math.min(5000, Math.round(opts.delay ?? 120)));
  const maxWidth = Math.max(0, Math.round(opts.width ?? 0));
  const colors = Math.max(2, Math.min(256, Math.round(opts.colors ?? 256)));
  const gif = GIFEncoder();
  let width = 0;
  let height = 0;
  for (let i = 0; i < files.length; i++) {
    const bitmap = await createImageBitmap(files[i]);
    const scale = maxWidth > 0 ? Math.min(1, maxWidth / bitmap.width) : 1;
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    if (i === 0) { width = w; height = h; }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, Math.round((width - w) / 2), Math.round((height - h) / 2), w, h);
    bitmap.close();
    const { data } = ctx.getImageData(0, 0, width, height);
    const palette = quantize(data, colors);
    const index = applyPalette(data, palette);
    gif.writeFrame(index, width, height, { palette, delay, repeat: i === 0 ? (opts.loop === false ? -1 : 0) : undefined });
  }
  gif.finish();
  const bytes = gif.bytes();
  return [{ name: 'animation.gif', blob: new Blob([bytes as unknown as BlobPart], { type: 'image/gif' }) }];
}
