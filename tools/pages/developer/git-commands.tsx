'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { copyText } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const SECTIONS: Record<string, [string, string]> = {
  everyday: ['常用', 'Everyday'],
  undo: ['撤销', 'Undo'],
  branches: ['分支', 'Branches'],
  inspect: ['查看', 'Inspect'],
};

/** Git Command Reference: grouped command cards with per-command copy buttons (T5). */
export default function GitCommandsPage({ locale }: PageProps) {
  const tool = useTool('git-commands', { auto: false });
  const c = wsCopy(locale);
  const [copied, setCopied] = useState('');
  useEffect(() => {
    if (tool.spec) void tool.run();
    // The spec's input is a static text list; run it once the spec is loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool.spec]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('git-commands')!, locale);
  const sections: { key: string; title: string; commands: string[] }[] = [];
  for (const raw of (tool.result?.text ?? '').split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('#')) {
      sections.push({ key: line, title: line.slice(1).trim(), commands: [] });
    } else {
      if (!sections.length) sections.push({ key: 'all', title: '', commands: [] });
      sections[sections.length - 1].commands.push(line);
    }
  }
  const total = sections.reduce((sum, sec) => sum + sec.commands.length, 0);
  const copyCmd = async (cmd: string) => {
    const done = await copyText(cmd);
    if (done) {
      setCopied(cmd);
      window.setTimeout(() => setCopied((cur) => (cur === cmd ? '' : cur)), 1400);
    }
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} />
      <ToolStatus tone={tool.error ? 'error' : total ? 'ok' : undefined}>
        {tool.error ? tool.error : total ? `${title} · ${total} ${c.lines}` : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        {sections.map((sec) => {
          const pair = SECTIONS[sec.title];
          const label = pair ? uiText(locale, pair[0], pair[1]) : sec.title;
          return (
            <Card key={sec.key} title={label} meta={`${sec.commands.length} ${c.lines}`}>
              {sec.commands.map((cmd) => (
                <div key={cmd} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 14px', borderBottom: '1px solid var(--edge)' }}>
                  <code style={{ flex: 1, minWidth: 0, fontFamily: 'var(--font-mono)', fontSize: 12.5, lineHeight: 1.55, overflowWrap: 'anywhere' }}>{cmd}</code>
                  <button
                    className="ws-icon-btn"
                    type="button"
                    title={copied === cmd ? c.copied : c.copy}
                    aria-label={c.copy}
                    onClick={() => void copyCmd(cmd)}
                  >
                    <Icon name={copied === cmd ? 'check' : 'copy'} size={14} />
                  </button>
                </div>
              ))}
            </Card>
          );
        })}
        {!sections.length && (
          <Card title={c.result}>
            <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultBody}</div>
          </Card>
        )}
      </Center>
    </>
  );
}
