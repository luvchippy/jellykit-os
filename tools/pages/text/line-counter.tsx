'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Line Counter: single editor with a statistics rail (T1). */
export default function LineCounterPage({ locale }: PageProps) {
  const tool = useTool('line-counter');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const all = tool.text ? tool.text.split(/\r?\n/) : [];
  const total = all.length;
  const nonEmpty = all.filter((line) => line.trim() !== '').length;
  const empty = total - nonEmpty;
  const longest = all.reduce((best, line) => (line.length > best.length ? line : best), '');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : total + ' ' + c.lines + ' · ' + nonEmpty + '/' + total + ' · ' + longest.length + ' ' + c.chars}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel
            title={specText(locale, 'Text')}
            meta={total + ' ' + c.lines}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <textarea className="ws-textarea ws-wc-textarea" aria-label={specText(locale, 'Text')} placeholder={c.inputPlaceholder} value={tool.text} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} />
          </WsPanel>
        </div>
      </div>
      <WsAside label={uiText(locale, '统计', 'Statistics')}>
        <WsSection title={uiText(locale, '统计', 'Statistics')}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{uiText(locale, '行数', 'Lines')}</span><strong>{total}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '非空行', 'Non-empty lines')}</span><strong>{nonEmpty}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '空行', 'Empty lines')}</span><strong>{empty}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '最长行长度', 'Longest length')}</span><strong>{longest.length}</strong></div>
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '最长行', 'Longest line')}>
          <pre className="tk-pre">{longest || '—'}</pre>
        </WsSection>
        <WsSection title={c.result}>
          {out ? <pre className="tk-pre">{out}</pre> : <p className="ws-aside-hint">{c.emptyResultBody}</p>}
        </WsSection>
      </WsAside>
    </>
  );
}
