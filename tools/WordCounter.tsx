'use client';

import { useMemo, useRef, useState } from 'react';
import type { Locale } from '@/lib/i18n';
import { wsCopy } from '@/lib/ws-copy';
import { Icon } from '@/components/icons';
import { WorkspaceStatus, WsAside, WsPanel, WsSection } from '@/components/Workspace';

const COPY: Record<string, Record<string, string>> = {
  zh: {
    text: '文本', placeholder: '粘贴或输入文本进行分析，统计结果会随输入实时更新。', counts: '计数', words: '词', chars: '字符', noSpaces: '不含空格', sentences: '句子', paragraphs: '段落', lines: '行', unique: '不重复词', bytes: '字节（UTF-8）',
    readability: '可读性', reading: '阅读时间', speaking: '朗读时间', avgSentence: '平均句长', avgWord: '平均词长', longest: '最长词', speed: '阅读速度（词/分钟）',
    frequent: '高频词', freqHint: '已排除“the”“and”等常见词。', noWords: '还没有词。', openFile: '打开文件', clear: '清空文本', sec: '秒', wordUnit: '词', charUnit: '字符', noSpacesPrefix: '不含空格', emptyStatus: '0 词 · 0 字符',
  },
  en: {
    text: 'Text', placeholder: 'Paste or type text to analyze. Statistics update as you type.', counts: 'Counts', words: 'Words', chars: 'Characters', noSpaces: 'without spaces', sentences: 'Sentences', paragraphs: 'Paragraphs', lines: 'Lines', unique: 'Unique words', bytes: 'Bytes (UTF-8)',
    readability: 'Readability', reading: 'Reading time', speaking: 'Speaking time', avgSentence: 'Avg sentence', avgWord: 'Avg word', longest: 'Longest word', speed: 'Reading speed (words per minute)',
    frequent: 'Most frequent words', freqHint: 'Common words like “the” and “and” are excluded.', noWords: 'No words yet.', openFile: 'Open file', clear: 'Clear text', sec: 'sec', wordUnit: 'words', charUnit: 'characters', noSpacesPrefix: 'without spaces', emptyStatus: '0 words · 0 characters',
  },
  ja: {
    text: 'テキスト', placeholder: 'テキストを貼り付けるか入力すると、統計がリアルタイムで更新されます。', counts: 'カウント', words: '単語', chars: '文字', noSpaces: '空白を除く', sentences: '文', paragraphs: '段落', lines: '行', unique: 'ユニーク単語', bytes: 'バイト（UTF-8）',
    readability: '可読性', reading: '読了時間', speaking: '音読時間', avgSentence: '平均文長', avgWord: '平均単語長', longest: '最長の単語', speed: '読書速度（単語/分）',
    frequent: '頻出語', freqHint: '「the」「and」などの一般的な単語は除外されます。', noWords: 'まだ単語がありません。', openFile: 'ファイルを開く', clear: 'テキストをクリア', sec: '秒', wordUnit: '単語', charUnit: '文字', noSpacesPrefix: '空白なし', emptyStatus: '0 単語 · 0 文字',
  },
  ko: {
    text: '텍스트', placeholder: '텍스트를 붙여넣거나 입력하면 통계가 실시간으로 업데이트됩니다.', counts: '집계', words: '단어', chars: '문자', noSpaces: '공백 제외', sentences: '문장', paragraphs: '문단', lines: '줄', unique: '고유 단어', bytes: '바이트(UTF-8)',
    readability: '가독성', reading: '읽는 시간', speaking: '말하는 시간', avgSentence: '평균 문장', avgWord: '평균 단어', longest: '가장 긴 단어', speed: '읽기 속도(분당 단어)',
    frequent: '자주 쓰는 단어', freqHint: '“the”, “and” 같은 일반적인 단어는 제외됩니다.', noWords: '아직 단어가 없습니다.', openFile: '파일 열기', clear: '텍스트 지우기', sec: '초', wordUnit: '단어', charUnit: '문자', noSpacesPrefix: '공백 제외', emptyStatus: '0 단어 · 0 문자',
  },
  ru: {
    text: 'Текст', placeholder: 'Вставьте или введите текст — статистика обновляется по мере ввода.', counts: 'Подсчёт', words: 'Слова', chars: 'Символы', noSpaces: 'без пробелов', sentences: 'Предложения', paragraphs: 'Абзацы', lines: 'Строки', unique: 'Уникальные слова', bytes: 'Байты (UTF-8)',
    readability: 'Читаемость', reading: 'Время чтения', speaking: 'Время произнесения', avgSentence: 'Среднее предложение', avgWord: 'Среднее слово', longest: 'Самое длинное слово', speed: 'Скорость чтения (слов в минуту)',
    frequent: 'Частые слова', freqHint: 'Общие слова вроде «the» и «and» исключены.', noWords: 'Слов пока нет.', openFile: 'Открыть файл', clear: 'Очистить текст', sec: 'сек', wordUnit: 'слов', charUnit: 'символов', noSpacesPrefix: 'без пробелов', emptyStatus: '0 слов · 0 символов',
  },
};

const STOP_WORDS = new Set(['the', 'and', 'a', 'an', 'to', 'of', 'in', 'is', 'it', 'that', 'for', 'on', 'with', 'as', 'this', 'be', 'are', 'was', 'were', 'or', 'at', 'by', 'from', 'but', 'not', 'you', 'we', 'they', 'he', 'she', 'i']);

export function WordCounter({ locale }: { locale: Locale }) {
  const c = wsCopy(locale);
  const t = COPY[locale] ?? COPY.en;
  const [text, setText] = useState('');
  const [readingSpeed, setReadingSpeed] = useState(238);
  const fileRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(() => {
    const chars = [...text].length;
    const noSpaces = text.replace(/\s/g, '').length;
    const cjk = (text.match(/[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) ?? []).length;
    const latinWords = text.match(/[A-Za-z0-9_’']+/g) ?? [];
    const words = latinWords.length + cjk;
    const sentences = text.trim() ? Math.max((text.match(/[.!?。！？…]+/g) ?? []).length, text.trim() ? 1 : 0) : 0;
    const paragraphs = text.trim() ? text.trim().split(/\n\s*\n/).filter((p) => p.trim()).length : 0;
    const lines = text ? text.split(/\r?\n/).length : 0;
    const tokens = [...latinWords.map((w) => w.toLowerCase()), ...(text.match(/[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) ?? [])];
    const unique = new Set(tokens).size;
    const bytes = new TextEncoder().encode(text).length;
    const counts = new Map<string, number>();
    for (const token of tokens) {
      if (STOP_WORDS.has(token) || token.length < 2 && !/[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(token)) continue;
      counts.set(token, (counts.get(token) ?? 0) + 1);
    }
    const frequent = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8);
    const longest = [...latinWords].sort((a, b) => b.length - a.length)[0] ?? (cjk ? (text.match(/[\u3400-\u9fff]+/g) ?? []).sort((a, b) => b.length - a.length)[0] ?? '-' : '-');
    const readingSeconds = words > 0 ? Math.max(1, Math.round((words / Math.max(1, readingSpeed)) * 60)) : 0;
    const speakingSeconds = words > 0 ? Math.max(1, Math.round((words / 130) * 60)) : 0;
    return {
      chars, noSpaces, words, sentences, paragraphs, lines, unique, bytes, frequent, longest,
      readingSeconds, speakingSeconds,
      avgSentence: sentences ? words / sentences : 0,
      avgWord: words ? noSpaces / words : 0,
    };
  }, [text, readingSpeed]);

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    setText(await file.text());
  };

  return (
    <>
      <WorkspaceStatus>
        <i className="ws-status-dot" data-tone={stats.words ? 'ok' : undefined} aria-hidden />
        {stats.words} {t.wordUnit} · {stats.chars} {t.charUnit}
      </WorkspaceStatus>
      <input ref={fileRef} type="file" accept=".txt,.md,.csv,.json,.log,text/plain" className="sr-only" onChange={(e) => { void readFile(e.target.files?.[0]); e.target.value = ''; }} />

      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel
            title={t.text}
            tools={
              <>
                <button className="ws-icon-btn" type="button" title={t.openFile} aria-label={t.openFile} onClick={() => fileRef.current?.click()}><Icon name="folder" size={15} /></button>
                {text && <button className="ws-icon-btn" type="button" title={t.clear} aria-label={t.clear} onClick={() => setText('')}><Icon name="close" size={15} /></button>}
              </>
            }
          >
            <textarea className="ws-textarea ws-wc-textarea" aria-label={t.text} placeholder={t.placeholder} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
          </WsPanel>
        </div>
      </div>

      <WsAside label={locale.startsWith('zh') ? '统计' : locale === 'ja' ? '統計' : locale === 'ko' ? '통계' : locale === 'ru' ? 'Статистика' : 'Statistics'}>
        <WsSection title={t.counts}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{t.words}</span><strong>{stats.words}</strong></div>
            <div className="wc-stat"><span>{t.chars}</span><strong>{stats.chars}</strong><small>{stats.noSpaces} {t.noSpaces}</small></div>
            <div className="wc-stat"><span>{t.sentences}</span><strong>{stats.sentences}</strong></div>
            <div className="wc-stat"><span>{t.paragraphs}</span><strong>{stats.paragraphs}</strong></div>
            <div className="wc-stat"><span>{t.lines}</span><strong>{stats.lines}</strong></div>
            <div className="wc-stat"><span>{t.unique}</span><strong>{stats.unique}</strong></div>
            <div className="wc-stat"><span>{t.bytes}</span><strong>{stats.bytes}</strong></div>
          </div>
        </WsSection>
        <WsSection title={t.readability}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{t.reading}</span><strong>{stats.readingSeconds} {t.sec}</strong></div>
            <div className="wc-stat"><span>{t.speaking}</span><strong>{stats.speakingSeconds} {t.sec}</strong></div>
            <div className="wc-stat"><span>{t.avgSentence}</span><strong>{stats.avgSentence.toFixed(1)} {t.wordUnit}</strong></div>
            <div className="wc-stat"><span>{t.avgWord}</span><strong>{stats.avgWord.toFixed(1)} {t.charUnit}</strong></div>
            <div className="wc-stat wc-stat--wide"><span>{t.longest}</span><strong>{stats.longest}</strong></div>
          </div>
          <label className="ws-field" style={{ marginTop: 12 }}>
            <span className="ws-field-label">{t.speed}</span>
            <input className="ws-input" type="number" min={50} max={1000} value={readingSpeed} onChange={(e) => setReadingSpeed(Math.max(1, Number(e.target.value) || 1))} />
          </label>
        </WsSection>
        <WsSection title={t.frequent}>
          {stats.frequent.length ? (
            <div className="wc-freq">
              {stats.frequent.map(([word, count]) => (
                <div className="wc-freq-row" key={word}>
                  <span>{word}</span>
                  <i style={{ width: Math.max(6, Math.round((count / stats.frequent[0][1]) * 100)) + '%' }} />
                  <b>{count}</b>
                </div>
              ))}
            </div>
          ) : (
            <p className="ws-aside-hint">{t.noWords}</p>
          )}
          <p className="ws-aside-hint" style={{ marginTop: 10 }}>{t.freqHint}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
