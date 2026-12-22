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

/** Text Diff: original and diff on two panes, second text and summary in the rail (T2). */
export default function TextDiffPage({ locale }: PageProps) {
  const tool = useTool('text-diff');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('text-diff')!, locale);
  const out = tool.result?.text ?? '';
  const rows = out ? out.split('\n') : [];
  const added = rows.filter((row) => row.startsWith('+ ')).length;
  const removed = rows.filter((row) => row.startsWith('- ')).length;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : tool.result?.text !== undefined ? 'ok' : undefined}>
        {tool.error ? tool.error : tool.busy ? c.running : tool.result?.text !== undefined
          ? uiText(locale, '新增', 'Added') + ' ' + added + ' · ' + uiText(locale, '删除', 'Removed') + ' ' + removed
          : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={uiText(locale, '原文 A', 'Original A')}
            meta={lines(tool.text) + ' ' + c.lines}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <textarea className="ws-textarea" aria-label={uiText(locale, '原文 A', 'Original A')} placeholder={c.inputPlaceholder} value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} wrap="off" />
          </WsPanel>
          <WsPanel
            title={title}
            meta={out ? '+' + added + ' −' + removed : tool.busy ? c.running : undefined}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            {rows.length ? (
              <div className="t4-textarea" style={{ whiteSpace: 'pre-wrap', display: 'block' }} aria-label={title}>
                {rows.map((row, i) => {
                  const kind = row.startsWith('+ ') ? 'add' : row.startsWith('- ') ? 'del' : 'same';
                  return (
                    <div
                      key={i}
                      style={{
                        color: kind === 'add' ? 'var(--success)' : kind === 'del' ? 'var(--danger)' : undefined,
                        background: kind === 'add' ? 'color-mix(in srgb, var(--success) 12%, transparent)' : kind === 'del' ? 'color-mix(in srgb, var(--danger) 10%, transparent)' : undefined,
                      }}
                    >
                      {row || ' '}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultTitle}</div>
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'Second text')}>
          <FieldControl tool={tool} locale={locale} name="other" />
        </WsSection>
        <WsSection title={uiText(locale, '统计', 'Statistics')}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{uiText(locale, '新增行', 'Added lines')}</span><strong>{added}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '删除行', 'Removed lines')}</span><strong>{removed}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '原文行数', 'Original lines')}</span><strong>{lines(tool.text)}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '对比行数', 'Compared lines')}</span><strong>{String(tool.opts.other ?? '').split('\n').length}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn ws-btn-full" type="button" disabled={!out} onClick={() => void tool.copyResult()}>
            <Icon name={tool.copied ? 'check' : 'copy'} size={14} />{tool.copied ? c.copied : c.copy}
          </button>
        </WsSection>
      </WsAside>
    </>
  );
}
