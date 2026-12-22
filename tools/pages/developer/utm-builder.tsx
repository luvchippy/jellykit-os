'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, PageProps, ResultPre, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** UTM Link Builder: base URL plus source/medium/campaign fields and the generated link (T5). */
export default function UtmBuilderPage({ locale }: PageProps) {
  const tool = useTool('utm-builder');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('utm-builder')!, locale);
  const out = tool.result?.text ?? '';
  let params: [string, string][] = [];
  if (out) {
    try {
      params = [...new URL(out).searchParams.entries()].filter(([key]) => key.startsWith('utm_'));
    } catch { params = []; }
  }
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} export={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? uiText(locale, '推广链接已生成', 'Campaign link generated') + ' · ' + params.length + ' UTM' : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={title}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <div className="tk-form">
            <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
              <span className="ws-field-label">{uiText(locale, '基础链接', 'Base URL')}</span>
              <input
                className="ws-input mono"
                type="text"
                value={tool.text}
                placeholder="https://example.com/landing"
                spellCheck={false}
                onChange={(e) => tool.setText(e.target.value)}
              />
            </label>
            <FieldControl tool={tool} locale={locale} name="source" />
            <FieldControl tool={tool} locale={locale} name="medium" />
            <FieldControl tool={tool} locale={locale} name="campaign" />
          </div>
        </Card>
        <Card
          title={uiText(locale, '生成的链接', 'Generated link')}
          tools={out ? (
            <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
              <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
            </button>
          ) : undefined}
        >
          {tool.error ? (
            <div className="tk-empty-hint" data-tone="error">{tool.error}</div>
          ) : out ? (
            <>
              <ResultPre>{out}</ResultPre>
              {params.map(([key, value], i) => <ResultRow key={key + '-' + i} label={key} value={value} />)}
            </>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}