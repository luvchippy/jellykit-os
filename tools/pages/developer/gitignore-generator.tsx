'use client';

import { useEffect } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const PRESETS = ['node', 'python', 'go', 'rust', 'java', 'macos', 'vscode', 'jetbrains'];

/** Gitignore Generator: stack presets as toggle chips plus a comma-separated field and the generated file (T5). */
export default function GitignoreGeneratorPage({ locale }: PageProps) {
  const tool = useTool('gitignore-generator', { auto: false });
  const c = wsCopy(locale);
  const stacks = String(tool.opts.stacks ?? '');
  useEffect(() => {
    if (tool.spec) void tool.run();
    // Re-run whenever the stack selection changes; the engine itself needs a manual trigger for option-only tools.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool.spec, stacks]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('gitignore-generator')!, locale);
  const out = tool.result?.text ?? '';
  const active = stacks.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  const toggle = (name: string) => {
    const next = active.includes(name) ? active.filter((s) => s !== name) : [...active, name];
    tool.setOpt('stacks', next.join(','));
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `${active.length} ${uiText(locale, '模板', 'templates')} · ${out.split('\n').length} ${c.lines}` : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={title} meta=".gitignore">
          <div className="ws-fields">
            <FieldControl tool={tool} locale={locale} name="stacks" />
            <div>
              <span className="ws-field-label" style={{ display: 'block', marginBottom: 8 }}>{uiText(locale, '常用模板', 'Popular templates')}</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {PRESETS.map((name) => {
                  const on = active.includes(name);
                  return (
                    <button
                      key={name}
                      type="button"
                      className="ws-mini-btn"
                      aria-pressed={on}
                      style={on ? { background: 'var(--accent)', borderColor: 'var(--accent)', color: '#fff' } : undefined}
                      onClick={() => toggle(name)}
                    >
                      {name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>
        <Card
          title={c.result}
          meta={out ? `${out.split('\n').length} ${c.lines}` : undefined}
          tools={out ? (
            <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
              <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
            </button>
          ) : undefined}
        >
          {out ? (
            <pre className="tk-pre" style={{ maxHeight: '58vh', overflow: 'auto' }}>{out}</pre>
          ) : (
            <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
