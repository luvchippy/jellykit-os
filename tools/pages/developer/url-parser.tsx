'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface Parsed { head: Record<string, string>; params: [string, string][]; }

function parse(out: string): Parsed {
  const head: Record<string, string> = {};
  const params: [string, string][] = [];
  let inParams = false;
  for (const line of out.split('\n')) {
    if (!line.trim()) { inParams = true; continue; }
    if (inParams) {
      const m = line.match(/^\s{2}(.*?) = (.*)$/);
      if (m) params.push([m[1], m[2]]);
      continue;
    }
    const at = line.indexOf(':');
    if (at > 0) head[line.slice(0, at)] = line.slice(at + 1).trim();
  }
  return { head, params };
}

/** URL Parser: pasted URL breaks into protocol/host/path/hash tiles and a query table (T5). */
export default function UrlParserPage({ locale }: PageProps) {
  const tool = useTool('url-parser');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('url-parser')!, locale);
  const out = tool.result?.text ?? '';
  const parsed = parse(out);
  const valid = Boolean(out) && Boolean(parsed.head.host);
  const port = !parsed.head.port || parsed.head.port === '(default)' ? uiText(locale, '默认端口', 'Default port') : parsed.head.port;
  const tiles: [string, string][] = valid ? [
    [uiText(locale, '协议', 'Protocol'), parsed.head.protocol || '—'],
    [uiText(locale, '主机', 'Host'), parsed.head.host || '—'],
    [uiText(locale, '主机名', 'Hostname'), parsed.head.hostname || '—'],
    [uiText(locale, '端口', 'Port'), port],
    [uiText(locale, '路径', 'Path'), parsed.head.pathname || '—'],
    [uiText(locale, '查询字符串', 'Query'), parsed.head.search || '—'],
    [uiText(locale, '片段', 'Hash'), parsed.head.hash || '—'],
  ] : [];
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={valid} export={false} />
      <ToolStatus tone={tool.error ? 'error' : valid ? 'ok' : undefined}>
        {tool.error ? tool.error : valid ? parsed.head.protocol + '//' + parsed.head.host + (parsed.head.pathname ?? '') : c.inputPlaceholder}
      </ToolStatus>
      <Center>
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
              <span className="ws-field-label">{specText(locale, 'URL')}</span>
              <input
                className="ws-input mono"
                type="text"
                value={tool.text}
                placeholder="https://user:pass@example.com:8080/a/b?x=1&y=2#top"
                spellCheck={false}
                onChange={(e) => tool.setText(e.target.value)}
              />
            </label>
          </div>
        </Card>
        <Card title={c.result} meta={valid ? parsed.head.hostname : undefined} bodyClassName={valid ? 'tk-card-body--pad' : undefined}>
          {tool.error ? (
            <div className="tk-empty-hint" data-tone="error">{tool.error}</div>
          ) : valid ? (
            <div className="tk-result-grid">
              {tiles.map(([label, value]) => (
                <div key={label} className="tk-result-tile">
                  <span>{label}</span>
                  <strong className="mono">{value}</strong>
                </div>
              ))}
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
        {valid ? (
          <Card
            title={uiText(locale, '查询参数', 'Parameters')}
            meta={String(parsed.params.length)}
            bodyClassName={parsed.params.length ? 'tk-card-body--flush' : undefined}
          >
            {parsed.params.length ? (
              parsed.params.map(([key, value], i) => <ResultRow key={key + '-' + i} label={key} value={value || '—'} />)
            ) : (
              <div className="tk-empty-hint">{uiText(locale, '没有查询参数', 'No query parameters')}</div>
            )}
          </Card>
        ) : null}
      </Center>
    </>
  );
}