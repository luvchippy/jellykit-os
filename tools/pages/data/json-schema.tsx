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

function countNodes(value: unknown): { nodes: number; properties: number; required: number } {
  let nodes = 0;
  let properties = 0;
  let required = 0;
  const walk = (node: unknown) => {
    nodes += 1;
    if (node && typeof node === 'object') {
      const record = node as Record<string, unknown>;
      if (record.properties && typeof record.properties === 'object') {
        const props = Object.values(record.properties as Record<string, unknown>);
        properties += props.length;
        props.forEach(walk);
      }
      if (Array.isArray(record.items)) record.items.forEach(walk);
      else if (record.items && typeof record.items === 'object') walk(record.items);
    }
  };
  walk(value);
  if (value && typeof value === 'object') {
    const root = value as Record<string, unknown>;
    if (Array.isArray(root.required)) required = root.required.length;
  }
  return { nodes, properties, required };
}

/** JSON Schema Generator: sample editor on one side of a tabbed editor, inferred schema output (T3). */
export default function JsonSchemaPage({ locale }: PageProps) {
  const tool = useTool('json-schema');
  const c = wsCopy(locale);
  const [tab, setTab] = useState<'schema' | 'input'>('schema');
  const out = tool.result?.text ?? '';
  const stats = useMemo(() => {
    if (!out) return null;
    try { return countNodes(JSON.parse(out)); } catch { return null; }
  }, [out]);
  const rootType = useMemo(() => {
    if (!out) return '';
    try { return String((JSON.parse(out) as Record<string, unknown>).type ?? ''); } catch { return ''; }
  }, [out]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('json-schema')!, locale);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : out ? `${rootType || 'JSON'} · ${stats?.properties ?? 0} ${uiText(locale, '个属性', 'properties')} · ${stats?.required ?? 0} ${uiText(locale, '个必填', 'required')}` : c.emptyResultTitle}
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
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'schema'} data-active={tab === 'schema'} onClick={() => setTab('schema')}>Schema</button>
              <button className="json-tab" type="button" role="tab" aria-selected={tab === 'input'} data-active={tab === 'input'} onClick={() => setTab('input')}>{c.input}</button>
            </div>
            <div className="json-body">
              {tab === 'schema' && (out ? <CodeEditor value={out} language="json" readOnly wrap ariaLabel="JSON Schema" className="ws-code-editor" /> : <div className="tk-empty-hint">{tool.error ? tool.error : c.emptyResultTitle}</div>)}
              {tab === 'input' && <CodeEditor value={tool.text} onChange={tool.setText} language="json" placeholder={c.inputPlaceholder} ariaLabel="JSON" className="ws-code-editor" />}
            </div>
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.result}>
          {stats ? (
            <div className="wc-grid">
              <div className="wc-stat"><span>{uiText(locale, '根类型', 'Root type')}</span><strong>{rootType || '—'}</strong></div>
              <div className="wc-stat"><span>{uiText(locale, '属性数', 'Properties')}</span><strong>{stats.properties}</strong></div>
              <div className="wc-stat"><span>{uiText(locale, '必填项', 'Required')}</span><strong>{stats.required}</strong></div>
              <div className="wc-stat"><span>{uiText(locale, '节点数', 'Nodes')}</span><strong>{stats.nodes}</strong></div>
            </div>
          ) : <p className="ws-aside-hint">{tool.error ? tool.error : c.emptyResultBody}</p>}
        </WsSection>
        <WsSection title={c.actions}>
          <div className="json-actions">
            <button className="btn" type="button" disabled={!out} onClick={() => void tool.copyResult()}><Icon name={tool.copied ? 'check' : 'copy'} size={14} />{tool.copied ? c.copied : c.copy}</button>
            <button className="btn" type="button" disabled={!out} onClick={tool.downloadResult}><Icon name="download" size={14} />{c.export}</button>
          </div>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{toolDesc(TOOL_MAP.get('json-schema')!, locale)}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
