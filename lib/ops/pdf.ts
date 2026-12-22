import { PDFDocument, PDFName, PDFArray, PDFDict, StandardFonts, degrees, rgb } from 'pdf-lib';
import type { OutFile } from '@/lib/runner/types';

const load = async (file: File) => PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
const save = async (doc: PDFDocument, name: string): Promise<OutFile> => ({
  name,
  blob: new Blob([(await doc.save()) as unknown as BlobPart], { type: 'application/pdf' }),
});

export function parseRanges(expr: string, total: number): number[] {
  if (!expr.trim()) return Array.from({ length: total }, (_, i) => i);
  const pages = new Set<number>();
  for (const chunk of expr.split(',')) {
    const part = chunk.trim();
    if (!part) continue;
    if (part.includes('-')) {
      const [a, b] = part.split('-').map((v) => parseInt(v, 10));
      const start = Number.isFinite(a) ? a : 1;
      const end = Number.isFinite(b) ? b : total;
      for (let i = start; i <= Math.min(end, total); i++) pages.add(i - 1);
    } else {
      const n = parseInt(part, 10);
      if (Number.isFinite(n) && n >= 1 && n <= total) pages.add(n - 1);
    }
  }
  return [...pages].sort((x, y) => x - y);
}

export async function pdfOp(op: string, files: File[], opts: Record<string, string | number | boolean>, text = ''): Promise<OutFile[]> {
  const str = (k: string, d = '') => (typeof opts[k] === 'string' ? (opts[k] as string) : d);
  const int = (k: string, d = 0) => (Number.isFinite(Number(opts[k])) ? Number(opts[k]) : d);

  switch (op) {
    case 'merge': {
      const out = await PDFDocument.create();
      for (const file of files) {
        const doc = await load(file);
        const pages = await out.copyPages(doc, doc.getPageIndices());
        pages.forEach((p) => out.addPage(p));
      }
      return [await save(out, 'merged.pdf')];
    }
    case 'split': {
      const doc = await load(files[0]);
      const groups = str('ranges', '').trim();
      if (!groups) {
        const out: OutFile[] = [];
        for (let i = 0; i < doc.getPageCount(); i++) {
          const single = await PDFDocument.create();
          const [page] = await single.copyPages(doc, [i]);
          single.addPage(page);
          out.push(await save(single, 'page-' + (i + 1) + '.pdf'));
        }
        return out;
      }
      const out: OutFile[] = [];
      groups.split(';').forEach((expr, index) => {
        const picks = parseRanges(expr, doc.getPageCount());
        if (!picks.length) return;
        out.push({ name: 'part-' + (index + 1) + '.pdf', blob: new Blob([]) });
        void picks;
      });
      const results: OutFile[] = [];
      for (let i = 0; i < groups.split(';').length; i++) {
        const picks = parseRanges(groups.split(';')[i], doc.getPageCount());
        if (!picks.length) continue;
        const single = await PDFDocument.create();
        const pages = await single.copyPages(doc, picks);
        pages.forEach((p) => single.addPage(p));
        results.push(await save(single, 'part-' + (i + 1) + '.pdf'));
      }
      return results.length ? results : out;
    }
    case 'rotate': {
      const doc = await load(files[0]);
      const deg = int('angle', 90);
      const picks = parseRanges(str('pages', ''), doc.getPageCount());
      for (const index of picks) {
        const page = doc.getPage(index);
        page.setRotation(degrees((page.getRotation().angle + deg) % 360));
      }
      return [await save(doc, 'rotated.pdf')];
    }
    case 'delete': {
      const doc = await load(files[0]);
      const picks = parseRanges(str('pages', '1'), doc.getPageCount()).sort((a, b) => b - a);
      for (const index of picks) doc.removePage(index);
      return [await save(doc, 'trimmed.pdf')];
    }
    case 'extract': {
      const doc = await load(files[0]);
      const picks = parseRanges(str('pages', '1'), doc.getPageCount());
      const out = await PDFDocument.create();
      const pages = await out.copyPages(doc, picks);
      pages.forEach((p) => out.addPage(p));
      return [await save(out, 'extracted.pdf')];
    }
    case 'oddEven': {
      const doc = await load(files[0]);
      const mode = str('mode', 'odd');
      const picks = doc.getPageIndices().filter((i) => (mode === 'even' ? i % 2 === 1 : i % 2 === 0));
      if (!picks.length) throw new Error(mode === 'even' ? 'This PDF has no even pages' : 'This PDF has no odd pages');
      const out = await PDFDocument.create();
      const pages = await out.copyPages(doc, picks);
      pages.forEach((p) => out.addPage(p));
      return [await save(out, mode === 'even' ? 'even-pages.pdf' : 'odd-pages.pdf')];
    }
    case 'reverse': {
      const doc = await load(files[0]);
      const out = await PDFDocument.create();
      const picks = Array.from({ length: doc.getPageCount() }, (_, i) => doc.getPageCount() - 1 - i);
      const pages = await out.copyPages(doc, picks);
      pages.forEach((p) => out.addPage(p));
      return [await save(out, 'reversed.pdf')];
    }
    case 'nup': {
      const doc = await load(files[0]);
      const perPage = Math.max(2, int('perPage', 2));
      const out = await PDFDocument.create();
      const size = doc.getPage(0).getSize();
      const cols = perPage <= 2 ? perPage : 2;
      const rows = Math.ceil(perPage / cols);
      const cellW = size.width / cols;
      const cellH = size.height / rows;
      const embedded = await out.embedPages(doc.getPages());
      for (let i = 0; i < embedded.length; i += perPage) {
        const sheet = out.addPage([size.width, size.height]);
        for (let j = 0; j < perPage && i + j < embedded.length; j++) {
          const x = (j % cols) * cellW;
          const y = size.height - (Math.floor(j / cols) + 1) * cellH;
          sheet.drawPage(embedded[i + j], { x, y, width: cellW, height: cellH });
        }
      }
      return [await save(out, 'n-up.pdf')];
    }
    case 'pageNumbers': {
      const doc = await load(files[0]);
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const start = int('start', 1);
      doc.getPages().forEach((page, index) => {
        const { width } = page.getSize();
        const label = String(start + index);
        page.drawText(label, { x: width / 2 - font.widthOfTextAtSize(label, 10) / 2, y: 18, size: 10, font, color: rgb(0.25, 0.25, 0.25) });
      });
      return [await save(doc, 'numbered.pdf')];
    }
    case 'watermark': {
      const doc = await load(files[0]);
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const label = str('text', 'CONFIDENTIAL');
      const opacity = int('opacity', 18) / 100;
      doc.getPages().forEach((page) => {
        const { width, height } = page.getSize();
        const size = Math.min(width, height) * 0.12;
        page.drawText(label, { x: width * 0.12, y: height * 0.42, size, font, color: rgb(0.2, 0.33, 0.96), opacity, rotate: degrees(35) });
      });
      return [await save(doc, 'watermarked.pdf')];
    }
    case 'meta': {
      const doc = await load(files[0]);
      if (str('title')) doc.setTitle(str('title'));
      if (str('author')) doc.setAuthor(str('author'));
      if (str('subject')) doc.setSubject(str('subject'));
      doc.setProducer('jellykit-os');
      return [await save(doc, 'metadata.pdf')];
    }
    case 'imagesToPdf': {
      const doc = await PDFDocument.create();
      for (const file of files) {
        const bytes = await file.arrayBuffer();
        const image = file.type === 'image/png' ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
        const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
        const page = doc.addPage([image.width * scale, image.height * scale]);
        page.drawImage(image, { x: 0, y: 0, width: image.width * scale, height: image.height * scale });
      }
      return [await save(doc, 'images.pdf')];
    }
    case 'textToPdf': {
      const doc = await PDFDocument.create();
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const fontSize = 11;
      const lineHeight = fontSize * 1.45;
      const width = 595;
      const height = 842;
      const margin = 48;
      const maxWidth = width - margin * 2;
      const lines: string[] = [];
      for (const raw of text.split('\n')) {
        let current = '';
        for (const word of raw.split(' ')) {
          const test = current ? current + ' ' + word : word;
          if (font.widthOfTextAtSize(test, fontSize) > maxWidth && current) { lines.push(current); current = word; }
          else current = test;
        }
        lines.push(current);
      }
      let page = doc.addPage([width, height]);
      let y = height - margin;
      for (const line of lines) {
        if (y < margin) { page = doc.addPage([width, height]); y = height - margin; }
        page.drawText(line, { x: margin, y, size: fontSize, font, color: rgb(0.1, 0.1, 0.1) });
        y -= lineHeight;
      }
      return [await save(doc, 'text.pdf')];
    }
    case 'crop': {
      const doc = await load(files[0]);
      const m = int('margin', 24);
      doc.getPages().forEach((page) => {
        const { width, height } = page.getSize();
        page.setCropBox(m, m, width - m * 2, height - m * 2);
      });
      return [await save(doc, 'cropped.pdf')];
    }
    case 'resize': {
      const doc = await load(files[0]);
      const w = int('width', 595);
      const h = int('height', 842);
      doc.getPages().forEach((page) => {
        const scale = Math.min(w / page.getWidth(), h / page.getHeight());
        page.setSize(page.getWidth() * scale, page.getHeight() * scale);
      });
      return [await save(doc, 'resized.pdf')];
    }
    case 'pdfToImages':
    case 'pdfToText': {
      const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
      pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs';
      const doc = await pdfjs.getDocument({ data: new Uint8Array(await files[0].arrayBuffer()) }).promise;
      if (op === 'pdfToText') {
        let out = '';
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i);
          const content = await page.getTextContent();
          out += '--- page ' + i + ' ---\n' + content.items.map((it) => ('str' in it ? it.str : '')).join(' ') + '\n';
        }
        return [{ name: 'text.txt', blob: new Blob([out], { type: 'text/plain' }) }];
      }
      const format = str('format', 'png');
      const scale = Math.min(3, Math.max(0.5, int('scale', 15) / 10));
      const results: OutFile[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvas, canvasContext: canvas.getContext('2d')!, viewport }).promise;
        const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/' + format, 0.92));
        results.push({ name: 'page-' + i + '.' + format, blob });
      }
      return results;
    }
    default:
      return [];
  }
}

export async function pdfInfo(file: File): Promise<string> {
  const doc = await load(file);
  const pages = doc.getPages();
  const sizes = pages.slice(0, 3).map((p) => Math.round(p.getWidth()) + '×' + Math.round(p.getHeight()));
  return ['file: ' + file.name, 'size: ' + file.size + ' bytes', 'pages: ' + doc.getPageCount(), 'first page sizes: ' + sizes.join(', '), 'title: ' + (doc.getTitle() ?? '—'), 'author: ' + (doc.getAuthor() ?? '—'), 'producer: ' + (doc.getProducer() ?? '—')].join('\n');
}


/** Inspect image colour spaces and annotation types without changing the file. */
export async function pdfColorInfo(file: File): Promise<string> {
  const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
  const spaces: Record<string, number> = {};
  const annotations: Record<string, number> = {};
  let images = 0;
  const bump = (map: Record<string, number>, key: string) => { map[key] = (map[key] ?? 0) + 1; };
  const spaceLabel = (cs: unknown): string => {
    if (cs instanceof PDFName) return cs.toString().replace(/^\//, '');
    if (cs instanceof PDFArray) {
      const first = cs.lookup(0);
      let name = first instanceof PDFName ? first.toString().replace(/^\//, '') : 'Unknown';
      if (name === 'ICCBased') {
        try {
          const stream = cs.lookup(1) as unknown as { dict?: PDFDict };
          const n = stream?.dict?.get(PDFName.of('N'));
          const channels = n ? String(n) : '';
          name = 'ICCBased' + (channels === '1' ? ' (Gray)' : channels === '3' ? ' (RGB)' : channels === '4' ? ' (CMYK)' : '');
        } catch { /* keep generic label */ }
      }
      return name;
    }
    return 'Unknown';
  };
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    const dict = (obj as unknown as { get?: unknown }).get ? (obj as unknown as PDFDict) : (obj as unknown as { dict?: PDFDict }).dict;
    if (!dict || typeof dict.get !== 'function') continue;
    const subtype = dict.get(PDFName.of('Subtype'));
    if (subtype && subtype.toString() === '/Image') {
      images += 1;
      bump(spaces, spaceLabel(dict.get(PDFName.of('ColorSpace'))));
    }
  }
  for (const page of doc.getPages()) {
    const annots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
    if (!annots) continue;
    for (let i = 0; i < annots.size(); i++) {
      const annot = annots.lookupMaybe(i, PDFDict);
      if (!annot) continue;
      const subtype = annot.get(PDFName.of('Subtype'));
      bump(annotations, subtype ? subtype.toString().replace(/^\//, '') : 'Unknown');
    }
  }
  const lines: string[] = [
    'Pages: ' + doc.getPageCount(),
    'Images: ' + images,
    'Image colour spaces:',
  ];
  const spaceEntries = Object.entries(spaces).sort((a, b) => b[1] - a[1]);
  if (spaceEntries.length) spaceEntries.forEach(([name, count]) => lines.push('  ' + name + ': ' + count));
  else lines.push('  none');
  const annotTotal = Object.values(annotations).reduce((sum, n) => sum + n, 0);
  lines.push('Annotations: ' + annotTotal);
  const annotEntries = Object.entries(annotations).sort((a, b) => b[1] - a[1]);
  if (annotEntries.length) annotEntries.forEach(([name, count]) => lines.push('  ' + name + ': ' + count));
  else lines.push('  none');
  return lines.join('\n');
}

/** Count words, characters and reading time in a text PDF using PDF.js. */
export async function pdfWordCount(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs';
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const countWords = (text: string) => {
    const latin = (text.match(/[A-Za-z0-9]+(?:['\u2019-][A-Za-z0-9]+)*/g) ?? []).length;
    const cjk = (text.match(/[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) ?? []).length;
    return latin + cjk;
  };
  const pages: { page: number; words: number; chars: number }[] = [];
  let all = '';
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const text = content.items.map((item) => ('str' in item ? item.str : '')).join(' ');
    all += text + '\n';
    pages.push({ page: i, words: countWords(text), chars: [...text.replace(/\s+/g, '')].length });
  }
  const words = countWords(all);
  const chars = [...all.replace(/\s+/g, '')].length;
  const lines = [
    'Pages: ' + doc.numPages,
    'Words: ' + words,
    'Characters: ' + chars,
    'Characters without spaces: ' + chars,
    'Reading time: ' + Math.max(1, Math.round(words / 220)) + ' min',
    'Pages detail:',
    ...pages.map((p) => '  ' + p.page + ': ' + p.words + ' words, ' + p.chars + ' chars'),
  ];
  return lines.join('\n');
}
