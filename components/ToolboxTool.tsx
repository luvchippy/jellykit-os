'use client';

import { useEffect, useState, type ComponentType } from 'react';
import type { Locale } from '@/lib/i18n';
import { TOOL_MAP } from '@/toolbox/registry';
import type { ToolComponentProps } from '@/toolbox/types/tool';

/**
 * Renders one of the tools ported from the upstream ToolBox source tree.
 * The tool definitions live in the toolbox/tools batch modules and expose a
 * lazy UI module through `load()`.
 */
export function ToolboxTool({ id, locale }: { id: string; locale: Locale }) {
  const definition = TOOL_MAP.get(id);
  const [Component, setComponent] = useState<ComponentType<ToolComponentProps> | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setComponent(null);
    setError('');
    if (!definition) return () => { alive = false; };
    definition.load()
      .then((mod) => { if (alive) setComponent(() => mod.default); })
      .catch((err) => { if (alive) setError(err instanceof Error ? err.message : String(err)); });
    return () => { alive = false; };
  }, [definition]);

  if (!definition) {
    return <div className="tb-tool-root tb-tool-missing">{locale === 'zh' ? '这个工具尚未接入。' : 'This tool is not available yet.'}</div>;
  }
  if (error) {
    return <div className="tb-tool-root tb-tool-missing" role="alert">{error}</div>;
  }
  if (!Component) {
    return <div className="tb-tool-root tb-tool-loading" role="status">{locale === 'zh' ? '正在打开工具…' : 'Opening tool…'}</div>;
  }
  return (
    <div className="tb-tool-root" data-tb-tool={id}>
      <Component tool={definition} />
    </div>
  );
}
