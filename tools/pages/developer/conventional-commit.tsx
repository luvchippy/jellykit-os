'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, CopyIconButton, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Conventional Commit builder: type, scope and description become a spec-compliant subject (T5). */
export default function ConventionalCommitPage({ locale }: PageProps) {
  const tool = useTool('conventional-commit');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const type = String(tool.opts.type ?? 'feat');
  const scope = String(tool.opts.scope ?? '');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? type + (scope ? '(' + scope + ')' : '') + ' · ' + out.length + ' ' + c.chars : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card title={uiText(locale, '提交', 'Commit')}>
          <FieldGrid>
            <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
              <span className="ws-field-label">{uiText(locale, '提交描述', 'Description')}</span>
              <textarea
                className="ws-input ws-input-area"
                rows={3}
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                placeholder={uiText(locale, '用一句话描述这次改动', 'Describe the change in one line')}
                spellCheck={false}
              />
            </label>
            <FieldControl tool={tool} locale={locale} name="type" />
            <FieldControl tool={tool} locale={locale} name="scope" />
          </FieldGrid>
        </Card>
        <Card
          title={c.result}
          meta={out ? out.length + ' ' + c.chars : undefined}
          tools={out ? <CopyIconButton onClick={() => void tool.copyResult()} label={tool.copied ? c.copied : c.copy} done={tool.copied} /> : undefined}
        >
          {out ? <pre className="tk-code">{out}</pre> : <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultBody}</div>}
        </Card>
      </Center>
    </>
  );
}
