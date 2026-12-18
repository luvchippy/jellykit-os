import { ToolShell } from '@/components/ToolShell';
import { ToolRuntime } from '@/tools';
import { TOOLS, TOOL_MAP } from '@/lib/registry';

export function ToolPageView({ id, locale }: { id: string; locale: string }) {
  const tool = TOOL_MAP.get(id);
  if (!tool) return null;
  const related = TOOLS.filter((x) => x.category === tool.category && x.id !== tool.id).slice(0, 4);
  return (
    <ToolShell tool={tool} locale={locale} related={related}>
      <ToolRuntime id={tool.id} locale={locale} />
    </ToolShell>
  );
}
