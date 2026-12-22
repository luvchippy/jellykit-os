'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import type { Spec } from '@/lib/runner/types';
import { TOOL_MAP } from '@/lib/registry';
import type { CategoryId } from '@/lib/registry';
import { DICT, type Locale } from '@/lib/i18n';
import { Runner } from '@/components/Runner';

/** Hand-built showcase tools. */
const MAP: Record<string, React.ComponentType<{ locale: Locale }>> = {
  'image-compress': dynamic(() => import('./ImageCompress').then((m) => m.ImageCompress)),
  'photo-editor': dynamic(() => import('./PhotoEditor').then((m) => m.PhotoEditor)),
  'image-watermark': dynamic(() => import('./ImageWatermark').then((m) => m.ImageWatermark)),
  'pdf-merge': dynamic(() => import('./PdfMerge').then((m) => m.PdfMerge)),
  'json-formatter': dynamic(() => import('./JsonFormatter').then((m) => m.JsonFormatter)),
  base64: dynamic(() => import('./Base64Tool').then((m) => m.Base64Tool)),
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

/**
 * Engine specs are split per category, so opening a PDF tool never downloads
 * the image or audio engines. This is the same per-tool chunking the reference
 * site relies on.
 */
const SPEC_LOADERS: Record<CategoryId, () => Promise<Record<string, Spec>>> = {
  images: () => import('@/lib/specs/image').then((m) => m.IMAGE_SPECS),
  pdf: () => import('@/lib/specs/pdf').then((m) => m.PDF_SPECS),
  data: () => import('@/lib/specs/data').then((m) => m.DATA_SPECS),
  developer: () => import('@/lib/specs/developer').then((m) => m.DEVELOPER_SPECS),
  text: () => import('@/lib/specs/text').then((m) => m.TEXT_SPECS),
  design: () => import('@/lib/specs/design').then((m) => m.DESIGN_SPECS),
  business: () => import('@/lib/specs/business').then((m) => m.BUSINESS_SPECS),
  social: () => import('@/lib/specs/social').then((m) => m.SOCIAL_SPECS),
  security: () => import('@/lib/specs/security').then((m) => m.SECURITY_SPECS),
  files: () => import('@/lib/specs/files').then((m) => m.FILE_SPECS),
  utilities: () => import('@/lib/specs/utilities').then((m) => m.UTILITY_SPECS),
  media: () => import('@/lib/specs/media').then((m) => m.MEDIA_SPECS),
};

export function ToolRuntime({ id, locale }: { id: string; locale: Locale }) {
  const [spec, setSpec] = useState<Spec | null>(null);
  const [missing, setMissing] = useState(false);
  const t = DICT[locale] ?? DICT.en;
  const Hand = MAP[id];

  useEffect(() => {
    if (Hand) return;
    const tool = TOOL_MAP.get(id);
    if (!tool) { setMissing(true); return; }
    let alive = true;
    setSpec(null);
    setMissing(false);
    SPEC_LOADERS[tool.category]()
      .then((group) => {
        if (!alive) return;
        if (group[id]) setSpec(group[id]);
        else setMissing(true);
      })
      .catch(() => { if (alive) setMissing(true); });
    return () => { alive = false; };
  }, [id, Hand]);

  if (Hand) return <Hand locale={locale} />;
  if (missing) {
    return (
      <div className="stub">
        <h2>{t.tool.stubTitle}</h2>
        <p>
          {t.tool.stubBody}
          <code>tools/{id}.tsx</code>
          {t.tool.stubBodyEnd}
        </p>
      </div>
    );
  }
  if (!spec) {
    return <div className="notice">{t.common.working}</div>;
  }
  return <Runner spec={spec} locale={locale} id={id} />;
}
