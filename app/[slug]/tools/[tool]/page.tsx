import { notFound } from 'next/navigation';
import { ShellClient } from '@/components/ShellClient';
import { ToolPageView } from '@/components/ToolPageView';
import { DICT, LOCALE_CODES, isLocale } from '@/lib/i18n';
import { TOOLS, TOOL_MAP } from '@/lib/registry';

export const dynamicParams = false;

/** Every maintained locale gets its own tool pages, so switching language keeps the page. */
const localeParams = ['zh', 'ja', 'ko', 'ru'];

export function generateStaticParams() {
  return localeParams.flatMap((code) => TOOLS.map((tool) => ({ slug: code, tool: tool.id })));
}

export default async function Page({ params }: { params: Promise<{ slug: string; tool: string }> }) {
  const { slug, tool } = await params;
  if (!isLocale(slug) || slug === 'en') notFound();
  const entry = TOOL_MAP.get(tool);
  if (!entry) notFound();
  const t = DICT[slug] ?? DICT.en;
  return (
    <ShellClient locale={slug} crumb={entry!.title[slug === 'zh' ? 'zh' : 'en']} home={'/' + slug + '/'}>
      <ToolPageView id={tool} locale={slug} />
    </ShellClient>
  );
}
