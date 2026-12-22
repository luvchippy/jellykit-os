'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lines = (value: string) => (value ? value.split(/\r?\n/).length : 0);

function countWords(value: string): number {
  const latin = value.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g)?.length ?? 0;
  const cjk = (value.match(/[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) ?? []).length;
  return latin + cjk;
}

/** Paragraph Counter: single editor with per-paragraph counts in the statistics rail (T1). */
export default function ParagraphCounterPage({ locale }: PageProps) {
  const tool = useTool('paragraph-counter');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const paras = tool.text.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  const counts = paras.map(countWords);
  const totalWords = counts.reduce((sum, value) => sum + value, 0);
  const maxCount = counts.reduce((best, value) => Math.max(best, value), 0);
  const sentences = (tool.text.match(/[.!?。！？]+/g) ?? []).length;
  const avg = paras.length ? Math.round((totalWords / paras.length) * 10) / 10 : 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : paras.length + ' ' + specText(locale, 'Paragraphs') + ' · ' + sentences + ' ' + uiText(locale, '句子', 'Sentences')}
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
            <div className="wc-stat"><span>{specText(locale, 'Paragraphs')}</span><strong>{paras.length}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '句子', 'Sentences')}</span><strong>{sentences}</strong></div>
            <div className="wc-stat"><span>{specText(locale, 'Words')}</span><strong>{totalWords}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '每段平均词数', 'Avg. words / paragraph')}</span><strong>{avg}</strong></div>
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '各段字数', 'Words per paragraph')}>
          {paras.length ? (
            <div className="wc-freq">
              {paras.map((part, index) => (
                <div className="wc-freq-row" key={index} title={part}>
                  <span>#{index + 1}</span>
                  <i style={{ width: (maxCount ? Math.max(8, (counts[index] / maxCount) * 100) : 0) + '%' }} />
                  <b>{counts[index]}</b>
                </div>
              ))}
            </div>
          ) : <p className="ws-aside-hint">{c.emptyResultBody}</p>}
        </WsSection>
        <WsSection title={c.result}>
          {out ? <pre className="tk-pre">{out}</pre> : <p className="ws-aside-hint">{c.emptyResultBody}</p>}
        </WsSection>
      </WsAside>
    </>
  );
}
