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

function JsonTree({ value, name, depth = 0, openDepth = 2 }: { value: unknown; name?: string; depth?: number; openDepth?: number }) {
  if (Array.isArray(value)) {
    return (
      <details className="jt-node" open={depth < openDepth}>
        <summary><span className="jt-key">{name ?? 'root'}</span><span className="jt-meta">Array({value.length})</span></summary>
        <div className="jt-children">{value.map((item, i) => <JsonTree key={i} value={item} name={String(i)} depth={depth + 1} openDepth={openDepth} />)}</div>
      </details>
    );
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    return (
      <details className="jt-node" open={depth < openDepth}>
        <summary><span className="jt-key">{name ?? 'root'}</span><span className="jt-meta">{'{…}'} · {entries.length}</span></summary>
        <div className="jt-children">{entries.map(([k, v]) => <JsonTree key={k} value={v} name={k} depth={depth + 1} openDepth={openDepth} />)}</div>
      </details>
    );
  }
  return <div className="jt-leaf"><span className="jt-key">{name ?? 'value'}</span><span className="jt-val">{String(JSON.stringify(value))}</span></div>;
}

/** JSON Viewer: collapsible tree of the parsed result, with raw/editor tabs and expand controls (T3). */
export default function JsonViewerPage({ locale }: PageProps) {
  const tool = useTool('json-viewer');
  const c = wsCopy(locale);
  const [tab, setTab] = useState<'tree' | 'editor' | 'raw'>('tree');
  const [openDepth, setOpenDepth] = useState(2);
  const [treeKey, setTreeKey] = useState(0);
  const out = tool.result?.text ?? '';
  const parsed = useMemo(() => {
    if (!out) return { ok: false, value: null as unknown, error: '' };
    try { return { ok: true, value: JSON.parse(out) as unknown, error: '' }; }
    catch (error) { return { ok: false, value: null as unknown, error: error instanceof Error ? error.message : String(error) }; }
  }, [out]);
  const stats = useMemo(() => (parsed.ok ? analyze(parsed.value) : null), [parsed]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('json-viewer')!, locale);
  const expand = (depth: number) => { setOpenDepth(depth); setTreeKey((key) => key + 1); };
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `${stats?.keys ?? 0} ${uiText(locale, '个键', 'keys')} · ${uiText(locale, '深度', 'depth')} ${stats?.depth ?? 0} · ${stats?.objects ?? 0} ${uiText(locale, '个对象', 'objects')} · ${stats?.arrays ?? 0} ${uiText(locale, '个数组', 'arrays')}` : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes ws-panes--single">
          <WsPanel
            title={title}
            meta={tool.text ? `${tool.text.split(/\r?\n/).length} ${c.lines}` : undefined}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <div className="json-tabs" role="tablist">
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'tree'} data-active={tab === 'tree'} onClick={() => setTab('tree')}>{uiText(locale, '树形', 'Tree')}</button>
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'editor'} data-active={tab === 'editor'} onClick={() => setTab('editor')}>{uiText(locale, '编辑器', 'Editor')}</button>
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'raw'} data-active={tab === 'raw'} onClick={() => setTab('raw')}>{uiText(locale, '原始输出', 'Raw')}</button>
            </div>
            <div className="json-body">
              {tab === 'tree' && (tool.error ? <div className="tk-empty-hint" style={{ color: 'var(--danger)' }}>{tool.error}</div> : parsed.ok ? <div className="json-tree" key={treeKey}><JsonTree value={parsed.value} openDepth={openDepth} /></div> : <div className="tk-empty-hint">{c.emptyResultBody}</div>)}
              {tab === 'editor' && <CodeEditor value={tool.text} onChange={tool.setText} language="json" placeholder={c.inputPlaceholder} ariaLabel="JSON" className="ws-code-editor" />}
              {tab === 'raw' && (out ? <CodeEditor value={out} language="json" readOnly wrap ariaLabel="Raw JSON" className="ws-code-editor" /> : <div className="tk-empty-hint">{tool.error || c.emptyResultTitle}</div>)}
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '树形视图', 'Tree view')}>
          <div className="json-actions">
            <button className="btn" type="button" disabled={!parsed.ok} onClick={() => expand(99)}>{uiText(locale, '全部展开', 'Expand all')}</button>
            <button className="btn" type="button" disabled={!parsed.ok} onClick={() => expand(0)}>{uiText(locale, '全部收起', 'Collapse all')}</button>
          </div>
        </WsSection>
        <WsSection title={c.result}>
          {stats ? (
            <div className="wc-grid">
              <div className="wc-stat"><span>{uiText(locale, '键', 'Keys')}</span><strong>{stats.keys}</strong></div>
              <div className="wc-stat"><span>{uiText(locale, '深度', 'Depth')}</span><strong>{stats.depth}</strong></div>
              <div className="wc-stat"><span>{uiText(locale, '对象', 'Objects')}</span><strong>{stats.objects}</strong></div>
              <div className="wc-stat"><span>{uiText(locale, '数组', 'Arrays')}</span><strong>{stats.arrays}</strong></div>
              <div className="wc-stat"><span>{uiText(locale, '值', 'Values')}</span><strong>{stats.values}</strong></div>
              <div className="wc-stat"><span>{uiText(locale, '字节', 'Bytes')}</span><strong>{new TextEncoder().encode(out).length}</strong></div>
            </div>
          ) : <p className="ws-aside-hint">{tool.error ? tool.error : c.emptyResultBody}</p>}
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{toolDesc(TOOL_MAP.get('json-viewer')!, locale)}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
