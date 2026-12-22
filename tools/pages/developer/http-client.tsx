'use client';

import { useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { formatBytes, copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WsEmpty, WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

interface HttpResult {
  status: number;
  statusText: string;
  ms: number;
  bytes: number;
  headers: [string, string][];
  body: string;
}

/** HTTP Client: a real browser fetch request form with status, headers and body response panes. */
export default function HttpClientPage({ locale }: PageProps) {
  const tool = useTool('http-client', { auto: false });
  const c = wsCopy(locale);
  const [method, setMethod] = useState('GET');
  const [headers, setHeaders] = useState('Content-Type: application/json');
  const [body, setBody] = useState('');
  const [resp, setResp] = useState<HttpResult | null>(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const ctrl = useRef<AbortController | null>(null);
  useEffect(() => () => ctrl.current?.abort(), []);
  if (!tool.spec) return <ToolLoading />;

  const send = async () => {
    const url = tool.text.trim();
    if (!url) {
      setErr(uiText(locale, '请输入请求地址', 'Enter a request URL'));
      return;
    }
    ctrl.current?.abort();
    const controller = new AbortController();
    ctrl.current = controller;
    setLoading(true);
    setErr('');
    setResp(null);
    setCopied(false);
    const started = performance.now();
    try {
      const h: Record<string, string> = {};
      for (const raw of headers.split(/\r?\n/)) {
        const line = raw.trim();
        if (!line) continue;
        const idx = line.indexOf(':');
        if (idx <= 0) continue;
        h[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
      }
      const hasBody = method !== 'GET' && method !== 'HEAD' && body.trim() !== '';
      const res = await fetch(url, { method, headers: h, body: hasBody ? body : undefined, signal: controller.signal });
      const text = await res.text();
      const ms = Math.round(performance.now() - started);
      const ct = res.headers.get('content-type') ?? '';
      let display = text;
      if (ct.includes('json') || /^\s*[\[{]/.test(text)) {
        try { display = JSON.stringify(JSON.parse(text), null, 2); } catch { /* keep the raw text */ }
      }
      setResp({
        status: res.status,
        statusText: res.statusText,
        ms,
        bytes: new TextEncoder().encode(text).length,
        headers: Array.from(res.headers.entries()),
        body: display,
      });
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      setErr((e as Error).message || String(e));
    } finally {
      if (ctrl.current === controller) {
        setLoading(false);
        ctrl.current = null;
      }
    }
  };

  const copyBody = async () => {
    if (!resp) return;
    const ok = await copyText(resp.body);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };

  const downloadBody = () => {
    if (!resp) return;
    const json = resp.body.trim().startsWith('{') || resp.body.trim().startsWith('[');
    downloadBlob(new Blob([resp.body], { type: 'text/plain;charset=utf-8' }), json ? 'response.json' : 'response.txt');
  };

  const tone: 'ok' | 'warn' | 'error' | undefined = err ? 'error' : resp ? (resp.status >= 400 ? 'error' : resp.status >= 300 ? 'warn' : 'ok') : undefined;
  const statusText = err
    ? err
    : loading
      ? c.running
      : resp
        ? `${resp.status} ${resp.statusText} · ${resp.ms} ms · ${formatBytes(resp.bytes)}`
        : uiText(locale, '输入地址并发送请求', 'Enter a URL and send a request');

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" onClick={() => void send()} disabled={loading || !tool.text.trim()}>
          <Icon name="play" size={14} />{loading ? c.running : uiText(locale, '发送', 'Send')}
        </button>
      </ToolActions>
      <ToolStatus tone={tone}>{statusText}</ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel title={uiText(locale, '请求', 'Request')} meta={method}>
            <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
                <label className="ws-field" style={{ width: 120, flex: 'none' }}>
                  <span className="ws-field-label">{specText(locale, 'Method')}</span>
                  <select className="ws-select" value={method} onChange={(e) => setMethod(e.target.value)}>
                    {METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </label>
                <label className="ws-field" style={{ flex: 1, minWidth: 0 }}>
                  <span className="ws-field-label">URL</span>
                  <input
                    className="ws-input"
                    type="url"
                    value={tool.text}
                    onChange={(e) => tool.setText(e.target.value)}
                    placeholder="https://api.example.com/items"
                    spellCheck={false}
                    autoComplete="off"
                  />
                </label>
              </div>
              <label className="ws-field">
                <span className="ws-field-label">{uiText(locale, '请求头', 'Headers')}</span>
                <textarea
                  className="ws-input ws-input-area"
                  rows={5}
                  value={headers}
                  onChange={(e) => setHeaders(e.target.value)}
                  placeholder={'Content-Type: application/json'}
                  spellCheck={false}
                />
              </label>
              <label className="ws-field">
                <span className="ws-field-label">{uiText(locale, '请求体', 'Body')}</span>
                <textarea
                  className="ws-input ws-input-area"
                  rows={6}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder='{"key":"value"}'
                  spellCheck={false}
                />
              </label>
              <p className="tk-note" style={{ margin: 0 }}>
                {uiText(locale, '请求直接从浏览器发出，目标站点的 CORS 策略可能会拦截响应。', "Requests are sent directly from your browser; the target site's CORS policy may block the response.")}
              </p>
            </div>
          </WsPanel>
          <WsPanel
            title={uiText(locale, '响应', 'Response')}
            meta={resp ? `${resp.status} · ${resp.ms} ms` : loading ? c.running : undefined}
            tools={resp ? (
              <>
                <button className="ws-icon-btn" type="button" title={copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void copyBody()}>
                  <Icon name={copied ? 'check' : 'copy'} size={15} />
                </button>
                <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={downloadBody}>
                  <Icon name="download" size={15} />
                </button>
              </>
            ) : undefined}
          >
            {resp ? (
              <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="tk-result-grid">
                  <div className="tk-result-tile">
                    <span>{uiText(locale, '状态', 'Status')}</span>
                    <strong>{resp.status} {resp.statusText}</strong>
                    <small>{formatBytes(resp.bytes)}</small>
                  </div>
                  <div className="tk-result-tile">
                    <span>{uiText(locale, '耗时', 'Time')}</span>
                    <strong>{resp.ms} ms</strong>
                    <small>{uiText(locale, '响应头', 'Response headers')}: {resp.headers.length}</small>
                  </div>
                </div>
                <div>
                  <h3 className="label" style={{ margin: '0 0 6px' }}>{uiText(locale, '响应头', 'Response headers')}</h3>
                  <pre className="tk-pre" style={{ border: '1px solid var(--edge)', borderRadius: 10 }}>{resp.headers.map(([k, v]) => `${k}: ${v}`).join('\n') || '—'}</pre>
                </div>
                <div>
                  <h3 className="label" style={{ margin: '0 0 6px' }}>{uiText(locale, '响应体', 'Response body')}</h3>
                  <pre className="tk-pre" style={{ border: '1px solid var(--edge)', borderRadius: 10 }}>{resp.body || '—'}</pre>
                </div>
              </div>
            ) : err ? (
              <div className="tk-empty-hint" style={{ color: 'var(--danger)', overflowWrap: 'anywhere' }}>{err}</div>
            ) : (
              <WsEmpty icon="zap" title={loading ? c.running : c.emptyResultTitle} body={c.emptyResultBody} />
            )}
          </WsPanel>
        </div>
      </div>
    </>
  );
}
