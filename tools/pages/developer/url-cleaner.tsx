'use client';

import { useEffect, useRef } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ResultPre, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const isTracking = (key: string) => key.startsWith('utm_') || key === 'gclid' || key === 'fbclid';

function removedEntries(input: string, stripAll: boolean): [string, string][] {
  try {
    const url = new URL(input.trim());
    return [...url.searchParams.entries()].filter(([key]) => stripAll || isTracking(key));
  } catch {
    return [];
  }
}

/** URL Cleaner: URL field, tracking/strip switch and a list of removed parameters (T5). */
export default function UrlCleanerPage({ locale }: PageProps) {
  const tool = useTool('url-cleaner');
  const c = wsCopy(locale);
  const primed = useRef(false);
  useEffect(() => {
    if (!tool.spec || primed.current) return;
    primed.current = true;
    if (tool.opts.keepParams === undefined) tool.setOpt('keepParams', 'yes');
  }, [tool.spec, tool.opts.keepParams]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('url-cleaner')!, locale);
  const out = tool.result?.text ?? '';
  const keep = String(tool.opts.keepParams ?? 'yes') === 'yes';
  const removed = removedEntries(tool.text, !keep);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={Boolean(out) && !tool.error} export={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? removed.length + ' ' + uiText(locale, '个参数已移除', 'parameters removed') : c.inputPlaceholder}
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
                placeholder="https://a.com/path?utm_source=x&id=3#frag"
                spellCheck={false}
                onChange={(e) => tool.setText(e.target.value)}
              />
            </label>
            <div className="ws-field" style={{ marginTop: 12 }}>
              <span className="ws-field-label">{uiText(locale, '清理方式', 'Clean-up mode')}</span>
              <div className="ws-seg" role="radiogroup" aria-label={uiText(locale, '清理方式', 'Clean-up mode')}>
                <button type="button" role="radio" aria-checked={keep} data-on={keep} className="ws-seg-btn" onClick={() => tool.setOpt('keepParams', 'yes')}>
                  {uiText(locale, '仅移除追踪参数', 'Remove tracking only')}
                </button>
                <button type="button" role="radio" aria-checked={!keep} data-on={!keep} className="ws-seg-btn" onClick={() => tool.setOpt('keepParams', 'no')}>
                  {uiText(locale, '移除全部参数', 'Strip query')}
                </button>
              </div>
            </div>
          </div>
        </Card>
        <Card
          title={uiText(locale, '清理后的链接', 'Clean link (tracking removed)')}
          tools={out && !tool.error ? (
            <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
              <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
            </button>
          ) : undefined}
        >
          {tool.error ? (
            <div className="tk-empty-hint" data-tone="error">{tool.error}</div>
          ) : out ? (
            <ResultPre>{out}</ResultPre>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
        {out && !tool.error ? (
          <Card
            title={uiText(locale, '已移除的参数', 'Removed parameters')}
            meta={String(removed.length)}
            bodyClassName={removed.length ? 'tk-card-body--flush' : undefined}
          >
            {removed.length ? (
              removed.map(([key, value], i) => <ResultRow key={key + '-' + i} label={key} value={value || '—'} />)
            ) : (
              <div className="tk-empty-hint">{uiText(locale, '没有可移除的追踪参数', 'No tracking parameters found')}</div>
            )}
          </Card>
        ) : null}
      </Center>
    </>
  );
}