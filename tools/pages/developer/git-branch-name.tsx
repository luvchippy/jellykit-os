'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { Card, Center, FieldControl, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Git Branch Name Generator: ticket/description input + branch type select (T5). */
export default function GitBranchNamePage({ locale }: PageProps) {
  const tool = useTool('git-branch-name');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('git-branch-name')!, locale);
  const out = tool.result?.text ?? '';
  const type = String(tool.opts.type ?? 'fix');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `${type}/ · ${[...out].length} ${c.chars}` : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={title} meta="git switch -c">
          <FieldGrid>
            <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
              <span className="ws-field-label">{uiText(locale, '工单或描述', 'Ticket or description')}</span>
              <input
                className="ws-input"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                placeholder="Fix: Login bug on Safari!"
                spellCheck={false}
              />
            </label>
            <FieldControl tool={tool} locale={locale} name="type" />
          </FieldGrid>
        </Card>
        <Card
          title={c.result}
          meta={out ? `${[...out].length} ${c.chars}` : undefined}
          tools={out ? (
            <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
              <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
            </button>
          ) : undefined}
        >
          {out ? (
            <div style={{ padding: 14 }}>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{specText(locale, 'Type')} · {type}</span>
                <strong className="mono" style={{ fontSize: 18 }}>{out}</strong>
                <small>git switch -c {out}</small>
              </div>
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
