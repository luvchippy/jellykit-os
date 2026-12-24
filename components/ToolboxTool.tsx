'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ComponentType } from 'react';
import type { Locale } from '@/lib/i18n';
import { TOOL_MAP } from '@/toolbox/registry';
import type { ToolComponentProps } from '@/toolbox/types/tool';
import {
  compileToolboxDictionary,
  loadToolboxDictionary,
  observeToolbox,
  type CompiledToolboxDictionary,
} from '@/lib/toolbox-i18n';

const COPY: Record<string, { loading: string; missing: string }> = {
  zh: { loading: '正在打开工具…', missing: '这个工具尚未接入。' },
  en: { loading: 'Opening tool…', missing: 'This tool is not available yet.' },
  ja: { loading: 'ツールを開いています…', missing: 'このツールはまだ利用できません。' },
  ko: { loading: '도구를 여는 중…', missing: '이 도구는 아직 제공되지 않습니다.' },
  ru: { loading: 'Открываем инструмент…', missing: 'Этот инструмент пока недоступен.' },
};

/**
 * Renders one of the tools ported from the upstream ToolBox source tree and
 * translates its rendered UI to the visitor's chosen language.
 * The tool definitions live in the toolbox/tools batch modules and expose a
 * lazy UI module through `load()`.
 */
export function ToolboxTool({ id, locale }: { id: string; locale: Locale }) {
  const definition = TOOL_MAP.get(id);
  const [Component, setComponent] = useState<ComponentType<ToolComponentProps> | null>(null);
  const [dictionary, setDictionary] = useState<CompiledToolboxDictionary | null>(null);
  const [error, setError] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const copy = COPY[locale] ?? COPY.en;

  useEffect(() => {
    let alive = true;
    setComponent(null);
    setDictionary(null);
    setError('');
    if (!definition) return () => { alive = false; };
    const dictionaryPromise = locale === 'en'
      ? Promise.resolve(null)
      : loadToolboxDictionary(locale).then((dict) => (dict ? compileToolboxDictionary(dict) : null));
    Promise.all([definition.load(), dictionaryPromise])
      .then(([mod, compiled]) => {
        if (!alive) return;
        setDictionary(compiled);
        setComponent(() => mod.default);
      })
      .catch((err) => {
        if (alive) setError(err instanceof Error ? err.message : String(err));
      });
    return () => { alive = false; };
  }, [definition, locale]);

  useLayoutEffect(() => {
    if (!Component || !dictionary || !rootRef.current) return;
    return observeToolbox(rootRef.current, dictionary);
  }, [Component, dictionary]);

  if (!definition) {
    return <div className="tb-tool-root tb-tool-missing">{copy.missing}</div>;
  }
  if (error) {
    return <div className="tb-tool-root tb-tool-missing" role="alert">{error}</div>;
  }
  if (!Component) {
    return <div className="tb-tool-root tb-tool-loading" role="status">{copy.loading}</div>;
  }
  return (
    <div className="tb-tool-root" data-tb-tool={id} ref={rootRef}>
      <Component key={locale} tool={definition} />
    </div>
  );
}
