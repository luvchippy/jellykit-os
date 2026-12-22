'use client';

import { useMemo, useRef, useState } from 'react';
import type { Locale } from '@/lib/i18n';
import { wsCopy } from '@/lib/ws-copy';
import { Icon } from '@/components/icons';
import { WorkspaceStatus, WsAside, WsPanel, WsSection } from '@/components/Workspace';

const COPY: Record<string, Record<string, string>> = {
  zh: { text: '文本', placeholder: '粘贴或输入文本进行分析，统计结果会随输入实时更新。', counts: '计数', chars: '字符', noSpaces: '不含空格', words: '词', lines: '行', cjk: '汉字', sentences: '句子', paragraphs: '段落', bytes: '字节（UTF-8）', open: '打开文件', clear: '清空文本', aside: '统计', statusChars: '字符', statusWords: '词', statusLines: '行' },
  en: { text: 'Text', placeholder: 'Paste or type text to analyze. Statistics update as you type.', counts: 'Counts', chars: 'Characters', noSpaces: 'without spaces', words: 'Words', lines: 'Lines', cjk: 'CJK characters', sentences: 'Sentences', paragraphs: 'Paragraphs', bytes: 'Bytes (UTF-8)', open: 'Open file', clear: 'Clear text', aside: 'Statistics', statusChars: 'characters', statusWords: 'words', statusLines: 'lines' },
  ja: { text: 'テキスト', placeholder: 'テキストを貼り付けるか入力すると、統計がリアルタイムで更新されます。', counts: 'カウント', chars: '文字', noSpaces: '空白を除く', words: '単語', lines: '行', cjk: 'CJK 文字', sentences: '文', paragraphs: '段落', bytes: 'バイト（UTF-8）', open: 'ファイルを開く', clear: 'テキストをクリア', aside: '統計', statusChars: '文字', statusWords: '単語', statusLines: '行' },
  ko: { text: '텍스트', placeholder: '텍스트를 붙여넣거나 입력하면 통계가 실시간으로 업데이트됩니다.', counts: '집계', chars: '문자', noSpaces: '공백 제외', words: '단어', lines: '줄', cjk: 'CJK 문자', sentences: '문장', paragraphs: '문단', bytes: '바이트(UTF-8)', open: '파일 열기', clear: '텍스트 지우기', aside: '통계', statusChars: '문자', statusWords: '단어', statusLines: '줄' },
  ru: { text: 'Текст', placeholder: 'Вставьте или введите текст — статистика обновляется по мере ввода.', counts: 'Подсчёт', chars: 'Символы', noSpaces: 'без пробелов', words: 'Слова', lines: 'Строки', cjk: 'Символы CJK', sentences: 'Предложения', paragraphs: 'Абзацы', bytes: 'Байты (UTF-8)', open: 'Открыть файл', clear: 'Очистить текст', aside: 'Статистика', statusChars: 'символов', statusWords: 'слов', statusLines: 'строк' },
};

export function CharacterCounter({ locale }: { locale: Locale }) {
  const c = wsCopy(locale);
  const t = COPY[locale] ?? COPY.en;
  const [text, setText] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(() => {
    const chars = [...text].length;
    const noSpaces = text.replace(/\s/g, '').length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const lines = text ? text.split(/\r?\n/).length : 0;
    const cjk = (text.match(/[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) ?? []).length;
    const sentences = text.trim() ? Math.max((text.match(/[.!?。！？…]+/g) ?? []).length, 1) : 0;
    const paragraphs = text.trim() ? text.trim().split(/\n\s*\n/).filter((p) => p.trim()).length : 0;
    const bytes = new TextEncoder().encode(text).length;
    return { chars, noSpaces, words, lines, cjk, sentences, paragraphs, bytes };
  }, [text]);

  const items: [string, number][] = [
    [t.chars, stats.chars],
    [t.noSpaces, stats.noSpaces],
    [t.words, stats.words],
    [t.lines, stats.lines],
    [t.cjk, stats.cjk],
    [t.sentences, stats.sentences],
    [t.paragraphs, stats.paragraphs],
    [t.bytes, stats.bytes],
  ];

  return (
    <>
      <WorkspaceStatus><i className="ws-status-dot" data-tone={text ? 'ok' : undefined} aria-hidden />{stats.chars} {t.statusChars} · {stats.words} {t.statusWords} · {stats.lines} {t.statusLines}</WorkspaceStatus>
      <input ref={fileRef} type="file" accept=".txt,.md,.csv,.json,.log,text/plain" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); e.target.value = ''; }} />
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel
            title={t.text}
            tools={
              <>
                <button className="ws-icon-btn" type="button" title={t.open} aria-label={t.open} onClick={() => fileRef.current?.click()}><Icon name="folder" size={15} /></button>
                {text && <button className="ws-icon-btn" type="button" title={t.clear} aria-label={t.clear} onClick={() => setText('')}><Icon name="close" size={15} /></button>}
              </>
            }
          >
            <textarea className="ws-textarea ws-wc-textarea" aria-label={t.text} placeholder={t.placeholder} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
          </WsPanel>
        </div>
      </div>
      <WsAside label={t.aside}>
        <WsSection title={t.counts}>
          <div className="wc-grid">
            {items.map(([label, value]) => (
              <div className="wc-stat" key={label}><span>{label}</span><strong>{value}</strong></div>
            ))}
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <dl className="ws-about"><div><dt>ID</dt><dd className="mono">character-counter</dd></div></dl>
        </WsSection>
      </WsAside>
    </>
  );
}
