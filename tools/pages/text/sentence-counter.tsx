'use client';

import { useMemo } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lines = (value: string) => (value ? value.split(/\r?\n/).length : 0);
const SYLLABLES = /[aeiouy]+/g;

function parseResult(text: string): Record<string, string> {
  const rows: Record<string, string> = {};
  for (const line of text.split(/\r?\n/)) {
    const at = line.indexOf(':');
    if (at > 0) rows[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  return rows;
}

/** Sentence Counter: single editor plus sentence/readability statistics (T1). */
export default function SentenceCounterPage({ locale }: PageProps) {
  const tool = useTool('sentence-counter');
  const c = wsCopy(locale);
  const derived = useMemo(() => {
    const t = tool.text;
    const tokens = t.trim() ? t.trim().split(/\s+/).filter(Boolean) : [];
    const sentenceCount = (t.match(/[.!?。！？]+/g) ?? []).length;
    const cjk = (t.match(/[\u4e00-\u9fff]/g) ?? []).length;
    const latin = tokens.filter((w) => /[A-Za-z]/.test(w));
    const syllables = latin.reduce((sum, w) => sum + Math.max(1, (w.toLowerCase().match(SYLLABLES) ?? []).length), 0);
    const parts = t.split(/[.!?。！？]+/).map((s) => s.trim()).filter(Boolean);
    const longest = parts.reduce((max, s) => Math.max(max, s.split(/\s+/).filter(Boolean).length), 0);
    const avgChars = sentenceCount ? t.replace(/\s+/g, '').length / sentenceCount : 0;
    let score: number | null = null;
    if (latin.length > 2 && cjk < tokens.length * 0.5) {
      score = 206.835 - 1.015 * (tokens.length / Math.max(1, sentenceCount)) - 84.6 * (syllables / latin.length);
    } else if (cjk > 0) {
      score = Math.max(0, Math.min(100, 100 - Math.max(0, avgChars - 20) * 1.5));
    }
    return { sentenceCount, tokens: tokens.length, avgChars, longest, score };
  }, [tool.text]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('sentence-counter')!, locale);
  const parsed = parseResult(tool.result?.text ?? '');
  const sentences = Number(parsed.sentences ?? derived.sentenceCount);
  const words = Number(parsed.words ?? derived.tokens);
  const avgWords = derived.sentenceCount ? derived.tokens / derived.sentenceCount : 0;
  const score = derived.score;
  const level = score === null ? '—'
    : score >= 80 ? uiText(locale, '简单', 'Easy')
    : score >= 60 ? uiText(locale, '适中', 'Standard')
    : score >= 40 ? uiText(locale, '较难', 'Difficult')
    : uiText(locale, '困难', 'Very difficult');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : tool.result ? 'ok' : undefined}>
        {tool.error ? tool.error : tool.result ? sentences + ' ' + uiText(locale, '句', 'sentences') + ' · ' + words + ' ' + c.words + ' · ' + level : c.emptyResultTitle}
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
        <WsSection title={uiText(locale, '句子统计', 'Sentence stats')}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{uiText(locale, '句子数', 'Sentences')}</span><strong>{sentences}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '单词数', 'Words')}</span><strong>{words}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '平均句长', 'Avg words / sentence')}</span><strong>{derived.sentenceCount ? avgWords.toFixed(1) : '—'}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '平均字符', 'Avg chars / sentence')}</span><strong>{derived.sentenceCount ? derived.avgChars.toFixed(1) : '—'}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '最长句', 'Longest sentence')}</span><strong>{derived.longest} {c.words}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '阅读时间', 'Reading time')}</span><strong>{words ? Math.max(1, Math.ceil(words / 220)) : 0} min</strong></div>
          </div>
        </WsSection>
        <WsSection title={uiText(locale, '可读性', 'Readability')}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{uiText(locale, 'Flesch 分数', 'Flesch score')}</span><strong>{score === null ? '—' : Math.round(score)}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '难度', 'Level')}</span><strong>{level}</strong></div>
          </div>
          <p className="ws-aside-hint" style={{ marginTop: 12 }}>{uiText(locale, '分数越高越易读；中文按每句字符数估算。', 'Higher is easier to read; CJK text is estimated from characters per sentence.')}</p>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{title}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
