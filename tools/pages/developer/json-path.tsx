'use client';

import { useMemo } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { CodeEditor } from '@/components/CodeEditor';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { FieldControl, PageProps, ResultPre, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const BOOKSTORE = JSON.stringify({
  store: {
    book: [
      { title: 'Sayings of the Century', author: 'Nigel Rees', price: 8.95 },
      { title: 'Sword of Honour', author: 'Evelyn Waugh', price: 12.99 },
      { title: 'Moby Dick', author: 'Herman Melville', price: 8.99, isbn: '0-553-21311-3' },
    ],
    bicycle: { color: 'red', price: 19.95 },
  },
}, null, 2);

const EXAMPLES = ['$.user.name', '$.user.roles[*]', '$..author', '$.store.book[?(@.price < 10)].title'];

type PathResult = { ok: true; value: unknown; multi: boolean } | { ok: false; error: string };

function parseFilterLiteral(raw: string): unknown {
  const text = raw.trim();
  if (text === 'true') return true;
  if (text === 'false') return false;
  if (text === 'null') return null;
  if (/^-?\d+(\.\d+)?$/.test(text)) return Number(text);
  if ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'"))) return text.slice(1, -1);
  return text;
}

function readPath(node: unknown, expr: string): unknown {
  let rest = expr.trim();
  if (rest.startsWith('@')) rest = rest.slice(1);
  const tokens = rest.match(/\.([A-Za-z_$][\w$]*)|\[['"]([^'"]+)['"]\]/g);
  if (!tokens) return node;
  let current: unknown = node;
  for (const token of tokens) {
    if (current == null) return undefined;
    if (token.startsWith('.')) current = (current as Record<string, unknown>)[token.slice(1)];
    else current = (current as Record<string, unknown>)[token.slice(2, -2)];
  }
  return current;
}

function evalCondition(cond: string, node: unknown): boolean {
  return cond.split('||').some((orPart) => orPart.split('&&').every((piece) => {
    const text = piece.trim().replace(/^\(/, '').replace(/\)$/, '').trim();
    const match = text.match(/^(@(?:\.[A-Za-z_$][\w$]*|\[['"][^'"]+['"]\])*)\s*(===|!==|==|!=|<=|>=|<|>)\s*(.+)$/);
    if (!match) return Boolean(readPath(node, text));
    const left = readPath(node, match[1]);
    const right = parseFilterLiteral(match[3]);
    const op = match[2];
    if (op === '===') return left === right;
    if (op === '!==') return left !== right;
    if (op === '==') return String(left) === String(right);
    if (op === '!=') return String(left) !== String(right);
    const a = Number(left);
    const b = Number(right);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
    if (op === '<') return a < b;
    if (op === '<=') return a <= b;
    if (op === '>') return a > b;
    return a >= b;
  }));
}

function evalJsonPath(root: unknown, rawPath: string): PathResult {
  const path = rawPath.trim();
  if (!path.startsWith('$')) return { ok: false, error: 'Path must start with $' };
  let nodes: unknown[] = [root];
  let multi = false;
  let i = 1;
  while (i < path.length) {
    const ch = path[i];
    if (ch === '.') {
      if (path[i + 1] === '.') {
        i += 2;
        let name = '';
        while (i < path.length && path[i] !== '.' && path[i] !== '[') name += path[i++];
        if (!name) return { ok: false, error: 'Expected a property name after ..' };
        const found: unknown[] = [];
        const walk = (node: unknown) => {
          if (Array.isArray(node)) node.forEach(walk);
          else if (node && typeof node === 'object') {
            for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
              if (key === name) found.push(value);
              walk(value);
            }
          }
        };
        nodes.forEach(walk);
        nodes = found;
        multi = true;
      } else {
        i += 1;
        let name = '';
        while (i < path.length && path[i] !== '.' && path[i] !== '[') name += path[i++];
        if (!name) return { ok: false, error: 'Expected a property name' };
        nodes = nodes.flatMap((node) => (node && typeof node === 'object' && !Array.isArray(node) && Object.prototype.hasOwnProperty.call(node, name) ? [(node as Record<string, unknown>)[name]] : []));
      }
    } else if (ch === '[') {
      const end = path.indexOf(']', i);
      if (end < 0) return { ok: false, error: 'Unclosed [' };
      const expr = path.slice(i + 1, end).trim();
      i = end + 1;
      if (expr === '*') {
        nodes = nodes.flatMap((node) => (Array.isArray(node) ? node : node && typeof node === 'object' ? Object.values(node as Record<string, unknown>) : []));
        multi = true;
      } else if (expr.startsWith('?')) {
        const cond = expr.replace(/^\?\s*/, '').replace(/^\(/, '').replace(/\)$/, '');
        nodes = nodes.flatMap((node) => (Array.isArray(node) ? node : node && typeof node === 'object' ? Object.values(node as Record<string, unknown>) : [])).filter((node) => evalCondition(cond, node));
        multi = true;
      } else if (/^-?\d+$/.test(expr)) {
        const idx = Number(expr);
        nodes = nodes.flatMap((node) => {
          if (!Array.isArray(node)) return [];
          const real = idx < 0 ? node.length + idx : idx;
          return real >= 0 && real < node.length ? [node[real]] : [];
        });
      } else if (expr.includes(':')) {
        const bits = expr.split(':');
        const start = bits[0] ? Number(bits[0]) : undefined;
        const stop = bits[1] ? Number(bits[1]) : undefined;
        const step = bits[2] ? Number(bits[2]) : 1;
        nodes = nodes.flatMap((node) => {
          if (!Array.isArray(node) || !Number.isFinite(step) || step <= 0) return [];
          return node.slice(start, stop).filter((_, index) => index % step === 0);
        });
        multi = true;
      } else if ((expr.startsWith("'") && expr.endsWith("'")) || (expr.startsWith('"') && expr.endsWith('"'))) {
        const key = expr.slice(1, -1);
        nodes = nodes.flatMap((node) => (node && typeof node === 'object' && !Array.isArray(node) && Object.prototype.hasOwnProperty.call(node, key) ? [(node as Record<string, unknown>)[key]] : []));
      } else {
        return { ok: false, error: 'Unsupported bracket expression: ' + expr };
      }
    } else {
      return { ok: false, error: 'Unexpected character: ' + ch };
    }
  }
  if (multi) return { ok: true, value: nodes, multi: true };
  if (nodes.length === 0) return { ok: true, value: undefined, multi: false };
  return { ok: true, value: nodes[0], multi: false };
}

/** JSONPath Tester: JSON editor plus a query rail and result preview (T3). */
export default function JsonPathPage({ locale }: PageProps) {
  const tool = useTool('json-path');
  const c = wsCopy(locale);
  const path = String(tool.opts.path ?? '$.user.name');
  const parsed = useMemo(() => {
    if (!tool.text.trim()) return { ok: true as const, value: null };
    try { return { ok: true as const, value: JSON.parse(tool.text) }; }
    catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) }; }
  }, [tool.text]);
  const evaluation = useMemo(() => {
    if (!parsed.ok) return { error: parsed.error, text: '', matched: false, count: 0 };
    const result = evalJsonPath(parsed.value, path);
    if (!result.ok) return { error: result.error, text: '', matched: false, count: 0 };
    if (result.multi) {
      const list = Array.isArray(result.value) ? result.value : [];
      return { error: '', text: JSON.stringify(list, null, 2), matched: list.length > 0, count: list.length };
    }
    if (result.value === undefined) return { error: '', text: '', matched: false, count: 0 };
    return { error: '', text: JSON.stringify(result.value, null, 2), matched: true, count: 1 };
  }, [parsed, path]);
  if (!tool.spec) return <ToolLoading />;
  const loadBookstore = () => {
    tool.setText(BOOKSTORE);
    tool.setOpt('path', '$.store.book[*].title');
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={evaluation.error || tool.error ? 'error' : evaluation.matched ? 'ok' : 'warn'}>
        {evaluation.error ? evaluation.error : evaluation.matched ? evaluation.count + ' ' + uiText(locale, '个匹配', 'match(es)') : uiText(locale, '没有匹配结果', 'No match')}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel
            title="JSON"
            meta={tool.text ? tool.text.split(/\r?\n/).length + ' ' + c.lines : undefined}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <CodeEditor value={tool.text} onChange={tool.setText} language="json" placeholder={c.inputPlaceholder} ariaLabel="JSON input" className="ws-code-editor" />
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={specText(locale, 'JSONPath')}>
          <FieldControl tool={tool} locale={locale} name="path" />
          <div className="tk-toolbar" style={{ marginTop: 10, gap: 6 }}>
            {EXAMPLES.map((example) => (
              <button key={example} type="button" className="ws-mini-btn" onClick={() => tool.setOpt('path', example)}>{example}</button>
            ))}
          </div>
        </WsSection>
        <WsSection title={c.result}>
          {evaluation.matched ? (
            <pre className="tk-pre">{evaluation.text}</pre>
          ) : (
            <p className="ws-aside-hint">{evaluation.error || uiText(locale, '没有匹配结果。', 'No match.')}</p>
          )}
          <details className="tk-note" style={{ marginTop: 10 }}>
            <summary>{uiText(locale, '引擎原始输出', 'Raw engine output')}</summary>
            <ResultPre>{tool.result?.text ?? tool.error ?? '—'}</ResultPre>
          </details>
        </WsSection>
        <WsSection title={uiText(locale, '示例', 'Examples')}>
          <button className="btn ws-btn-full" type="button" onClick={loadBookstore}>{uiText(locale, '载入书店示例', 'Load bookstore sample')}</button>
          <p className="ws-aside-hint" style={{ marginTop: 8 }}>{uiText(locale, '支持点号、[n]、[*]、[start:end]、.. 递归和 [?(@.field op value)] 过滤。', 'Supports dots, [n], [*], [start:end], .. recursion and [?(@.field op value)] filters.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
