'use client';

import { useMemo } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface Entry { ch: string; code: string; units: number; }

function parseEntries(out: string): Entry[] {
  const rows: Entry[] = [];
  for (const line of out.split('\n')) {
    const m = line.match(/^(.*?)  (U\+[0-9A-F]{4,6})  (\d+) UTF-16 units$/u);
    if (m) rows.push({ ch: m[1], code: m[2], units: Number(m[3]) });
  }
  return rows;
}

function typeOf(ch: string): [string, string] {
  if (/\p{Extended_Pictographic}/u.test(ch)) return ['表情', 'Emoji'];
  if (/\p{L}/u.test(ch)) return ['字母', 'Letter'];
  if (/\p{N}/u.test(ch)) return ['数字', 'Number'];
  if (/\s/u.test(ch)) return ['空白', 'Whitespace'];
  if (/\p{P}/u.test(ch)) return ['标点', 'Punctuation'];
  if (/\p{S}/u.test(ch)) return ['符号', 'Symbol'];
  if (/\p{C}/u.test(ch)) return ['控制字符', 'Control'];
  return ['其他', 'Other'];
}

function glyph(ch: string): string {
  if (ch === ' ') return '␣';
  if (ch === '\n') return '⏎';
  if (ch === '\t') return '⇥';
  if (ch === '\r') return '␍';
  return ch;
}

/** Unicode Character Inspector: input box plus a per-character byte/codepoint table (T5 wide). */
export default function UnicodeInspectorPage({ locale }: PageProps) {
  const tool = useTool('unicode-inspector');
  const c = wsCopy(locale);
  const out = tool.result?.text ?? '';
  const entries = useMemo(() => {
    const parsed = parseEntries(out);
    if (parsed.length) return parsed;
    return [...tool.text].map((ch) => ({ ch, code: 'U+' + ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0'), units: ch.length }));
  }, [out, tool.text]);
  const encoder = useMemo(() => new TextEncoder(), []);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('unicode-inspector')!, locale);
  const rows = entries.map((entry) => {
    const utf8 = Array.from(encoder.encode(entry.ch)).map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
    const utf16 = Array.from({ length: entry.ch.length }, (_, i) => '0x' + entry.ch.charCodeAt(i).toString(16).toUpperCase().padStart(4, '0')).join(' ');
    const kind = typeOf(entry.ch);
    return { ...entry, decimal: entry.ch.codePointAt(0)!, utf8, utf16, type: uiText(locale, kind[0], kind[1]) };
  });
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false} />
      <ToolStatus tone={out ? 'ok' : undefined}>
        {out ? entries.length + ' ' + c.chars + ' · ' + uiText(locale, '码点已解析', 'code points parsed') : tool.error ?? c.inputPlaceholder}
      </ToolStatus>
      <Center wide>
        <Card
          title={title}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <div className="ws-result-pad">
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Text')}</span>
              <textarea
                className="ws-input ws-input-area mono"
                rows={3}
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
                placeholder={uiText(locale, '输入或粘贴要检查的文本', 'Type or paste text to inspect')}
              />
            </label>
          </div>
        </Card>
        <Card title={c.result} meta={rows.length + ' ' + c.chars} bodyClassName="tk-card-body--flush">
          {rows.length ? (
            <div className="tk-scroll" style={{ padding: 14 }}>
              <table className="json-table">
                <thead>
                  <tr>
                    <th>{uiText(locale, '字符', 'Character')}</th>
                    <th>{uiText(locale, '码点', 'Code point')}</th>
                    <th>{uiText(locale, '十进制', 'Decimal')}</th>
                    <th>UTF-8</th>
                    <th>UTF-16</th>
                    <th>{specText(locale, 'Type')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={i}>
                      <td>{glyph(row.ch)}</td>
                      <td>{row.code}</td>
                      <td>{row.decimal}</td>
                      <td>{row.utf8}</td>
                      <td>{row.utf16}</td>
                      <td>{row.type}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}