'use client';

import { useMemo, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { toolDesc, toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { CodeEditor } from '@/components/CodeEditor';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function analyze(value: unknown) {
  let keys = 0; let objects = 0; let arrays = 0; let values = 0; let maxDepth = 0;
  const walk = (node: unknown, depth: number) => {
    maxDepth = Math.max(maxDepth, depth);
    if (Array.isArray(node)) { arrays += 1; node.forEach((item) => walk(item, depth + 1)); }
    else if (node && typeof node === 'object') {
      objects += 1;
      const entries = Object.entries(node as Record<string, unknown>);
      keys += entries.length;
      entries.forEach(([, child]) => walk(child, depth + 1));
    } else values += 1;
  };
  walk(value, 0);
  return { keys, objects, arrays, values, depth: maxDepth };
}

function JsonTree({ value, name, depth = 0 }: { value: unknown; name?: string; depth?: number }) {
  if (Array.isArray(value)) {
    return (
      <details className="jt-node" open={depth < 2}>
        <summary><span className="jt-key">{name ?? 'root'}</span><span className="jt-meta">Array({value.length})</span></summary>
        <div className="jt-children">{value.map((item, i) => <JsonTree key={i} value={item} name={String(i)} depth={depth + 1} />)}</div>
      </details>
    );
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    return (
      <details className="jt-node" open={depth < 2}>
        <summary><span className="jt-key">{name ?? 'root'}</span><span className="jt-meta">{'{…}'} · {entries.length}</span></summary>
        <div className="jt-children">{entries.map(([k, v]) => <JsonTree key={k} value={v} name={k} depth={depth + 1} />)}</div>
      </details>
    );
  }
  return <div className="jt-leaf"><span className="jt-key">{name ?? 'value'}</span><span className="jt-val">{String(JSON.stringify(value))}</span></div>;
}

/** JSON Studio: one tabbed editor for input, formatted view, tree and minified output with live stats (T3). */
export default function JsonStudioPage({ locale }: PageProps) {
  const tool = useTool('json-studio');
  const c = wsCopy(locale);
  const [tab, setTab] = useState<'formatted' | 'editor' | 'tree' | 'minified'>('formatted');
  const out = tool.result?.text ?? '';
  const parsed = useMemo(() => {
    if (!tool.text.trim()) return { ok: true, empty: true, value: null as unknown, error: '' };
    try { return { ok: true, empty: false, value: JSON.parse(tool.text) as unknown, error: '' }; }
    catch (error) { return { ok: false, empty: false, value: null as unknown, error: error instanceof Error ? error.message : String(error) }; }
  }, [tool.text]);
  const minified = useMemo(() => (parsed.ok && !parsed.empty ? JSON.stringify(parsed.value) : ''), [parsed]);
  const stats = useMemo(() => (parsed.ok && !parsed.empty ? analyze(parsed.value) : null), [parsed]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('json-studio')!, locale);
  const bytes = new TextEncoder().encode(tool.text).length;
  const valid = parsed.ok && !parsed.empty;
  const applyBeautify = () => { if (out) tool.setText(out); };
  const applyMinify = () => { if (minified) tool.setText(minified); };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error || !parsed.ok ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : !parsed.ok ? `${uiText(locale, '无效 JSON', 'Invalid JSON')} · ${parsed.error}` : out ? `${stats?.keys ?? 0} ${uiText(locale, '个键', 'keys')} · ${bytes} ${uiText(locale, '字节', 'bytes')}` : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel
            title={title}
            meta={`${tool.text ? tool.text.split(/\r?\n/).length : 0} ${c.lines}`}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <div className="json-tabs" role="tablist">
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'formatted'} data-active={tab === 'formatted'} onClick={() => setTab('formatted')}>{uiText(locale, '格式化', 'Formatted')}</button>
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'editor'} data-active={tab === 'editor'} onClick={() => setTab('editor')}>{uiText(locale, '编辑器', 'Editor')}</button>
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'tree'} data-active={tab === 'tree'} onClick={() => setTab('tree')}>{uiText(locale, '树形', 'Tree')}</button>
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'minified'} data-active={tab === 'minified'} onClick={() => setTab('minified')}>{uiText(locale, '压缩', 'Minified')}</button>
            </div>
            <div className="json-body">
              {tab === 'formatted' && (out ? <CodeEditor value={out} language="json" readOnly wrap ariaLabel={title} className="ws-code-editor" /> : <div className="tk-empty-hint">{parsed.error || c.emptyResultTitle}</div>)}
              {tab === 'editor' && <CodeEditor value={tool.text} onChange={tool.setText} language="json" placeholder={c.inputPlaceholder} ariaLabel="JSON" className="ws-code-editor" />}
              {tab === 'tree' && (valid ? <div className="json-tree"><JsonTree value={parsed.value} /></div> : <div className="tk-empty-hint">{parsed.error || c.emptyResultTitle}</div>)}
              {tab === 'minified' && (minified ? <CodeEditor value={minified} language="json" readOnly wrap ariaLabel="Minified JSON" className="ws-code-editor" /> : <div className="tk-empty-hint">{parsed.error || c.emptyResultTitle}</div>)}
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.result}>
          {stats ? (
            <div className="wc-grid">
              <div className="wc-stat"><span>{uiText(locale, '字节', 'Bytes')}</span><strong>{bytes}</strong></div>
              <div className="wc-stat"><span>{uiText(locale, '深度', 'Depth')}</span><strong>{stats.depth}</strong></div>
              <div className="wc-stat"><span>{uiText(locale, '键', 'Keys')}</span><strong>{stats.keys}</strong></div>
              <div className="wc-stat"><span>{uiText(locale, '对象', 'Objects')}</span><strong>{stats.objects}</strong></div>
              <div className="wc-stat"><span>{uiText(locale, '数组', 'Arrays')}</span><strong>{stats.arrays}</strong></div>
              <div className="wc-stat"><span>{uiText(locale, '值', 'Values')}</span><strong>{stats.values}</strong></div>
            </div>
          ) : <p className="ws-aside-hint">{!parsed.ok ? parsed.error : c.emptyResultBody}</p>}
        </WsSection>
        <WsSection title={c.actions}>
          <div className="json-actions">
            <button className="btn" type="button" disabled={!out} onClick={applyBeautify}>{uiText(locale, '美化', 'Beautify')}</button>
            <button className="btn" type="button" disabled={!minified} onClick={applyMinify}>{uiText(locale, '压缩', 'Minify')}</button>
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{toolDesc(TOOL_MAP.get('json-studio')!, locale)}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
