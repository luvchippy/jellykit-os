'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** HTTPie Command Generator: URL + method form producing a one-line http command (T5). */
export default function HttpieGeneratorPage({ locale }: PageProps) {
  const tool = useTool('httpie-generator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('httpie-generator')!, locale);
  const out = tool.result?.text ?? '';
  const method = String(tool.opts.method ?? 'GET');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `${method} · ${[...out].length} ${c.chars}` : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={title} meta="HTTPie">
          <FieldGrid>
            <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
              <span className="ws-field-label">{specText(locale, 'URL')}</span>
              <input
                className="ws-input"
                type="url"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                placeholder="https://api.example.com/items"
                spellCheck={false}
                autoComplete="off"
              />
            </label>
            <FieldControl tool={tool} locale={locale} name="method" />
          </FieldGrid>
        </Card>
        <Card
          title={c.result}
          meta={method}
          tools={out ? (
            <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
              <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
            </button>
          ) : undefined}
        >
          {out ? <pre className="tk-pre">{out}</pre> : <div className="tk-empty-hint">{c.emptyResultBody}</div>}
        </Card>
      </Center>
    </>
  );
}
