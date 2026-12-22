'use client';

import { useMemo } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { toolDesc, toolTitle } from '@/lib/tool-i18n';
import { uiText } from '@/lib/custom-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { CodeEditor } from '@/components/CodeEditor';
import { WsAside, WsPanel, WsSection } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** JSON Diff: two side-by-side editors for the two documents, diff output below and swap in the rail (T2). */
export default function JsonDiffPage({ locale }: PageProps) {
  const tool = useTool('json-diff');
  const c = wsCopy(locale);
  const out = tool.result?.text ?? '';
  const diffLines = useMemo(() => (out ? out.split(/\r?\n/).filter(Boolean) : []), [out]);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('json-diff')!, locale);
  const second = String(tool.opts.other ?? '');
  const identical = out === 'No differences';
  const changed = Boolean(out) && !identical && !tool.error;
  const swap = () => { const first = tool.text; tool.setText(second); tool.setOpt('other', first); };
  const lineCount = (value: string) => (value ? value.split(/\r?\n/).length : 0);
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : out ? (changed ? 'warn' : 'ok') : undefined}>
        {tool.error ? tool.error : out ? (identical ? uiText(locale, '两份 JSON 一致', 'No differences') : `${diffLines.length} ${uiText(locale, '处差异', 'differences')}`) : c.emptyResultTitle}
      </ToolStatus>
      <div className="ws-main" style={{ flexDirection: 'column', gap: 12 }}>
        <div className="ws-panes" style={{ flex: '1 1 58%', height: 'auto', minHeight: 0 }}>
          <WsPanel
            title={uiText(locale, '第一个 JSON', 'First JSON')}
            meta={`${lineCount(tool.text)} ${c.lines}`}
            tools={tool.text ? (
              <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => tool.setText(tool.spec?.sample ?? '')}>
                <Icon name="close" size={15} />
              </button>
            ) : undefined}
          >
            <CodeEditor value={tool.text} onChange={tool.setText} language="json" placeholder={c.inputPlaceholder} ariaLabel="First JSON" className="ws-code-editor" />
          </WsPanel>
          <WsPanel
            title={specText(locale, 'Second JSON')}
            meta={`${lineCount(second)} ${c.lines}`}
          >
            <CodeEditor value={second} onChange={(value) => tool.setOpt('other', value)} language="json" placeholder={specText(locale, 'Second JSON')} ariaLabel="Second JSON" className="ws-code-editor" />
          </WsPanel>
        </div>
        <div className="tk-card" style={{ flex: '1 1 42%', minHeight: 120, display: 'flex', flexDirection: 'column' }}>
          <header className="ws-panel-head">
            <h2 className="label ws-panel-title">{c.result}</h2>
            <span className="ws-panel-meta">{tool.error ? uiText(locale, '错误', 'Error') : out ? `${diffLines.length} ${uiText(locale, '行', 'lines')}` : ''}</span>
            {out && (
              <div className="ws-panel-tools">
                <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                  <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
                </button>
              </div>
            )}
          </header>
          <div style={{ flex: 1, minHeight: 0, overflow: 'auto', background: 'var(--field)' }}>
            {tool.error ? (
              <div className="tk-empty-hint" style={{ color: 'var(--danger)' }}>{tool.error}</div>
            ) : out ? (
              <pre className="tk-pre">{out}</pre>
            ) : <div className="tk-empty-hint">{c.emptyResultBody}</div>}
          </div>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={c.result}>
          <div className="wc-grid">
            <div className="wc-stat"><span>{uiText(locale, '差异', 'Differences')}</span><strong>{out ? (identical ? 0 : diffLines.length) : '—'}</strong></div>
            <div className="wc-stat"><span>{uiText(locale, '状态', 'Status')}</span><strong>{tool.error ? uiText(locale, '无效', 'Invalid') : out ? (identical ? uiText(locale, '一致', 'Identical') : uiText(locale, '有差异', 'Different')) : '—'}</strong></div>
          </div>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn ws-btn-full" type="button" onClick={swap}>
            <Icon name="arrow-right" size={14} />{uiText(locale, '交换两侧', 'Swap sides')}
          </button>
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{toolDesc(TOOL_MAP.get('json-diff')!, locale)}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
