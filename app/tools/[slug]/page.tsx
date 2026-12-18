import { notFound } from 'next/navigation';
import { ShellClient } from '@/components/ShellClient';
import { ToolShell } from '@/components/ToolShell';
import { ToolRuntime } from '@/tools';
import { asLocale, DICT, L2 } from '@/lib/i18n';
import { TOOLS, TOOL_MAP } from '@/lib/registry';

export const dynamicParams = false;

export function generateStaticParams() {
  return TOOLS.map((tool) => ({ slug: tool.id }));
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = TOOL_MAP.get(slug);
  if (!tool) notFound();
  const locale = asLocale('en');
  const t = (DICT[locale] ?? DICT.en);
  const related = TOOLS.filter((x) => x.category === tool!.category && x.id !== tool!.id).slice(0, 4);

  return (
    <ShellClient locale={locale} crumb={tool!.title[L2(locale)]} home="/">
      <ToolShell tool={tool!} locale={locale} related={related}>
        <ToolRuntime id={tool!.id} locale={locale} />
      </ToolShell>
    </ShellClient>
  );
}
