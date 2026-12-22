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
const STOP_WORDS = new Set(['the', 'and', 'an', 'to', 'of', 'in', 'is', 'it', 'that', 'for', 'on', 'with', 'as', 'this', 'be', 'are', 'was', 'were', 'or', 'at', 'by', 'from', 'but', 'not', 'you', 'we', 'they', 'he', 'she', 'i']);

const LABELS: Record<string, [string, string]> = {
  chars: ['字符', 'Characters'],
  noSpaces: ['不含空格', 'Without spaces'],
  words: ['单词', 'Words'],
  cjk: ['CJK 字符', 'CJK characters'],
  lines: ['行数', 'Lines'],
  paragraphs: ['段落', 'Paragraphs'],
  sentences: ['句子', 'Sentences'],
  bytes: ['字节 (UTF-8)', 'Bytes (UTF-8)'],
  readingMinutes: ['阅读时间 (分钟)', 'Reading time (min)'],
};

function parseResult(text: string): [string, string][] {
  const rows: [string, string][] = [];
  for (const line of text.split(/\r?\n/)) {
    const at = line.indexOf(':');
    if (at > 0) rows.push([line.slice(0, at).trim(), line.slice(at + 1).trim()]);
  }
  return rows;
}

/** Text Analyzer: one editor, engine result tiles plus top-word frequency in the rail (T1). */
export default function TextAnalyzerPage({ locale }: PageProps) {
  const tool = useTool('text-analyzer');
  const c = wsCopy(locale);
  const topWords = useMemo(() => {
    const tokens = tool.text.toLowerCase().match(/[a-z']{2,}|[\u4e00-\u9fff]/g) ?? [];
    const counts = new Map<string, number>();
    for (const token of tokens) {
      if (STOP_WORDS.has(token)) continue;
      counts.set(token, (counts.get(token) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 7);
  }, [tool.text]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('text-analyzer')!, locale);
  const rows = parseResult(tool.result?.text ?? '');
  const map = Object.fromEntries(rows);
  const uniqueWords = new Set(tool.text.toLowerCase().match(/[a-z']{2,}|[\u4e00-\u9fff]/g) ?? []).size;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : tool.result ? 'ok' : undefined}>
        {tool.error ? tool.error : tool.result ? (map.words ?? '0') + ' ' + c.words + ' · ' + (map.chars ?? '0') + ' ' + c.chars + ' · ' + (map.readingMinutes ?? '0') + ' min' : c.emptyResultTitle}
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
        <WsSection title={uiText(locale, '文本概览', 'Overview')}>
          {rows.length ? (
            <div className="wc-grid">
              {rows.map(([key, value]) => (
                <div className="wc-stat" key={key}>
                  <span>{LABELS[key] ? uiText(locale, LABELS[key][0], LABELS[key][1]) : key}</span>
                  <strong>{value}</strong>
                </div>
              ))}
              <div className="wc-stat"><span>{uiText(locale, '唯一词', 'Unique words')}</span><strong>{uniqueWords}</strong></div>
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultTitle}</div>
          )}
        </WsSection>
        <WsSection title={uiText(locale, '高频词', 'Top words')}>
          {topWords.length ? (
            <div className="wc-freq">
              {topWords.map(([word, n]) => (
                <div className="wc-freq-row" key={word}>
                  <span>{word}</span>
                  <i style={{ width: Math.max(6, Math.round((n / topWords[0][1]) * 100)) + '%' }} />
                  <b>{n}</b>
                </div>
              ))}
            </div>
          ) : (
            <p className="ws-aside-hint">{c.emptyResultTitle}</p>
          )}
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{title}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
