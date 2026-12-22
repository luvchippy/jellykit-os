'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lines = (value: string) => (value ? value.split(/\r?\n/).length : 0);

interface DiffRow { type: 'same' | 'add' | 'del'; text: string }

/** Markdown Diff: original and edited markdown side by side, second document in the rail (T2). */
export default function MarkdownDiffPage({ locale }: PageProps) {
  const tool = useTool('markdown-diff');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('markdown-diff')!, locale);
  const out = tool.result?.text ?? '';
  const rows: DiffRow[] = out ? out.split('\n').map((line) => {
    if (line.startsWith('+ ')) return { type: 'add' as const, text: line.slice(2) };
    if (line.startsWith('- ')) return { type: 'del' as const, text: line.slice(2) };
    return { type: 'same' as const, text: line.startsWith('  ') ? line.slice(2) : line };
  }) : [];
  const added = rows.filter((row) => row.type === 'add').length;
  const removed = rows.filter((row) => row.type === 'del').length;
  const same = rows.filter((row) => row.type === 'same').length;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : '+' + added + ' · −' + removed + ' · ' + same + ' ' + uiText(locale, '未变', 'Unchanged')}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={specText(locale, 'Text')}
            meta={lines(tool.text) + ' ' + c.lines}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <textarea className="ws-textarea" aria-label={specText(locale, 'Text')} placeholder={c.inputPlaceholder} value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} wrap="off" />
          </WsPanel>
          <WsPanel
            title={title}
            meta={'+' + added + ' −' + removed}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            <div className="tk-pre" style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: '10px 0' }}>
              {rows.length ? rows.map((row, index) => (
                <div
                  key={index}
                  style={{
                    padding: '1px 14px',
                    whiteSpace: 'pre-wrap',
                    color: row.type === 'add' ? 'var(--success)' : row.type === 'del' ? 'var(--danger)' : 'var(--ink-2)',
                    background: row.type === 'add' ? 'color-mix(in srgb, var(--success) 10%, transparent)' : row.type === 'del' ? 'color-mix(in srgb, var(--danger) 10%, transparent)' : undefined,
                  }}
                >
                  {(row.type === 'add' ? '+ ' : row.type === 'del' ? '- ' : '  ') + (row.text || ' ')}
                </div>
              )) : <div className="tk-empty-hint">{c.emptyResultBody}</div>}
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Second markdown')}>
          <FieldControl tool={tool} locale={locale} name="other" />
        </WsSection>
        <WsSection title={c.result}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{uiText(locale, '新增', 'Added')}</span><strong>{added}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '删除', 'Removed')}</span><strong>{removed}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '未变', 'Unchanged')}</span><strong>{same}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{c.emptyResultBody}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
