'use client';

import { useMemo } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { formatBytes } from '@/lib/format';
import { Icon } from '@/components/icons';
import { CodeEditor } from '@/components/CodeEditor';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const bytesOf = (value: string) => new TextEncoder().encode(value).length;

function analyze(text: string): { keys: number; depth: number } {
  let keys = 0;
  let depth = 0;
  const walk = (value: unknown, level: number) => {
    depth = Math.max(depth, level);
    if (Array.isArray(value)) {
      value.forEach((item) => walk(item, level + 1));
    } else if (value && typeof value === 'object') {
      const entries = Object.entries(value as Record<string, unknown>);
      keys += entries.length;
      entries.forEach(([, item]) => walk(item, level + 1));
    }
  };
  try { walk(JSON.parse(text), 0); } catch { /* invalid JSON */ }
  return { keys, depth };
}

/** JSON Sort Keys: sort every object level alphabetically (T2). */
export default function JsonSortKeysPage({ locale }: PageProps) {
  const tool = useTool('json-sort-keys');
  const c = wsCopy(locale);
  const out = tool.result?.text ?? '';
  const stats = useMemo(() => analyze(out), [out]);
  const outBytes = useMemo(() => bytesOf(out), [out]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('json-sort-keys')!, locale);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? stats.keys + ' ' + uiText(locale, '个键', 'keys') + ' · ' + uiText(locale, '深度', 'depth') + ' ' + stats.depth : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title="JSON"
            meta={tool.text ? bytesOf(tool.text) + ' B' : undefined}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.reset}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <CodeEditor value={tool.text} onChange={tool.setText} language="json" placeholder={c.inputPlaceholder} ariaLabel="JSON input" className="ws-code-editor" />
          </WsPanel>
          <WsPanel
            title={title}
            meta={out ? outBytes + ' B' : undefined}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            {out ? (
              <CodeEditor value={out} language="json" readOnly ariaLabel={title} className="ws-code-editor" />
            ) : (
              <div className="tk-empty-hint" data-tone={tool.error ? 'error' : undefined}>{tool.error || c.emptyResultTitle}</div>
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '摘要', 'Summary')}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{uiText(locale, '键', 'Keys')}</span><strong>{stats.keys}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '深度', 'Depth')}</span><strong>{stats.depth}</strong></div>
            <div className="wc-stat"><span>{c.result}</span><strong>{formatBytes(outBytes)}</strong></div>
            <div className="wc-stat"><span>{c.lines}</span><strong>{out ? out.split(/\r?\n/).length : 0}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '每一层的对象键都按字母顺序排列，数组顺序保持不变。', 'Object keys are sorted alphabetically at every level; array order is preserved.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
