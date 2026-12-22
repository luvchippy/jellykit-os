import { notFound } from 'next/navigation';
import { ShellClient } from '@/components/ShellClient';
import { ToolShell } from '@/components/ToolShell';
import { ToolRuntime } from '@/tools';
import { DICT } from '@/lib/i18n';
import { TOOLS, TOOL_MAP } from '@/lib/registry';
import { toolTitle } from '@/lib/tool-i18n';

export const dynamicParams = false;

export function generateStaticParams() {
  return TOOLS.map((tool) => ({ slug: tool.id }));
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = TOOL_MAP.get(slug);
  if (!tool) notFound();
  const locale = 'zh';
  const t = (DICT[locale] ?? DICT.zh);
  const related = TOOLS.filter((x) => x.category === tool!.category && x.id !== tool!.id).slice(0, 4);

  return (
    <ShellClient locale={locale} crumb={toolTitle(tool!, locale)} home="/">
      <ToolShell tool={tool!} locale={locale} related={related}>
        <ToolRuntime id={tool!.id} locale={locale} />
      </ToolShell>
    </ShellClient>
  );
}
