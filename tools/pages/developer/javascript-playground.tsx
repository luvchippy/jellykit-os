'use client';

import { useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { CodeEditor } from '@/components/CodeEditor';
import { WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface LogEntry {
  type: 'log' | 'info' | 'warn' | 'error';
  text: string;
}

const TIMEOUT_MS = 5000;

function safeString(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'undefined') return 'undefined';
  if (typeof value === 'bigint') return value.toString() + 'n';
  if (typeof value === 'symbol') return value.toString();
  if (typeof value === 'function') return '[Function ' + (value.name || 'anonymous') + ']';
  if (value instanceof Error) return value.stack || (value.name + ': ' + value.message);
  if (value === null) return 'null';
  if (typeof value === 'object') {
    try {
      const seen = new WeakSet<object>();
      return JSON.stringify(value, (_key, item: unknown) => {
        if (typeof item === 'object' && item !== null) {
          if (seen.has(item)) return '[Circular]';
          seen.add(item);
        }
        if (typeof item === 'bigint') return item.toString() + 'n';
        return item;
      }, 2);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

const formatArgs = (args: unknown[]) => args.map((arg) => safeString(arg)).join(' ');

/** JavaScript Playground: code editor on the left, captured console on the right. */
export default function JavaScriptPlaygroundPage({ locale }: PageProps) {
  const tool = useTool('javascript-playground', { auto: false });
  const c = wsCopy(locale);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [returnValue, setReturnValue] = useState<string | null>(null);
  const [runError, setRunError] = useState('');
  const [running, setRunning] = useState(false);
  const [ran, setRan] = useState(false);
  const [copied, setCopied] = useState(false);
  const runToken = useRef(0);
  const logsRef = useRef<LogEntry[]>([]);

  const runCode = async () => {
    const mine = ++runToken.current;
    logsRef.current = [];
    setLogs([]);
    setReturnValue(null);
    setRunError('');
    setRunning(true);
    setRan(true);
    const push = (type: LogEntry['type'], args: unknown[]) => {
      if (runToken.current !== mine) return;
      const entry: LogEntry = { type, text: formatArgs(args) };
      logsRef.current = [...logsRef.current, entry];
      setLogs(logsRef.current);
    };
    const sandboxConsole = {
      log: (...args: unknown[]) => push('log', args),
      info: (...args: unknown[]) => push('info', args),
      debug: (...args: unknown[]) => push('log', args),
      warn: (...args: unknown[]) => push('warn', args),
      error: (...args: unknown[]) => push('error', args),
      table: (value: unknown) => push('log', [value]),
      dir: (value: unknown) => push('log', [value]),
      trace: (...args: unknown[]) => push('log', ['Trace:', ...args]),
      assert: (condition: unknown, ...args: unknown[]) => { if (!condition) push('error', ['Assertion failed', ...args]); },
      clear: () => { logsRef.current = []; setLogs([]); },
      time: () => undefined,
      timeEnd: () => undefined,
    };
    const blockedFetch = (..._args: unknown[]): Promise<never> => Promise.reject(new Error('fetch is disabled in this playground (no network access).'));
    const networkError = (name: string): never => { throw new Error(name + ' is disabled in this playground (no network access).'); };
    function XMLHttpRequest(): never { return networkError('XMLHttpRequest'); }
    function WebSocket(): never { return networkError('WebSocket'); }
    function EventSource(): never { return networkError('EventSource'); }
    const sandboxNavigator = { userAgent: 'jellykit-playground', language: 'en', sendBeacon: () => false };
    const sandboxWindow: Record<string, unknown> = {
      console: sandboxConsole,
      fetch: blockedFetch,
      setTimeout: (fn: (...args: unknown[]) => void, ms?: number, ...args: unknown[]) => window.setTimeout(() => fn(...args), ms),
      clearTimeout: (id: number) => window.clearTimeout(id),
      setInterval: (fn: (...args: unknown[]) => void, ms?: number, ...args: unknown[]) => window.setInterval(() => fn(...args), ms),
      clearInterval: (id: number) => window.clearInterval(id),
      navigator: sandboxNavigator,
      alert: (message: unknown) => push('info', ['[alert]', message]),
      confirm: () => false,
      prompt: () => null,
      open: () => null,
      location: undefined,
      document: undefined,
    };
    try {
      const fn = new Function(
        'console', 'fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'navigator', 'document', 'window', 'self', 'globalThis', 'localStorage', 'sessionStorage', 'alert', 'confirm', 'prompt', 'open',
        '"use strict"; return (async () => {\n' + tool.text + '\n})();',
      );
      const execution = fn(
        sandboxConsole, blockedFetch, XMLHttpRequest, WebSocket, EventSource, sandboxNavigator,
        undefined, sandboxWindow, sandboxWindow, sandboxWindow, undefined, undefined,
        sandboxConsole.log, () => false, () => null, () => null,
      ) as Promise<unknown>;
      const result = await Promise.race([
        Promise.resolve(execution),
        new Promise<never>((_, reject) => window.setTimeout(() => reject(new Error('Execution timed out after ' + TIMEOUT_MS + ' ms')), TIMEOUT_MS)),
      ]);
      if (runToken.current === mine) setReturnValue(safeString(result));
    } catch (error) {
      const message = error instanceof Error ? (error.name + ': ' + error.message) : String(error);
      if (runToken.current === mine) {
        setRunError(message);
        push('error', [message]);
      }
    } finally {
      if (runToken.current === mine) setRunning(false);
    }
  };

  const buildOutput = () => {
    const parts = logsRef.current.map((entry) => (entry.type === 'error' ? '✕ ' : entry.type === 'warn' ? '⚠ ' : '› ') + entry.text);
    if (returnValue !== null) parts.push('← ' + returnValue);
    return parts.join('\n');
  };
  const copyOutput = async () => {
    const text = buildOutput();
    if (!text) return;
    const ok = await copyText(text);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };
  const exportOutput = () => {
    const text = buildOutput();
    if (text) downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), 'playground-output.txt');
  };

  if (!tool.spec) return <ToolLoading />;
  const outputText = buildOutput();
  const statusText = runError
    ? runError
    : running
      ? c.running
      : ran
        ? logs.length + ' ' + uiText(locale, '条输出', 'log entries') + (returnValue !== null ? ' · ' + returnValue.slice(0, 80) : '')
        : uiText(locale, '点击运行执行代码；fetch / XHR / WebSocket 已禁用', 'Press Run to execute; fetch / XHR / WebSocket are disabled');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" disabled={running} onClick={() => void runCode()}>
          <Icon name="play" size={14} />{running ? c.running : uiText(locale, '运行', 'Run')}
        </button>
        <button className="ws-act ws-act-copy" type="button" disabled={!outputText} onClick={() => void copyOutput()}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
        </button>
        <button className="ws-act" type="button" disabled={!outputText} onClick={exportOutput}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={runError ? 'error' : ran && !running ? 'ok' : undefined}>{statusText}</ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title="JavaScript"
            meta={tool.text ? tool.text.split(/\r?\n/).length + ' ' + c.lines : undefined}
            tools={(
              <>
                <button className="ws-mini-btn" type="button" disabled={running} onClick={() => void runCode()}>
                  <Icon name="play" size={13} />{running ? c.running : uiText(locale, '运行', 'Run')}
                </button>
                <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.reset(); logsRef.current = []; setLogs([]); setReturnValue(null); setRunError(''); setRan(false); }}>
                  <Icon name="close" size={15} />
                </button>
              </>
            )}
          >
            <CodeEditor value={tool.text} onChange={tool.setText} language="javascript" placeholder={c.inputPlaceholder} ariaLabel="JavaScript code" className="ws-code-editor" />
          </WsPanel>
          <WsPanel title={uiText(locale, '控制台', 'Console')} meta={logs.length ? logs.length + ' ' + uiText(locale, '条', 'entries') : undefined}>
            <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: '12px 14px' }}>
              {!ran ? (
                <div className="tk-empty-hint">{uiText(locale, '按「运行」查看 console 输出和返回值。', 'Press Run to see console output and the return value.')}</div>
              ) : (
                <>
                  {logs.length === 0 && returnValue === null && !runError ? (
                    <div className="tk-empty-hint">{uiText(locale, '没有输出', 'No output')}</div>
                  ) : null}
                  {logs.map((entry, index) => (
                    <div
                      key={index}
                      className="mono"
                      style={{
                        whiteSpace: 'pre-wrap',
                        overflowWrap: 'anywhere',
                        fontSize: 12.5,
                        lineHeight: 1.6,
                        padding: '2px 0',
                        color: entry.type === 'error' ? 'var(--danger)' : entry.type === 'warn' ? 'var(--warning)' : 'var(--ink)',
                      }}
                    >
                      <span style={{ color: 'var(--ink-4)', marginRight: 6 }}>{entry.type === 'error' ? '✕' : entry.type === 'warn' ? '⚠' : '›'}</span>
                      {entry.text}
                    </div>
                  ))}
                  {returnValue !== null ? (
                    <div
                      className="mono"
                      style={{
                        marginTop: 8,
                        paddingTop: 8,
                        borderTop: '1px solid var(--edge)',
                        whiteSpace: 'pre-wrap',
                        overflowWrap: 'anywhere',
                        fontSize: 12.5,
                        lineHeight: 1.6,
                        color: 'var(--accent)',
                      }}
                    >
                      <span style={{ color: 'var(--ink-4)', marginRight: 6 }}>←</span>{returnValue}
                    </div>
                  ) : null}
                </>
              )}
            </div>
          </WsPanel>
        </div>
      </div>
    </>
  );
}
