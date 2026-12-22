'use client';

import { useMemo } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { WsPanel } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const lines = (value: string) => (value ? value.split(/\r?\n/).length : 0);

function queryPairs(input: string): [string, string][] {
  const q = input.indexOf('?');
  if (q < 0) return [];
  const raw = input.slice(q + 1).split('#')[0];
  if (!raw) return [];
  return raw.split('&').filter(Boolean).map((part) => {
    const eq = part.indexOf('=');
    const key = eq >= 0 ? part.slice(0, eq) : part;
    const value = eq >= 0 ? part.slice(eq + 1) : '';
    const decode = (s: string) => { try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch { return s; } };
    return [decode(key), decode(value)];
  });
}

/** URL Encoder: dual-pane percent-encoding with a live query-string breakdown (T4). */
export default function UrlEncoderPage({ locale }: PageProps) {
  const tool = useTool('url-encoder');
  const c = wsCopy(locale);
  const params = useMemo(() => queryPairs(tool.text), [tool.text]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('url-encoder')!, locale);
  const out = tool.result?.text ?? '';
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? [...tool.text].length + ' → ' + [...out].length + ' ' + c.chars : c.inputPlaceholder}
      </ToolStatus>
      <div className="ws-main">
        <div className="t4-wrap">
          <div className="t4-toolbar">
            <span className="ws-panel-meta">{params.length ? params.length + ' ' + uiText(locale, '个查询参数', 'query parameters') : uiText(locale, '输入含查询字符串的链接可预览参数', 'Include a query string to preview its parameters')}</span>
            <button className="btn t4-use" type="button" disabled={!out} onClick={() => { if (out) tool.setText(out); }}>{uiText(locale, '把输出作为输入', 'Use output as input')}</button>
          </div>
          <div className="t4-grid">
            <WsPanel
              title={specText(locale, 'Text')}
              meta={lines(tool.text) + ' ' + c.lines}
              tools={tool.text ? (
                <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                  <Icon name="close" size={15} />
                </button>
              ) : undefined}
            >
              <textarea
                className="t4-textarea"
                aria-label={specText(locale, 'Text')}
                placeholder="https://a.com/?q=hello world"
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                spellCheck={false}
                wrap="off"
              />
            </WsPanel>
            <WsPanel
              title={title}
              meta={lines(out) + ' ' + c.lines}
              tools={out ? (
                <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                  <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
                </button>
              ) : undefined}
            >
              {tool.error ? (
                <div className="ws-result-pad"><div className="notice" data-tone="error">{tool.error}</div></div>
              ) : (
                <textarea className="t4-textarea" readOnly aria-label={title} value={out} placeholder={c.emptyResultTitle} spellCheck={false} wrap="off" />
              )}
            </WsPanel>
          </div>
        </div>
      </div>
    </>
  );
}