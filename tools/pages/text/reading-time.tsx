'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lines = (value: string) => (value ? value.split(/\r?\n/).length : 0);

/** Reading Time: single editor with reading and speaking estimates in the rail (T1). */
export default function ReadingTimePage({ locale }: PageProps) {
  const tool = useTool('reading-time');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const words = tool.text.trim() ? tool.text.trim().split(/\s+/).length : 0;
  const chars = [...tool.text].length;
  const reading = words ? Math.max(1, Math.ceil(words / 220)) : 0;
  const speaking = words ? Math.max(1, Math.ceil(words / 130)) : 0;
  const unit = uiText(locale, '分钟', 'min');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : words + ' ' + c.words + ' · ' + reading + ' ' + unit + ' / ' + speaking + ' ' + unit}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel
            title={specText(locale, 'Text')}
            meta={lines(tool.text) + ' ' + c.lines}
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
            <div className="wc-stat"><span>{specText(locale, 'Words')}</span><strong>{words}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '字符数', 'Characters')}</span><strong>{chars}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '阅读时间', 'Reading time')}</span><strong>{reading + ' ' + unit}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '朗读时间', 'Speaking time')}</span><strong>{speaking + ' ' + unit}</strong></div>
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '估算速度', 'Estimated speed')}>
          <p className="ws-aside-hint">{uiText(locale, '默读约 220 词/分钟 · 朗读约 130 词/分钟', 'About 220 wpm silent reading · 130 wpm reading aloud')}</p>
        </WsSection>
        <WsSection title={c.result}>
          {out ? <pre className="tk-pre">{out}</pre> : <p className="ws-aside-hint">{c.emptyResultBody}</p>}
        </WsSection>
      </WsAside>
    </>
  );
}
