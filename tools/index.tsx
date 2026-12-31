'use client';

import dynamic from 'next/dynamic';
import type { Locale } from '@/lib/i18n';
import { DICT } from '@/lib/i18n';
import { TOOL_MAP } from '@/lib/registry';
import { PAGES } from './pages/manifest';
import { ToolboxTool } from '@/components/ToolboxTool';
import { TOOL_MAP as TOOLBOX_MAP } from '@/toolbox/registry';

/** Hand-built showcase tools kept from the first passes. */
const MAP: Record<string, React.ComponentType<{ locale: Locale }>> = {
  'image-compress': dynamic(() => import('./ImageCompress').then((m) => m.ImageCompress)),
  'photo-editor': dynamic(() => import('./PhotoEditor').then((m) => m.PhotoEditor)),
  'image-watermark': dynamic(() => import('./ImageWatermark').then((m) => m.ImageWatermark)),
  'pdf-merge': dynamic(() => import('./PdfMerge').then((m) => m.PdfMerge)),
  'json-formatter': dynamic(() => import('./JsonFormatter').then((m) => m.JsonFormatter)),
  'base64': dynamic(() => import('./Base64Tool').then((m) => m.Base64Tool)),
  'hash-generator': dynamic(() => import('./HashGenerator').then((m) => m.HashGenerator)),
  'qr-generator': dynamic(() => import('./QrGenerator').then((m) => m.QrGenerator)),
  'character-counter': dynamic(() => import('./CharacterCounter').then((m) => m.CharacterCounter)),
  'csv-to-json': dynamic(() => import('./CsvToJson').then((m) => m.CsvToJson)),
  'timestamp-converter': dynamic(() => import('./TimestampConverter').then((m) => m.TimestampConverter)),
  'hot-platform-parser': dynamic(() => import('./HotPlatformParser').then((m) => m.HotPlatformParser)),
  'jwt-studio': dynamic(() => import('./JwtStudio').then((m) => m.JwtStudio)),
  'word-counter': dynamic(() => import('./WordCounter').then((m) => m.WordCounter)),
  'markdown-editor': dynamic(() => import('./MarkdownEditor').then((m) => m.MarkdownEditor)),
};

/** Every tool renders its own page component; the generic Runner is no longer used. */
export function ToolRuntime({ id, locale }: { id: string; locale: Locale }) {
  const t = DICT[locale] ?? DICT.zh;
  const Page = MAP[id] ?? PAGES[id];
  // Tools ported from the upstream ToolBox source win over the old simplified pages,
  // except for our own tools and the hand-ported ones.
  const KEEP_OWN = new Set(['hot-platform-parser', 'jwt-studio', 'photo-editor', 'screenshot-studio', 'markdown-editor', 'zip-create', 'zip-tool']);
  if (!KEEP_OWN.has(id) && TOOLBOX_MAP.has(id)) {
    return <ToolboxTool id={id} locale={locale} />;
  }
  if (!Page) {
    return (
      <div className="stub">
        <h2>{t.tool.stubTitle}</h2>
        <p>{t.tool.stubBody}<code>tools/pages/{id}.tsx</code>{t.tool.stubBodyEnd}</p>
      </div>
    );
  }
  return <Page locale={locale} />;
}
