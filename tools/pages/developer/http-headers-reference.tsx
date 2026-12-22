'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { copyText } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const DESCRIPTIONS: Record<string, [string, string]> = {
  'content-type': ['指明请求体或响应体的媒体类型（MIME），例如 JSON、HTML 或表单。', 'Declares the media type (MIME) of the request or response body, such as JSON, HTML or form data.'],
  'cache-control': ['控制浏览器和代理如何缓存响应，以及缓存多长时间。', 'Controls how browsers and proxies cache the response, and for how long.'],
  etag: ['响应内容的版本指纹，用于条件请求和缓存校验。', 'A version fingerprint of the response used for conditional requests and cache validation.'],
  'strict-transport-security': ['强制浏览器在指定时间内只通过 HTTPS 访问该站点。', 'Forces the browser to use HTTPS only for this site for a set period.'],
  'x-content-type-options': ['禁止浏览器猜测 MIME 类型，降低 XSS 风险。', 'Stops the browser from MIME-sniffing responses, reducing XSS risk.'],
  'referrer-policy': ['控制跳转时发送多少 Referer 信息。', 'Controls how much referrer information is sent with requests.'],
  'content-security-policy': ['限制页面可加载的脚本、样式、图片等来源，防御 XSS。', 'Restricts which sources the page may load scripts, styles and images from, defending against XSS.'],
  'access-control-allow-origin': ['CORS 响应头，声明允许跨域读取响应的来源。', 'CORS header that declares which origins may read the response.'],
  'set-cookie': ['让服务器向浏览器写入 Cookie，可带 HttpOnly、Secure 和 SameSite 属性。', 'Lets the server store a cookie in the browser, optionally with HttpOnly, Secure and SameSite.'],
};

/** HTTP Headers Reference: searchable list of common headers with descriptions and sample values (T5). */
export default function HttpHeadersReferencePage({ locale }: PageProps) {
  const tool = useTool('http-headers-reference', { auto: false });
  const c = wsCopy(locale);
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState('');
  useEffect(() => {
    if (tool.spec) void tool.run();
    // The spec's input is a static text list; run it once the spec is loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool.spec]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('http-headers-reference')!, locale);
  const rows = (tool.result?.text ?? '')
    .split('\n')
    .map((line) => {
      const idx = line.indexOf(': ');
      return idx > 0 ? { name: line.slice(0, idx), value: line.slice(idx + 2) } : null;
    })
    .filter((row): row is { name: string; value: string } => Boolean(row));
  const descOf = (name: string) => {
    const pair = DESCRIPTIONS[name.toLowerCase()];
    return pair ? uiText(locale, pair[0], pair[1]) : '';
  };
  const needle = query.trim().toLowerCase();
  const shown = rows.filter((row) => {
    if (!needle) return true;
    return row.name.toLowerCase().includes(needle)
      || row.value.toLowerCase().includes(needle)
      || descOf(row.name).toLowerCase().includes(needle);
  });
  const copyName = async (name: string) => {
    const done = await copyText(name);
    if (done) {
      setCopied(name);
      window.setTimeout(() => setCopied((cur) => (cur === name ? '' : cur)), 1400);
    }
  };
  return (
    <>
      <ToolActions tool={tool} locale={locale} />
      <ToolStatus tone={tool.error ? 'error' : rows.length ? 'ok' : undefined}>
        {tool.error ? tool.error : rows.length ? `${shown.length} / ${rows.length}` : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={title} meta={`${rows.length}`}>
          <label className="ws-field">
            <span className="ws-field-label">{uiText(locale, '搜索请求头', 'Search headers')}</span>
            <input
              className="ws-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="content-type"
              spellCheck={false}
              autoComplete="off"
            />
          </label>
        </Card>
        <Card title={c.result} meta={`${shown.length} / ${rows.length}`}>
          {shown.length ? (
            shown.map((row) => {
              const desc = descOf(row.name);
              return (
                <div key={row.name} style={{ padding: '12px 14px', borderBottom: '1px solid var(--edge)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <strong className="mono" style={{ flex: 1, minWidth: 0, fontSize: 13.5, overflowWrap: 'anywhere' }}>{row.name}</strong>
                    <button
                      className="ws-icon-btn"
                      type="button"
                      title={copied === row.name ? c.copied : c.copy}
                      aria-label={c.copy}
                      onClick={() => void copyName(row.name)}
                    >
                      <Icon name={copied === row.name ? 'check' : 'copy'} size={14} />
                    </button>
                  </div>
                  {desc ? <p className="tk-note" style={{ margin: '0 0 6px' }}>{desc}</p> : null}
                  <code style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: 12, lineHeight: 1.55, color: 'var(--ink-3)', overflowWrap: 'anywhere' }}>
                    {row.name}: {row.value}
                  </code>
                </div>
              );
            })
          ) : (
            <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultTitle}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
