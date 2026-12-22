'use client';

import { useMemo } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolDesc, toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { CodeEditor } from '@/components/CodeEditor';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

class ScanError extends Error {
  index: number;
  constructor(index: number, message: string) { super(message); this.index = index; }
}

/** Walks JSON syntax just far enough to point at the first offending character. */
function scanJson(text: string): { ok: true } | { ok: false; index: number; message: string } {
  let pos = 0;
  const len = text.length;
  const fail = (message: string, index = pos): never => { throw new ScanError(index, message); };
  const skip = () => { while (pos < len && /\s/.test(text[pos])) pos += 1; };
  const parseString = () => {
    pos += 1;
    while (pos < len) {
      const ch = text[pos];
      if (ch === '"') { pos += 1; return; }
      if (ch === '\\') {
        pos += 1;
        if (pos >= len) fail('Unterminated escape');
        if (text[pos] === 'u') {
          pos += 1;
          for (let i = 0; i < 4; i += 1) {
            if (pos >= len || !/[0-9a-fA-F]/.test(text[pos])) fail('Invalid unicode escape');
            pos += 1;
          }
        } else pos += 1;
        continue;
      }
      if (ch.charCodeAt(0) < 0x20) fail('Unescaped control character');
      pos += 1;
    }
    fail('Unterminated string', len);
  };
  const parseNumber = () => {
    const match = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(text.slice(pos));
    if (!match) fail('Invalid number');
    pos += (match as RegExpExecArray)[0].length;
  };
  const parseValue = () => {
    skip();
    if (pos >= len) fail('Unexpected end of input');
    const ch = text[pos];
    if (ch === '{') {
      pos += 1;
      skip();
      if (text[pos] === '}') { pos += 1; return; }
      while (true) {
        skip();
        if (text[pos] !== '"') fail('Expected property name in double quotes');
        parseString();
        skip();
        if (text[pos] !== ':') fail('Expected colon after property name');
        pos += 1;
        parseValue();
        skip();
        if (text[pos] === ',') { pos += 1; continue; }
        if (text[pos] === '}') { pos += 1; return; }
        fail('Expected comma or closing brace');
      }
    }
    if (ch === '[') {
      pos += 1;
      skip();
      if (text[pos] === ']') { pos += 1; return; }
      while (true) {
        parseValue();
        skip();
        if (text[pos] === ',') { pos += 1; continue; }
        if (text[pos] === ']') { pos += 1; return; }
        fail('Expected comma or closing bracket');
      }
    }
    if (ch === '"') { parseString(); return; }
    if (text.startsWith('true', pos)) { pos += 4; return; }
    if (text.startsWith('false', pos)) { pos += 5; return; }
    if (text.startsWith('null', pos)) { pos += 4; return; }
    if (ch === '-' || (ch >= '0' && ch <= '9')) { parseNumber(); return; }
    fail('Unexpected token');
  };
  try {
    parseValue();
    skip();
    if (pos < len) fail('Unexpected content after JSON value');
    return { ok: true };
  } catch (error) {
    if (error instanceof ScanError) return { ok: false, index: error.index, message: error.message };
    return { ok: false, index: pos, message: 'Invalid JSON' };
  }
}

/** JSON Validator: full-height editor with exact line/column diagnostics in the rail (T3). */
export default function JsonValidatorPage({ locale }: PageProps) {
  const tool = useTool('json-validator');
  const c = wsCopy(locale);
  const out = tool.result?.text ?? '';
  const diagnostic = useMemo(() => {
    if (!tool.text.trim()) return { empty: true, valid: false, message: '', line: 0, column: 0, snippet: '', caret: 0 };
    const result = scanJson(tool.text);
    if (result.ok) return { empty: false, valid: true, message: '', line: 0, column: 0, snippet: '', caret: 0 };
    const before = tool.text.slice(0, result.index);
    const lines = before.split(/\r?\n/);
    const line = lines.length;
    const column = lines[lines.length - 1].length + 1;
    const sourceLine = tool.text.split(/\r?\n/)[line - 1] ?? '';
    return { empty: false, valid: false, message: result.message, line, column, snippet: sourceLine.length > 90 ? sourceLine.slice(Math.max(0, column - 45), Math.max(0, column - 45) + 90) : sourceLine, caret: sourceLine.length > 90 ? Math.min(column - 1 - Math.max(0, column - 45), 89) : column - 1 };
  }, [tool.text]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('json-validator')!, locale);
  const valid = diagnostic.valid;
  const lines = tool.text ? tool.text.split(/\r?\n/).length : 0;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false} />
      <ToolStatus tone={tool.error ? 'error' : tool.text.trim() ? (valid ? 'ok' : 'error') : undefined}>
        {tool.error ? tool.error : tool.text.trim() ? (valid ? out || 'Valid JSON' : `${uiText(locale, '无效 JSON', 'Invalid JSON')} · ${uiText(locale, '行', 'line')} ${diagnostic.line} ${uiText(locale, '列', 'column')} ${diagnostic.column}`) : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel
            title="JSON"
            meta={`${lines} ${c.lines}`}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <CodeEditor value={tool.text} onChange={tool.setText} language="json" placeholder={c.inputPlaceholder} ariaLabel="JSON" className="ws-code-editor" />
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.result}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{uiText(locale, '状态', 'Status')}</span><strong style={{ color: !tool.text.trim() ? undefined : valid ? 'var(--success)' : 'var(--danger)' }}>{!tool.text.trim() ? '—' : valid ? uiText(locale, '有效', 'Valid') : uiText(locale, '无效', 'Invalid')}</strong></div>
            <div className="wc-stat"><span>{c.lines}</span><strong>{lines}</strong></div>
          </div>
          {out && <pre className="tk-pre" style={{ padding: '10px 0 0' }}>{out}</pre>}
        </WsSection>
        {!diagnostic.empty && !valid && (
          <WsSection title={uiText(locale, '错误位置', 'Error location')}>
            <ResultRow label={uiText(locale, '行号', 'Line')} value={diagnostic.line} />
            <ResultRow label={uiText(locale, '列号', 'Column')} value={diagnostic.column} />
            <ResultRow label={uiText(locale, '原因', 'Reason')} value={diagnostic.message} mono={false} />
            <pre className="tk-pre" style={{ marginTop: 10, padding: '10px 12px', background: 'var(--field)', borderRadius: 8, overflowX: 'auto' }}>{diagnostic.snippet}{'\n' + ' '.repeat(Math.max(0, diagnostic.caret)) + '^'}</pre>
          </WsSection>
        )}
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{toolDesc(TOOL_MAP.get('json-validator')!, locale)}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
