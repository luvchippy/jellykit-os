'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lines = (value: string) => (value ? value.split(/\r?\n/).length : 0);

interface PhraseRow { count: number; phrase: string }

/** Repeated Phrase Finder: input on the left, ranked repeated phrases on the right (T2). */
export default function RepeatedPhraseFinderPage({ locale }: PageProps) {
  const tool = useTool('repeated-phrase-finder');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('repeated-phrase-finder')!, locale);
  const out = tool.result?.text ?? '';
  const rows: PhraseRow[] = out.split('\n').map((line) => {
    const match = line.match(/^(\d+)x\s+(.*)$/);
    return match ? { count: Number(match[1]), phrase: match[2] } : null;
  }).filter((row): row is PhraseRow => row !== null);
  const top = rows.reduce((best, row) => Math.max(best, row.count), 0);
  const occurrences = rows.reduce((sum, row) => sum + row.count, 0);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : rows.length ? 'ok' : undefined}>
        {tool.error ? tool.error : rows.length + ' ' + uiText(locale, '重复短语', 'Repeated phrases') + ' · ' + occurrences + ' ' + uiText(locale, '总出现次数', 'Total occurrences')}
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
            meta={rows.length + ' ' + uiText(locale, '重复短语', 'Repeated phrases')}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            {rows.length ? (
              <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: 14 }}>
                <div className="wc-freq">
                  {rows.map((row) => (
                    <div className="wc-freq-row" key={row.phrase} title={row.phrase}>
                      <span>{row.phrase}</span>
                      <i style={{ width: (top ? Math.max(8, (row.count / top) * 100) : 0) + '%' }} />
                      <b>{row.count}×</b>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="tk-empty-hint">{tool.text.trim() ? uiText(locale, '没有发现重复短语', 'No repeated phrases found') : c.emptyResultBody}</div>
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={uiText(locale, '统计', 'Statistics')}>
        <WsSection title={uiText(locale, '统计', 'Statistics')}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{uiText(locale, '重复短语', 'Repeated phrases')}</span><strong>{rows.length}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '总出现次数', 'Total occurrences')}</span><strong>{occurrences}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '最高重复', 'Top repeat')}</span><strong>{top ? top + '×' : '—'}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '统计连续 2–3 个单词组成的重复短语。', 'Counts repeated phrases of 2–3 consecutive words.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
