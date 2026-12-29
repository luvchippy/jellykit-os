import { TOOL_MAP, type CategoryId, type Tool } from './registry';

/**
 * The "format conversion" sub-group of every category.
 *
 * Explicit ids keep the group accurate even when a tool title or description
 * changes. A tool listed under a category it does not belong to is ignored by
 * formatConversionTools, so a stale id can never leak into the wrong page.
 */
export const FORMAT_CONVERSION_IDS: Partial<Record<CategoryId, string[]>> = {
  images: [
    'image-convert', 'batch-convert',
    'avif-to-jpg', 'avif-to-png', 'bmp-to-png', 'gif-to-png',
    'jpg-to-png', 'jpg-to-webp', 'png-to-jpg', 'png-to-webp',
    'webp-to-jpg', 'webp-to-png',
    'image-to-ico', 'image-to-base64', 'image-to-ascii',
  ],
  pdf: [
    'docx-to-pdf', 'html-to-pdf', 'images-to-pdf', 'markdown-to-pdf', 'pptx-to-pdf', 'text-to-pdf',
    'pdf-to-html', 'pdf-to-images', 'pdf-to-jpg', 'pdf-to-png', 'pdf-to-text', 'pdf-to-webp', 'pdf-images',
  ],
  data: [
    'csv-to-json', 'csv-to-tsv', 'json-to-csv', 'tsv-to-csv', 'csv-delimiter-converter',
  ],
  developer: [
    'ascii-converter', 'base32-encoder', 'base64', 'base64-decode', 'binary-converter',
    'code-point-converter', 'csv-to-sql', 'curl-converter', 'hex-decoder', 'hex-encoder',
    'html-decode', 'html-entities', 'ip-converter', 'json-escape', 'json-to-sql',
    'json-to-typescript', 'json-unescape', 'morse-code', 'octal-converter', 'rot13',
    'timestamp-converter', 'unicode-converter', 'url-decoder', 'url-encoder', 'yaml-json',
  ],
  text: [
    'case-converter', 'uppercase', 'lowercase', 'camel-case', 'kebab-case', 'snake-case',
    'pascal-case', 'constant-case', 'dot-case', 'path-case', 'sentence-case', 'title-case',
    'fancy-to-plain-text', 'html-to-markdown', 'markdown-to-html', 'smart-quotes', 'strip-html-tags',
  ],
  design: [
    'svg-to-png', 'px-to-rem',
  ],
  business: [],
  social: [
    'social-image-resizer',
  ],
  security: [
    'encrypt-text', 'decrypt-text', 'encrypt-file', 'decrypt-file',
  ],
  files: [
    'batch-images', 'zip-create', 'zip-browser', 'zip-tool',
  ],
  utilities: [
    'area-converter', 'bytes-converter', 'length-converter', 'number-base-converter',
    'speed-converter', 'temperature-converter', 'timezone-converter', 'unit-converter',
    'volume-converter', 'weight-converter', 'roman-numerals', 'number-to-words',
    'unix-timestamp', 'iso-8601-formatter', 'relative-time',
  ],
  media: [
    'audio-converter', 'extract-audio', 'gif-frames', 'gif-maker-media',
    'video-converter', 'video-to-gif', 'video-frames', 'stereo-to-mono',
  ],
};

/** Every format-conversion tool that belongs to `cat`, in the declared order. */
export function formatConversionTools(cat: CategoryId): Tool[] {
  const out: Tool[] = [];
  for (const id of FORMAT_CONVERSION_IDS[cat] ?? []) {
    const tool = TOOL_MAP.get(id);
    if (tool && tool.category === cat) out.push(tool);
  }
  return out;
}
