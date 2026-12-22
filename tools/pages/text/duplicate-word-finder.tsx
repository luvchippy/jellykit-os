'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** Duplicate Word Finder: repeated-word report in the main pane with a frequency rail (T2). */
export default function DuplicateWordFinderPage({ locale }: PageProps) {
  const tool = useTool('duplicate-word-finder');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('duplicate-word-finder')!, locale);
  const out = tool.result?.text ?? '';
  const empty = !out || out === 'No repeated words';
  const repeated = empty
    ? []
    : out.split('\n').flatMap((line) => {
        const m = line.match(/^(.*) x(\d+)$/);
        return m ? [{ word: m[1], count: Number(m[2]) }] : [];
      });
  const sorted = [...repeated].sort((a, b) => b.count - a.count);
  const totalRepeats = repeated.reduce((sum, r) => sum + r.count, 0);
  const maxCount = repeated.reduce((max, r) => Math.max(max, r.count), 0);
  const totalWords = tool.text.trim() ? tool.text.trim().split(/\s+/).length : 0;
  const shown = empty && out ? uiText(locale, '没有重复词', 'No repeated words') : out;
  const countLabel = `${sorted.length} ${uiText(locale, '项', 'items')}`;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : !empty ? 'ok' : undefined}>
        {tool.error ? tool.error : tool.text.trim() ? `${sorted.length} ${uiText(locale, '个重复词', 'repeated words')} · ${totalWords} ${c.words}` : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={specText(locale, 'Text')}
            meta={`${totalWords} ${c.words}`}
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
            meta={out ? countLabel : undefined}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            <textarea className="ws-textarea" readOnly aria-label={title} value={shown} placeholder={c.emptyResultTitle} spellCheck={false} wrap="off" />
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '重复词统计', 'Repeated words')}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{uiText(locale, '重复词', 'Repeated')}</span><strong>{repeated.length}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '重复次数', 'Occurrences')}</span><strong>{totalRepeats}</strong></div>
            <div className="wc-stat"><span>{c.words}</span><strong>{totalWords}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '最高频', 'Top count')}</span><strong>{maxCount}</strong></div>
          </div>
        </WsSection>
        {sorted.length > 0 && (
          <WsSection title={uiText(locale, '按频率排序', 'By frequency')}>
            <div className="ws-fields">
              {sorted.slice(0, 12).map((row) => (
                <div className="ws-field" key={row.word}>
                  <span className="ws-field-label"><span className="mono">{row.word}</span><b>×{row.count}</b></span>
                  <div style={{ height: 6, borderRadius: 999, background: 'var(--edge)' }}>
                    <div style={{ width: `${Math.round((row.count / maxCount) * 100)}%`, height: '100%', borderRadius: 999, background: 'var(--accent)' }} />
                  </div>
                </div>
              ))}
            </div>
          </WsSection>
        )}
        <WsSection title={c.actions}>
          <button className="btn ws-btn-full" type="button" disabled={!out} onClick={() => void tool.copyResult()}>
            <Icon name={tool.copied ? 'check' : 'copy'} size={14} />{tool.copied ? c.copied : c.copy}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{c.emptyResultBody}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
