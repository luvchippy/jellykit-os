'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** fetch() Code Generator: URL + method form that outputs a JavaScript snippet (T5). */
export default function FetchGeneratorPage({ locale }: PageProps) {
  const tool = useTool('fetch-generator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('fetch-generator')!, locale);
  const out = tool.result?.text ?? '';
  const method = String(tool.opts.method ?? 'GET');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `${method} · ${out.split('\n').length} ${c.lines} · JavaScript` : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={title} meta="JavaScript">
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
          meta="JavaScript"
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
